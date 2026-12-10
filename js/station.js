/*
 * Klingl – Stationsansicht (Demo für das Personal)
 * Zeigt offene Wünsche je Team, sortiert nach Dringlichkeit und Wartezeit.
 * Texte immer auf Deutsch – egal, in welcher Sprache der Patient getippt hat.
 */
(function () {
  "use strict";
  const $board = document.getElementById("board");
  const de = key => translate("de", key);
  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const URG_DE = { high: "Dringend", mid: "Bald", low: "Hat Zeit" };

  function ago(ts) {
    const m = Math.floor((Date.now() - ts) / 60000);
    return m < 1 ? "gerade eben" : `vor ${m} Min.`;
  }

  function card(r) {
    const what = r.cat === "other"
      ? `„${esc(r.text)}“`
      : esc(de("item_" + r.item)) + (r.nrs != null ? ` – <b>NRS ${r.nrs}/10</b>` : "");
    const lang = LANGUAGES.find(l => l.code === r.lang);
    const langNote = r.lang !== "de" && lang ? `<span class="tag">Sprache: ${esc(lang.name)}</span>` : "";
    const overdue = Date.now() > r.createdAt + r.wait[1] * 60000;
    return `<article class="card u-${r.urgency}${overdue ? " overdue" : ""}">
      <div class="card-top">
        <span class="room">Zi. ${esc(r.room)} · Bett ${esc(r.bed)}</span>
        <span class="urg">${URGENCY[r.urgency].icon} ${URG_DE[r.urgency]}</span>
      </div>
      <div class="what"><span aria-hidden="true">${r.icon}</span> ${what}</div>
      <div class="meta">
        <span>${esc(de("cat_" + r.cat).replace(" …", ""))}</span>
        <span>${ago(r.createdAt)}</span>
        <span>Zusage: ${r.wait[0]}–${r.wait[1]} Min.</span>
        ${overdue ? '<span class="tag warn">überfällig</span>' : ""}
        ${langNote}
      </div>
      <button data-done="${r.id}">✓ Erledigt</button>
    </article>`;
  }

  function render() {
    const open = Store.open();
    $board.innerHTML = Object.keys(TEAMS).map(team => {
      const list = open.filter(r => r.team === team).sort((a, b) =>
        URGENCY[a.urgency].rank - URGENCY[b.urgency].rank || a.createdAt - b.createdAt);
      return `<section class="col">
        <h2>${esc(TEAMS[team].de)} <span class="count">${list.length}</span></h2>
        ${list.map(card).join("") || '<p class="empty">Keine offenen Wünsche</p>'}
      </section>`;
    }).join("");
  }

  // Erfundene Beispieldaten (keine echten Patienten)
  function loadDemo() {
    const now = Date.now(), min = 60000;
    const demo = [
      { room: "201", bed: "A", cat: "food", item: "water", urgency: "low", age: 12 },
      { room: "203", bed: "B", cat: "pain", item: "pain", nrs: 8, urgency: "high", age: 2 },
      { room: "205", bed: "A", cat: "move", item: "first_up", urgency: "mid", age: 6 },
      { room: "207", bed: "A", cat: "toilet", item: "wet", urgency: "high", age: 1 },
      { room: "208", bed: "B", cat: "comfort", item: "blanket", urgency: "low", age: 20, lang: "tr" },
      { room: "210", bed: "A", cat: "questions", item: "ask_doctor", urgency: "low", age: 35 },
      { room: "211", bed: "B", cat: "other", text: "Brille ist unter das Bett gefallen", urgency: "mid", age: 4 },
      { room: "212", bed: "A", cat: "food", item: "hot_drink", urgency: "mid", age: 9, lang: "ar" },
    ];
    demo.forEach(d => {
      const cat = findCategory(d.cat);
      const item = d.item ? findItem(d.cat, d.item) : null;
      const team = item ? item.team : cat.team;
      Store.add({
        id: newId(), room: d.room, bed: d.bed, cat: d.cat,
        item: d.item || null, icon: item ? item.icon : cat.icon,
        text: d.text || null, nrs: d.nrs == null ? null : d.nrs,
        team, urgency: d.urgency, lang: d.lang || "de",
        wait: estimateWait(team, d.urgency),
        createdAt: now - d.age * min, status: "open",
      });
    });
    render();
  }

  $board.addEventListener("click", e => {
    const b = e.target.closest("[data-done]");
    if (b) { Store.setStatus(b.dataset.done, "done"); render(); }
  });
  document.getElementById("demo").onclick = loadDemo;
  document.getElementById("clear").onclick = () => {
    if (confirm("Alle Wünsche löschen?")) { Store.clear(); render(); }
  };
  window.addEventListener("storage", e => { if (e.key === STORE_KEY) render(); });
  setInterval(render, 15000);
  render();
})();
