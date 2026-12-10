/*
 * Klingl – Patientenansicht (Auswahltafel)
 * Ablauf: Kategorie → Wunsch → Dringlichkeit → Gesendet (+ Wartezeit)
 *         Schmerzen:  → Schmerzskala NRS 0–10 → Gesendet
 *         Sonstiges:  → Freitext → Dringlichkeit → Gesendet
 */

(function () {
  "use strict";

  const IDLE_MS = 90 * 1000;   // nach 90 s ohne Bedienung zurück zur Startseite
  const SENT_MS = 30 * 1000;   // Bestätigung bleibt 30 s stehen

  // Zimmer/Bett: per URL einstellbar (?zimmer=214&bett=A), wird gemerkt.
  const params = new URLSearchParams(location.search);
  if (params.get("zimmer")) localStorage.setItem("klingl.room", params.get("zimmer"));
  if (params.get("bett"))   localStorage.setItem("klingl.bed", params.get("bett"));
  const ROOM = localStorage.getItem("klingl.room") || "214";   // Beispieldaten
  const BED  = localStorage.getItem("klingl.bed")  || "A";

  const state = {
    lang: localStorage.getItem("klingl.lang") || "de",
    screen: "home",       // home | category | urgency | pain | other | sent | language
    cat: null, item: null,
    text: "",
    lastRequest: null,
    prevScreen: null,
  };

  const $main = document.getElementById("main");
  const $header = document.getElementById("header");
  const $footer = document.getElementById("footer");
  const t = (key, vars) => translate(state.lang, key, vars);

  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------------------------------------------------- Navigation */
  function go(screen, patch) {
    Object.assign(state, patch || {}, { screen });
    render();
    window.scrollTo(0, 0);
    resetIdle();
  }

  function goBack() {
    switch (state.screen) {
      case "category": return go("home");
      case "urgency":
        return state.cat === "other" ? go("other") : go("category");
      case "pain": return go("category");
      case "other": return go("home");
      case "language": return go(state.prevScreen || "home");
      default: return go("home");
    }
  }

  /* ---------------------------------------------------------- Rendering */
  function render() {
    const lang = LANGUAGES.find(l => l.code === state.lang) || LANGUAGES[0];
    document.documentElement.lang = lang.code;
    document.documentElement.dir = lang.rtl ? "rtl" : "ltr";

    $header.innerHTML = `
      <div class="brand">
        <span class="brand-logo" aria-hidden="true">🔔</span>
        <span>
          <strong>Klingl</strong>
          <small>${esc(t("room"))} ${esc(ROOM)} · ${esc(t("bed"))} ${esc(BED)}</small>
        </span>
      </div>
      <button class="lang-btn" data-action="language" aria-label="${esc(t("choose_language"))}">
        <span aria-hidden="true">🌐</span> ${esc(lang.name)}
      </button>`;

    $footer.innerHTML = `<span class="sos-dot" aria-hidden="true"></span>
      <span>${esc(t("emergency"))}</span>`;

    const views = { home, category, urgency, pain, other, sent, language };
    $main.innerHTML = views[state.screen]();
    const focus = $main.querySelector("[autofocus]");
    if (focus) focus.focus();
  }

  function backBar(title) {
    return `<div class="topbar">
      <button class="back-btn" data-action="back">
        <span class="arrow" aria-hidden="true">‹</span> ${esc(t("back"))}
      </button>
      <h1>${esc(title)}</h1>
    </div>`;
  }

  function openRequestsBanner() {
    const mine = Store.open().filter(r => r.room === ROOM && r.bed === BED);
    if (!mine.length) return "";
    const rows = mine.map(r => {
      const left = Math.round((r.createdAt + r.wait[1] * 60000 - Date.now()) / 60000);
      const when = left > 0 ? t("open_wait", { n: left }) : t("any_moment");
      return `<li><span aria-hidden="true">${r.icon}</span>
        <span class="grow">${esc(labelOf(r))}</span>
        <span class="muted">${esc(when)}</span></li>`;
    }).join("");
    return `<section class="open-box" aria-live="polite">
      <h2>${esc(t("open_requests"))}</h2><ul>${rows}</ul></section>`;
  }

  function labelOf(r) {
    if (r.cat === "other") return r.text;
    let s = t("item_" + r.item);
    if (r.nrs != null) s += ` (${r.nrs}/10)`;
    return s;
  }

  // --- Startseite: Kategorien
  function home() {
    const tiles = CATEGORIES.map(c => `
      <button class="tile tile-cat${c.type === "other" ? " tile-other" : ""}"
              data-action="cat" data-id="${c.id}">
        <span class="icon" aria-hidden="true">${c.icon}</span>
        <span class="label">${esc(t("cat_" + c.id))}</span>
      </button>`).join("");
    return `
      ${openRequestsBanner()}
      <h1 class="greeting">${esc(t("greeting"))}</h1>
      <p class="hint">${esc(t("hint_choose"))}</p>
      <div class="grid">${tiles}</div>`;
  }

  // --- Wünsche einer Kategorie
  function category() {
    const c = findCategory(state.cat);
    const tiles = c.items.map(i => `
      <button class="tile" data-action="item" data-id="${i.id}">
        <span class="icon" aria-hidden="true">${i.icon}</span>
        <span class="label">${esc(t("item_" + i.id))}</span>
      </button>`).join("");
    return backBar(t("cat_" + c.id)) + `<div class="grid">${tiles}</div>`;
  }

  // --- Dringlichkeit wählen (ein Tipp sendet)
  function urgency() {
    const icon = state.cat === "other" ? "✏️" : findItem(state.cat, state.item).icon;
    const label = state.cat === "other" ? state.text : t("item_" + state.item);
    const btn = (u) => `
      <button class="urg urg-${u}" data-action="send" data-urgency="${u}">
        <span class="icon" aria-hidden="true">${URGENCY[u].icon}</span>
        <span class="grow">
          <span class="label">${esc(t("urg_" + u))}</span>
          <span class="sub">${esc(t("urg_" + u + "_sub"))}</span>
        </span>
        <span class="send" aria-hidden="true">➤</span>
      </button>`;
    return backBar(t("urgency_q")) + `
      <div class="chosen"><span aria-hidden="true">${icon}</span> ${esc(label)}</div>
      <p class="hint">${esc(t("tap_to_send"))}</p>
      <div class="urg-list">${btn("low")}${btn("mid")}${btn("high")}</div>`;
  }

  // --- Schmerzskala NRS 0–10 (ein Tipp sendet)
  function pain() {
    const faces = ["🙂","🙂","🙂","😐","😐","😕","😕","😣","😣","😫","😫"];
    const btns = Array.from({ length: 11 }, (_, n) => `
      <button class="nrs nrs-${n}" data-action="nrs" data-n="${n}"
              aria-label="${esc(t("pain_level"))} ${n}">
        <span class="face" aria-hidden="true">${faces[n]}</span>
        <span class="num">${n}</span>
      </button>`).join("");
    return backBar(t("pain_q")) + `
      <p class="hint">${esc(t("tap_to_send"))}</p>
      <div class="nrs-grid">${btns}</div>
      <div class="nrs-legend"><span>${esc(t("pain_0"))}</span><span>${esc(t("pain_10"))}</span></div>`;
  }

  // --- Sonstiges: Freitext
  function other() {
    return backBar(t("cat_other")) + `
      <form class="other-form" data-form="other">
        <label for="other-text" class="hint big">${esc(t("other_q"))}</label>
        <textarea id="other-text" maxlength="200" rows="4" autofocus
          placeholder="${esc(t("other_placeholder"))}">${esc(state.text)}</textarea>
        <button type="submit" class="primary" ${state.text.trim() ? "" : "disabled"}>
          ${esc(t("next"))} <span aria-hidden="true">➤</span>
        </button>
      </form>`;
  }

  // --- Bestätigung mit Wartezeit
  function sent() {
    const r = state.lastRequest;
    if (r.status === "cancelled") {
      return `<div class="sent">
        <div class="sent-icon cancelled" aria-hidden="true">↺</div>
        <h1 aria-live="assertive">${esc(t("cancelled"))}</h1>
        <button class="primary" data-action="home" autofocus>${esc(t("done"))}</button>
      </div>`;
    }
    return `<div class="sent">
      <div class="sent-icon" aria-hidden="true">✓</div>
      <h1 aria-live="assertive">${esc(t("sent_title"))}</h1>
      <div class="chosen"><span aria-hidden="true">${r.icon}</span> ${esc(labelOf(r))}
        <span class="badge urg-${r.urgency}">${URGENCY[r.urgency].icon} ${esc(t("urg_" + r.urgency))}</span>
      </div>
      <p class="sent-to">${esc(t("sent_to"))} <strong>${esc(t("team_" + r.team))}</strong></p>
      <div class="wait">
        <span class="wait-label">⏱ ${esc(t("wait_label"))}</span>
        <span class="wait-value">${esc(t("minutes", { a: r.wait[0], b: r.wait[1] }))}</span>
      </div>
      <button class="primary" data-action="home" autofocus>${esc(t("done"))}</button>
      <button class="link-btn" data-action="cancel">${esc(t("cancel_request"))}</button>
    </div>`;
  }

  // --- Sprachauswahl
  function language() {
    const btns = LANGUAGES.map(l => `
      <button class="lang-choice${l.code === state.lang ? " active" : ""}"
              data-action="set-lang" data-code="${l.code}" lang="${l.code}"
              dir="${l.rtl ? "rtl" : "ltr"}">${esc(l.name)}</button>`).join("");
    return backBar(t("choose_language")) + `<div class="lang-grid">${btns}</div>`;
  }

  /* ---------------------------------------------------------- Absenden */
  function send(urgency, nrs) {
    const isOther = state.cat === "other";
    const cat = findCategory(state.cat);
    const item = isOther ? null : findItem(state.cat, state.item);
    const team = isOther ? cat.team : item.team;
    const req = {
      id: newId(),
      room: ROOM, bed: BED,
      cat: state.cat,
      item: isOther ? null : item.id,
      icon: isOther ? cat.icon : item.icon,
      text: isOther ? state.text.trim() : null,
      nrs: nrs == null ? null : nrs,
      team, urgency,
      lang: state.lang,
      wait: estimateWait(team, urgency),
      createdAt: Date.now(),
      status: "open",
    };
    Store.add(req);
    go("sent", { lastRequest: req, text: "" });
  }

  /* ---------------------------------------------------------- Ereignisse */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el || el.disabled) return;
    const a = el.dataset.action;

    if (a === "back") return goBack();
    if (a === "home") return go("home");
    if (a === "language") {
      if (state.screen === "language") return;
      return go("language", { prevScreen: state.screen === "sent" ? "home" : state.screen });
    }
    if (a === "set-lang") {
      state.lang = el.dataset.code;
      localStorage.setItem("klingl.lang", state.lang);
      return go(state.prevScreen || "home");
    }
    if (a === "cat") {
      const c = findCategory(el.dataset.id);
      return c.type === "other" ? go("other", { cat: c.id, text: "" }) : go("category", { cat: c.id });
    }
    if (a === "item") {
      const i = findItem(state.cat, el.dataset.id);
      return go(i.type === "pain" ? "pain" : "urgency", { item: i.id });
    }
    if (a === "send") { el.disabled = true; return send(el.dataset.urgency); }
    if (a === "nrs") {
      el.disabled = true;
      const n = Number(el.dataset.n);
      return send(urgencyFromNrs(n), n);
    }
    if (a === "cancel") {
      Store.setStatus(state.lastRequest.id, "cancelled");
      state.lastRequest.status = "cancelled";
      return render();
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "other-text") {
      state.text = e.target.value;
      $main.querySelector(".other-form .primary").disabled = !state.text.trim();
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.dataset.form === "other") {
      e.preventDefault();
      if (state.text.trim()) go("urgency");
    }
  });

  // Rückkehr zur Startseite bei Inaktivität
  let idleTimer;
  function resetIdle() {
    clearTimeout(idleTimer);
    const ms = state.screen === "sent" ? SENT_MS : IDLE_MS;
    idleTimer = setTimeout(() => {
      if (state.screen !== "home") go("home", { text: "" });
    }, ms);
  }
  ["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, resetIdle));

  // Startseite aktualisieren, wenn die Station einen Wunsch erledigt
  window.addEventListener("storage", (e) => {
    if (e.key === STORE_KEY && state.screen === "home") render();
  });
  setInterval(() => { if (state.screen === "home") render(); }, 30 * 1000);

  render();
})();
