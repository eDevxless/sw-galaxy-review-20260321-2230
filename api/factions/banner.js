const { get } = require("@vercel/blob");

function validBlobPath(value) {
  const path = String(value || "");
  return /^factions\/[A-Za-z0-9._-]+$/.test(path);
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  const source = String(req.query?.source || "");
  if (!validBlobPath(source)) {
    res.status(400).json({ error: "Ungültige Bannerquelle." });
    return;
  }
  try {
    const blob = await get(source, { access: "private", useCache: true });
    if (!blob?.stream) {
      res.status(404).json({ error: "Banner nicht gefunden." });
      return;
    }
    res.setHeader("Content-Type", blob.contentType || "application/octet-stream");
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400");
    for await (const chunk of blob.stream) res.write(chunk);
    res.end();
  } catch (error) {
    console.error("[faction-banner] private blob read failed:", error?.message || error);
    res.status(500).json({ error: "Banner konnte nicht geladen werden." });
  }
};
