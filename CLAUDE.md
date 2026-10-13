# CLAUDE.md

Guidance for Claude Code in visual-tech-mobile-app.

## Definition of done: dynamic, permission-gated, automated

This holds across every 9 Pack repo and sits alongside this repo's own rules above. Where the two
conflict, the repo-specific rule wins. Every feature meets all three before it is done. Report a gap
as a bug; don't build around it.

1. **Nothing static.** No page, settings screen, option list, threshold, label or role name is
   hardcoded, and no organisation-level setting lives only in the browser (`localStorage` /
   `sessionStorage`). Organisation config is stored server-side and edited from the app's Settings.
   Per-user conveniences (a collapsed panel, a remembered tab) may stay in the browser.
2. **A permission per piece.** Every page, section, tab, action and field has its own permission key
   that roles grant or deny, with per-user overrides, editable from the role/permission settings. Never
   gate on a hardcoded role name or username, and **enforce the same key on the server/API**, not only
   in the UI. Settings may differ between products; the functionality must be the same.
3. **Automated.** Ship end-to-end tests for the feature: Playwright for web surfaces, Appium for mobile
   surfaces. Cover the **denied** path as well as the allowed one. Every new interactive control gets a
   stable automation id (`itemid` on web, `testID` on mobile).

See the `9-pack-conventions` skill (9-pack-agents plugin) for the shared conventions behind these rules.
