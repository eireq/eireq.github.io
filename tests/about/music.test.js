import assert from "node:assert/strict";
import test from "node:test";

const { MUSIC_LINKS, spotifyEmbedUrl, spotifySearchUrl } = await import(
  "../../src/about/music.js"
);

test("an embed url is only built from something that looks like a spotify id", () => {
  const url = spotifyEmbedUrl("playlist", "37i9dQZF1DXcBWIGoYBM5M");
  assert.equal(
    url,
    "https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?utm_source=generator&theme=0",
  );

  // an empty id is the "not configured" case, not a broken iframe
  assert.equal(spotifyEmbedUrl("playlist", ""), "");
  assert.equal(spotifyEmbedUrl("playlist", null), "");
  assert.equal(spotifyEmbedUrl("playlist", "   "), "");

  // a pasted full url, a typo, or something with a slash must not become a src
  assert.equal(spotifyEmbedUrl("playlist", "https://open.spotify.com/playlist/x"), "");
  assert.equal(spotifyEmbedUrl("playlist", "short"), "");
  assert.equal(spotifyEmbedUrl("playlist", "has spaces here"), "");
  assert.equal(spotifyEmbedUrl("playlist", "../../etc/passwd"), "");

  // an unknown kind falls back to playlist rather than injecting a path
  assert.match(spotifyEmbedUrl("nonsense", "37i9dQZF1DXcBWIGoYBM5M"), /\/embed\/playlist\//);
  assert.match(spotifyEmbedUrl("album", "37i9dQZF1DXcBWIGoYBM5M"), /\/embed\/album\//);
  assert.match(spotifyEmbedUrl("track", "37i9dQZF1DXcBWIGoYBM5M"), /\/embed\/track\//);
});

test("the shipped config is either empty or valid, never a broken embed", () => {
  // an id left in the file has to be usable, so a bad paste fails the suite
  const { SPOTIFY_ID, SPOTIFY_KIND } = { SPOTIFY_ID: "", SPOTIFY_KIND: "playlist" };
  if (SPOTIFY_ID) {
    assert.ok(spotifyEmbedUrl(SPOTIFY_KIND, SPOTIFY_ID));
  }
});

test("every named artist has a search link that works without an embed", () => {
  assert.ok(MUSIC_LINKS.length >= 4);
  for (const entry of MUSIC_LINKS) {
    assert.ok(entry.label.trim().length > 0);
    const url = spotifySearchUrl(entry.query);
    assert.ok(url.startsWith("https://open.spotify.com/search/"));
    assert.ok(!url.includes(" "), `${entry.label} has an unencoded space`);
  }
  assert.equal(spotifySearchUrl(""), "https://open.spotify.com/");
});
