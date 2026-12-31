import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { once } from "node:events";
test("Local signup, permissions, prices, checkout, session and login", async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "orbit-"));
  const child = spawn(process.execPath, [resolve("backend/server.js")], {
    cwd,
    env: {
      ...process.env,
      PORT: "5187",
      NODE_ENV: "test",
      MONGO_URI: "",
      RENDER: "",
    },
  });
  t.after(async () => {
    child.kill();
    await once(child, "exit");
    rmSync(cwd, { recursive: true });
  });
  await once(child.stdout, "data");
  let cookie = "";
  async function call(path, body, status = 200) {
    const res = await fetch("http://127.0.0.1:5187/api/" + path, {
      method: body ? "POST" : "GET",
      body: JSON.stringify(body),
      headers: { cookie, "content-type": "application/json" },
    });
    assert.equal(res.status, status);
    cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    return res.json();
  }
  const login = { email: "demo@example.org", password: "test-only-1234" };
  await call("orders", undefined, 401);
  await call("auth/signup", login);
  await call("admin/orders", undefined, 403);
  const [p] = await call("products");
  const order = {
    phone: "03000000000",
    name: "Demo",
    address: "Example house 12",
    items: [{ id: p._id, qty: 2, price: 1 }],
  };
  await call("orders", order, 409);
  order.items[0].price = p.price;
  assert.equal((await call("orders", order)).total, 2 * p.price);
  await call("logout", {});
  await call("orders", undefined, 401);
  await call("auth/login", login);
  assert.equal((await call("orders")).length, 1);
});
