# FedFam — GitHub and Cloudflare Pages deployment

This guide applies to the standalone project at:

    C:\Users\Matt\Documents\FedFam-Website

The dropshipping project is unrelated. Do not select or upload that folder.

**Current deployment:** main on https://github.com/mmford3810-ui/FedFam-Website is connected to Cloudflare Workers Builds, service fedfam-website. Its active URL is https://fedfam-website.mmford3810.workers.dev/. Pushing main triggers the existing build and deployment. The Pages instructions below are an alternative setup; do not create a second service to update the current URL.

Client setup: [CLIENT-INTEGRATION-CHECKLIST.md](CLIENT-INTEGRATION-CHECKLIST.md).

## 1. What this project is

| Item                                 | Verified project setting                                                  |
| ------------------------------------ | ------------------------------------------------------------------------- |
| Framework                            | React 19.3.1 and React DOM 19.3.1                                         |
| Language/build                       | TypeScript 6.0.3, Vite 8.4.2                                              |
| Styling                              | Tailwind CSS 4.3.5 plus existing custom CSS                               |
| Routing                              | React Router DOM 7.18.7, client-side BrowserRouter                        |
| Other browser dependencies           | Lucide React 1.89.0; locally bundled Inter and Libre Baskerville fonts    |
| Package manager                      | npm, with committed package-lock.json                                     |
| Node runtime                         | 24.24.0 LTS, pinned in .node-version                                      |
| Repository/root directory            | The directory containing package.json: repository root, not src or public |
| Cloudflare build command             | npm ci --include=dev && npm run build                                     |
| Build output directory               | dist                                                                      |
| Standalone production command        | npm run build:production                                                  |
| Production branch                    | main                                                                      |
| Persistent application server        | None                                                                      |
| Database in this repository          | None                                                                      |
| Current API/Functions implementation | None                                                                      |

Development dependencies include the Vite React/Tailwind plugins, TypeScript,
Vitest, Playwright, axe, Oxlint, Prettier and Cheerio. They are recorded in
package.json and locked in package-lock.json. Install development dependencies
during the build: Vite and TypeScript are needed even though the resulting
website is a production site.

The output is a static browser application with generated HTML metadata for all
known routes. The HTML files are not server-rendered React content; JavaScript
renders the interface in the browser.

### Does this need Workers or another host?

**Cloudflare Pages supports the existing architecture. No migration to Workers,
Next.js, an Express server, a virtual machine, or a paid host is required.**

Cloudflare now recommends Workers for many new React projects, but its Pages
Git integration and static asset hosting still support this build. We retain
Pages as requested and preserve the website's existing appearance/functionality.

Newsletter storage/sending, purchases, payments and authentication need real
services. They can remain external (for example, a Wix subscription form and an
existing store/login). Those services provide their own backend and storage.
The public website itself then needs no database or Functions.

If you later use the optional same-origin /api/... integrations, those APIs
must actually be implemented. Pages Functions or a Worker can handle suitable
API work; setting an environment variable does not create an API. Newsletter
bulk sending and subscriber management are not included in free static hosting.

