import { Link, useLocation } from "react-router-dom";
import {
  PageIntro,
  SectionHeading,
  Notice,
  External,
  MissionCTA,
} from "../components/UI";
import { NewsletterForm, DonationForm } from "../components/Forms";
import { integrations, site } from "../config/site";
import { pillars } from "../content/organization";
import archives from "../content/archives.json";
import { products } from "../content/products";
import { playlists, listeningLinks } from "../content/media";
import { PillarEssays, CommunityChannels } from "../components/Editorial";

export function About() {
  return (
    <>
      <PageIntro eyebrow="About FedFam" title="A Family Rooted In Service.">
        <p>
          Operated by federal employees, for the federal workforce. FedFam
          brings people together through the everyday realities of public
          service.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container editorial-grid">
          <img
            className="editorial-photo"
            src="/assets/images/treasury-building.png"
            width="1563"
            height="1563"
            loading="lazy"
            alt="American flag outside the U.S. Treasury Department"
          />
          <div>
            <p className="eyebrow">From uncertainty to connection</p>
            <h2>
              When things got hard,
              <br />
              people showed up.
            </h2>
            <p>
              The extended 2018–2019 government shutdown lasted 35 days. During
              that uncertainty, federal workers and contractors found each other
              in a Facebook group to exchange information, find resources, and
              offer support.
            </p>
            <p>
              From those conversations, state groups developed, bringing the
              same spirit of support closer to home. FedFam’s community now
              brings together federal employees, contractors, and families in
              the United States and internationally.
            </p>
            <p>
              Our purpose is to keep that sense of belonging alive: a dependable
              place to share experiences, learn from peers, and find a starting
              point when life gets complicated.
            </p>
            <Link className="button primary" to="/community">
              Find your community
            </Link>
          </div>
        </div>
      </section>
      <section className="section cream" id="pillars">
        <div className="container">
          <SectionHeading
            eyebrow="Our mission in practice"
            title="The four pillars of FedFam"
          />
          <PillarEssays />
          <Notice>{site.disclaimer}</Notice>
        </div>
      </section>
      <MissionCTA />
    </>
  );
}
export function Community() {
  return (
    <>
      <PageIntro
        eyebrow="Meet your community"
        title="The people who understand federal life."
      >
        <p>
          A place for federal employees, contractors, and families to ask
          questions, share experiences, and feel understood.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container">
          <div className="community-feature">
            <img
              src="/assets/images/us-capitol.png"
              width="1563"
              height="1563"
              loading="lazy"
              alt="The U.S. Capitol dome and an American flag"
            />
            <div>
              <p className="eyebrow">Belonging beyond your job title</p>
              <h2>Start with a conversation.</h2>
              <p>
                Whether you are just starting a federal career, navigating
                change, supporting someone in public service, or simply looking
                for connection, you have a place here.
              </p>
              <p>
                Join the national conversation or find a community connected to
                where you live and work. Facebook group access and membership
                are managed on Facebook.
              </p>
              <div className="button-row">
                <External
                  className="button primary"
                  href={site.social.facebook}
                >
                  Join the national community
                </External>
                <Link className="button secondary" to="/stategroups">
                  Explore local groups
                </Link>
              </div>
            </div>
          </div>
          <div id="ways-to-connect" className="section anchor-section">
            <SectionHeading
              eyebrow="Ways to connect"
              title="Take part in the community."
            />
            <div className="three-grid">
              <article className="panel">
                <h3>Share what you know</h3>
                <p>
                  Offer a useful resource, ask a thoughtful question, or learn
                  from someone with a shared experience.
                </p>
              </article>
              <article className="panel">
                <h3>Look out for each other</h3>
                <p>
                  Peer support can make difficult days feel less isolating.
                  Community conversations complement professional guidance and
                  care.
                </p>
              </article>
              <article className="panel">
                <h3>Stay in the conversation</h3>
                <p>
                  Explore our newsletter, Substack, and podcast pathways for
                  information and connection.
                </p>
                <Link className="text-link" to="/news">
                  Explore news & media
                </Link>
              </article>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
const assistance = [
  {
    title: "Applying for unemployment",
    text: "Begin with the unemployment office for the state that applies to your situation. Ask about the process for federal employees or contractors, required documents, and any repayment obligations.",
    href: "/resources?q=unemployment",
  },
  {
    title: "Contacting your bank or credit union",
    text: "Ask your own provider about hardship options, due dates, fees, and written terms. Past shutdown assistance is not evidence of a current offer.",
    href: "/resources?category=Financial+Assistance",
  },
  {
    title: "Locating food assistance",
    text: "Contact local food banks to confirm their hours, service area, and current requirements. The resource center includes Capital Area Food Bank.",
    href: "/resources?category=Food+Assistance",
  },
  {
    title: "Understanding pay and benefits",
    text: "Consult current agency and HR guidance for your employment status. Archived articles explain past situations and may not reflect current policies.",
    href: "/resources?category=Federal+Benefits&historical=true",
  },
  {
    title: "Resources for contractors",
    text: "Speak with your employer or contracting representative about your situation. Contractor pay and employment arrangements differ from those of federal employees.",
    href: "/resources?category=Federal+Contractors&historical=true",
  },
  {
    title: "Finding local support",
    text: "Connect with a state or regional community to exchange local information and experiences with fellow federal families.",
    href: "/stategroups",
  },
];
export function Assistance() {
  return (
    <>
      <PageIntro
        eyebrow="The shutdown assistance guide"
        title="Shutdown assistance."
      >
        <p>
          Practical pathways for federal employees, contractors, and families
          preparing for or affected by a lapse in appropriations.
        </p>
      </PageIntro>
      <section className="section directory-section">
        <div className="container">
          <Notice>
            This is a preparedness resource. It does not indicate a shutdown is
            currently occurring. Availability and eligibility depend on your
            circumstances; confirm details with each provider.
          </Notice>
          <div className="assistance-grid">
            {assistance.map((a) => (
              <article className="panel" key={a.title}>
                <h2>{a.title}</h2>
                <p>{a.text}</p>
                <Link className="text-link" to={a.href}>
                  Explore resources
                </Link>
              </article>
            ))}
          </div>
          <div className="audience-note">
            <h2>Start with your employment situation.</h2>
            <div className="three-grid">
              <div>
                <h3>Federal employees</h3>
                <p>
                  Use your agency’s instructions and your state office’s
                  guidance. Furloughed and excepted roles may have different
                  requirements.
                </p>
              </div>
              <div>
                <h3>Federal contractors</h3>
                <p>
                  Confirm your employment and contract situation with your
                  employer. Federal employee rules do not automatically apply.
                </p>
              </div>
              <div>
                <h3>Families & others affected</h3>
                <p>
                  Local food assistance and community support may be useful
                  starting points. Ask providers which services fit your
                  circumstances.
                </p>
              </div>
            </div>
          </div>
          <Link className="button secondary" to="/shutdownresources">
            Shutdown information & historical archive
          </Link>
        </div>
      </section>
    </>
  );
}
export function ShutdownInformation() {
  return (
    <>
      <PageIntro
        eyebrow="The shutdown information desk"
        title="Shutdown information & archives."
      >
        <p>
          Explore shutdown planning information alongside a clearly separated
          record of past assistance.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container">
          <div className="two-grid">
            <article className="panel">
              <h2>Start with current guidance</h2>
              <p>
                Check your agency’s communications, speak with your employer or
                HR team, and confirm details with assistance providers.
                Individual circumstances and employment arrangements matter.
              </p>
              <Link className="text-link" to="/unemployment">
                Go to the assistance guide
              </Link>
            </article>
            <article className="panel">
              <h2>Understand the source</h2>
              <p>
                Our resource center distinguishes third-party information from
                FedFam pathways. Confirm current availability and eligibility
                with the provider.
              </p>
              <Link className="text-link" to="/resources">
                Browse the resource center
              </Link>
            </article>
          </div>
          <div className="section anchor-section" id="historical-archive">
            <SectionHeading
              eyebrow="Historical archive · 2018–2019 & 2023"
              title="The historical assistance archive."
            />
            <Notice>
              These are past assistance listings and historical articles. They
              are not active offers. Contact the provider directly to ask about
              any current programs.
            </Notice>
            <p>
              FedFam’s original website recorded businesses that assisted during
              the 2018–2019 shutdown and reporting from 2023. We retain these
              records for context, separate from today’s community directory.
            </p>
            <div className="archive-links">
              {archives.map((a) => (
                <Link to={a.path} key={a.path}>
                  {a.name}
                </Link>
              ))}
            </div>
            <Link
              className="button secondary"
              to="/resources?category=Historical+Resources"
            >
              Browse historical articles & resources
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
export function HistoricalPage() {
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  const archive = archives.find((a) => a.path === pathname);
  if (!archive) return <NotFound />;
  const content =
    archive.content
      .split("FedFam operates independently")[0]
      ?.replace(/^.*?Home\s*-\s*/, "") || "";
  return (
    <>
      <PageIntro
        eyebrow="Historical business assistance · 2018–2019"
        title={`${archive.name}: the historical record`}
      >
        <p>
          Preserved context from FedFam’s original assistance listings. No
          current assistance offer is implied.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container prose">
          <Notice>
            Historical only. Do not rely on this record for current hours,
            eligibility, or offers. Contact businesses directly to confirm any
            present-day support.
          </Notice>
          <h2>Original listing</h2>
          {archive.entries.length ? (
            <ul className="archived-entries">
              {archive.entries.map((entry, i) => (
                <li key={i}>{entry}</li>
              ))}
            </ul>
          ) : (
            <p className="archived-text">{content}</p>
          )}
          {archive.links.length > 0 && (
            <>
              <h2>Links from the historical listing</h2>
              <div className="archive-source-links">
                {archive.links.map((link, i) => (
                  <External className="text-link" key={i} href={link.url}>
                    {link.text || new URL(link.url).hostname}
                  </External>
                ))}
              </div>
            </>
          )}
          <External
            className="text-link"
            href={`https://www.fedfam.org${archive.path}`}
          >
            View original FedFam listing
          </External>
          <div className="button-row">
            <Link
              className="button secondary"
              to="/shutdownresources#historical-archive"
            >
              Back to the historical archive
            </Link>
            <Link className="button primary" to="/unemployment">
              Explore assistance starting points
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
export function News() {
  return (
    <>
      <PageIntro eyebrow="News & media" title="Federal life, in conversation.">
        <p>
          Explore FedFam’s community channels and conversations for the federal
          workforce. Visit each channel directly for its latest content.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container">
          <CommunityChannels />
          <div className="social-panel">
            <h2>Find us on social.</h2>
            <div className="button-row">
              <External
                className="button secondary"
                href={site.social.facebook}
              >
                Facebook community
              </External>
              <External
                className="button secondary"
                href={site.social.instagram}
              >
                Instagram
              </External>
            </div>
            <p className="fine-print">
              Social destinations come from FedFam’s homepage. Sign-in may be
              required; access and activity are not verified here.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
export function Podcast() {
  return (
    <>
      <PageIntro
        eyebrow="The FedUpward Podcast"
        title="Don’t Get Fedup. Get FedUpward!"
      >
        <p>
          Strategies, conversations, and guidance for federal employees and
          people connected to the federal workforce.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container editorial-grid">
          <div className="podcast-cover">
            <p className="eyebrow">FedUpward Podcast</p>
            <span>
              Federal life.
              <br />
              <em>In conversation.</em>
            </span>
            <small>Hosted by Love Rutledge</small>
          </div>
          <div>
            <p className="eyebrow">With host Love Rutledge</p>
            <h2>About the podcast</h2>
            <p>
              Hosted by Love Rutledge, the FedUpward Podcast explores the
              everyday questions and challenges that come with working in and
              around government.
            </p>
            <p>
              Listen for strategies, ideas, and conversations that help you
              navigate the federal workplace. FedFam shares the podcast as a
              community resource; production and ownership are not attributed to
              FedFam.
            </p>
            <div className="button-row">
              <External className="button primary" href={site.social.podcast}>
                Visit the podcast website
              </External>
            </div>
            <p className="fine-print">
              Additional listening destinations were listed on FedFam’s original
              homepage. Availability on each platform needs confirmation.
            </p>
            <div className="button-row">
              {listeningLinks.map((link) => (
                <External key={link.name} className="text-link" href={link.url}>
                  {link.name}
                </External>
              ))}
            </div>
            <div className="rule" />
            <Link className="text-link" to="/resources">
              Find more federal workforce resources
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
export function NewsletterPage() {
  return (
    <>
      <PageIntro eyebrow="The FedFam newsletter" title="FedFam, in your inbox.">
        <p>
          Community updates, useful resources, and information to help you stay
          connected to FedFam.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container form-page">
          <div>
            <h2>What’s in the newsletter</h2>
            <p>
              Resource announcements, federal workforce information,
              organizational news, and ways to connect with your community.
            </p>
            <ul className="editorial-list">
              <li>Discover useful resource starting points.</li>
              <li>Stay connected with community updates.</li>
              <li>Hear what’s happening across FedFam.</li>
            </ul>
            <p>You can unsubscribe using the link in any newsletter.</p>
          </div>
          <div className="panel signup-panel">
            <p className="eyebrow">The FedFam newsletter</p>
            <h2>Stay connected.</h2>
            <p>Sign up for news from your federal family.</p>
            <NewsletterForm />
          </div>
        </div>
      </section>
    </>
  );
}
export function Donate() {
  return (
    <>
      <PageIntro
        eyebrow="Supporting FedFam"
        title="Support a family rooted in service."
      >
        <p>
          Explore supporting FedFam’s mission for federal employees,
          contractors, and families.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container form-page donation-page">
          <div>
            <p className="eyebrow">Support the mission</p>
            <h2>
              Keep showing up
              <br />
              for our federal family.
            </h2>
            <p>
              FedFam began when people facing uncertainty chose to look out for
              one another. That sense of care is still at the heart of our
              community.
            </p>
            <p>
              Support helps sustain a mission centered on connection, outreach,
              resources, and wellness. Thank you for supporting the federal
              family.
            </p>
            <div className="donation-pillars">
              {pillars.map((p) => (
                <div key={p.name}>
                  <div>
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>
                  </div>
                </div>
              ))}
            </div>
            <Notice>
              {site.donationUrl || integrations.donations
                ? "Thank you for supporting FedFam. Contact us if you have a question about giving or an existing donation."
                : "Online donations are currently unavailable. Please contact FedFam with questions about giving."}
            </Notice>
          </div>
          <DonationForm />
        </div>
      </section>
    </>
  );
}
export function Shop() {
  return (
    <>
      <PageIntro eyebrow="The FedFam shop" title="FedFam merchandise.">
        <p>A little piece of your federal family, wherever life takes you.</p>
      </PageIntro>
      <section className="section">
        <div className="container">
          <div className="product-grid">
            {products.map((product) => (
              <article
                className="product-card"
                key={product.id}
                id={product.id}
              >
                <figure className="product-photo">
                  <img
                    src={product.image}
                    alt={product.imageAlt}
                    width={product.imageWidth}
                    height={product.imageHeight}
                    loading="lazy"
                  />
                </figure>
                <div className="product-info">
                  <p className="eyebrow">{product.detail}</p>
                  <h2>{product.name}</h2>
                  <p>{product.description}</p>
                  {site.shopUrl ? (
                    <External
                      href={site.productUrls[product.id] || site.shopUrl}
                      className="button secondary full"
                    >
                      View in the shop
                    </External>
                  ) : (
                    <Link className="button secondary full" to="/contact">
                      Ask about this item
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="social-panel">
            <h2>Find your next FedFam favorite.</h2>
            <p>
              {site.shopUrl
                ? "See current prices, availability, and delivery options in the official shop."
                : "Contact FedFam for current merchandise availability."}
            </p>
            {site.shopUrl ? (
              <External className="button primary" href={site.shopUrl}>
                Visit the official shop
              </External>
            ) : (
              <Link className="text-link" to="/contact">
                Get in touch
              </Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
export function Contact() {
  return (
    <>
      <PageIntro eyebrow="Contact FedFam" title="Talk to FedFam.">
        <p>
          Have a community question, a resource to share, or feedback about the
          website? Here’s how to reach us.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container contact-layout">
          <div>
            <div className="contact-method">
              <div>
                <h2>Email us</h2>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </div>
            </div>
            <div className="contact-method">
              <div>
                <h2>Call FedFam</h2>
                <a href={site.phoneHref}>{site.phone}</a>
              </div>
            </div>
            <p className="fine-print">
              Email and telephone links open your device’s chosen application.
              This website does not submit a message for you.
            </p>
          </div>
          <div className="panel">
            <h2>Find the right starting point.</h2>
            <div className="contact-paths">
              <Link to="/resources">I’m looking for a resource</Link>
              <Link to="/stategroups">I want to find my local community</Link>
              <Link to="/unemployment">I’m exploring shutdown assistance</Link>
              <Link to="/accessibility">
                I’d like to report an accessibility barrier
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
export function Privacy() {
  return (
    <>
      <PageIntro eyebrow="Your information" title="Privacy notice.">
        <p>
          How information is handled when you use the FedFam website and connect
          with our community.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container prose">
          <h2>Newsletter subscriptions</h2>
          <p>
            When you subscribe, your email address and subscription preferences
            are collected through FedFam's Wix signup form and stored in Wix. A
            confirmation email is required before your subscription becomes
            active. You can unsubscribe using the link in any newsletter.
          </p>
          <h2>Payments, orders, and member accounts</h2>
          <p>
            Where available, payment, shopping, and member sign-in links open
            the service responsible for that activity. Those services handle
            payment or account information under their own privacy notices. This
            website does not collect card details.
          </p>
          <h2>Facebook and other external services</h2>
          <p>
            The homepage includes a Facebook Page timeline served by Meta.
            Viewing that embedded content sends a request to Facebook, which may
            use cookies and process information under its{" "}
            <External href="https://www.facebook.com/privacy/policy/">
              privacy policy
            </External>
            . Other external links open services with their own privacy
            practices.
          </p>
          <h2>Website use and search</h2>
          <p>
            Search terms and filters appear in the page address and may be
            retained in browser history. Avoid entering private information in
            search fields. Hosting services may process request information to
            deliver and protect the website. FedFam does not use website
            analytics at this time.
          </p>
          <h2>Your choices and questions</h2>
          <p>
            Use a newsletter’s unsubscribe link to stop marketing emails. For
            questions about information held by FedFam, including requests to
            access, correct, or delete it, contact{" "}
            <a href={"mailto:" + site.email}>{site.email}</a>. Do not include
            payment details or other sensitive information in your message.
          </p>
        </div>
      </section>
    </>
  );
}
export function Accessibility() {
  return (
    <>
      <PageIntro eyebrow="Access for everyone" title="Accessibility at FedFam.">
        <p>We aim to make information and community pathways easier to use.</p>
      </PageIntro>
      <section className="section">
        <div className="container prose">
          <h2>Our approach</h2>
          <p>
            The website uses semantic headings, visible keyboard focus, labeled
            forms, responsive layouts, reduced-motion support, and a
            skip-to-content link. WCAG 2.2 Level AA guides this work.
          </p>
          <h2>Using this website</h2>
          <p>
            Use Tab and Shift+Tab to move between controls. Press Enter or Space
            to open navigation menus. Escape closes an open dropdown or the
            mobile navigation dialog. Resource and community filters work
            without a mouse.
          </p>
          <h2>Third-party content</h2>
          <p>
            Embedded Facebook content, external websites, and archived documents
            may have accessibility barriers. Direct links are available
            alongside the Facebook feed. Automated checks do not guarantee that
            every part of the website works for every person.
          </p>
          <h2>Report a barrier</h2>
          <p>
            Email <a href={"mailto:" + site.email}>{site.email}</a> or call{" "}
            <a href={site.phoneHref}>{site.phone}</a>. Include the page and what
            you were trying to do, if you are comfortable sharing. We welcome
            feedback that helps make FedFam more accessible.
          </p>
        </div>
      </section>
    </>
  );
}
export function Dashboard() {
  return (
    <>
      <PageIntro eyebrow="Your FedFam account" title="Member sign in.">
        <p>Access your membership or get help with an existing account.</p>
      </PageIntro>
      <section className="section">
        <div className="container prose">
          <h2>Your connection to FedFam</h2>
          {site.memberLoginUrl ? (
            <>
              <p>Continue to the member service to sign in securely.</p>
              <External href={site.memberLoginUrl} className="button primary">
                Sign in to your account
              </External>
            </>
          ) : (
            <p>
              For help accessing your membership,{" "}
              <Link to="/contact">contact FedFam</Link>.
            </p>
          )}
          <h2>Public resources are open</h2>
          <p>
            Explore the resource center and community directory without an
            account. Facebook groups manage their own membership and access.
          </p>
          <div className="button-row">
            <Link className="button primary" to="/resources">
              Explore resources
            </Link>
            <Link className="button secondary" to="/community">
              Find your community
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
export function NotFound() {
  return (
    <>
      <PageIntro eyebrow="Page not found" title="We couldn’t find this page.">
        <p>
          The address may have changed, or the page may not exist. Here are a
          few places to start.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container button-row">
          <Link className="button primary" to="/">
            Go home
          </Link>
          <Link className="button secondary" to="/resources">
            Find a resource
          </Link>
          <Link className="button secondary" to="/search">
            Search FedFam
          </Link>
        </div>
      </section>
    </>
  );
}

export function MusicPage() {
  return (
    <>
      <PageIntro eyebrow="Shared listening" title="Community playlists.">
        <p>Shared listening from the FedFam community.</p>
      </PageIntro>
      <section className="section">
        <div className="container prose">
          <h2>Listen on Spotify.</h2>
          <p>
            Explore the community’s playlists. Spotify may require sign-in, and
            playlist contents can change.
          </p>
          <div className="button-row">
            {playlists.map((p) => (
              <External className="button secondary" key={p.url} href={p.url}>
                {p.name}
              </External>
            ))}
          </div>
          <Link className="text-link" to="/news">
            Back to news & media
          </Link>
        </div>
      </section>
    </>
  );
}
