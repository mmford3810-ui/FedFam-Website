# FedFam Facebook timeline

The homepage section remains between “What brings you here?” and “How we got here”.

It embeds Meta's official Facebook Page Plugin with the timeline tab for the
user-supplied public FedFam Page:

https://www.facebook.com/2285419935113256

The Page was verified in a real Chromium browser: the official plugin returned
HTTP 200, displayed FedFam's identity, and rendered recent posts. This is a live
Facebook-hosted feed, replacing the earlier manual snapshot placeholder.

Visitors can scroll through posts inside the 700px-tall embed, refresh the feed,
visit the Page, or open the separate national Facebook group. The Page feed does
not include posts from the group.

## How it works

- No paid widget, API key, account setup, copied posts, or Facebook SDK is needed.
- The iframe uses `https://www.facebook.com/plugins/page.php`, `tabs=timeline`,
  and the public Page URL. The embed keeps Facebook's native styling; the
  surrounding section keeps the existing website theme.
- A ResizeObserver measures available width and recreates the plugin when needed,
  up to Meta's 500px maximum. The website stays usable at mobile sizes.
- **Refresh feed** remounts the iframe, requesting the timeline from Facebook
  again. It does not promise instant streaming updates without a reload.
- The website cannot inspect cross-origin iframe content or reliably determine
  whether Facebook showed posts, a sign-in prompt, or a restriction message.
  A frame load event is not treated as proof that posts are visible.
- Direct links remain available outside the frame if Facebook or a content
  blocker prevents the feed from rendering.
- Facebook controls timeline availability, cookies, sign-in requirements, and
  any country/age restrictions. Internet access is required.

The production header generator and standalone client preview server allow only
`https://www.facebook.com` as the additional frame source. No external scripts
are permitted to run in the website's own origin. The draft privacy text now
accounts for Meta's embedded content.

The previous snapshot data, update script, and snapshot-only tests were removed.
Existing client ZIPs are unchanged; rebuild/repackage before sending a new review
copy containing this feed.

Reference: https://developers.facebook.com/documentation/plugins/page-plugin
