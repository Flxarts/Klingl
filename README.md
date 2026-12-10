# Klingl – Patientenwünsche vom Bett aus (Prototyp)

**Problem:** Patientinnen und Patienten haben bisher nur die Notfallklingel – für einen echten Notfall genauso wie für ein Glas Wasser. Die Pflege weiß erst im Zimmer, worum es geht, und kann nicht priorisieren.

**Idee:** Ein Tablet am Bett zeigt eine einfache Auswahltafel. Der Wunsch wird mit Dringlichkeit direkt an das **zuständige Team** geschickt (z. B. Wasser → Servicedienst, erstes Aufstehen nach der OP → Pflegefachkraft, Gespräch → ärztlicher Dienst). Der Patient sieht sofort eine **geschätzte Wartezeit**.

> ⚠️ **Die rote Notfallklingel bleibt unverändert erhalten** und ist nur noch für Notfälle da. Die App weist auf jedem Bildschirm unten darauf hin.

---

## Starten

Keine Installation, kein Build. Es reicht ein Browser.

- **Direkt:** `index.html` im Browser öffnen.
- **Besser (z. B. für Tablets im WLAN):** im Projektordner einen kleinen Webserver starten

  ```bash
  python3 -m http.server 8000
  ```

  und auf dem Tablet `http://<IP-des-Rechners>:8000/` öffnen.

| Seite | Für wen | Zweck |
|---|---|---|
| `index.html` | Patient / Angehörige | Die Auswahltafel |
| `station.html` | Personal (Demo) | Zeigt, wie die Wünsche bei den Teams ankommen |

Zimmer und Bett werden einmalig per Adresse eingestellt und gemerkt, z. B.
`index.html?zimmer=214&bett=A` (alle Zimmernummern sind erfunden).

---

## So bedienen Patienten die App

1. **Kategorie antippen** – z. B. *Essen & Trinken*, *Toilette*, *Schmerzen & Medikamente*, *Bewegung & Lagerung*, *Körperpflege*, *Zimmer & Komfort*, *Fragen an das Personal*.
2. **Wunsch antippen** – z. B. *Wasser*, *Zur Toilette begleiten*, *Versehentlich eingenässt*, *Erstes Aufstehen nach der OP*.
3. **Dringlichkeit antippen** – *Hat Zeit*, *Bald* oder *Dringend*. Dieser Tipp **sendet** den Wunsch.
4. **Bestätigung lesen** – wer kommt (Team) und die geschätzte Wartezeit.
   Mit **Fertig** geht es zurück. Aus Versehen gesendet? **Wunsch zurücknehmen**.

**Sonderfälle**

- **Schmerzen:** Statt der Dringlichkeit erscheint die Schmerzskala **NRS 0–10**. Eine Zahl antippen = senden. Die Dringlichkeit ergibt sich automatisch (0–3 hat Zeit, 4–6 bald, 7–10 dringend).
- **Sonstiges …:** Wunsch über die Tastatur eintippen → *Weiter* → Dringlichkeit wählen.
- **Sprache:** Oben rechts auf 🌐 tippen – jederzeit, auf jedem Bildschirm. Verfügbar: Deutsch, English, Türkçe, العربية (von rechts nach links), Русский, Українська.
- **Offene Wünsche** stehen auf der Startseite mit der verbleibenden Zeit, damit nicht doppelt geklingelt wird.
- Wird das Tablet 90 Sekunden nicht bedient, springt es von selbst zur Startseite zurück.

## So nutzt das Personal die Demo-Stationsansicht

`station.html` in einem zweiten Tab (gleicher Browser) öffnen. Die Wünsche erscheinen live, **getrennt nach Team** und **sortiert nach Dringlichkeit**, dann nach Wartezeit. Schmerzwerte (NRS) und Freitext sind sichtbar, ebenso die Sprache des Patienten. **Erledigt** entfernt den Wunsch – auch aus der Liste „offene Wünsche“ am Patientenbett. *Beispieldaten laden* füllt die Ansicht mit erfundenen Wünschen.

## Veröffentlichen auf GitHub Pages (mit Passwort)

Im Ordner **`docs/`** liegt eine fertige, **verschlüsselte** Fassung der App mit Passwortmaske. Nur dieser Ordner wird veröffentlicht.

**Einmalig einschalten:** Auf GitHub im Repository *Settings → Pages* öffnen. Bei *Source* „Deploy from a branch“ wählen, dann den Branch und den Ordner **`/docs`** auswählen und auf *Save* klicken. Nach 1–2 Minuten ist die App erreichbar unter
`https://<benutzername>.github.io/<repository>/` (Stationsansicht: `…/station.html`).

**So funktioniert der Schutz**

