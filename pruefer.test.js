const test = require("node:test");
const assert = require("node:assert");
const { pruefe, schwaerze } = require("./pruefer.js");

const GUT = '#EXTM3U\n#EXTINF:-1 tvg-id="a" group-title="News, Welt",Eins\nhttps://example.com/a.m3u8\n#EXTINF:-1,Zwei\nhttps://example.com/b.m3u8\n';
const hat = (e, wort) => e.meldungen.some((m) => m.text.includes(wort));

test("saubere Liste", () => {
  const e = pruefe(GUT);
  assert.deepStrictEqual([e.sender, e.meldungen], [2, []]);
  assert.deepStrictEqual(e.gruppen, { "News, Welt": 1, "Ohne Gruppe": 1 });
});
test("Windows-Zeilenenden", () => assert.deepStrictEqual(pruefe(GUT.replace(/\n/g, "\r\n")).meldungen, []));
test("BOM", () => assert.ok(hat(pruefe("\uFEFF" + GUT), "BOM")));
test("Kopfzeile fehlt", () => assert.ok(hat(pruefe(GUT.replace("#EXTM3U\n", "")), "nicht #EXTM3U")));
test("leer", () => assert.strictEqual(pruefe(" \n").art, "leer"));
test("Webseite", () => assert.strictEqual(pruefe("<!DOCTYPE html><html>").art, "webseite"));
test("JSON", () => assert.strictEqual(pruefe('{"error":1}').art, "json"));
test("HLS", () => assert.strictEqual(pruefe("#EXTM3U\n#EXT-X-TARGETDURATION:6\n#EXTINF:6,\na.ts").art, "hls"));
test("Adresse fehlt, Zeile stimmt", () => {
  const e = pruefe("#EXTM3U\n#EXTINF:-1,Eins\n#EXTINF:-1,Zwei\nhttps://example.com/b");
  assert.strictEqual(e.meldungen[0].zeile, 2);
  assert.strictEqual(e.sender, 1);
});
test("Adresse fehlt am Ende", () => assert.ok(hat(pruefe(GUT + "#EXTINF:-1,Drei"), "fehlt die Adresse")));
test("umgebrochene Adresse", () => assert.ok(hat(pruefe("#EXTM3U\n#EXTINF:-1,A\nhttps://example.com/lang\n/rest.m3u8"), "umgebrochenen")));
test("offenes Anführungszeichen", () => assert.ok(hat(pruefe('#EXTM3U\n#EXTINF:-1 tvg-id="a,Eins\nhttps://example.com/a'), "Komma")));
test("doppelte Adresse", () => assert.ok(hat(pruefe(GUT + "#EXTINF:-1,Drei\nhttps://example.com/a.m3u8"), "Zeile 3")));
test("kaputte Umlaute", () => assert.ok(hat(pruefe(GUT.replace("Eins", "fÃ¼r")), "UTF-8")));
test("Zugangsdaten werden erkannt und geschwärzt", () => {
  for (const url of [
    "http://example.com/get.php?username=max&password=geheim&type=m3u",
    "http://example.com:8080/live/max/geheim/123.ts",
    "http://example.com:8080/max/geheim/123",
    "http://max:geheim@example.com/a.ts",
    "http://example.com/live/max/geheim/123.ts?token=geheim",
    "http://example.com/max/geheim/123.ts|User-Agent=VLC",
  ]) {
    assert.ok(hat(pruefe(`#EXTM3U\n#EXTINF:-1,A\n${url}`), "Zugangsdaten"), url);
    assert.doesNotMatch(schwaerze(url), /max|geheim/, url);
  }
});
test("harmlose Adresse bleibt unverändert", () => assert.strictEqual(schwaerze(GUT), GUT));
test("große Liste", () => {
  const e = pruefe("#EXTM3U\n" + Array.from({ length: 50000 }, (_, i) => `#EXTINF:-1 group-title="G",S${i}\nhttps://example.com/${i}.m3u8`).join("\n"));
  assert.strictEqual(e.sender, 50000);
});
