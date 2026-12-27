import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, checkoutUrl, money, useCatalog } from "../services/commerce";
import { validEmail } from "../services/adapters";
export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  if (compact)
    return (
      <div className="newsletter-form">
        <Link to="/newsletter-sign-up" className="button primary">
          Subscribe to the newsletter
        </Link>
        <p className="fine-print">
          Community updates from FedFam. Confirm your email after signing up.{" "}
          <Link to="/privacy">Privacy notice</Link>
        </p>
      </div>
    );
  return <EmbeddedNewsletterForm />;
}
function EmbeddedNewsletterForm() {
  const { catalog, error } = useCatalog();
  return (
    <div className="newsletter-form">
      {catalog?.newsletterReady ? (
        <iframe
          className="newsletter-embed"
          title="FedFam newsletter signup"
          src="/api/newsletter-form"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-forms allow-scripts allow-same-origin allow-popups"
        />
      ) : (
        <p role="status">
          {error ||
            (catalog
              ? "Newsletter signup is temporarily unavailable. Please contact FedFam."
              : "Loading the FedFam signup form…")}
        </p>
      )}
      <p className="fine-print">
        Your signup is handled by Wix for FedFam. Confirm your email to finish
        subscribing. <Link to="/privacy">Privacy notice</Link>
      </p>
    </div>
  );
}
export function DonationForm() {
  const { catalog, error: availabilityError } = useCatalog();
  const [frequency, setFrequency] = useState<"One time" | "Monthly" | "Yearly">(
    "One time",
  );
  const [amount, setAmount] = useState("50"),
    [custom, setCustom] = useState(""),
    [email, setEmail] = useState("");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const requestKey = useRef("");
  const chosen = amount === "Other" ? custom : amount;
  const ready = Boolean(catalog?.checkoutReady);
  function changed() {
    setError("");
    requestKey.current = "";
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !ready) return;
    if (
      !/^\d+(?:\.\d{1,2})?$/.test(chosen) ||
      Number(chosen) < 5 ||
      Number(chosen) > 1000
    ) {
      setError(
        "Choose an amount from $5 to $1,000, with no more than two decimal places.",
      );
      return;
    }
    if (!validEmail(email.trim())) {
      setError("Enter a valid email address for your receipt.");
      return;
    }
    setBusy(true);
    setError("");
    requestKey.current ||= crypto.randomUUID();
    try {
      const result = await api<{ url: string }>("/api/donations", {
        method: "POST",
        body: JSON.stringify({
          amount: chosen,
          frequency,
          email: email.trim(),
          idempotencyKey: requestKey.current,
        }),
      });
      window.location.assign(checkoutUrl(result.url));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "We could not open checkout.",
      );
      setBusy(false);
    }
  }
  return (
    <form className="donation-form panel" onSubmit={submit} aria-busy={busy}>
      <div className="form-title">
        <h2>Your support for FedFam</h2>
      </div>
      <p className="form-note" role="status">
        {ready
          ? "Choose your gift, then continue to secure checkout."
          : availabilityError ||
            (catalog
              ? "Stripe donations are being connected. You can give through Venmo or Zelle below."
              : "Checking donation availability…")}
      </p>
      <fieldset disabled={!ready || busy}>
        <legend>Donation frequency</legend>
        <div className="choice-grid frequency">
          {(["One time", "Monthly", "Yearly"] as const).map((value) => (
            <label
              key={value}
              className={frequency === value ? "selected" : ""}
            >
              <input
                type="radio"
                name="frequency"
                value={value}
                checked={frequency === value}
                onChange={() => {
                  setFrequency(value);
                  changed();
                }}
              />
              {value}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset disabled={!ready || busy}>
        <legend>Choose an amount</legend>
        <div className="choice-grid amounts">
          {["50", "100", "200", "1000", "Other"].map((value) => (
            <label key={value} className={amount === value ? "selected" : ""}>
              <input
                type="radio"
                name="amount"
                value={value}
                checked={amount === value}
                onChange={() => {
                  setAmount(value);
                  changed();
                }}
              />
              {value === "Other"
                ? "Other"
                : "$" + Number(value).toLocaleString()}
            </label>
          ))}
        </div>
      </fieldset>
      {amount === "Other" && (
        <div>
          <label htmlFor="custom-amount">Custom amount (USD)</label>
          <input
            id="custom-amount"
            inputMode="decimal"
            required
            value={custom}
            disabled={!ready || busy}
            onChange={(event) => {
              setCustom(event.target.value);
              changed();
            }}
            placeholder="From $5 to $1,000"
          />
        </div>
      )}
      <label htmlFor="donation-email">Email for your receipt</label>
      <input
        id="donation-email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        value={email}
        disabled={!ready || busy}
        onChange={(event) => {
          setEmail(event.target.value);
          changed();
        }}
      />
      <div className="donation-summary">
        <span>Your donation</span>
        <strong>
          {Number(chosen) > 0
            ? money(Math.round(Number(chosen) * 100))
            : "Choose an amount"}{" "}
          <small>{frequency.toLowerCase()}</small>
        </strong>
      </div>
      <button
        type="submit"
        className="button primary full"
        disabled={!ready || busy}
      >
        {busy
          ? "Opening checkout…"
          : ready
            ? "Continue to secure checkout"
            : "Stripe checkout unavailable"}
      </button>
      <p className="fine-print">
        Payment details are entered securely on Stripe. Recurring gifts continue
        until cancelled; contact FedFam to manage your gift.
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </form>
  );
}
