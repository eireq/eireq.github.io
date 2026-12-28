// The music section on /me.
//
// Paste a playlist, album, or track id here and the page embeds it. Leave it
// empty and the page shows the artist links instead, which always work, so the
// section never sits there looking broken.
//
// The id is the part after /playlist/, /album/, or /track/ in a spotify link:
//   https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M  ->  37i9dQZF1DXcBWIGoYBM5M
//
// A playlist is usually the right choice: it can be edited later without
// touching this file.
export const SPOTIFY_KIND = "playlist";
export const SPOTIFY_ID = "";

// Artists the page already names. Kept as search links so they work even with no
// embed configured, and so nothing here has to be kept in sync with spotify ids.
export const MUSIC_LINKS = [
  { label: "dubioza kolektiv", query: "Dubioza Kolektiv" },
  { label: "young fathers", query: "Young Fathers" },
  { label: "gorillaz", query: "Gorillaz" },
  { label: "fontaines d.c.", query: "Fontaines D.C." },
];

const ALLOWED_KINDS = new Set(["playlist", "album", "track", "artist"]);

export function spotifyEmbedUrl(kind = SPOTIFY_KIND, id = SPOTIFY_ID) {
  const cleanKind = ALLOWED_KINDS.has(kind) ? kind : "playlist";
  const cleanId = String(id || "").trim();
  // spotify ids are base62; anything else is a paste error and would 404
  if (!/^[A-Za-z0-9]{10,40}$/.test(cleanId)) return "";
  return `https://open.spotify.com/embed/${cleanKind}/${cleanId}?utm_source=generator&theme=0`;
}

export function spotifySearchUrl(query) {
  const text = String(query || "").trim();
  if (!text) return "https://open.spotify.com/";
  return `https://open.spotify.com/search/${encodeURIComponent(text)}`;
}