- Beim Öffnen erscheint die Passwortmaske. Das Passwort ist mit Punkten verdeckt, mit 👁 kann man es zur Kontrolle anzeigen.
- Die App ist mit **AES-256** verschlüsselt. Der Schlüssel wird mit PBKDF2 (600 000 Durchläufe) aus dem Passwort abgeleitet. Ohne Passwort enthält die veröffentlichte Seite keinen lesbaren Inhalt.
- **„Auf diesem Gerät angemeldet bleiben“** ist für das Tablet am Bett gedacht: Danach öffnet sich die Auswahltafel nach dem Einschalten direkt, ohne Passwort. Ohne Häkchen gilt die Anmeldung nur, bis der Browser geschlossen wird.
- Abmelden bzw. Gerät zurücksetzen: in den Browser-Einstellungen die Website-Daten der Seite löschen.

**Passwort ändern** (Node.js ab Version 18 nötig):

```bash
node tools/build.mjs "NeuesPasswort"
```

Danach den geänderten Ordner `docs/` committen und pushen. Das alte Passwort funktioniert dann nicht mehr. Auch die auf Tablets gemerkte Anmeldung gilt nicht mehr, dort muss das neue Passwort einmal eingegeben werden.
Nach jeder Änderung an der App (`index.html`, `css/`, `js/`) muss der Befehl ebenfalls ausgeführt werden.

> **Wichtig:** Das Repository ist derzeit **öffentlich**. Die veröffentlichte Seite ist geschützt, der **Quellcode im Repository** (Ordner `js/`, `css/` usw.) ist auf github.com aber für alle lesbar. Da nur erfundene Beispieldaten enthalten sind, ist das für einen Prototyp unkritisch. Soll auch der Code geschützt sein, das Repository auf *privat* stellen (GitHub Pages aus privaten Repositories braucht einen kostenpflichtigen GitHub-Tarif).

## Tablet so einrichten, dass die Tafel sofort erscheint

Die App hat bewusst keine weiteren Menüs. Damit nach dem Einschalten direkt die Auswahltafel offen ist:

- **iPad:** Seite in Safari öffnen → *Teilen* → *Zum Home-Bildschirm*. Danach *Einstellungen → Bedienungshilfen → Geführter Zugriff* aktivieren, App starten, dreifach auf die Seitentaste klicken.
- **Android:** In Chrome *Zum Startbildschirm hinzufügen* (öffnet als Vollbild-App). Für den Dauerbetrieb eine Kiosk-/MDM-Lösung oder *Bildschirm fixieren* nutzen und die App als Start-App festlegen.

---

## Aufbau (für Entwickler)

```
index.html          Patientenansicht
station.html        Stationsansicht (Demo)
css/app.css         Gestaltung Patientenansicht (Dunkelblau #144995 / Weiß)
css/station.css     Gestaltung Stationsansicht
js/data.js          Kategorien, Wünsche, Zuständigkeit (Team), Wartezeit-Grundwerte
js/i18n.js          Alle Texte in allen Sprachen
js/store.js         Ablage der Wünsche + Wartezeit-Schätzung
js/app.js           Ablauf der Patientenansicht
js/station.js       Ablauf der Stationsansicht
tools/build.mjs     Erzeugt docs/ (gebündelt + verschlüsselt)
tools/login-template.html  Passwortmaske
docs/               Veröffentlichte, verschlüsselte Fassung für GitHub Pages
```

- **Neuen Wunsch hinzufügen:** in `js/data.js` bei der Kategorie einen Eintrag `{ id, icon, team }` ergänzen und in `js/i18n.js` den Text `item_<id>` für jede Sprache.
- **Weiterleitung ändern:** Feld `team` (`service`, `pflege`, `arzt`) in `js/data.js`.
- **Wartezeit:** Grundzeit des Teams × Faktor der Dringlichkeit (dringend 0,4 · bald 1 · hat Zeit 2) + 3 Minuten je offenem Wunsch, der im selben Team davor liegt. Angezeigt wird eine Spanne.

## Grenzen des Prototyps

- Die Wünsche werden nur im **Browser-Speicher (localStorage)** abgelegt. Patienten- und Stationsansicht müssen daher im selben Browser laufen. Für den echten Einsatz braucht es einen Server bzw. die Anbindung an die Rufanlage / das Pflege-Informationssystem.
- Es werden **nur erfundene Beispieldaten** verwendet – keine Namen, keine echten Patientendaten.
- Freitext wird nicht übersetzt; das Personal sieht die Sprache des Patienten als Hinweis.
- Die Wartezeit ist eine grobe Schätzung, keine Zusage.
- Kein Ersatz für die Notfallklingel und kein Medizinprodukt. Vor einem Einsatz sind u. a. Datenschutz (DSGVO), IT-Sicherheit, Barrierefreiheit und die Einordnung nach MDR zu prüfen.
