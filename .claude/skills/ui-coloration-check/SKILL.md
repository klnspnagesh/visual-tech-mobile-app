---
name: ui-coloration-check
description: Rules for building and checking UI in visual-tech-mobile-app so screens, cards, headers, buttons, tabs, text and icons take the tenant's theme colours (body / header / tertiary, set per user, division or sponsor) and stay readable on any of them. Use whenever creating or changing any screen, component, button, modal, sheet, list row, tab bar, header or style under src/ (e.g. "develop a button", "add a screen", "build this modal"), when asked to "check the colours on new code" or "check coloration", and before raising a PR that touches UI.
---

# UI that follows the tenant's theme colours

Every tenant (and every user, from their Profile) picks three colours, and the
app is painted with them, the same as web. A screen built with fixed colours
looks fine on the default white/blue theme and breaks on a dark or brightly
coloured one: white panels, black text on a dark header, invisible icons. New
UI must read on any colour, without changing how the default theme looks.
The "Tenant coloration" section of `src/theme/README.md` explains the system;
read it first.

## The three colours

`const themeColors = useThemeColors();` (from `src/theme`) gives the palette.
Outside a component, `getThemeColors()`.

| Key | Paints | Text/icons on it |
| --- | --- | --- |
| `body` | screens, cards, sheets, inputs | `bodyText` |
| `header` | header bars, modal title bars, filled buttons | `headerText` |
| `tertiary` | the active state: focused tab, underline, selected item, pressed button | `tertiaryText` |

The text keys are computed black or white for their fill. **Never pair a theme
colour with a fixed text or icon colour**, and never the other way round.

## Building new UI - write it right the first time

- **No hex literals or colour names** (`'#fff'`, `'white'`, `'#050709'`) in new
  code. Neutral and status colours come from `src/utils/Colors.js`; theme
  colours come from `useThemeColors()`. Don't use `Colors.blue7` for the active
  state in new code: it is the default tertiary, not the tenant's.
- **Screens and cards**: plain react-native `View` / `ScrollView` / `FlatList` /
  `Pressable` / `TouchableOpacity` with a white background are painted with the
  body colour automatically (`SurfaceTint.js`). Keep using `Colors.white` for
  them; don't paint `themeColors.body` by hand on these.
- **Text and icons on the body**: leave text colour unset or a neutral
  (`Colors.black`, a grey); neutral ink is repainted to read on the body
  automatically. Coloured ink (links, statuses, a red `*`, "in stock" green)
  keeps its colour, so use it only for meaning.
- **Things the wrappers can't see**: `SafeAreaView` from
  react-native-safe-area-context, `Animated.View`, react-native-paper
  components, and other third-party views are not wrapped. A screen's root
  `SafeAreaView` with `Colors.white` stays white while its text turns
  body-coloured, so the screen goes blank on a dark body: paint it
  `themeColors.body` (see `EstimateEditSectionsScreen.jsx`). For the others,
  paint `themeColors.body` and wrap the content in `<BodySurface>` (or
  `<Surface color={fill}>` for another fill) so the text inside reads.
- **Header bars and modal title bars**: use `ModalHeader`
  (`src/components/molecules/ModalHeader.jsx`). Nodes you pass into it (title,
  `right` actions, vector `closeIcon`) use `Colors.modalHeaderText`; the bar
  swaps that for `headerText`. A sheet's header is its top edge: give it the
  sheet's corner `radius` and draw a drag handle on the bar, not in a white
  strip above it (see `CartPreviewModal.jsx`). A hand-built bar: `header` fill,
  `headerText` text, icons in `<SvgTint color={headerText} surface={header}>`.
- **Buttons**: `DynamicButton` or `ThemedPressable` (they paint `header`, and
  `tertiary` while pressed). A hand-built button gets its colours from
  `buttonPaint(themeColors, pressed)` and wraps its content in
  `<Surface color={fill}>` so the computed text colour is not repainted.
  A row of `DynamicButton`s (modal footer actions) goes in `DynamicButtonGroup`
  (`src/components/molecules/DynamicButtonGroup.jsx`); it only lays them out and
  leaves their theme colours alone (layout rules in `ui-scaling-check`).
- **Active / selected state** (tabs, underlines, selected chip or row,
  segmented control): `tertiary`. The active icon, its label and its underline
  all use the same colour (`TopTabsTabBar.js`, `TopCustTabsNavigation.js`,
  `TopEquipTabsNavigation.js`). A filled selected item uses `tertiaryText` on it.
- **Icons**: `.svg` on a theme fill goes inside `<SvgTint color={...Text}
  surface={fill}>`. Vector icons get `color={themeColors.<fill>Text}`. PNG/JPG
  icons are never tinted: give them `tintColor` where they sit on a theme
  colour. A popover or menu opened from a tinted bar wraps its content in
  `<SvgTintReset>` so its icons keep their own paint.
- **Colours the app doesn't choose** (avatars, user-picked tag and status
  colours, chart series): compute the text with
  `getContrastTextColor(background)`.
- **Overlays that are not a `<Modal>`** (a Paper `Portal`, a tooltip): wrap
  the content in `<ModalEdge>` (`src/theme/SurfaceTint.js`) so the card keeps
  its edge on a body-coloured screen.
- **testIDs** are unchanged by colour work: never rename or remove one (see the
  `ui-scaling-check` skill, which also applies to every UI change).

## Team decisions to respect

- Never commit or stage; leave changes uncommitted for the developer.
- The default theme (white body, `#4189CD` header, `#1A60A3` tertiary) must
  look exactly as before: a colour change shows only under another tenant's
  colours.
- On a redesign, comment out the replaced code instead of deleting it.
- Don't undo a teammate's deliberate colour choice (check `git log` first);
  raise it instead.
- Preserve each file's line endings and BOM.

## Checking new code ("check the colours on new code")

1. Find it: everything not yet on `origin/Feature` plus uncommitted work -
   `git fetch origin && git diff --stat $(git merge-base HEAD origin/Feature) -- src`
   - or the range the user names. Keep screens, components, navigation and
   styles; skip stores, services, DB code and HTML/PDF generators (`*Pdf.js`).
2. Search the changed lines for fixed colours:
   `git diff $(git merge-base HEAD origin/Feature) -- src | grep -E "^\+.*(#[0-9a-fA-F]{3,8}\b|'white'|'black'|Colors\.blue7)" | grep -vE "^\+\s*(//|\*|\{/\*)"`
   (the second grep drops commented-out code).
   For each hit, and for every `backgroundColor`, `color`, `tintColor` and
   `borderColor` in the changed code, check it against the rules above and fix
   what doesn't follow them. A fill and the text/icons on it must come from
   the same palette pair.
3. Verify in code: `npx eslint` on each changed file shows no new errors or
   warnings compared with the `git show HEAD:<file>` version; `npm test`
   (includes `theme-colors-test.js` and `theme-body-surface-test.js`).
4. Verify on a device, the only real check for colour: Profile -> **Details**
   -> colours, save a dark body (e.g. `#1E1E1E`), a light header (e.g.
   `#F2D16B`) and a bright tertiary (e.g. `#E0218A`), then open every changed
   screen and modal. Look for white panels, unreadable text and invisible
   icons. Then **Reset to Defaults** and check nothing changed on the default
   theme.
5. Report per area: what was fixed and why, what was checked and fine, anything
   outside scope worth raising (e.g. an untouched file still on
   `Colors.blue7`). Say plainly if nothing was checked on a device.