References: [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/),
[React guidance](https://developers.cloudflare.com/pages/framework-guides/deploy-a-react-site/),
[static asset and Functions billing](https://developers.cloudflare.com/pages/functions/pricing/).

## 2. Current launch action items

The user has not supplied the newsletter, store or member service URLs. They are
documented as action items, not replaced with invented links.

| Item             | Current behavior                                                                  | Required action                                                                               |
| ---------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Newsletter       | Signup stays unavailable unless a real connection is configured                   | Obtain the Wix standalone subscription form share URL, or implement the native newsletter API |
| Shop             | The collection and contact links remain; no pretend checkout or unverified prices | Supply the verified official store URL and test an actual order workflow                      |
| Member account   | Public account/help page remains; no fake sign-in                                 | Supply the real member sign-in URL and verify account access                                  |
| Stripe donations | Intentionally disabled, as previously requested                                   | Keep disabled until the real Stripe server/checkout integration is finished                   |
| Domain           | Existing site remains untouched                                                   | Confirm registrar access and existing DNS/mail records before cutover                         |

A production **asset build** can succeed with these services unconnected. This
preserves the existing unavailable states. It does not mean that those features
are live.

The stricter command below continues to report the unfinished services:

    npm run check:production

It is a launch-readiness check, not the Cloudflare build command. Do not put it
into the Pages build command while these action items are intentionally pending.

For a Wix hosted signup: create a standalone form in Forms & Submissions, add an
email field and mailing-list opt-in, save it, and copy its Share link. Check that
the form adds a genuinely subscribed contact and that confirmation/unsubscribe
work. Do not use this site's own /newsletter-sign-up URL as the provider URL.

## 3. Environment variables

### Cloudflare Production environment

Add these values before the first build:

| Variable                | Value                  |
| ----------------------- | ---------------------- |
| NODE_VERSION            | 24.24.0                |
| SKIP_DEPENDENCY_INSTALL | 1                      |
| VITE_DEPLOY_ENV         | production             |
| VITE_PUBLIC_ORIGIN      | https://www.fedfam.org |
| VITE_DONATIONS_ENABLED  | false                  |

NODE_VERSION matches .node-version. SKIP_DEPENDENCY_INSTALL tells Pages not to
perform a second automatic installation; the documented build command runs
npm ci --include=dev from the lockfile instead.

The canonical domain is currently www.fedfam.org, matching the existing project.
If you deliberately choose the apex domain instead, update VITE_PUBLIC_ORIGIN
and configure the other hostname to redirect to it.

### Service values — leave absent/blank until real destinations exist

| Variable                   | Purpose                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------- |
| VITE_NEWSLETTER_SIGNUP_URL | HTTPS URL of the real hosted newsletter subscription form                             |
| VITE_NEWSLETTER_ENDPOINT   | Alternative: same-origin API path such as /api/newsletter, only after implementing it |
| VITE_SHOP_URL              | HTTPS URL of the real store                                                           |
| VITE_MEMBER_LOGIN_URL      | HTTPS URL of the real authentication/member service                                   |
| VITE_DONATION_ENDPOINT     | Same-origin checkout API path, only after implementing Stripe                         |

Prefer the hosted signup URL initially. Leave VITE_NEWSLETTER_ENDPOINT unset
unless a backend exists. If both are provided, the native API form takes priority.

Do not set VITE_SHOP_URL or VITE_MEMBER_LOGIN_URL to this same website's /shop
or /dashboard page; that creates a loop. HTTPS URLs containing embedded login
credentials are rejected. Enabling Stripe also requires a valid API path.

### Cloudflare Preview environment

Use the same Node/install settings, but set:

    VITE_DEPLOY_ENV=staging
    VITE_DONATIONS_ENABLED=false

Provider URLs can remain unset. Preview output stays noindex. The same build
command works for both environments. Do not use build:production as the shared
Pages build command: it deliberately forces production mode.

### Secret handling

Every VITE_ variable is public and can be included in downloaded JavaScript.
None of the required static-hosting values above is a secret.

Never put Stripe secret/webhook keys, Wix API keys, email-provider keys, GitHub
tokens or Cloudflare API tokens into VITE_ variables, source files or public/.
Future backend credentials belong in the backend's secret store, not this static
frontend. No deployment API token is needed for the dashboard Git integration.

The safe templates .env.example and .env.production.example should be committed.
Actual .env files, .dev.vars, credentials, private exports, dependency folders,
build output and generated captures are ignored.

Reference: [Cloudflare build image and environment settings](https://developers.cloudflare.com/pages/configuration/build-image/).

## 4. Verify locally before uploading

Open PowerShell and enter:

    cd C:\Users\Matt\Documents\fedfam-redesign

Use Node 24.24.0 LTS. The .node-version file describes the required build runtime;
it does not automatically install Node on Windows.

First install the locked dependencies:

    npm.cmd ci --include=dev

If you already have a private .env.production file, edit it rather than
overwriting it. Otherwise copy the safe template:

    Copy-Item -LiteralPath .env.production.example -Destination .env.production

Keep its unknown service URLs blank and donations false. Then run:

    npm.cmd run lint
    npm.cmd run test
    npm.cmd run scan:secrets
    npm.cmd run build:production

The production build checks configuration, type-checks TypeScript, runs Vite,
generates metadata/routing, scans public output and checks Pages free-tier
artifact limits. Missing service connections are reported as action items.
Invalid configuration and credential-like public variables still fail the build.

To inspect the built site on your computer:

    npm.cmd run preview

Open http://127.0.0.1:4174/ while that process is running. Stop it with Ctrl+C.
This command is for local verification, not a production server.

For browser regression tests, build staging first because those tests expect
noindex and the current unconnected service states:

    $env:VITE_DEPLOY_ENV = "staging"
    npm.cmd run build
    npm.cmd run test:e2e
    Remove-Item Env:VITE_DEPLOY_ENV

Rebuild production afterward if you need the release output again.

## 5. Prepare GitHub — future manual steps

Use a client-owned GitHub account and preferably a private repository.

The project already has a local Git repository on branch main, with no origin
remote at the time of this audit. Do not initialize another repository inside
src, public or dist.

Generated screenshots, design captures, research downloads and generated QA
reports were removed from the current Git index with git rm --cached; their
local files were preserved. Their staged deletions are intentional. Previously
committed copies remain in local history because history was not rewritten.
A normal publish of this existing repository includes that history; current
ignores prevent those generated files being added again. Use a private repo if
you want the historical project material kept private.

1. Install/open GitHub Desktop and sign in to the intended GitHub account.
2. Choose File > Add local repository.
3. Select C:\Users\Matt\Documents\fedfam-redesign.
4. Review Changes. Source, public assets, package files, tests, deployment scripts,
   .node-version, this guide and safe environment templates belong in the repo.
   Do not include actual environment files, credentials, contact exports,
   node_modules, dist, client-delivery, or generated captures.
5. Run npm.cmd run scan:secrets again if files have changed.
6. When you are ready to upload, commit the reviewed changes locally with a
   description such as "Prepare FedFam for Cloudflare Pages".
7. Click Publish repository, choose the owner/name (for example fedfam-website),
   and keep the repository private unless you want the source public.

Steps 6–7 have not been performed. Publish repository uploads code to GitHub.
A private GitHub repository does not make the later Pages website private.

Future source changes should be reviewed and committed before Push origin.
Cloudflare can automatically redeploy pushes to main after it is connected.

## 6. Create the Cloudflare Pages project — future manual steps

1. Sign in to the intended Cloudflare account. Use its free plan.
2. Open Workers & Pages and choose Create application if shown.
3. Choose the link to continue to **Pages** (Get started / Continue to Pages),
   then **Import an existing Git repository**. Do not accidentally select a
   Worker deployment flow; this guide uses Pages.
4. Connect GitHub and authorize access to only the intended repository.
5. Select the FedFam repository.
6. Enter these build settings:

| Cloudflare field       | Exact setting                                        |
| ---------------------- | ---------------------------------------------------- |
| Project name           | Choose an available name such as fedfam-website      |
| Production branch      | main                                                 |
| Framework preset       | None; explicit settings below provide the Vite build |
| Build command          | npm ci --include=dev && npm run build                |
| Build output directory | dist                                                 |
| Root directory         | Leave blank: the repository root                     |
| Build system           | Version 3, if this setting is shown                  |

7. Add the Production variables from section 3 in advanced build settings or
   Settings > Variables and Secrets. Set Preview variables separately.
8. Review the settings before clicking **Save and Deploy**.

Save and Deploy creates a public pages.dev website and is the publishing step.
It has not been clicked or run during this preparation. Wait until you want
a public deployment.

When you do deploy, check its build log, then open the returned
https://YOUR_PROJECT.pages.dev address. Do not assume success just because
GitHub upload succeeded.

Reference: [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/),
[build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/).

## 7. Check the first hosted build

- Home and all main pages load; the approved styling and Facebook feed remain.
- Reload /about/, /resources, /newsletter-sign-up and a historical archive URL.
- Legacy URLs such as /copy-of-home and the old product paths redirect correctly.
- A nonexistent path returns the website's 404 page with HTTP 404.
- Production pages have the intended canonical hostname and no accidental
  site-wide noindex header; search/account/archive pages may remain noindex.
- No source directory, environment file, contact export or build log is exposed.
- Unconnected newsletter, shop and member features are still action items.
- Stripe remains unavailable until its backend is finished.

The build produces static HTML for known routes and a top-level 404.html.
Cloudflare therefore does not need a catch-all "/* /index.html 200" rule.
Adding that rule would conceal real 404s. Trailing-slash metadata and archive
lookups have been fixed for the way Pages serves directory-based HTML.

Generated _headers and _redirects are Cloudflare Pages configuration files.
They preserve the narrow Facebook frame allowlist and the existing legacy URL
mapping. Do not remove them from dist.

References: [serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/),
[headers](https://developers.cloudflare.com/pages/configuration/headers/),
[redirects](https://developers.cloudflare.com/pages/configuration/redirects/).

## 8. Connect the already-purchased domain later

Do not buy the domain again or change registrar solely to host the website.

1. Confirm who manages fedfam.org and record its current DNS settings.
2. Complete the service checks/action items before changing the live website.
3. In Pages, open the project > Custom domains > Set up a custom domain.
4. Add www.fedfam.org and follow its DNS verification instructions.
5. To use the apex fedfam.org with Pages, add the domain as a Cloudflare DNS
   zone and update its nameservers at the registrar. A www subdomain can instead
   use an external DNS CNAME after association in Pages.
6. Preserve MX, SPF, DKIM, DMARC and other email/verification records. Changing
   website hosting must not disconnect info@fedfam.org.
7. Wait for domain activation and HTTPS, then test both hostnames and configure
   the non-canonical hostname to redirect to your selected primary hostname.
8. Preserve or redirect any existing Wix /so/... newsletter campaign web-view
   links before disconnecting the old website.
9. Keep Wix and the previous DNS configuration available for rollback until
   the new site, mail, newsletter, store and member access have been verified.

Reference: [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## 9. Free-tier fit and limits

Cloudflare Pages Free supports 500 builds/month, one concurrent build, up to
20,000 files, and a 25 MiB maximum individual asset. Static requests are free and
unlimited. The build checks file count and individual asset size.

There are no Pages Functions in this project, so it consumes no application API
quota today. Future Functions share Workers request limits; a newsletter
provider's contact/sending limits and charges remain separate.

References: [Pages limits](https://developers.cloudflare.com/pages/platform/limits/),
[static/Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/).

## 10. Common problems

| Problem                                                  | What to do                                                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Pages asks for a Worker entry point                      | Return to the Pages Git import flow                                                                           |
| package.json not found                                   | Root directory must be blank/repository root                                                                  |
| Vite/TypeScript not found                                | Use npm ci --include=dev; do not omit build dependencies                                                      |
| Unsupported Node version                                 | Use 24.24.0 via .node-version or NODE_VERSION; select build system v3                                         |
| Wrong site/no files                                      | Output directory is dist, not public or src                                                                   |
| Build configuration fails                                | Check HTTPS origin, explicit donation flag, invalid URLs and accidentally exposed credentials                 |
| Service-action warnings in an otherwise successful build | Expected while provider URLs are missing; complete section 2 before calling those features live               |
| check:production exits nonzero                           | This stricter readiness check still requires the missing live services                                        |
| Feature does not work after setting /api/...             | No API backend exists in this repository; implement it or use hosted provider URLs                            |
| Environment change has no effect                         | Rebuild/redeploy: Vite values are compiled into the browser bundle                                            |
| Refresh on a known path fails                            | Confirm all generated route HTML, _redirects and 404.html were uploaded from dist                             |
| Facebook blank                                           | Test without a content blocker and use the direct Page link; Facebook controls its own availability           |
| Real credential accidentally committed                   | Revoke/rotate it and remove it from history before uploading; .gitignore alone cannot undo a committed secret |

See docs/service-contracts.md for the optional API contracts. The credential scan
checks common secret signatures in project text and reachable Git history; it
is not a guarantee about encrypted/binary/archive contents.

## 11. Verification completed during this preparation

- Clean npm ci --include=dev succeeded in an isolated copy under Node 24.24.0.
- The actual production build succeeded without invented provider URLs.
- Production output: 71 files, approximately 1.23 MiB total; largest asset
  approximately 0.34 MiB; 42 known route HTML files.
- Public-output audit and lint passed.
- 32 unit/configuration/metadata tests and 31 browser scenarios passed.
- Wrangler 4.173.1's local Pages emulator served all 42 routes; redirects,
  response headers, real 404s, private/source-path exclusions, trailing-slash
  metadata and client-side indexing changes were verified.
- Credential-pattern scan found no likely secrets in 270 project text files
  and 156 reachable historical text blobs. No oversized text files were skipped.
  Binary/archive contents are outside that scan's scope.
- 13 ignore-rule examples passed; safe templates, runtime pin, lockfile and this
  guide remain eligible for Git. Generated captures/research are no longer in
  the current index; local copies and previous Git history were preserved.
- Production dependency audit reported zero known vulnerabilities.

These checks ran locally on Windows. A remote Linux Cloudflare build has not
been started because publishing was explicitly excluded. No source has been
pushed or committed by the assistant. The existing GitHub origin was not changed.
