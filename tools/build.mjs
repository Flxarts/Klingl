#!/usr/bin/env node
/*
 * Klingl – Build für GitHub Pages (passwortgeschützt)
 *
 *   node tools/build.mjs "MeinPasswort"
 *   (oder: KLINGL_PASSWORD="MeinPasswort" node tools/build.mjs)
 *
 * 1. Bündelt index.html und station.html jeweils mit CSS und JavaScript
 *    zu einer einzigen HTML-Datei.
 * 2. Verschlüsselt sie mit AES-256-GCM. Der Schlüssel wird mit
 *    PBKDF2-SHA256 (600 000 Durchläufe) aus dem Passwort abgeleitet.
 * 3. Schreibt nach docs/ nur die verschlüsselten Seiten mit Passwortmaske.
 *
 * Das Passwort selbst wird nirgends gespeichert.
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { webcrypto as crypto } from "node:crypto";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs");
const ITERATIONS = 600000;

const password = process.argv[2] || process.env.KLINGL_PASSWORD;
if (!password || password.length < 8) {
  console.error('Bitte ein Passwort mit mindestens 8 Zeichen angeben:\n  node tools/build.mjs "MeinPasswort"');
  process.exit(1);
}

const read = p => readFileSync(join(ROOT, p), "utf8");
const b64 = buf => Buffer.from(buf).toString("base64");

// <link rel="stylesheet"> und <script src> durch den Dateiinhalt ersetzen
function bundle(page) {
  return read(page)
    .replace(/<link rel="stylesheet" href="([^"]+)">/g,
      (_, href) => `<style>\n${read(href)}\n</style>`)
    .replace(/<script src="([^"]+)"><\/script>/g,
      (_, src) => `<script>\n${read(src).replace(/<\/script/gi, "<\\/script")}\n</script>`);
}

// Ein Schlüssel (gleiches Salz) für alle Seiten: einmal entsperren genügt.
const salt = crypto.getRandomValues(new Uint8Array(16));
const baseKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
const raw = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, baseKey, 256);
const aesKey = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);

async function encrypt(html) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, new TextEncoder().encode(html));
  return { v: 1, iter: ITERATIONS, salt: b64(salt), iv: b64(iv), data: b64(data) };
}

const template = read("tools/login-template.html");
const pages = [
  { src: "index.html",   subtitle: "Patientenwünsche – bitte Passwort eingeben." },
  { src: "station.html", subtitle: "Stationsansicht – bitte Passwort eingeben." },
];

mkdirSync(OUT, { recursive: true });
for (const p of pages) {
  const payload = await encrypt(bundle(p.src));
  const html = template
    .replace("__SUBTITLE__", () => p.subtitle)
    .replace("__PAYLOAD__", () => JSON.stringify(payload));
  writeFileSync(join(OUT, p.src), html);
  console.log(`✓ docs/${p.src}`);
}
copyFileSync(join(ROOT, "manifest.webmanifest"), join(OUT, "manifest.webmanifest"));
copyFileSync(join(ROOT, "icon.svg"), join(OUT, "icon.svg"));
writeFileSync(join(OUT, ".nojekyll"), "");
writeFileSync(join(OUT, "robots.txt"), "User-agent: *\nDisallow: /\n");
console.log("✓ docs/manifest.webmanifest, icon.svg, .nojekyll, robots.txt\nFertig.");
