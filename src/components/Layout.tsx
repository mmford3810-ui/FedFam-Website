import { useEffect, useRef, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Search, Menu, X, ChevronDown } from "lucide-react";
import { site } from "../config/site";
import { NewsletterForm } from "./Forms";
import { External } from "./UI";
const resourceLinks = [
  ["All resources", "/resources"],
  ["Shutdown assistance", "/unemployment"],
  ["Shutdown information", "/shutdownresources"],
  ["Financial resources", "/resources?category=Financial+Assistance"],
  ["Federal employment", "/resources?category=Federal+Employment"],
  ["Benefits", "/resources?category=Federal+Benefits"],
  ["Health & wellness", "/resources?category=Health+and+Wellness"],
];
const communityLinks = [
  ["Community overview", "/community"],
  ["National Facebook community", site.social.facebook],
  ["State & regional groups", "/stategroups"],
  ["Ways to connect", "/community#ways-to-connect"],
];
export function Wordmark() {
  return (
    <span className="wordmark">
      <img
        src="/assets/brand/fedfam-official.png"
        alt="FedFam"
        width="1500"
        height="1209"
      />
      <span className="wordmark-caption">
        A Family <br />
        Rooted In Service.
      </span>
    </span>
  );
}
function Dropdown({ name, links }: { name: string; links: string[][] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details
      className="nav-dropdown"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          ref.current?.removeAttribute("open");
          ref.current?.querySelector("summary")?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node))
          ref.current?.removeAttribute("open");
      }}
    >
      <summary>
        {name}
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <div className="dropdown-links">
        {links.map(([label, url]) =>
          url.startsWith("http") ? (
            <External key={label} href={url}>
              {label}
            </External>
          ) : (
            <Link
              key={label}
              to={url}
              onClick={() => ref.current?.removeAttribute("open")}
            >
              {label}
            </Link>
          ),
        )}
      </div>
    </details>
  );
}
export function Header() {
  const dialog = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  useEffect(() => {
    dialog.current?.close();
  }, [location]);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="utility">
        <div className="container">
          <span>A family rooted in service.</span>
          <div>
            <Link to="/contact">Get in touch</Link>
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" aria-label="FedFam home. A Family Rooted In Service.">
            <Wordmark />
          </Link>
          <nav aria-label="Main navigation" className="desktop-nav">
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/about">About Us</NavLink>
            <Dropdown name="Resources" links={resourceLinks} />
            <Dropdown name="Community" links={communityLinks} />
            <NavLink to="/news">News & Media</NavLink>
            <NavLink to="/shop">Shop</NavLink>
          </nav>
          <div className="header-actions">
            <Link
              className="icon-button search-button"
              to="/search"
              aria-label="Search FedFam"
            >
              <Search size={21} />
            </Link>
            <Link className="button primary donate-button" to="/donate">
              Donate
            </Link>
            <button
              className="icon-button mobile-toggle"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              onClick={() => dialog.current?.showModal()}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <dialog
        className="mobile-dialog"
        ref={dialog}
        aria-labelledby="menu-title"
      >
        <div className="mobile-dialog-head">
          <h2 id="menu-title">Explore FedFam</h2>
          <button
            className="icon-button"
            aria-label="Close navigation menu"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <nav aria-label="Mobile navigation">
          {[
            ["Home", "/"],
            ["About Us", "/about"],
            ["News & Media", "/news"],
            ["Shop", "/shop"],
            ["Donate", "/donate"],
            ["Search FedFam", "/search"],
          ].map(([n, u]) => (
            <Link key={u} to={u}>
              {n}
            </Link>
          ))}
          <h3>Resources</h3>
          {resourceLinks.map(([n, u]) => (
            <Link key={u} to={u}>
              {n}
            </Link>
          ))}
          <h3>Community</h3>
          {communityLinks.map(([n, u]) =>
            u.startsWith("http") ? (
              <External key={u} href={u}>
                {n}
              </External>
            ) : (
              <Link key={u} to={u}>
                {n}
              </Link>
            ),
          )}
        </nav>
      </dialog>
      {site.announcement.enabled && (
        <div className="announcement">
          <div className="container">
            <span className="announcement-label">Here to help</span>
            <Link to={site.announcement.href}>{site.announcement.text}</Link>
          </div>
        </div>
      )}
    </>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <Link to="/" aria-label="FedFam home. A Family Rooted In Service.">
              <Wordmark />
            </Link>
            <h2>
              Your federal family.
              <br />
              Wherever life takes you.
            </h2>
            <p>
              Community, connection, and resources for federal employees,
              contractors, and their families.
            </p>
            <div className="social-links">
              <External href={site.social.facebook}>Facebook</External>
              <External href={site.social.instagram}>Instagram</External>
              <Link to="/podcast" aria-label="FedUpward Podcast">
                Podcast
              </Link>
            </div>
          </div>
          <div className="footer-links">
            <h3>Explore</h3>
            {[
              ["About FedFam", "/about"],
              ["Resource center", "/resources"],
              ["Shutdown assistance", "/unemployment"],
              ["State & regional groups", "/stategroups"],
              ["News & media", "/news"],
              ["Podcast", "/podcast"],
              ["Shop", "/shop"],
              ["Donate", "/donate"],
              ["Contact", "/contact"],
              ["Member sign in", "/dashboard"],
            ].map(([n, u]) => (
              <Link key={u} to={u}>
                {n}
              </Link>
            ))}
          </div>
          <div className="footer-newsletter">
            <p className="eyebrow">The FedFam newsletter</p>
            <h2>Keep up with your community.</h2>
            <p>
              Community news, useful resources, and updates from your federal
              family.
            </p>
            <Link className="text-link" to="/newsletter-sign-up">
              About the newsletter
            </Link>
            <NewsletterForm compact />
          </div>
        </div>
        <div className="footer-contact">
          <a href={`mailto:${site.email}`}>
            <span>Email</span>
            {site.email}
          </a>
          <a href={site.phoneHref}>
            <span>Telephone</span>
            {site.phone}
          </a>
          <span>By federal employees. For the federal family.</span>
        </div>
        <p className="disclaimer">{site.disclaimer}</p>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} FedFam. All rights reserved.</span>
          <div>
            <Link to="/privacy">Privacy notice</Link>
            <Link to="/accessibility">Accessibility</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
export function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  );
}
