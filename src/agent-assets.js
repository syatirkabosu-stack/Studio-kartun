const STOP_WORDS = new Set(["dan","yang","di","ke","dari","untuk","dengan","pada","saat","ini","itu","ada","the","a","an","of","to","in","on"]);
const PROFILES = {
  penulis: { kind: /tokoh|karakter|character|latar|background|tempat|lokasi|properti|benda|props|object|environment/i, text: /tokoh|karakter|character|latar|background|tempat|lokasi|properti|benda|props|object|environment/i },
  sutradara: { kind: /tokoh|karakter|character|gerak|motion|animasi|animation|ekspresi|expression|latar|background|properti|benda|props/i, text: /tokoh|karakter|character|gerak|motion|animasi|animation|ekspresi|expression|latar|background|properti|benda|props/i },
  kameramen: { kind: /latar|background|tempat|lokasi|environment|scene|kamera|camera|lighting|cahaya|tokoh|karakter/i, text: /latar|background|tempat|lokasi|environment|scene|kamera|camera|lighting|cahaya/i },
  suara: { kind: /suara|audio|sound|musik|music|efek|sfx|voice|vokal|ambience|fx/i, text: /suara|audio|sound|musik|music|efek suara|sfx|voice|vokal|ambience|foley/i },
  pemeriksa: { kind: /tokoh|karakter|character|gerak|motion|animasi|ekspresi|latar|background|benda|properti|suara|audio|sound|musik|music|efek|sfx/i, text: /tokoh|karakter|character|gerak|motion|animasi|ekspresi|latar|background|benda|properti|suara|audio|sound|musik|music|efek|sfx/i }
};
function normalize(value) { return String(value ?? "").toLocaleLowerCase("id").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim(); }
function words(value) { return normalize(value).split(/\s+/).filter(w => w.length >= 3 && !STOP_WORDS.has(w)); }
function isAudioAsset(asset) {
  const text = normalize([asset.kind, asset.name, asset.description, asset.file].join(" "));
  return /(^|\s)(suara|audio|sound|musik|music|efek|sfx|voice|vokal|ambience|foley|fx)(\s|$)/i.test(text);
}
export function selectAgentAssets(assets, options = {}) {
  const agent = String(options.agent || "pemeriksa").toLowerCase();
  const limit = Math.min(60, Math.max(0, Math.floor(Number(options.limit ?? 60) || 0)));
  const profile = PROFILES[agent] || PROFILES.pemeriksa;
  const ideaWords = [...new Set(words(options.idea || ""))];
  const previousText = " " + normalize(JSON.stringify(options.previous || [])) + " ";
  const seen = new Set();
  const uniqueAssets = [];
  for (const asset of (Array.isArray(assets) ? assets : [])) {
    const kind = normalize(asset.kind ?? asset.jenis ?? "");
    const name = normalize(asset.name ?? asset.nama ?? "");
    const file = normalize(asset.file ?? "");
    if (!kind || !name || !file || kind.startsWith("#") || name === "nama") continue;
    const key = name + "|" + file;
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueAssets.push(asset);
  }
  const ranked = uniqueAssets.map((asset, index) => {
    const kind = normalize(asset.kind ?? asset.jenis ?? "");
    const name = normalize(asset.name ?? asset.nama ?? "");
    const full = normalize([asset.kind, asset.name, asset.description, asset.file].join(" "));
    let score = 0;
    if (profile.kind.test(kind)) score += 24;
    if (profile.text.test(full)) score += 10;
    for (const word of ideaWords) if (full.includes(word)) score += 3;
    if (name && previousText.includes(" " + name + " ")) score += 40;
    return { asset, index, score };
  });
  const eligible = agent === "suara" ? ranked.filter(item => isAudioAsset(item.asset)) : ranked;
  return eligible.sort((a, b) => b.score - a.score || a.index - b.index).slice(0, limit).map(item => item.asset);
}
