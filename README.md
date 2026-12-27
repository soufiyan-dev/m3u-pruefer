# M3U-Prüfer

Prüft M3U-Senderlisten auf Formatfehler, direkt im Browser. Die Liste wird nicht hochgeladen, es gibt keine Abhängigkeiten.

## Benutzen

Online: https://soufiyan-dev.github.io/m3u-pruefer/

Oder lokal: `index.html` im Browser öffnen, Datei auswählen oder Inhalt einfügen, „Prüfen“ klicken.

## Was erkannt wird

- fehlende Kopfzeile `#EXTM3U`, fehlende oder umgebrochene Adressen
- doppelte Adressen, leere Sendernamen, nicht geschlossene Anführungszeichen
- HTML, XML, JSON oder HLS-Dateien statt einer Senderliste
- beschädigte Umlaute und BOM am Dateianfang
- Adressen mit vermutlichen Zugangsdaten, samt Funktion zum Schwärzen

## Grenzen

Der Prüfer ruft keine Adressen auf. Er sagt nichts darüber, ob ein Sender läuft oder ob Inhalte rechtmäßig angeboten werden. Das Schwärzen arbeitet mit bekannten Mustern. Bitte das Ergebnis vor dem Teilen kontrollieren.

## In eigenen Projekten

```js
const { pruefe, schwaerze } = require("./pruefer.js");
console.log(pruefe(text).meldungen);
```

## Tests

```
node --test
```

Entwickelt mit KI-Unterstützung vom Team hinter [SAT-IPTV.de](https://sat-iptv.de/), einem Anbieter von IPTV-Abos. Fehler gern als Issue melden, bitte ohne echte Zugangsdaten.

## Lizenz

MIT, siehe [LICENSE](LICENSE).
