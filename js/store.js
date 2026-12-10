/*
 * Klingl – Ablage der Wünsche
 * PROTOTYP: Die Wünsche liegen im localStorage des Browsers. So kann die
 * Stationsansicht (station.html) im selben Browser live mitlesen.
 * Im echten Betrieb ersetzt ein Server / die Rufanlage diese Datei.
 */

const STORE_KEY = "klingl.requests.v1";

const Store = {
  all() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; }
    catch (e) { return []; }
  },
  save(list) { localStorage.setItem(STORE_KEY, JSON.stringify(list)); },

  open() { return this.all().filter(r => r.status === "open"); },

  add(req) {
    const list = this.all();
    list.push(req);
    this.save(list);
    return req;
  },

  setStatus(id, status) {
    const list = this.all();
    const r = list.find(x => x.id === id);
    if (r) { r.status = status; r.closedAt = Date.now(); this.save(list); }
  },

  clear() { this.save([]); },
};

/**
 * Wartezeit schätzen (Minuten, als Spanne).
 * Grundzeit des Teams × Faktor der Dringlichkeit
 * + 3 Minuten für jeden offenen Wunsch im selben Team, der gleich dringend
 *   oder dringender ist (die Warteschlange davor).
 */
function estimateWait(team, urgency) {
  const t = TEAMS[team], u = URGENCY[urgency];
  const ahead = Store.open().filter(r =>
    r.team === team && URGENCY[r.urgency].rank <= u.rank
  ).length;
  const m = t.baseMinutes * u.factor + ahead * 3;
  const nice = x => (x < 10 ? Math.max(1, Math.round(x)) : Math.round(x / 5) * 5);
  const a = nice(m * 0.75);
  let b = nice(m * 1.25);
  if (b <= a) b = a + (a < 10 ? 2 : 5);
  return [a, b];
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
