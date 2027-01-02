// Only report known categories. Driver errors may contain credentials.
function category(error) {
  const code = error?.code;
  if (code === 18 || code === 8000 || /authentication failed|bad auth/i.test(error?.message || "")) return "DB_AUTH";
  if (code === 13) return "DB_PERMISSIONS";
  if (["ENOTFOUND","EAI_AGAIN","ENODATA"].includes(code)) return "DB_DNS";
  if (error?.name === "MongoParseError" || error?.name === "URIError") return "DB_URI";
  if (error?.name === "MongoServerSelectionError" || error?.name === "MongoNetworkError") return "DB_NETWORK";
  if (code === "ERR_MODULE_NOT_FOUND") return "MODULE_MISSING";
  return "STARTUP_OTHER";
}

let ready;
let retryAt = 0;
async function start() {
  const { createApp } = await import("../backend/server.js");
  return createApp();
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.MONGO_URI?.trim()) {
    console.error("Orbit: DB_URI_MISSING");
    return res.status(503).json({error:"Database is not configured"});
  }
  if (Date.now() < retryAt) return res.status(503).json({error:"Try again in 5 seconds"});
  // Concurrent requests share a single connection attempt.
  ready ??= start().catch(error => {
    console.error("Orbit: " + category(error));
    retryAt = Date.now() + 5000;
    ready = undefined;
    return null;
  });
  const app = await ready;
  if (!app) return res.status(503).json({error:"Service temporarily unavailable"});
  return app(req, res);
}
