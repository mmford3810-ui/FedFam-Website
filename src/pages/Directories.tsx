import { useSearchParams, Link } from "react-router-dom";
import { Search } from "lucide-react";
import { PageIntro, External, Empty, Notice } from "../components/UI";
import {
  filterResources,
  filterCommunities,
  categories,
  audiences,
  searchSite,
  communities,
} from "../lib/search";
import type { Resource } from "../content/types";
import { communityCodes } from "../content/geography";
export function ResourceCard({ resource: r }: { resource: Resource }) {
  return (
    <article className="resource-card" id={r.id}>
      <div className="card-meta">
        <span>{r.category}</span>
        <span className={`status ${r.isHistorical ? "historical" : ""}`}>
          {r.isHistorical
            ? "Historical"
            : r.verificationStatus === "proposed"
              ? "Community pathway"
              : "Confirm availability"}
        </span>
      </div>
      <h2>{r.title}</h2>
      <p>{r.description}</p>
      <div className="resource-provider">
        <span>{r.sourceOrganization}</span>
        <small>
          {r.sourceUrl.startsWith("http")
            ? "Third-party resource"
            : "FedFam pathway"}{" "}
          · {r.location}
        </small>
      </div>
      <p className="fine-print">
        {r.lastReviewedDate
          ? `Reviewed ${r.lastReviewedDate}`
          : "Current availability not verified"}{" "}
        · {r.audience.join(", ")}
      </p>
      {r.linkStatus === "unavailable" && r.originalFedFamUrl ? (
        <External className="text-link" href={r.originalFedFamUrl}>
          View original FedFam listing
        </External>
      ) : r.sourceUrl.startsWith("http") ? (
        <External className="text-link" href={r.sourceUrl}>
          Visit resource provider
        </External>
      ) : (
        <Link className="text-link" to={r.sourceUrl}>
          Explore this pathway
        </Link>
      )}
    </article>
  );
}
export function Resources() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const audience = params.get("audience") || "";
  const historical =
    params.get("historical") === "true" || category === "Historical Resources";
  const results = filterResources(q, category, audience, historical);
  function update(key: string, value: string) {
    setParams(
      (p) => {
        if (value) p.set(key, value);
        else p.delete(key);
        return p;
      },
      { replace: true },
    );
  }
  return (
    <>
      <PageIntro
        eyebrow="The FedFam resource desk"
        title="Resources for federal life."
      >
        <p>
          Find resources for federal life, all in one place. Search by need,
          explore a topic, and connect directly with the people who provide
          support.
        </p>
      </PageIntro>
      <section className="section directory-section">
        <div className="container">
          <Notice>
            These listings are starting points, not eligibility advice. Confirm
            current guidance and availability directly with the provider.
            Historical offers are archived separately.
          </Notice>
          <div className="filter-panel">
            <div className="search-field">
              <label htmlFor="resource-search">Search resources</label>
              <div>
                <Search size={20} aria-hidden="true" />
                <input
                  id="resource-search"
                  type="search"
                  placeholder="Try unemployment, food, or benefits"
                  value={q}
                  onChange={(e) => update("q", e.target.value)}
                />
              </div>
            </div>
            <div>
              <label htmlFor="category">Category</label>
              <select
                id="category"
                value={category}
                onChange={(e) => update("category", e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="audience">Who is this for?</label>
              <select
                id="audience"
                value={audience}
                onChange={(e) => update("audience", e.target.value)}
              >
                <option value="">Everyone</option>
                {audiences.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="results-toolbar">
            <p role="status">
              {results.length} {results.length === 1 ? "resource" : "resources"}{" "}
              found
            </p>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={historical}
                disabled={category === "Historical Resources"}
                onChange={(e) =>
                  update("historical", e.target.checked ? "true" : "")
                }
              />
              Include historical resources
            </label>
            <button className="text-button" onClick={() => setParams({})}>
              Clear filters
            </button>
          </div>
          {results.length ? (
            <div className="resource-grid">
              {results.map((r) => (
                <ResourceCard key={r.id} resource={r} />
              ))}
            </div>
          ) : (
            <Empty onClear={() => setParams({})} />
          )}
          <div className="directory-footnote">
            <p>
              Looking for shutdown support?{" "}
              <Link to="/unemployment">Start with our assistance guide.</Link>{" "}
              Community pathways connect you with FedFam’s resources and peer
              support.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
export function StateGroups() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const region = params.get("region") || "";
  const results = filterCommunities(q, region);
  function update(key: string, value: string) {
    setParams(
      (p) => {
        if (value) p.set(key, value);
        else p.delete(key);
        return p;
      },
      { replace: true },
    );
  }
  return (
    <>
      <PageIntro
        eyebrow="The community directory"
        title="State & regional communities."
      >
        <p>
          Explore state and regional communities for federal employees,
          contractors, and the people who love them.
        </p>
      </PageIntro>
      <section className="section directory-section">
        <div className="container">
          <div className="filter-panel community-filters">
            <div className="search-field">
              <label htmlFor="community-search">Search communities</label>
              <div>
                <Search size={20} aria-hidden="true" />
                <input
                  id="community-search"
                  type="search"
                  value={q}
                  onChange={(e) => update("q", e.target.value)}
                  placeholder="Search a state or region"
                />
              </div>
            </div>
            <div>
              <label htmlFor="region">Region</label>
              <select
                id="region"
                value={region}
                onChange={(e) => update("region", e.target.value)}
              >
                <option value="">All regions</option>
                {[...new Set(communities.map((c) => c.region))]
                  .sort()
                  .map((r) => (
                    <option key={r}>{r}</option>
                  ))}
              </select>
            </div>
          </div>
          <div className="results-toolbar">
            <p role="status">
              {results.length}{" "}
              {results.length === 1 ? "community" : "communities"} found
            </p>
            <button className="text-button" onClick={() => setParams({})}>
              Clear filters
            </button>
          </div>
          <p className="directory-note">
            Destinations are preserved from FedFam’s public directory. Facebook
            may require sign-in; group activity and access have not been
            confirmed.
          </p>
          {results.length ? (
            <div className="community-grid">
              {results.map((c) => (
                <article className="community-card" key={c.name}>
                  <span className="community-code" aria-hidden="true">
                    {communityCodes[c.name] || c.name}
                  </span>
                  <div className="community-name">
                    <h2>{c.name}</h2>
                    <span className="fine-print">{c.designation}</span>
                  </div>
                  <p className="community-region">{c.region}</p>
                  <External
                    className="text-link"
                    href={c.url || "https://www.fedfam.org/stategroups"}
                  >
                    {c.url ? "Join group" : "View original directory"}
                  </External>
                </article>
              ))}
            </div>
          ) : (
            <Empty onClear={() => setParams({})} />
          )}
          <Notice>
            Not seeing a group for your area? Join the national community
            through our <Link to="/community">community overview</Link>. These
            are peer communities, separate from past shutdown business
            assistance lists.
          </Notice>
        </div>
      </section>
    </>
  );
}
export function GlobalSearch() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const results = searchSite(q);
  return (
    <>
      <PageIntro eyebrow="Find your way" title="Search FedFam.">
        <p>Look across resources, pages, communities, and media.</p>
      </PageIntro>
      <section className="section">
        <div className="container search-container">
          <div className="search-field global-search">
            <label htmlFor="site-search">What are you looking for?</label>
            <div>
              <Search size={23} aria-hidden="true" />
              <input
                autoFocus
                type="search"
                id="site-search"
                value={q}
                onChange={(e) =>
                  setParams(e.target.value ? { q: e.target.value } : {}, {
                    replace: true,
                  })
                }
                placeholder="Try Virginia, newsletter, or unemployment"
              />
            </div>
          </div>
          {q ? (
            <>
              <p className="results-count" role="status">
                {results.length} results for “{q}”
              </p>
              {results.length ? (
                <div className="search-results">
                  {results.map((r, i) => (
                    <Link to={r.href} key={`${r.title}-${i}`}>
                      <span className="eyebrow">{r.category}</span>
                      <h2>{r.title}</h2>
                      <p>{r.description}</p>
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty onClear={() => setParams({})} />
              )}
            </>
          ) : (
            <div className="search-suggestions">
              <h2>A few helpful starting points</h2>
              <div className="button-row">
                <Link className="button secondary" to="/resources">
                  Resources
                </Link>
                <Link className="button secondary" to="/stategroups">
                  Local communities
                </Link>
                <Link className="button secondary" to="/newsletter-sign-up">
                  Newsletter
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
