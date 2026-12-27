// Prüft M3U-Senderlisten. Läuft im Browser und in Node, ohne Netzwerkzugriff.
(function (root) {
  "use strict";

  const ADRESSE = /^[a-z][a-z0-9+.-]*:\/\//i;
  const ZUGANG_PARAMETER = /([?&](?:username|user|password|pass|token|auth|key|mac)=)([^&#\s"]+)/gi;
  const ZUGANG_PFAD = /^([a-z][a-z0-9+.-]*:\/\/[^/\s]+\/(?:live\/|movie\/|series\/)?)([^/\s?]+)\/([^/\s?]+)(\/\d+(?:\.\w+)?)(?=$|[?#|])/i;
  const ZUGANG_HOST = /(:\/\/)[^/@\s]+@/g;

  function hatZugang(zeile) {
    return zeile !== schwaerze(zeile);
  }

  function schwaerze(text) {
    return text
      .split("\n")
      .map((zeile) =>
        zeile
          .replace(ZUGANG_HOST, "$1NAME:PASSWORT@")
          .replace(ZUGANG_PARAMETER, "$1XXX")
          .replace(ZUGANG_PFAD, "$1NAME/PASSWORT$4")
      )
      .join("\n");
  }

  function senderName(zeile) {
    // Das trennende Komma ist das erste außerhalb von Anführungszeichen.
    let inZitat = false;
    for (let i = 0; i < zeile.length; i++) {
      if (zeile[i] === '"') inZitat = !inZitat;
      else if (zeile[i] === "," && !inZitat) return zeile.slice(i + 1).trim();
    }
    return null;
  }

  function pruefe(rohtext) {
    const meldungen = [];
    const melde = (stufe, zeile, text) => meldungen.push({ stufe, zeile, text });
    const mitBom = rohtext.startsWith("\uFEFF");
    const text = (mitBom ? rohtext.slice(1) : rohtext).replace(/\r\n?/g, "\n");
    const ergebnis = { art: "liste", sender: 0, gruppen: {}, meldungen };

    if (!text.trim()) {
      melde("fehler", null, "Die Datei ist leer.");
      return { ...ergebnis, art: "leer" };
    }
    if (/^\s*(<!doctype|<html|<\?xml|<head|<body)/i.test(text)) {
      melde("fehler", 1, "Das ist eine Webseite oder XML-Datei, keine Senderliste. Der Server hat vermutlich eine Fehlerseite geliefert.");
      return { ...ergebnis, art: "webseite" };
    }
    if (/^\s*[{[]/.test(text)) {
      melde("fehler", 1, "Das sieht nach JSON aus, nicht nach einer Senderliste.");
      return { ...ergebnis, art: "json" };
    }
    if (/^#EXT-X-(TARGETDURATION|STREAM-INF|MEDIA-SEQUENCE)/m.test(text)) {
      melde("hinweis", null, "Das ist eine HLS-Datei für einen einzelnen Stream, keine Senderliste.");
      return { ...ergebnis, art: "hls" };
    }

    const zeilen = text.split("\n");
    if (mitBom) melde("hinweis", 1, "Am Dateianfang steht ein unsichtbares Zeichen (BOM). Manche Player erkennen die Liste dann nicht.");
    const erste = zeilen.findIndex((z) => z.trim());
    if (!zeilen[erste].trim().startsWith("#EXTM3U")) {
      melde("fehler", erste + 1, "Die erste Zeile ist nicht #EXTM3U.");
    } else if (erste > 0) {
      melde("warnung", erste + 1, "Vor #EXTM3U stehen leere Zeilen.");
    }
    if (/Ã[\u0080-\u00BF]|\uFFFD/.test(text)) melde("warnung", null, "Umlaute sind beschädigt. Speichern Sie die Datei als UTF-8.");

    let offen = null;
    let zuletztAdresse = false;
    let mitZugang = 0;
    const gesehen = new Map();

    zeilen.forEach((roh, index) => {
      const zeile = roh.trim();
      const nr = index + 1;
      if (!zeile) return;

      if (/^#EXTINF/i.test(zeile)) {
        if (offen) melde("fehler", offen.nr, "Zu diesem Eintrag fehlt die Adresse.");
        const name = senderName(zeile);
        if (!/^#EXTINF:\s*-?\d+(\.\d+)?/i.test(zeile)) melde("warnung", nr, "Nach #EXTINF: fehlt die Dauer, bei Live-Sendern meist -1.");
        if (name === null) melde("fehler", nr, "Vor dem Sendernamen fehlt das Komma, oder ein Anführungszeichen ist nicht geschlossen.");
        else if (!name) melde("warnung", nr, "Der Sendername ist leer.");
        const gruppe = /group-title="([^"]*)"/i.exec(zeile);
        offen = { nr, gruppe: (gruppe && gruppe[1]) || "Ohne Gruppe" };
        zuletztAdresse = false;
        return;
      }
      if (zeile.startsWith("#")) return;

      if (ADRESSE.test(zeile)) {
        if (offen) {
          ergebnis.sender++;
          ergebnis.gruppen[offen.gruppe] = (ergebnis.gruppen[offen.gruppe] || 0) + 1;
        } else {
          melde("warnung", nr, "Vor dieser Adresse fehlt die #EXTINF-Zeile.");
        }
        if (/\s/.test(zeile)) melde("warnung", nr, "Die Adresse enthält ein Leerzeichen.");
        if (hatZugang(zeile)) mitZugang++;
        if (gesehen.has(zeile)) melde("hinweis", nr, `Die Adresse steht schon in Zeile ${gesehen.get(zeile)}.`);
        else gesehen.set(zeile, nr);
        offen = null;
        zuletztAdresse = true;
        return;
      }
      if (zuletztAdresse) melde("fehler", nr, "Das sieht nach dem Rest einer umgebrochenen Adresse aus.");
      else melde("fehler", nr, "Hier wird eine Adresse erwartet.");
      offen = null;
      zuletztAdresse = false;
    });

    if (offen) melde("fehler", offen.nr, "Zu diesem Eintrag fehlt die Adresse.");
    if (!ergebnis.sender) melde("fehler", null, "Es wurde kein vollständiger Sender gefunden.");
    if (mitZugang) melde("warnung", null, `${mitZugang} Adresse(n) enthalten vermutlich Zugangsdaten. Teilen Sie die Liste nur geschwärzt.`);
    return ergebnis;
  }

  const api = { pruefe, schwaerze };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.M3UPruefer = api;
})(typeof self !== "undefined" ? self : this);
