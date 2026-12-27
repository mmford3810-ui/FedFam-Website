import { lazy, Suspense, useEffect, useRef } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import { Layout } from "./components/Layout";
import { pages } from "./content/pages";
import { site } from "./config/site";
import archives from "./content/archives.json";
const Home = lazy(() => import("./pages/Home"));
const Resources = lazy(() =>
  import("./pages/Directories").then((m) => ({ default: m.Resources })),
);
const StateGroups = lazy(() =>
  import("./pages/Directories").then((m) => ({ default: m.StateGroups })),
);
const GlobalSearch = lazy(() =>
  import("./pages/Directories").then((m) => ({ default: m.GlobalSearch })),
);
import * as Info from "./pages/Information";
const Shop = lazy(() =>
  import("./pages/Commerce").then((m) => ({ default: m.Shop })),
);
const CheckoutReturn = lazy(() =>
  import("./pages/Commerce").then((m) => ({ default: m.CheckoutReturn })),
);
const AdminOrders = lazy(() =>
  import("./pages/Commerce").then((m) => ({ default: m.AdminOrders })),
);
function RouteEffects() {
  const location = useLocation();
  const lastPath = useRef(location.pathname);
  useEffect(() => {
    const pathname = location.pathname.replace(/\/+$/, "") || "/";
    const page = pages.find((p) => p.path === pathname);
    const archive = archives.find((a) => a.path === pathname);
    const title =
      page?.title ||
      (archive ? `${archive.name} — Historical archive` : "Page not found");
    document.title = `${title} | FedFam`;
    const description =
      page?.description || "Explore the FedFam community and resources.";
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", description);
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute("content", document.title);
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute("content", description);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical && import.meta.env.VITE_PUBLIC_ORIGIN) {
      canonical.setAttribute(
        "href",
        new URL(pathname, import.meta.env.VITE_PUBLIC_ORIGIN).href,
      );
    }
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute(
        "content",
        site.environment === "production"
          ? page &&
            ![
              "/search",
              "/dashboard",
              "/admin/orders",
              "/checkout/return",
            ].includes(pathname)
            ? "index,follow"
            : "noindex,follow"
          : "noindex,nofollow",
      );
    window.scrollTo(0, 0);
    if (location.hash) {
      requestAnimationFrame(() =>
        document
          .getElementById(decodeURIComponent(location.hash.slice(1)))
          ?.scrollIntoView(),
      );
    } else if (lastPath.current !== location.pathname) {
      document.getElementById("main")?.focus({ preventScroll: true });
    }
    lastPath.current = location.pathname;
  }, [location.pathname, location.hash]);
  return null;
}
function Application() {
  return (
    <>
      <RouteEffects />
      <Layout>
        <Suspense
          fallback={
            <div className="container loading" role="status">
              Loading your federal family…
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<Info.About />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/stategroups" element={<StateGroups />} />
            <Route path="/search" element={<GlobalSearch />} />
            <Route path="/unemployment" element={<Info.Assistance />} />
            <Route
              path="/shutdownresources"
              element={<Info.ShutdownInformation />}
            />
            <Route path="/community" element={<Info.Community />} />
            <Route path="/news" element={<Info.News />} />
            <Route path="/fedfam-music" element={<Info.MusicPage />} />
            <Route
              path="/clients"
              element={<Navigate replace to="/community" />}
            />
            <Route
              path="/copy-of-resources"
              element={
                <Navigate
                  replace
                  to="/resources?category=Health+and+Wellness"
                />
              }
            />
            <Route
              path="/copy-of-outreach"
              element={<Navigate replace to="/resources" />}
            />
            <Route
              path="/copy-of-connections"
              element={<Navigate replace to="/about#pillars" />}
            />
            <Route
              path="/product-page/fedfam-custom-lapel-pin"
              element={<Navigate replace to="/shop#pin" />}
            />
            <Route path="/podcast" element={<Info.Podcast />} />
            <Route
              path="/newsletter-sign-up"
              element={<Info.NewsletterPage />}
            />
            <Route path="/donate" element={<Info.Donate />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/checkout/return" element={<CheckoutReturn />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/contact" element={<Info.Contact />} />
            <Route path="/privacy" element={<Info.Privacy />} />
            <Route path="/accessibility" element={<Info.Accessibility />} />
            <Route path="/dashboard" element={<Info.Dashboard />} />
            <Route path="/copy-of-home" element={<Navigate replace to="/" />} />
            {archives.map((a) => (
              <Route
                key={a.path}
                path={a.path}
                element={<Info.HistoricalPage />}
              />
            ))}
            <Route path="*" element={<Info.NotFound />} />
          </Routes>
        </Suspense>
      </Layout>
    </>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <Application />
    </BrowserRouter>
  );
}
