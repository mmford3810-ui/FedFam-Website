# Deployment guide

The current, beginner-friendly GitHub and Cloudflare Pages instructions are in
[DEPLOYMENT.md](../DEPLOYMENT.md) at the repository root.

Use that document for the exact build command, output/root settings, Node pin,
environment variables, service action items, GitHub upload, Pages setup, domain
cutover, verification and rollback.

The production asset build is separate from the stricter launch-readiness check:
missing newsletter, shop and member URLs remain action items and leave their
current unavailable states intact. Stripe is intentionally deferred. No hosting
deployment, Git push, account creation, DNS edit or Wix change was performed.
