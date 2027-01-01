// Forward every /api/* request to the same Express app.
let entry;
export default async function handler(req, res) {
  if (!process.env.MONGO_URI) {
    return res.status(503).json({error:"Database is not configured"});
  }
  try {
    entry ??= import("../backend/server.js");
    const {default: app} = await entry;
    return app(req, res);
  } catch {
    return res.status(503).json({error:"API startup failed. Check Atlas access and configuration."});
  }
}
