# Research controls and continuity

The global search uses a deterministic Spanish intent parser. It shows the recognized filters before explicit navigation. Unrecognized text remains a literal name/team query. Today is the Argentina calendar day and includes only fixtures with a confirmed start time, excluding canceled/postponed/suspended status text. Calendar failure remains visible. Minute conditions apply to average minutes in the catalogue, with editable strict/inclusive comparison.

Filter dialogs preview the current sample versus the draft using the existing researchSummary / playerBrowserRows functions. A different season or competition requires loading that source before showing comparable metrics. No missing values are treated as zero.

Undo and redo are account-scoped, tab-local, canonical URL selections, bounded to 25 entries / 24 hours. Search typing coalesces within 900 ms. New changes branch from the restored state. Ctrl/Cmd Z and Shift Z work outside editable fields and dialogs. Loading a local or cloud version does not automatically mutate a shared analysis.

Saved desk selections retain up to 20 versions atomically inside the existing compare-and-swap payload. The history endpoint requires authentication and ownership; public desk DTOs exclude versions. Existing desks begin retaining history on their next edit; there is no reconstructed past history.

Ticket support context comes only from an exact fixture/team/unique normalized player match in the boxscore. Minutes, field goal attempts and fouls remain null when missing. Stale support context remains labeled as the last reading.

Offline copies are explicit downloadable, self-contained HTML snapshots, not a service worker or a promise that the app works offline. They contain only the chosen statistical sample, player identity, filters and source/save dates. No account names, notes, tokens or tickets are exported. They make no network requests until the user follows the reopen link. Up to 10 copies are remembered per account/browser for re-download; files already downloaded are controlled by the user. Server-side/private APIs are not cached. Copies do not update live.

Presentation settings are available through Account > Lectura y colores. Theme/snow behavior is unchanged.

Validation: tests/research-actions.test.ts, ticket support assertions, scripts/verify-research-actions.mjs at desktop/tablet/mobile widths in both themes, plus existing workspace/ticket regression checks. Browser fixtures use synthetic data and accounts only.
