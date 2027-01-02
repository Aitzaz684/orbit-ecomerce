import express from "express";
import { rateLimit } from "express-rate-limit";
import {
  randomUUID,
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { openStore } from "./store.js";
const hosted = Boolean(process.env.VERCEL);
if (hosted && !process.env.MONGO_URI) throw Error("Set MONGO_URI in Vercel");
export async function createApp() {
const db = await openStore();
const app = express();
const live = hosted || process.env.NODE_ENV === "production" || !!process.env.RENDER;
if (hosted || process.env.RENDER) app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));
const hash = (token) => createHash("sha256").update(token).digest("hex");
const derive = promisify(scrypt);
const clean = (v) => (typeof v === "string" ? v.trim() : "");
function check(ok, message = "Invalid details", status = 400) {
  if (!ok) throw Object.assign(Error(message), { status });
}
app.use("/api", async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET")
    check(req.is("application/json"), "JSON required", 415);
  req.body ??= {};
  req.sid = hash(
    req.headers.cookie?.match(/(?:^|; *)orbit=([a-f0-9]{64})(?:;|$)/)?.[1] ||
      "",
  );
  const session = await db.one("sessions", { _id: req.sid });
  if (session && new Date(session.expires) > new Date()) {
    const user = await db.one("users", { _id: session.user });
    if (user) req.user = { email: user.email, admin: user.admin };
  }
  next();
});
app.get("/api/me", (req, res) => res.json(req.user || null));
app.get("/api/products", async (req, res) =>
  res.json(await db.list("products", { active: true })),
);
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 600000,
    limit: 30,
    message: { error: "Try again in 10 minutes" },
  }),
);
app.post("/api/auth/:mode", async (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  const password = req.body.password;
  check(
    /^\S+@\S+\.\S+$/.test(email) && email.length <= 150,
    "Enter a valid email",
  );
  check(
    typeof password === "string" &&
      password.length >= 10 &&
      password.length <= 128,
    "Use 10–128 characters",
  );
  let user = await db.one("users", { email });
  if (req.params.mode === "signup") {
    check(!user, "Email already registered", 409);
    const salt = randomBytes(16).toString("hex");
    const digest = (await derive(password, salt, 64)).toString("hex");
    user = await db.add("users", {
      _id: randomUUID(),
      email,
      salt,
      digest,
      admin: false,
    });
  } else {
    check(
      user &&
        timingSafeEqual(
          await derive(password, user.salt, 64),
          Buffer.from(user.digest, "hex"),
        ),
      "Email or password incorrect",
      401,
    );
  }
  const token = randomBytes(32).toString("hex"),
    maxAge = 86400000;
  await db.remove("sessions", req.sid);
  await db.add("sessions", {
    _id: hash(token),
    user: user._id,
    expires: new Date(Date.now() + maxAge),
  });
  res
    .cookie("orbit", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: live,
      maxAge,
    })
    .json({ email, admin: user.admin });
});
app.post("/api/logout", async (req, res) => {
  await db.remove("sessions", req.sid);
  res.clearCookie("orbit").json(true);
});
app.use("/api", (req, res, next) => {
  check(req.user, "Please sign in", 401);
  next();
});
app.get("/api/orders", async (req, res) =>
  res.json(await db.list("orders", { email: req.user.email })),
);
app.post("/api/orders", async (req, res) => {
  const { items } = req.body,
    address = clean(req.body.address),
    phone = clean(req.body.phone),
    name = clean(req.body.name);
  check(
    name.length >= 2 &&
      name.length <= 80 &&
      address.length >= 10 &&
      address.length <= 300 &&
      /^[+]?[0-9]{10,15}$/.test(phone),
    "Check name, full address and phone",
  );
  check(
    Array.isArray(items) && items.length && items.length <= 40,
    "Check your bag",
  );
  const products = await db.list("products", { active: true });
  let total = 0;
  const lines = items.map((line) => {
    const p = products.find((p) => p._id === line?.id);
    check(
      p && Number.isInteger(line.qty) && line.qty >= 1 && line.qty <= 20,
      "Refresh your bag",
    );
    check(
      line.price === p.price,
      "Price changed. Refresh before ordering.",
      409,
    );
    total += p.price * line.qty;
    return { name: p.name, price: p.price, qty: line.qty };
  });
  res.json(
    await db.add("orders", {
      _id: randomUUID(),
      email: req.user.email,
      name,
      address,
      phone,
      lines,
      total,
      status: "Placed",
      date: new Date().toISOString(),
    }),
  );
});
app.use("/api/admin", (req, res, next) => {
  check(req.user.admin, "Admin only", 403);
  next();
});
app.get("/api/admin/orders", async (req, res) =>
  res.json(await db.list("orders")),
);
app.patch("/api/admin/orders/:id", async (req, res) => {
  const { status } = req.body;
  check(["Placed", "Shipped", "Delivered", "Cancelled"].includes(status));
  res.json(await db.edit("orders", req.params.id, { status }));
});
app.post("/api/admin/products", async (req, res) => {
  const { price, art, id } = req.body,
    name = clean(req.body.name);
  check(
    name &&
      name.length <= 50 &&
      Number.isInteger(price) &&
      price > 0 &&
      price <= 100000 &&
      Number.isInteger(art) &&
      art >= 0 &&
      art <= 7,
  );
  const fields = { name, price, art, active: true };
  res.json(
    id
      ? await db.edit("products", clean(id), fields)
      : await db.add("products", { _id: randomUUID(), ...fields }),
  );
});
app.delete("/api/admin/products/:id", async (req, res) =>
  res.json(await db.edit("products", req.params.id, { active: false })),
);
app.use("/api", (req, res) => res.status(404).json({ error: "Unknown route" }));
if (!hosted) app.use(express.static("frontend/dist"));
app.use((err, req, res, next) => {
  if (err.code === 11000)
    return res.status(409).json({ error: "Already exists" });
  res
    .status(err.status || 500)
    .json({ error: err.status ? err.message : "Server error" });
});
return app;
}
if (!hosted) createApp().then(app => app.listen(process.env.PORT || 5000, (process.env.NODE_ENV === "production" || process.env.RENDER) ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("Orbit running on port", process.env.PORT || 5000),
)).catch(() => {console.error("Orbit startup failed. Check database settings."); process.exitCode = 1;});
