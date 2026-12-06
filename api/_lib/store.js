const { get, list, put } = require("@vercel/blob");

const STORE_PREFIX = "map-store/";

function blobPrefix(key) {
  return `${STORE_PREFIX}${encodeURIComponent(String(key))}-`;
}

function blobPath(key) {
  return `${STORE_PREFIX}${encodeURIComponent(String(key))}.json`;
}

async function latestBlob(key) {
  const result = await list({ prefix: blobPrefix(key), limit: 1000 });
  return (result.blobs || [])
    .sort((left, right) => new Date(right.uploadedAt) - new Date(left.uploadedAt))[0] || null;
}

async function getJson(key) {
  let result = null;
  try {
    result = await get(blobPath(key), { access: "private", useCache: false });
  } catch (_error) {
    // A stable document does not exist until the first save after migration.
  }
  if (!result || !result.stream) {
    // Read data written by older deployments once, then future saves migrate it.
    const blob = await latestBlob(key);
    if (!blob) return null;
    result = await get(blob.pathname, { access: "private", useCache: false });
  }
  if (!result || !result.stream) return null;
  const chunks = [];
  for await (const chunk of result.stream) chunks.push(Buffer.from(chunk));
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function setJson(key, value) {
  await put(blobPath(key), JSON.stringify(value), {
    access: "private",
    contentType: "application/json; charset=utf-8",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

module.exports = { getJson, setJson };
