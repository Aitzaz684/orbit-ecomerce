import { openStore } from "./store.js";
const email = process.argv[2]?.trim().toLowerCase();
if (!email || process.env.MONGO_URI || process.env.NODE_ENV === "production")
  throw Error("Local file mode only. Use npm run admin -- YOUR_EMAIL");
const db = await openStore();
const user = await db.one("users", { email });
if (!user) throw Error("Create a local account first");
await db.edit("users", user._id, { admin: true });
console.log("Local admin enabled. Restart the server.");
