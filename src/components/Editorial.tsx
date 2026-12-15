import { Link } from "react-router-dom";
import { External } from "./UI";
import { pillars } from "../content/organization";
import { site } from "../config/site";
export function PillarEssays() {
  return (
    <div className="pillar-essays">
      {pillars.map((p) => (
        <article key={p.name}>
          <h3>{p.name}</h3>
          <p>{p.description}</p>
        </article>
      ))}
    </div>
  );
}
export function CommunityChannels() {
  return (
    <div className="editorial-channels">
      <article className="channel-feature">
        <p className="eyebrow">Conversations for federal life</p>
        <h3>
          FedUpward
          <br />
          <em>Podcast</em>
        </h3>
        <div className="channel-feature-foot">
          <p>
            Hosted by Love Rutledge.
            <br />
            Strategies and conversations for the federal workforce.
          </p>
          <Link className="text-link" to="/podcast">
            Explore the podcast
          </Link>
        </div>
      </article>
      <div className="channel-notes">
        <article>
          <p className="eyebrow">From the community</p>
          <h3>FedFam on Substack</h3>
          <p>
            Perspectives, tools, and updates about the work and the people
            behind it.
          </p>
          <External className="text-link" href={site.social.substack}>
            Read on Substack
          </External>
        </article>
        <article>
          <p className="eyebrow">Keep in touch</p>
          <h3>The FedFam newsletter</h3>
          <p>
            Resource announcements, community updates, and organizational news.
          </p>
          <Link className="text-link" to="/newsletter-sign-up">
            Explore the newsletter
          </Link>
        </article>
      </div>
    </div>
  );
}
