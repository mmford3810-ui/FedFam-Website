import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import {
  donations,
  newsletter,
  validAmount,
  validEmail,
  type DonationSelection,
} from "../services/adapters";
import { integrations, site } from "../config/site";
import { External } from "./UI";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const id = compact ? "footer" : "newsletter";
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    if (!validEmail(email.trim())) {
      setError("Enter a valid email address, such as name@example.com.");
      return;
    }
    if (!consent) {
      setError("Please agree to receive the newsletter.");
      return;
    }
    setBusy(true);
    try {
      const result = await newsletter.subscribe(email.trim(), consent);
      setMessage(result.message);
      setEmail("");
      setConsent(false);
      setError("");
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!site.newsletterEndpoint && site.newsletterSignupUrl)
    return (
      <div className="newsletter-form">
        <External href={site.newsletterSignupUrl} className="button primary">
          Subscribe to the newsletter
        </External>
        <p className="fine-print">
          Sign up through FedFam's Wix form, then confirm your email.{" "}
          <Link to="/privacy">Privacy notice</Link>
        </p>
      </div>
    );
  return (
    <form
      className={"newsletter-form" + (compact ? " compact" : "")}
      onSubmit={submit}
      noValidate
      aria-busy={busy}
    >
      <p className="form-note">
        {integrations.newsletter ? (
          "Community updates, straight to your inbox."
        ) : (
          <>
            Newsletter signup is temporarily unavailable.{" "}
            <Link to="/contact">Contact FedFam</Link> for help.
          </>
        )}
      </p>
      <label htmlFor={id + "-email"}>Email address</label>
      <div className="signup-row">
        <input
          id={id + "-email"}
          type="email"
          autoComplete="email"
          value={email}
          disabled={!site.newsletterEndpoint || busy}
          placeholder="you@example.com"
          onChange={(event) => {
            setEmail(event.target.value);
            setError("");
            setMessage("");
          }}
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
        />
        <button
          className="button primary"
          disabled={!site.newsletterEndpoint || busy}
          type="submit"
        >
          {busy ? "Subscribing…" : "Subscribe"}
        </button>
      </div>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={consent}
          disabled={!site.newsletterEndpoint || busy}
          onChange={(event) => setConsent(event.target.checked)}
        />
        <span>
          I agree to receive the FedFam newsletter and can unsubscribe at any
          time. <Link to="/privacy">Privacy notice</Link>
        </span>
      </label>
      {error && (
        <p className="form-error" id={id + "-error"} role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="form-success" role="status">
          <CheckCircle2 size={20} aria-hidden="true" />
          {message}
        </p>
      )}
    </form>
  );
}

export function DonationForm() {
  const [frequency, setFrequency] =
    useState<DonationSelection["frequency"]>("One time");
  const [amount, setAmount] = useState("50");
  const [custom, setCustom] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const chosen = amount === "Other" ? custom : amount;
  function reset() {
    setError("");
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !integrations.donations) return;
    if (!validAmount(chosen)) {
      setError(
        "Enter an amount from $0.01 to $1,000,000 with no more than two decimal places.",
      );
      return;
    }
    setBusy(true);
    try {
      const checkout = await donations.startCheckout({
        amount: Number(chosen),
        frequency,
      });
      window.location.assign(checkout.url);
    } catch (error) {
      setError((error as Error).message);
      setBusy(false);
    }
  }
  if (site.donationUrl)
    return (
      <div className="donation-form panel">
        <div className="form-title">
          <h2>Your support for FedFam</h2>
        </div>
        <p>
          Choose your amount and donation frequency on FedFam's existing Wix
          donation page.
        </p>
        <External href={site.donationUrl} className="button primary full">
          Continue to FedFam donations
        </External>
        <p className="fine-print">
          Donation details and checkout are handled through FedFam's existing
          Wix service.
        </p>
      </div>
    );
  return (
    <form
      className="donation-form panel"
      onSubmit={submit}
      noValidate
      aria-busy={busy}
    >
      <div className="form-title">
        <h2>Your support for FedFam</h2>
      </div>
      <p className="form-note">
        {integrations.donations ? (
          "Choose your gift, then continue to secure checkout."
        ) : (
          <>
            Online donations are currently unavailable.{" "}
            <Link to="/contact">Contact FedFam</Link> with any questions.
          </>
        )}
      </p>
      <fieldset disabled={!integrations.donations || busy}>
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
                  reset();
                }}
              />
              {value}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset disabled={!integrations.donations || busy}>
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
                  reset();
                }}
              />
              {value === "Other" ? value : "$" + Number(value).toLocaleString()}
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
            value={custom}
            disabled={!integrations.donations || busy}
            onChange={(event) => {
              setCustom(event.target.value);
              reset();
            }}
            aria-invalid={!!error}
            aria-describedby={error ? "donation-error" : undefined}
            placeholder="Enter an amount"
          />
        </div>
      )}
      <div className="donation-summary" aria-live="polite">
        <span>Your donation</span>
        <strong>
          {validAmount(chosen)
            ? "$" +
              Number(chosen).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            : "Choose an amount"}{" "}
          <small>{frequency.toLowerCase()}</small>
        </strong>
      </div>
      <button
        type="submit"
        className="button primary full"
        disabled={!integrations.donations || busy}
      >
        {busy
          ? "Opening checkout…"
          : integrations.donations
            ? "Continue to secure checkout"
            : "Online donations unavailable"}
      </button>
      <p className="fine-print lock-note">
        {integrations.donations
          ? "Payment details are entered securely on Stripe."
          : "We appreciate your support for the federal family."}
      </p>
      {error && (
        <p role="alert" className="form-error" id="donation-error">
          {error}
        </p>
      )}
    </form>
  );
}
