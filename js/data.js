/*
 * Klingl – Stammdaten der Auswahltafel
 * Kategorien, Wünsche und an welches Team sie weitergeleitet werden.
 * Alle Texte stehen in js/i18n.js (Schlüssel = id).
 */

// Teams / Zuständigkeiten und Grundlage für die Wartezeit-Schätzung (Minuten)
const TEAMS = {
  service: { baseMinutes: 12, de: "Servicedienst" },
  pflege:  { baseMinutes: 8,  de: "Pflegefachkraft" },
  arzt:    { baseMinutes: 30, de: "Ärztlicher Dienst" },
};

// Dringlichkeit: Faktor auf die Grund-Wartezeit, Sortierung in der Stationsansicht
const URGENCY = {
  high: { factor: 0.4, rank: 0, icon: "❗" },
  mid:  { factor: 1.0, rank: 1, icon: "⏳" },
  low:  { factor: 2.0, rank: 2, icon: "🕐" },
};

// Kategorien mit Wünschen. type: "pain" = Schmerzskala (NRS), "other" = Freitext
const CATEGORIES = [
  { id: "food", icon: "🍽️", items: [
    { id: "water",       icon: "💧", team: "service" },
    { id: "hot_drink",   icon: "☕", team: "service" },
    { id: "snack",       icon: "🥪", team: "service" },
    { id: "eat_help",    icon: "🥄", team: "pflege" },
  ]},
  { id: "toilet", icon: "🚽", items: [
    { id: "toilet_walk", icon: "🚶", team: "pflege" },
    { id: "bedpan",      icon: "🛏️", team: "pflege" },
    { id: "wet",         icon: "💦", team: "pflege" },
    { id: "toilet_paper",icon: "🧻", team: "service" },
  ]},
  { id: "pain", icon: "💊", items: [
    { id: "pain",        icon: "😣", team: "pflege", type: "pain" },
    { id: "nausea",      icon: "🤢", team: "pflege" },
    { id: "med_question",icon: "❓", team: "pflege" },
    { id: "sleep",       icon: "😴", team: "pflege" },
  ]},
  { id: "move", icon: "🧍", items: [
    { id: "first_up",    icon: "🩹", team: "pflege" },
    { id: "get_up",      icon: "🚶", team: "pflege" },
    { id: "reposition",  icon: "🔄", team: "pflege" },
    { id: "walking_aid", icon: "♿", team: "service" },
  ]},
  { id: "hygiene", icon: "🧼", items: [
    { id: "wash",        icon: "🧽", team: "pflege" },
    { id: "clothes",     icon: "👕", team: "service" },
    { id: "toiletries",  icon: "🪥", team: "service" },
  ]},
  { id: "comfort", icon: "🛋️", items: [
    { id: "blanket",     icon: "🛌", team: "service" },
    { id: "temperature", icon: "🌡️", team: "service" },
    { id: "devices",     icon: "📺", team: "service" },
    { id: "noise",       icon: "🔇", team: "service" },
  ]},
  { id: "questions", icon: "💬", items: [
    { id: "ask_nurse",   icon: "🧑‍⚕️", team: "pflege" },
    { id: "ask_doctor",  icon: "🩺", team: "arzt" },
    { id: "discharge",   icon: "🏠", team: "pflege" },
    { id: "interpreter", icon: "🗣️", team: "pflege" },
  ]},
  { id: "other", icon: "✏️", type: "other", team: "pflege", items: [] },
];

// NRS 0–10 → Dringlichkeit (wird bei Schmerzen automatisch gesetzt)
function urgencyFromNrs(nrs) {
  if (nrs >= 7) return "high";
  if (nrs >= 4) return "mid";
  return "low";
}

function findCategory(id) { return CATEGORIES.find(c => c.id === id); }
function findItem(catId, itemId) {
  const c = findCategory(catId);
  return c && c.items.find(i => i.id === itemId);
}
