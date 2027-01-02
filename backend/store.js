import { MongoClient } from "mongodb";
import fs from "node:fs";

// Keep MongoDB credentials and proxy credentials separate.
function proxyOptions() {
  const raw = process.env.FIXIE_SOCKS_HOST?.trim();
  if (!raw && !process.env.VERCEL && !process.env.VERCEL_ENV) return {};
  try {
    if (!raw) throw Error();
    const url = new URL(raw.includes("://") ? raw : "socks5://" + raw);
    if (!["socks5:", "socks5h:", "socks:"].includes(url.protocol)
        || !url.hostname || !Number(url.port) || !url.username || !url.password)
      throw Error();
    return {
      proxyHost: url.hostname,
      proxyPort: Number(url.port),
      proxyUsername: decodeURIComponent(url.username),
      proxyPassword: decodeURIComponent(url.password),
    };
  } catch {
    console.error("Orbit: FIXIE_CONFIG");
    throw Error("Check FIXIE_SOCKS_HOST");
  }
}

const prints = [
  "Solar Drift",
  "High Tide",
  "After Hours",
  "Red Dunes",
  "Blue Hour",
  "First Light",
  "Night Swim",
  "Mirage",
];
const seed = prints.map((name, i) => ({
  _id: "art" + i,
  name,
  art: i,
  price: 1400 + 200 * (i % 4),
  active: true,
}));
export async function openStore() {
  if (process.env.MONGO_URI) {
    const client = new MongoClient(process.env.MONGO_URI.trim(), {
      ...proxyOptions(),
      serverSelectionTimeoutMS: 15000,
      maxPoolSize: 3,
      minPoolSize: 0,
    });
    try {
    await client.connect();
    const db = client.db("orbit");
    await db.collection("users").createIndex({ email: 1 }, { unique: true });
    await db
      .collection("sessions")
      .createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
    for (const product of seed)
      await db
        .collection("products")
        .updateOne(
          { _id: product._id },
          { $setOnInsert: product },
          { upsert: true },
        );
    return {
      list: (table, q = {}) => db.collection(table).find(q).toArray(),
      one: (table, q) => db.collection(table).findOne(q),
      add: async (table, row) => {
        await db.collection(table).insertOne(row);
        return row;
      },
      edit: (table, _id, fields) =>
        db
          .collection(table)
          .findOneAndUpdate(
            { _id },
            { $set: fields },
            { returnDocument: "after" },
          ),
      remove: (table, _id) => db.collection(table).deleteOne({ _id }),
    };
    } catch(error) {
      await client.close().catch(() => {});
      throw error;
    }
  }
  if (process.env.NODE_ENV === "production" || process.env.RENDER)
    throw Error("Set MONGO_URI before deploying");
  const file = "local.json";
  const data = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file))
    : { users: [], products: seed, sessions: [], orders: [] };
  function save() {
    fs.writeFileSync(file + ".tmp", JSON.stringify(data), { mode: 0o600 });
    fs.renameSync(file + ".tmp", file);
  }
  const list = (table, q = {}) =>
    data[table].filter((r) => Object.entries(q).every(([k, v]) => r[k] === v));
  return {
    list,
    one: (t, q) => list(t, q)[0],
    add(t, row) {
      if (t === "users" && list(t, { email: row.email }).length)
        throw Object.assign(Error(), { code: 11000 });
      data[t].push(row);
      save();
      return row;
    },
    edit(t, _id, fields) {
      const row = list(t, { _id })[0];
      if (row) {
        Object.assign(row, fields);
        save();
      }
      return row;
    },
    remove(t, _id) {
      data[t] = data[t].filter((r) => r._id !== _id);
      save();
    },
  };
}
