# Homepage loading optimization — 21 December 2026

## What changed

- Server-rendered hero text, links and slide controls are unchanged. The hero displays an immediate lightweight service icon while the existing animation loads; optional motion starts only after the window load event, a short delay, and an idle callback (with a fallback for browsers that do not support it). Autoplay still pauses offscreen and in hidden tabs.
- Save-Data, 2G/slow-2G and reduced-motion visitors get manual carousel controls and a static illustration instead of automatic Lottie/video downloads. CMS image slides still render normally.
- English pages no longer eagerly import the Bengali dictionary; it is loaded when Bengali is selected, with cleanup for a quick language change.
- Desktop navigation no longer automatically prefetches every route, first-slide CMS images retain priority, PWA registration is deferred, and local Bengali fonts receive the existing public asset caching policy. Existing security and privacy headers are unchanged.

The default first-slide Lottie is 465,004 bytes and its shared WASM player is 1,753,301 bytes (2,218,305 bytes in total, before HTTP compression and caching). These bytes are no longer requested during the initial critical-loading window. On normal connections the original animation still loads afterward. This is not a claim of 2.22 MB lower total session traffic or a measured change in LCP.

## Validation and release

- Run `npm run check`, `npm test`, and `npm run build`.
- Run `tests/homepage-performance.e2e.mjs` per the existing Lighthouse remediation guide. It now checks the animation readiness marker and the reduced-motion no-download case.
- Compare production and preview using equivalent mobile and desktop Lighthouse settings in a clean browser. Check FCP, LCP, TBT, CLS, and request waterfalls. Confirm the first heading and CTA render before the optional WASM request and verify carousel switching, English/Bengali switching, navigation, and the PWA install prompt.
- Deploy only after verification, and rerun the audit on the production domain.

Local scheduler tests were executed successfully. Full build, browser regression and live before/after Lighthouse scores require the repository CI and/or a runnable deployment. The prior September Lighthouse scores in `docs/lighthouse-remediation.md` are historical and not a new baseline.
