import { Link } from "react-router-dom";
import { External, MissionCTA, SectionHeading } from "../components/UI";
import { PillarEssays, CommunityChannels } from "../components/Editorial";
import { helpLinks } from "../content/organization";
import { communities } from "../lib/search";
import { site } from "../config/site";
import FacebookGroupPreview from "../components/FacebookGroupPreview";
export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="edition-line">
            <span>The FedFam community</span>
            <span>Federal employees · Contractors · Families</span>
          </div>
          <div className="hero-grid">
            <div className="hero-copy">
              <h1>
                You serve our nation.
                <br />
                <em>We’re here for you.</em>
              </h1>
              <p className="hero-description">
                Federal life comes with questions you shouldn’t have to figure
                out alone. Find practical resources and people who understand
                the work.
              </p>
              <div className="button-row">
                <Link className="button primary" to="/resources">
                  Find resources
                </Link>
                <Link className="text-link" to="/community">
                  Join our community
                </Link>
              </div>
              <p className="hero-note">
                Run by federal employees. <br />
                Open to the whole federal family.
              </p>
            </div>
            <figure className="hero-visual">
              <img
                src="/assets/images/federal-workers.jpg"
                alt="People holding a Defend Federal Workers sign near the U.S. Capitol"
                width="1480"
                height="833"
                fetchPriority="high"
              />
              <figcaption>Rooted in service. Standing together.</figcaption>
            </figure>
          </div>
        </div>
      </section>
      <section className="community-facts" aria-label="About our community">
        <div className="container">
          <p>
            Built by people
            <br />
            <strong>who know federal life.</strong>
          </p>
          <div>
            <span className="fact-value">Since 2019</span>
            <span>Born during the extended shutdown</span>
          </div>
          <div>
            <span className="fact-value">Four pillars</span>
            <span>Connection, outreach, resources & wellness</span>
          </div>
          <div>
            <span className="fact-value">{communities.length} communities</span>
            <span>State & regional directory entries</span>
          </div>
          {site.membership.confirmed && site.membership.value !== null && (
            <div>
              <span className="fact-value">
                {site.membership.value.toLocaleString()}
              </span>
              <span>Confirmed community members</span>
            </div>
          )}
        </div>
      </section>
      <section className="section resource-desk">
        <div className="container">
          <SectionHeading
            eyebrow="The resource desk"
            title="What brings you here?"
          >
            <Link className="text-link" to="/resources">
              Browse the full resource library
            </Link>
          </SectionHeading>
          <div className="help-grid">
            {helpLinks.map((h) => (
              <Link className="help-card" to={h.href} key={h.title}>
                <h3>{h.title}</h3>
                <p>{h.description}</p>
                <span className="help-subject">{h.subject}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <FacebookGroupPreview />
      <section className="story-section">
        <div className="container story-grid">
          <div className="story-margin">
            <p className="eyebrow">How we got here</p>
            <p className="story-date">
              2018
              <br />
              <span>—2019</span>
            </p>
            <p>
              35 days of uncertainty.
              <br />A community that stayed.
            </p>
          </div>
          <div className="story-copy">
            <h2>
              First, a shutdown.
              <br />
              Then, a family.
            </h2>
            <p>
              When the government shut down, federal employees and contractors
              turned to each other. A Facebook group became a place to ask
              questions, exchange information, and find help.
            </p>
            <p>
              State groups followed. So did a shared purpose: to keep looking
              out for the people behind public service, through the difficult
              stretches and the everyday ones.
            </p>
            <Link className="text-link" to="/about">
              Read the FedFam story
            </Link>
          </div>
          <aside className="story-motto">
            <p>
              “A Family <br />
              Rooted <br />
              In Service.”
            </p>
            <span>The FedFam motto</span>
          </aside>
        </div>
      </section>
      <section className="section pillars-section">
        <div className="container pillar-layout">
          <div>
            <p className="eyebrow">Our purpose in practice</p>
            <h2>
              Four ways
              <br />
              we show up.
            </h2>
            <p>Our mission takes shape through four pillars.</p>
          </div>
          <PillarEssays />
        </div>
      </section>
      <section className="find-family">
        <div className="container family-layout">
          <div className="family-heading">
            <p className="eyebrow">Your federal family</p>
            <h2>
              Start with
              <br />
              someone who gets it.
            </h2>
            <p>
              The national conversation. A group near home. Find the connection
              that works for you.
            </p>
          </div>
          <div className="connection-grid">
            <article>
              <p className="eyebrow">Across the federal workforce</p>
              <h3>The national community</h3>
              <p>
                Ask a peer, share an experience, or simply listen. Join federal
                employees, contractors, and families on Facebook.
              </p>
              <External className="text-link" href={site.social.facebook}>
                Join the Facebook community
              </External>
            </article>
            <article>
              <p className="eyebrow">Closer to home</p>
              <h3>State & regional groups</h3>
              <p>
                Find the people navigating federal life in your area, from
                Alabama to Washington State and beyond.
              </p>
              <Link className="text-link" to="/stategroups">
                Find your local community
              </Link>
            </article>
          </div>
        </div>
      </section>
      <section className="section community-channels-section">
        <div className="container">
          <SectionHeading
            eyebrow="Listen, read, stay in touch"
            title="From the federal community."
          >
            <Link className="text-link" to="/news">
              All news & media
            </Link>
          </SectionHeading>
          <CommunityChannels />
        </div>
      </section>
      <section className="voices">
        <div className="container voices-layout">
          <p className="eyebrow">Community voices</p>
          <div>
            <h2>
              The questions are familiar.
              <br />
              The experiences are shared.
            </h2>
            <p>
              Careers, change, and everyday federal life: find conversations
              with people who know the territory. The FedUpward Podcast, hosted
              by Love Rutledge, is one place to begin.
            </p>
            <Link className="text-link" to="/podcast">
              Meet the FedUpward Podcast
            </Link>
          </div>
        </div>
      </section>
      <MissionCTA />
    </>
  );
}
