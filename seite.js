"use strict";
const el = (id) => document.getElementById(id);
const STUFEN = { fehler: "Fehler", warnung: "Warnung", hinweis: "Hinweis" };
const BEISPIEL = `#EXTM3U
#EXTINF:-1 tvg-id="beispiel1.de" group-title="Nachrichten",Beispiel Eins
https://example.com/live/eins.m3u8
#EXTINF:-1 group-title="Doku",Beispiel Zwei
#EXTINF:-1 group-title="Doku",Beispiel Drei
http://example.com/live/NAME/GEHEIM/3.ts`;

function neu(tag, text, klasse) {
  const knoten = document.createElement(tag);
  knoten.textContent = text;
  if (klasse) knoten.className = klasse;
  return knoten;
}

function zeige() {
  const { art, sender, gruppen, meldungen } = M3UPruefer.pruefe(el("text").value);
  const feld = el("ergebnis");
  feld.replaceChildren(neu("h2", "Ergebnis"));
  if (art === "liste") feld.append(neu("p", `${sender} Sender in ${Object.keys(gruppen).length} Gruppe(n) gefunden.`));
  if (!meldungen.length) return feld.append(neu("p", "Keine Formatfehler gefunden.", "gut"));
  const liste = document.createElement("ul");
  for (const m of meldungen.slice(0, 200)) {
    const punkt = neu("li", "", m.stufe);
    punkt.append(neu("strong", STUFEN[m.stufe] + (m.zeile ? `, Zeile ${m.zeile}: ` : ": ")), m.text);
    liste.append(punkt);
  }
  feld.append(liste);
  if (meldungen.length > 200) feld.append(neu("p", `Weitere ${meldungen.length - 200} Meldungen sind ausgeblendet.`));
}

el("pruefen").addEventListener("click", zeige);
el("beispiel").addEventListener("click", () => { el("text").value = BEISPIEL; zeige(); });
el("schwaerzen").addEventListener("click", () => { el("text").value = M3UPruefer.schwaerze(el("text").value); zeige(); });
el("datei").addEventListener("change", async (e) => {
  const datei = e.target.files[0];
  if (!datei) return;
  // ignoreBOM lässt das BOM im Text, damit der Prüfer es melden kann.
  el("text").value = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await datei.arrayBuffer());
  zeige();
});
