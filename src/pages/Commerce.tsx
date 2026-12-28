import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PageIntro, External } from "../components/UI";
import { products } from "../content/products";
import { api, checkoutUrl, money, useCatalog } from "../services/commerce";
import { validEmail } from "../services/adapters";
import { fulfillmentIssues } from "../../shared/fulfillment";

export function Shop() {
  const pin = products[0],
    { catalog, error: availabilityError } = useCatalog();
  const [quantity, setQuantity] = useState(1),
    [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const requestKey = useRef("");
  const product = catalog?.product,
    ready = Boolean(catalog?.checkoutReady && product && product.stock > 0);
  function changed() {
    requestKey.current = "";
    setError("");
  }
  async function order(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    if (!validEmail(email.trim())) {
      setError("Enter a valid email address for your receipt.");
      return;
    }
    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > (product?.stock || 0)
    ) {
      setError("Choose a quantity within the available stock.");
      return;
    }
    setBusy(true);
    setError("");
    requestKey.current ||= crypto.randomUUID();
    try {
      const data = await api<{ url: string }>("/api/checkout/pin", {
        method: "POST",
        body: JSON.stringify({
          quantity,
          email: email.trim(),
          idempotencyKey: requestKey.current,
        }),
      });
      window.location.assign(checkoutUrl(data.url));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "We could not open checkout.",
      );
      setBusy(false);
    }
  }
  return (
    <>
      <PageIntro eyebrow="The FedFam shop" title="FedFam merchandise.">
        <p>A little piece of your federal family, wherever life takes you.</p>
      </PageIntro>
      <section className="section">
        <div className="container">
          <article className="pin-store" id="pin">
            <figure className="product-photo">
              <img
                src={pin.image}
                width={pin.imageWidth}
                height={pin.imageHeight}
                alt={pin.imageAlt}
              />
            </figure>
            <div className="pin-details">
              <p className="eyebrow">{pin.detail}</p>
              <h2>{pin.name}</h2>
              <p>{pin.description}</p>
              <p className="product-price">
                {product ? money(product.price_cents) : "$12.00"}{" "}
                <span>USD</span>
              </p>
              <p>Free domestic and international shipping.</p>
              <p className="fine-print" role="status">
                {availabilityError ||
                  (product
                    ? product.stock > 0
                      ? product.stock + " available."
                      : "Currently out of stock."
                    : "Checking availability…")}
              </p>
              <form
                onSubmit={order}
                className="pin-order-form"
                aria-busy={busy}
              >
                <label htmlFor="pin-quantity">Quantity</label>
                <input
                  id="pin-quantity"
                  type="number"
                  min="1"
                  max={product?.stock || 1}
                  step="1"
                  required
                  value={quantity}
                  disabled={!ready || busy}
                  onChange={(event) => {
                    setQuantity(Number(event.target.value));
                    changed();
                  }}
                />
                <label htmlFor="pin-email">Email for your receipt</label>
                <input
                  id="pin-email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={email}
                  disabled={!ready || busy}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    changed();
                  }}
                />
                <p>
                  Order total:{" "}
                  <strong>
                    {money((product?.price_cents || 1200) * quantity)}
                  </strong>
                </p>
                <button
                  type="submit"
                  className="button primary full"
                  disabled={!ready || busy}
                >
                  {busy
                    ? "Opening checkout…"
                    : ready
                      ? "Order securely with Stripe"
                      : product?.stock === 0
                        ? "Out of stock"
                        : "Stripe checkout unavailable"}
                </button>
                {catalog && !catalog.checkoutReady && (
                  <p className="fine-print">
                    Ordering is temporarily unavailable. Please try again or{" "}
                    <Link to="/contact">contact FedFam</Link>.
                  </p>
                )}
                <p className="fine-print">
                  Secure checkout collects your name, phone number and delivery
                  address.
                </p>
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
              </form>
            </div>
          </article>
          <article className="teepublic-panel" id="tshirts">
            <div>
              <p className="eyebrow">Wear your connection</p>
              <h2>FedFam T-shirts.</h2>
              <p>Shop FedFam designs, sold and shipped by TeePublic.</p>
            </div>
            <External
              className="button secondary"
              href="https://www.teepublic.com/user/fedfam"
            >
              Shop T-shirts on TeePublic
            </External>
          </article>
        </div>
      </section>
    </>
  );
}
interface Confirmation {
  id: string;
  kind: string;
  status: string;
  quantity: number;
  amount: number;
  frequency: string;
  deliveryDetailsComplete?: boolean;
}
export function CheckoutReturn() {
  const [params] = useSearchParams(),
    session = params.get("session_id"),
    cancelled = params.get("cancelled") === "1";
  const [data, setData] = useState<Confirmation | null>(null),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setData(null);
    setError("");
    if (!session || cancelled) return;
    let active = true,
      timer: ReturnType<typeof setTimeout>,
      count = 0;
    setError("");
    async function check() {
      try {
        const result = await api<Confirmation>(
          "/api/orders/status?session_id=" + encodeURIComponent(session!),
        );
        if (!active) return;
        setData(result);
        if (result.status === "awaiting_payment" && count++ < 5)
          timer = setTimeout(check, 3000);
      } catch (cause) {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "We could not confirm this checkout.",
          );
      }
    }
    void check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [session, cancelled, attempt]);
  return (
    <>
      <PageIntro
        eyebrow="Your checkout"
        title={
          cancelled
            ? "Checkout paused."
            : data?.status === "paid"
              ? "Thank you for supporting FedFam."
              : "Your payment status."
        }
      >
        <p>
          {cancelled
            ? "You returned without completing this checkout."
            : "Thank you for choosing FedFam."}
        </p>
      </PageIntro>
      <section className="section">
        <div className="container prose checkout-status">
          {cancelled ? (
            <p>You can return to the shop whenever you're ready.</p>
          ) : (
            <>
              {error ? (
                <p role="alert" className="form-error">
                  {error}
                </p>
              ) : data ? (
                <>
                  <p role="status">
                    <strong>
                      {data.status === "paid"
                        ? "Payment confirmed."
                        : data.status === "awaiting_payment"
                          ? "Payment has not yet been confirmed."
                          : "Status: " + data.status.replaceAll("_", " ")}
                    </strong>
                  </p>
                  <p>
                    {data.kind === "pin"
                      ? data.quantity + " × FedFam Custom Lapel Pin"
                      : "FedFam donation"}{" "}
                    · {money(data.amount)}
                    {data.frequency !== "One time"
                      ? " " + data.frequency.toLowerCase()
                      : ""}
                  </p>
                  <p className="fine-print">Reference: {data.id}</p>
                  {data.status === "paid" && (
                    <p>
                      {data.kind === "pin"
                        ? data.deliveryDetailsComplete === false
                          ? "Your payment is confirmed. Contact FedFam with your order reference to complete your delivery details."
                          : "Your order is with the FedFam team."
                        : "Your gift has been recorded. Thank you for supporting the federal family."}
                    </p>
                  )}
                </>
              ) : (
                <p role="status">
                  {session
                    ? "Checking with Stripe…"
                    : "No checkout reference was supplied."}
                </p>
              )}
              {session && data?.status !== "paid" && (
                <button
                  className="button secondary"
                  onClick={() => setAttempt((value) => value + 1)}
                >
                  Refresh payment status
                </button>
              )}
            </>
          )}
          <div className="button-row">
            <Link to="/shop" className="button secondary">
              Back to the shop
            </Link>
            <Link to="/contact" className="text-link">
              Contact FedFam
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
interface AdminOrder {
  id: string;
  kind: "pin" | "donation";
  quantity: number;
  amount_cents: number;
  currency: string;
  frequency: string;
  status: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  shipping_json: string | null;
  created_at: number;
  fulfillment_status: string;
  tracking: string;
  notes: string;
  stripe_session_id: string | null;
}
interface AdminData {
  orders: AdminOrder[];
  stock: number;
  reserved: number;
  stripeAccount: string;
}
function ShippingAddress({ value }: { value: string | null }) {
  if (!value) return <span>No delivery address</span>;
  try {
    const address = JSON.parse(value) as Record<string, string | null>;
    return (
      <address>
        {[
          address.line1,
          address.line2,
          [address.city, address.state, address.postal_code]
            .filter(Boolean)
            .join(", "),
          address.country,
        ]
          .filter(Boolean)
          .map((line, i) => (
            <div key={i}>{line}</div>
          ))}
      </address>
    );
  } catch {
    return <span>Contact FedFam to review this address.</span>;
  }
}
function OrderRecord({
  order,
  onSave,
  onCancel,
}: {
  order: AdminOrder;
  onSave: (id: string, value: object) => Promise<void>;
  onCancel: (id: string) => Promise<void>;
}) {
  const [fulfillment, setFulfillment] = useState(order.fulfillment_status),
    [tracking, setTracking] = useState(order.tracking),
    [notes, setNotes] = useState(order.notes),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  async function cancel() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await onCancel(order.id);
      setMessage("Unpaid checkout cancelled.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not cancel.");
    } finally {
      setBusy(false);
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await onSave(order.id, {
        fulfillment_status: fulfillment,
        tracking,
        notes,
      });
      setMessage("Order updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }
  const missingDetails = order.kind === "pin" ? fulfillmentIssues(order) : [];
  return (
    <article className="admin-order panel">
      <div className="admin-order-header">
        <div>
          <h3>
            {order.kind === "pin"
              ? order.quantity + " × FedFam pin"
              : "FedFam donation"}
          </h3>
          <p>
            {new Date(order.created_at * 1000).toLocaleString()} ·{" "}
            {money(order.amount_cents)}
            {order.frequency !== "One time"
              ? " / " + order.frequency.toLowerCase()
              : ""}
          </p>
        </div>
        <span className="order-status">
          {order.status.replaceAll("_", " ")}
        </span>
      </div>
      <p className="fine-print">Reference: {order.id}</p>
      {order.status === "paid" && missingDetails.length > 0 && (
        <p className="form-error" role="status">
          Delivery details need attention: {missingDetails.join(", ")}. Confirm
          these with the customer before shipping.
        </p>
      )}
      <div className="admin-order-columns">
        <div>
          <h4>Customer & delivery</h4>
          <p>
            {order.customer_name || "Customer details pending payment"}
            <br />
            {order.customer_email && (
              <a href={"mailto:" + order.customer_email}>
                {order.customer_email}
              </a>
            )}
            <br />
            {order.customer_phone}
          </p>
          {order.kind === "pin" && (
            <ShippingAddress value={order.shipping_json} />
          )}
          {order.status === "awaiting_payment" && order.stripe_session_id && (
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={cancel}
            >
              Cancel unpaid checkout
            </button>
          )}
        </div>
        <form onSubmit={save} className="admin-edit">
          <label htmlFor={order.id + "-fulfillment"}>Fulfillment</label>
          <select
            id={order.id + "-fulfillment"}
            value={fulfillment}
            disabled={busy || order.kind !== "pin" || order.status !== "paid"}
            onChange={(event) => setFulfillment(event.target.value)}
          >
            <option value="unfulfilled">Unfulfilled</option>
            <option value="fulfilled" disabled={missingDetails.length > 0}>
              Fulfilled
            </option>
          </select>
          <label htmlFor={order.id + "-tracking"}>Tracking reference</label>
          <input
            id={order.id + "-tracking"}
            maxLength={200}
            value={tracking}
            disabled={busy}
            onChange={(event) => setTracking(event.target.value)}
          />
          <label htmlFor={order.id + "-notes"}>Internal notes</label>
          <textarea
            id={order.id + "-notes"}
            maxLength={1000}
            value={notes}
            disabled={busy}
            onChange={(event) => setNotes(event.target.value)}
          />
          <button className="button secondary" disabled={busy}>
            {busy ? "Saving…" : "Save order"}
          </button>
          {message && <p role="status">{message}</p>}
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
        </form>
      </div>
    </article>
  );
}
export function AdminOrders() {
  const [authenticated, setAuthenticated] = useState(false),
    [checking, setChecking] = useState(true),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [data, setData] = useState<AdminData | null>(null),
    [query, setQuery] = useState(""),
    [offset, setOffset] = useState(0),
    [stock, setStock] = useState(""),
    [reason, setReason] = useState(""),
    [message, setMessage] = useState("");
  const appliedQuery = useRef("");
  async function load(search = appliedQuery.current, start = offset) {
    try {
      const result = await api<AdminData>(
        "/api/admin/orders?q=" +
          encodeURIComponent(search) +
          "&offset=" +
          start,
      );
      setData(result);
      setStock(String(result.stock));
      setOffset(start);
      setError("");
    } catch (cause) {
      if ((cause as { status?: number }).status === 401) {
        setAuthenticated(false);
        setData(null);
      }
      throw cause;
    }
  }
  useEffect(() => {
    let active = true;
    api("/api/admin/session")
      .then(() => {
        if (active) setAuthenticated(true);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (authenticated)
      void load("", 0).catch((cause) => setError(cause.message));
  }, [authenticated]); // one initial load per login
  async function signIn(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      setPassword("");
      setAuthenticated(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    try {
      await api("/api/admin/logout", { method: "POST", body: "{}" });
      setAuthenticated(false);
      setData(null);
    } catch (cause) {
      setError((cause as Error).message);
    }
  }
  async function updateStock(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await api("/api/admin/inventory", {
        method: "PATCH",
        body: JSON.stringify({ stock: Number(stock), reason }),
      });
      setReason("");
      setMessage("Available stock updated.");
      await load();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveOrder(id: string, value: object) {
    await api("/api/admin/orders/" + encodeURIComponent(id), {
      method: "PATCH",
      body: JSON.stringify(value),
    });
  }
  return (
    <>
      <PageIntro eyebrow="FedFam administration" title="Orders & inventory.">
        <p>Private order records and fulfillment for the FedFam team.</p>
      </PageIntro>
      <section className="section">
        <div className="container">
          {checking ? (
            <p role="status">Checking your session…</p>
          ) : !authenticated ? (
            <form
              className="panel admin-login"
              onSubmit={signIn}
              aria-busy={busy}
            >
              <h2>Team sign-in</h2>
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                maxLength={256}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button className="button primary" disabled={busy}>
                {busy ? "Signing in…" : "Sign in"}
              </button>
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
            </form>
          ) : (
            <>
              <div className="admin-toolbar">
                <p>
                  Keep customer information private. Sign out when you finish.
                </p>
                <button className="button secondary" onClick={signOut}>
                  Sign out
                </button>
              </div>
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              {message && <p role="status">{message}</p>}
              <form onSubmit={updateStock} className="panel admin-stock">
                <div>
                  <h2>Pin inventory</h2>
                  <p>
                    {data?.reserved || 0} pins reserved in open checkouts. Set
                    the number available for new orders.
                  </p>
                </div>
                <div>
                  <label htmlFor="available-stock">Available stock</label>
                  <input
                    id="available-stock"
                    type="number"
                    required
                    min="0"
                    max="1000000"
                    value={stock}
                    onChange={(event) => setStock(event.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="stock-reason">Reason for adjustment</label>
                  <input
                    id="stock-reason"
                    required
                    maxLength={300}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </div>
                <button className="button secondary" disabled={busy}>
                  Update stock
                </button>
              </form>
              <form
                className="admin-search"
                onSubmit={(event) => {
                  event.preventDefault();
                  appliedQuery.current = query;
                  void load(query, 0).catch((cause) => setError(cause.message));
                }}
              >
                <label htmlFor="order-search">
                  Find an order by reference, customer name, or email
                </label>
                <div className="signup-row">
                  <input
                    id="order-search"
                    value={query}
                    maxLength={200}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  <button className="button primary">Search orders</button>
                </div>
              </form>
              {data?.stripeAccount && (
                <p>
                  <External
                    href={
                      "https://dashboard.stripe.com/" +
                      data.stripeAccount +
                      "/payments"
                    }
                  >
                    Manage payments and refunds in Stripe
                  </External>
                </p>
              )}
              <div className="admin-orders">
                {data?.orders.map((order) => (
                  <OrderRecord
                    key={order.id}
                    order={order}
                    onSave={saveOrder}
                    onCancel={async (id) => {
                      await api(
                        "/api/admin/orders/" +
                          encodeURIComponent(id) +
                          "/cancel",
                        { method: "POST", body: "{}" },
                      );
                      await load();
                    }}
                  />
                ))}
              </div>
              {data?.orders.length === 0 && <p>No orders found.</p>}
              <div className="button-row">
                <button
                  className="button secondary"
                  disabled={offset === 0}
                  onClick={() =>
                    void load(
                      appliedQuery.current,
                      Math.max(0, offset - 50),
                    ).catch((cause) => setError(cause.message))
                  }
                >
                  Previous orders
                </button>
                <button
                  className="button secondary"
                  disabled={!data || data.orders.length < 50}
                  onClick={() =>
                    void load(appliedQuery.current, offset + 50).catch(
                      (cause) => setError(cause.message),
                    )
                  }
                >
                  More orders
                </button>
                <button
                  className="text-link"
                  onClick={() =>
                    void load().catch((cause) => setError(cause.message))
                  }
                >
                  Refresh orders
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
