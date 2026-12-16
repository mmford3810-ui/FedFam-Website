import { useEffect, useRef, useState } from "react";
import { External } from "./UI";
import { site } from "../config/site";
import "./FacebookGroupPreview.css";

const feedHeight = 620;

export default function FacebookGroupPreview() {
  const container = useRef<HTMLDivElement>(null);
  const measuredWidth = useRef(0);
  const [width, setWidth] = useState(0);
  const [revision, setRevision] = useState(0);
  const [phase, setPhase] = useState<"loading" | "ready" | "timeout">(
    "loading",
  );

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.min(500, Math.floor(entry.contentRect.width));
      if (next !== measuredWidth.current) {
        measuredWidth.current = next;
        setPhase("loading");
        setWidth(next);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!width) return;
    const timeout = window.setTimeout(() => {
      setPhase((current) => (current === "loading" ? "timeout" : current));
    }, 12000);
    return () => window.clearTimeout(timeout);
  }, [width, revision]);

  const params = new URLSearchParams({
    href: site.social.facebookPage,
    tabs: "timeline",
    width: String(width),
    height: String(feedHeight),
    small_header: "false",
    adapt_container_width: "true",
    hide_cover: "false",
    show_facepile: "false",
  });

  return (
    <section
      className="section facebook-community"
      id="national-facebook"
      aria-labelledby="facebook-community-title"
    >
      <div className="container">
        <div className="facebook-community-heading">
          <div>
            <p className="eyebrow">The conversation continues</p>
            <h2 id="facebook-community-title">From FedFam on Facebook.</h2>
          </div>
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              setPhase("loading");
              setRevision((value) => value + 1);
            }}
          >
            Refresh feed
          </button>
        </div>
        <div className="facebook-community-layout">
          <aside
            className="facebook-group-intro"
            aria-label="Connect with FedFam on Facebook"
          >
            <figure className="facebook-community-photo">
              <img
                src="/assets/images/rooted-in-service.jpeg"
                alt="Hand tending a young plant in a field at sunset"
                width="1001"
                height="667"
                loading="lazy"
              />
            </figure>
            <div className="facebook-community-copy">
              <p className="eyebrow">FedFam on Facebook</p>
              <h3>People who understand federal life.</h3>
              <p>
                Catch the latest updates from FedFam, then head to Facebook to
                follow the Page or join the national group.
              </p>
              <div className="facebook-community-links">
                <External
                  href={site.social.facebookPage}
                  className="button primary"
                >
                  Visit the Facebook Page
                </External>
                <External href={site.social.facebook} className="text-link">
                  Join the national group
                </External>
              </div>
              <p className="facebook-group-note">
                The feed shows posts from the FedFam Page. Group discussions
                open on Facebook.
              </p>
            </div>
          </aside>
          <div className="facebook-group-feed">
            <div className="facebook-preview-caption">
              <span>Facebook timeline</span>
              <span>Scroll for more</span>
            </div>
            <div className="facebook-live-container" ref={container}>
              {width >= 180 && (
                <iframe
                  key={width + "-" + revision}
                  src={
                    "https://www.facebook.com/plugins/page.php?" +
                    params.toString()
                  }
                  title="FedFam Facebook Page timeline"
                  width={width}
                  height={feedHeight}
                  className="facebook-live-frame"
                  allow="encrypted-media; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  onLoad={() => setPhase("ready")}
                  onError={() => setPhase("timeout")}
                />
              )}
            </div>
            <div className="facebook-preview-footer">
              <p role="status" aria-live="polite" aria-atomic="true">
                {phase === "loading"
                  ? "Loading the Facebook feed…"
                  : phase === "timeout"
                    ? "Facebook is taking longer to respond. Try Refresh feed or open the Page directly."
                    : "Scroll inside the feed to browse posts. Use Refresh feed to reload the timeline."}
              </p>
              <p>
                Content is provided by Facebook. If the feed is blank or
                unavailable,
                <External href={site.social.facebookPage} className="text-link">
                  open the Page on Facebook
                </External>
                . Facebook may ask you to sign in.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
