---
name: ui-scaling-check
description: Rules for building and checking UI in visual-tech-mobile-app so text and icons follow the text/icon size setting and every control has an automation testID. Use whenever creating or changing any screen, component, button, modal, list row, header or style under src/ (e.g. "develop a button", "add a screen", "build this modal"), when asked to "check the fontSize and IconSize on new code", and before raising a PR that touches UI.
---

# UI that follows the text/icon size setting

Text and icons in this app follow the user's size setting (device font size x
Settings -> Adjust Icon/Text): text up to ~2.25x, icons up to ~1.7x. UI must
keep working at those sizes on Android and iOS, phones and tablets, without
changing the default-size design, and every control must keep an automation id.
`src/theme/README.md` explains the system; read it first.

## Building new UI - write it right the first time

- **Text**: plain `Text` with `theme.fontSize` tokens; it scales on its own.
  Never a literal `fontSize` number.
- **Icons**: `.svg` assets or vector icons at `theme.iconSize` sizes; they scale
  on their own. Never `size={scaleIconBox(...)}` on a vector icon (scales it twice).
- **A fixed-size box around an icon** (icon button, badge, circle, toggle):
  size it with `scaleIconBox()` (`src/utils/Values.js`) at render, in a
  component that calls `useFontSize()` (`src/components/FontSizeContext.js`) so
  it re-renders - never in a module-level `StyleSheet.create`. Or use
  `minWidth`/`minHeight`. PNG/JPG icons don't scale by themselves: size them
  with `scaleIconBox()` too. Photos/thumbnails/logos keep their fixed size.
- **A box holding text**: `minHeight`, never `height`.
- **Rows** that can overflow at 2x text: `flexWrap: 'wrap'` and/or
  `flexShrink: 1` on the text. `flex: 1` alone does not reliably shrink here -
  use `flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0`. Icons and buttons
  beside text get `flexShrink: 0`. Amounts/prices stay whole; the label beside
  them wraps.
- **Chrome labels** (button labels, chips, tab labels, fixed-width table cells):
  `numberOfLines={1}` + `adjustsFontSizeToFit` + `minimumFontScale={0.5}`.
  **Long variable titles** (file, workflow, estimate, record names): trim with
  `numberOfLines` + `ellipsizeMode="tail"` - never shrink-to-fit.
- **Modals / sheets**: put the body in a `ScrollView` so it fits at 2x text,
  with the primary buttons always reachable.
- **Rows of action buttons** (modal footers, Cancel/Save, Discard/Keep): wrap the
  `DynamicButton`s in `DynamicButtonGroup`
  (`src/components/molecules/DynamicButtonGroup.jsx`). Each button takes an equal
  share of the row (`flex: 1`) and the group's `gap` (default 10) sets the
  spacing, so don't give the buttons a fixed `width`, `marginHorizontal` or
  `justifyContent: 'space-between'` spacing; pass layout (padding, top margin)
  through the group's `style`. The `DynamicButton` label is `theme.fontSize.base`
  and wraps inside its share at large text - don't override its `fontSize`.
  Single buttons and buttons that aren't `DynamicButton` stay outside the group.
- **Single-line Android inputs with a long placeholder**: use the
  `src/components/atoms/InputPlaceholder.js` overlay (CustomTextInputField,
  FormTextInput, Search and MapModal already do).
- **Header bars**: wrap only the bar row in
  `<ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>`
  (`src/theme/ScaleLimit.js`); size icon boxes inside it with
  `useLimitedIconScale()`. Never move header actions into a ⋮ overflow menu.
- **Avatars**: `src/components/atoms/Avatar.js`, never react-native-paper's Avatar.
- **testIDs**: every button, input, switch and pressable row gets `testID` from a
  constant in `src/utils/AutomationTestId.js`, plus `accessible={true}` and an
  `accessibilityLabel` of the same value. Never rename or remove an existing id
  or its label (visual-tech-appium uses them). Display-only Text: `testID` only.
  `CustomText` passes `testID`/`accessible`/`accessibilityLabel` through.
- **Wrappers**: a Pressable/Touchable (accessible by default) or any
  `accessible` element that contains other controls - cards, collapse headers -
  must be `accessible={false}` (keep its testID) - otherwise iOS hides the
  controls inside from VoiceOver and Appium.
- **Colours**: fills, text and icons follow the tenant's theme colours; see the
  `ui-coloration-check` skill.

## Team decisions to respect

- Never commit or stage; leave changes uncommitted for the developer.
- The floating AI button may overlap content by design - never move or pad
  layouts to avoid it.
- WoStatusUpdateModal / WoStatusUpdateModal2 keep their fixed 2/3/5-column grid
  at large text.
- The default-size design must not change: prefer floors (`minHeight`,
  `minWidth`) and growth that is zero at the default size.
- Don't undo a teammate's deliberate style choice (check `git log` first);
  raise it instead.
- Preserve each file's line endings and BOM.

## Checking new code ("check the fontSize and IconSize on new code")

1. Find it: everything not yet on `origin/Feature` plus uncommitted work -
   `git fetch origin && git diff --stat $(git merge-base HEAD origin/Feature) -- src`
   - or the range the user names (e.g. since the last scaling fix commit). Keep
   screens, components, navigation and styles; skip stores, services, DB code
   and HTML/PDF generators (`*Pdf.js`).
2. Review each changed screen/component against every rule above, and fix what
   doesn't follow it. Add any new testID constants to `AutomationTestId.js` and
   check every `*_test_ids.x` used in the changed files resolves.
3. Verify: `npx eslint` on each changed file shows no new errors or warnings
   compared with the `git show HEAD:<file>` version; `npm test`; no temporary
   files left.
4. Report per area: what was fixed and why, what was checked and fine, anything
   outside scope worth raising. Say plainly if nothing was checked on a device.
