import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ShoppingBag,
  UserRound,
  ArrowDownRight,
  Search,
  X,
  Plus,
  Trash2,
  ArrowRight,
  Orbit,
} from "lucide-react";
import "./style.css";

const colors = [
  "#ffc965 #ff481c #312849 #803854",
  "#aecfdf #ffffdf #063d67 #008885",
  "#262336 #e89bcd #eb4938 #8a61ce",
  "#ffd9ac #fff68f #9a2823 #eb5827",
  "#132f51 #ffc555 #6299f9 #264ab7",
  "#fff3d5 #fa642f #244835 #7ea17c",
  "#181a29 #fef5ca #24588e #79c5c8",
  "#e6afcc #f4ff85 #352c70 #c64b7b",
];
function Print({ i }) {
  const [sky, sun, base, mid] = colors[i].split(" ");
  const x = [150, 92, 205, 110, 185, 90, 160, 200][i];
  return (
    <svg viewBox="0 0 300 390" aria-hidden="true">
      <rect width="300" height="390" fill={sky} />
      <circle cx={x} cy={138} r={i % 2 ? 62 : 98} fill={sun} />
      {Array.from({ length: 23 }, (_, j) => {
        const y = 165 + j * 12;
        return (
          <path
            key={j}
            fill={j < 5 ? mid : j < 10 ? base : j % 2 ? base : sky}
            d={
              i % 3 === 0
                ? "M0 " +
                  (y - 40) +
                  " Q100 " +
                  (y + 90) +
                  " 188 " +
                  y +
                  " T340 " +
                  y +
                  " V480 H0Z"
                : "M-10 " +
                  y +
                  " Q80 " +
                  (y - 110 + i * 7) +
                  " 160 " +
                  y +
                  " T320 " +
                  (y - 30) +
                  " V500 H-10Z"
            }
          />
        );
      })}
      <g fill={base}>
        {[0, 1, 2].map((j) => (
          <path
            key={j}
            transform={
              "translate(" + (190 + j * 21) + " " + (75 - (j % 2) * 15) + ")"
            }
            d="M-13 -4 Q-4 -5 0 1 Q4 -5 13 -4 Q4 -2 0 6Z"
          />
        ))}
      </g>
    </svg>
  );
}
async function api(path, body, method = body ? "POST" : "GET") {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
const money = (n) => "Rs. " + n.toLocaleString("en-US");
function App() {
  const [products, setProducts] = useState([]),
    [user, setUser] = useState(null),
    [panel, show] = useState(""),
    [error, warn] = useState(""),
    [busy, lock] = useState(false),
    [query, search] = useState(""),
    [orders, history] = useState([]),
    [item, select] = useState(null);
  const [bag, setBag] = useState(() =>
    JSON.parse(localStorage.getItem("orbit-bag") || "{}"),
  );
  const lines = products.filter((p) => bag[p._id]);
  const total = lines.reduce((s, p) => s + p.price * bag[p._id], 0);
  function change(id, d) {
    setBag({ ...bag, [id]: Math.max(0, Math.min(20, (bag[id] || 0) + d)) });
  }
  useEffect(() => {
    localStorage.setItem("orbit-bag", JSON.stringify(bag));
  }, [bag]);
  async function run(fn) {
    warn("");
    lock(true);
    try {
      await fn();
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  const refresh = async () => setProducts(await api("products"));
  useEffect(() => {
    run(async () => {
      await refresh();
      setUser(await api("me"));
    });
    const key = (e) => {
      if (e.key === "Escape") show("");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function open(title) {
    warn("");
    show(title);
  }
  function add(p) {
    change(p._id, 1);
    open("Your bag");
  }
  async function account(admin = false) {
    history(
      (await api(admin ? "admin/orders" : "orders")).sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    );
    open(admin ? "Manage orders" : "My account");
  }
  function form(fn) {
    return (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.currentTarget));
      run(() => fn(data));
    };
  }
  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <header>
        <strong>
          <Orbit size={31} />
          orbit
        </strong>
        <nav>
          <a href="#prints">Prints</a>
          <button onClick={() => open("Delivery")}>Delivery</button>
        </nav>
        <button
          aria-label="Account"
          onClick={() => (user ? run(() => account()) : open("Sign in"))}
        >
          <UserRound size={20} />
          <span>{user ? "Account" : "Sign in"}</span>
        </button>
        <button className="dark" onClick={() => open("Your bag")}>
          <ShoppingBag size={17} />
          Bag ({lines.reduce((s, p) => s + bag[p._id], 0)})
        </button>
      </header>
      <main>
        <section>
          <div>
            <small>ORBIT STUDIO　 /　 PRINT SERIES 01</small>
            <h1>
         Art for every everyday.
      
              <br />
              everyday<span>.</span>
            </h1>
            <a className="dark" href="#prints">
              Shop prints <ArrowDownRight size={19} />
            </a>
          </div>
          <aside>
            <div>
              <Print i={1} />
            </div>
            <div>
              <Print i={0} />
            </div>
          </aside>
        </section>
        <article id="prints">
          <h2>
            All prints <sup>{filtered.length}</sup>
          </h2>
          <label>
            <Search size={18} />
            <input
              placeholder="Search prints"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </article>
        <div className="grid">
          {filtered.map((p) => (
            <div key={p._id}>
              <button
                className="preview"
                aria-label={p.name}
                onClick={() => {
                  select(p);
                  open("Print details");
                }}
              >
                <Print i={p.art} />
              </button>
              <div className="row">
                <div>
                  <b>{p.name}</b>
                  <p>{money(p.price)}</p>
                </div>
                <button
                  aria-label={"Add " + p.name}
                  className="round"
                  onClick={() => add(p)}
                >
                  <Plus size={20} />
                </button>
              </div>
              {user?.admin && (
                <button
                  onClick={() => {
                    select(p);
                    open("Edit print");
                  }}
                >
                  Edit print
                </button>
              )}
            </div>
          ))}
        </div>
        {!filtered.length && <p>{busy ? "Loading…" : "No prints found."}</p>}
        <footer>Orbit Studio　 /　 Pakistan　 •　 Demo store</footer>
      </main>
      {panel && (
        <div
          className="shade"
          onClick={(e) => {
            if (e.target === e.currentTarget) open("");
          }}
        >
          <div className="drawer" role="dialog" aria-label={panel}>
            <div className="row">
              <h2>{panel}</h2>
              <button aria-label="Close" onClick={() => open("")}>
                <X />
              </button>
            </div>
            <fieldset disabled={busy}>
              {panel === "Delivery" && (
                <p>
                  Free delivery across Pakistan. Pay cash on delivery. All
                  prints are A3, unframed. This demo records orders for practice
                  only. Use sample details.
                </p>
              )}
              {panel === "Print details" && (
                <>
                  <Print i={item.art} />
                  <h2>{item.name}</h2>
                  <p>A3 · 29.7 × 42 cm · Unframed matte print</p>
                  <button className="dark" onClick={() => add(item)}>
                    Add to bag · {money(item.price)}
                  </button>
                </>
              )}
              {["Sign in", "Create account"].includes(panel) && (
                <form
                  onSubmit={form(async (data) => {
                    setUser(
                      await api(
                        "auth/" + (panel === "Sign in" ? "login" : "signup"),
                        data,
                      ),
                    );
                    open(lines.length ? "Your bag" : "");
                  })}
                >
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="Email"
                  />
                  <input
                    type="password"
                    name="password"
                    required
                    minLength="10"
                    maxLength="128"
                    placeholder="Password (10+ characters)"
                  />
                  <button className="dark">{panel}</button>
                  <button
                    type="button"
                    onClick={() =>
                      open(panel === "Sign in" ? "Create account" : "Sign in")
                    }
                  >
                    {panel === "Sign in" ? "Create account" : "Sign in"}
                  </button>
                </form>
              )}
              {panel === "Your bag" &&
                (!lines.length ? (
                  <button onClick={() => open("")}>
                    Your bag is empty. Browse prints <ArrowRight />
                  </button>
                ) : (
                  <>
                    {lines.map((p) => (
                      <div key={p._id} className="row line">
                        <Print i={p.art} />
                        <div>
                          <b>{p.name}</b>
                          <p>{money(p.price * bag[p._id])}</p>
                        </div>
                        <button onClick={() => change(p._id, -1)}>−</button>
                        {bag[p._id]}
                        <button
                          disabled={bag[p._id] >= 20}
                          onClick={() => change(p._id, 1)}
                        >
                          +
                        </button>
                      </div>
                    ))}
                    <h3>Total　{money(total)}</h3>
                    <button
                      className="dark"
                      onClick={() => open(user ? "Checkout" : "Sign in")}
                    >
                      {user ? "Checkout" : "Sign in to checkout"} <ArrowRight />
                    </button>
                  </>
                ))}
              {panel === "Checkout" && (
                <form
                  onSubmit={form(async (data) => {
                    await api("orders", {
                      ...data,
                      items: lines.map((p) => ({
                        id: p._id,
                        qty: bag[p._id],
                        price: p.price,
                      })),
                    });
                    setBag({});
                    open("Order placed");
                  })}
                >
                  <p>Demo checkout · Use sample details</p>
                  <input
                    name="name"
                    required
                    minLength="2"
                    placeholder="Full name"
                  />
                  <input
                    name="phone"
                    required
                    placeholder="Phone e.g. 03000000000"
                  />
                  <textarea
                    name="address"
                    required
                    minLength="10"
                    placeholder="Street address and city"
                  />
                  <p>Free delivery · Cash on delivery</p>
                  <button className="dark">Place order · {money(total)}</button>
                </form>
              )}
              {panel === "Order placed" && (
                <button onClick={() => run(() => account())}>
                  View my orders <ArrowRight />
                </button>
              )}
              {panel === "My account" && (
                <>
                  <p>{user.email}</p>
                  <button
                    onClick={() =>
                      run(async () => {
                        await api("logout", {});
                        setUser(null);
                        setBag({});
                        open("");
                      })
                    }
                  >
                    Sign out
                  </button>
                  {user.admin && (
                    <>
                      <button onClick={() => run(() => account(true))}>
                        Manage orders
                      </button>
                      <button
                        onClick={() => {
                          select(null);
                          open("New print");
                        }}
                      >
                        New print
                      </button>
                    </>
                  )}
                  <h3>My orders</h3>
                </>
              )}
              {["My account", "Manage orders"].includes(panel) &&
                (!orders.length ? (
                  <p>No orders yet.</p>
                ) : (
                  orders.map((o) => (
                    <div key={o._id} className="line">
                      <b>
                        {money(o.total)} · {o.status}
                      </b>
                      <p>
                        {o.date.slice(0, 10)} · #{o._id.slice(0, 8)}
                      </p>
                      {o.lines.map((l, i) => (
                        <p key={i}>
                          {l.qty} × {l.name}
                        </p>
                      ))}
                      {panel === "Manage orders" && (
                        <>
                          <p>
                            {o.name} · {o.phone} · {o.address}
                          </p>
                          <select
                            value={o.status}
                            onChange={(e) =>
                              run(async () => {
                                await api(
                                  "admin/orders/" + o._id,
                                  { status: e.target.value },
                                  "PATCH",
                                );
                                await account(true);
                              })
                            }
                          >
                            {[
                              "Placed",
                              "Shipped",
                              "Delivered",
                              "Cancelled",
                            ].map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        </>
                      )}
                    </div>
                  ))
                ))}
              {["Edit print", "New print"].includes(panel) && (
                <form
                  onSubmit={form(async (data) => {
                    await api("admin/products", {
                      ...data,
                      id: item?._id,
                      art: +data.art,
                      price: +data.price,
                    });
                    await refresh();
                    open("");
                  })}
                >
                  <input
                    name="name"
                    required
                    placeholder="Print title"
                    defaultValue={item?.name}
                  />
                  <input
                    type="number"
                    name="price"
                    min="1"
                    required
                    placeholder="Price in PKR"
                    defaultValue={item?.price}
                  />
                  <select name="art" defaultValue={item?.art || 0}>
                    {colors.map((_, i) => (
                      <option value={i} key={i}>
                        Design {i + 1}
                      </option>
                    ))}
                  </select>
                  <button className="dark">Save print</button>
                  {item && (
                    <button
                      type="button"
                      onClick={() =>
                        confirm("Remove this print?") &&
                        run(async () => {
                          await api("admin/products/" + item._id, {}, "DELETE");
                          await refresh();
                          open("");
                        })
                      }
                    >
                      <Trash2 /> Remove
                    </button>
                  )}
                </form>
              )}
            </fieldset>
          </div>
        </div>
      )}
      {error && (
        <button role="alert" onClick={() => warn("")}>
          {error} <X />
        </button>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
