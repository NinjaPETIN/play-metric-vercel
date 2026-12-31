# UX workspace refinements

The shared interaction layer is `app/product-interactions.css`: focus rings, control shapes, disabled states, dialog backdrops, touch handling, input sizes on mobile and short route transitions. It inherits the existing light/dark tokens. Seasonal rendering and snowfall are unchanged.

## Catalog continuity and quick view

A clean entry into Jugadores restores the last valid tab-local browser visit for that account and section (30 minutes). Explicit URL filters take priority. Stored URLs are reduced to allowed filters on the exact section path; external or unrelated destinations are discarded. Selection, density, loaded row count, scroll and the last previewed player use the existing bounded visit record.

The eye action is available in Jugadores, home player cards, followed players, saved notebook selections and ticket selections. Its native dialog opens as a side panel on desktop and a bottom sheet on mobile. It uses the existing authorized player endpoint and selection logic; no access tier is bypassed. Preview changes remain local until the user opens the full analysis. Injury tooltips render within a containing native dialog so they remain visible in the top layer.

## Activity

The bell opens in-app activity for the signed-in account. Followed team starts/finals use the shared live channel. Ticket transitions and optional followed-player availability are checked every 60 seconds while the document is visible, and on return. Each source establishes a baseline before producing transition notices; failed or stale readings do not produce success notices. Independent source failures preserve the other notices.

Categories can be enabled separately. Preferences live on this device and are account-scoped; the last 40 notices are tab-local, retained for up to seven days. There is no email, push delivery, sound, or contact with third parties. Logging out or switching identity does not display another account's activity.

## Notebook and tickets

Notebook history displays original projection, actual result and signed difference. The aggregate counts only finite, verified final results and keeps the original projection unchanged. No-participation, pending and unverified cases are excluded from error metrics.

Tickets show pending selections, unique tracked fixtures and finalized tickets. Live tickets sort first without modifying saved selections. The screenshot importer checks canonical selections (ignoring order) against existing tickets before creating another. This detects repeated selections, not an image hash; manual entry remains available for intentional separate tickets. Concurrent imports in separate tabs are not a global duplicate lock.

Sharing generates a PNG locally with player selections, line, fixture, recorded value and state. It omits the account name, private ticket title, ticket identifier, amounts and source capture. The user previews the exact image before downloading or copying it. No public link is created. It is a static image; future scores do not update an already shared PNG.

## Verification

`npm run check` and `npm run build` cover types, lint, domain invariants and production compilation. `scripts/verify-workspace-experience.mjs` exercises quick views, canonical restoration, explicit URLs, activity transitions/preferences, account isolation, themes, accessibility and moving snow. The ticket and notebook browser scripts cover their full save/edit/settlement/import/history flows with synthetic account endpoints intercepted only inside Playwright.
