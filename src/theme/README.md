# Styling architecture

Everything about how the app is sized lives here: the design tokens, and the
machinery behind the user-facing **Settings → Adjust Icon/Text** setting.

## The size setting

The user can grow or shrink all text and all icons from Settings -> Adjust
Icon/Text. Text and icons are two independent settings, stored per device, and
they persist until the app is uninstalled.

A step is applied as a **ratio**, not a flat offset:

```
text scale = (FONT_BASE_PX + STEP_PX * step) / FONT_BASE_PX
icon scale = (ICON_BASE_PX + STEP_PX * step) / ICON_BASE_PX
```

So the two reference sizes land exactly on `base + step * STEP_PX`, and
everything else moves by that same percentage — a 10px caption and a 22px
heading keep their relationship instead of converging on one size.

### Step size is per device

| Device | `STEP_PX` | One step on 16px body text |
| ------ | --------- | -------------------------- |
| Phone (iOS + Android) | **0.5** | 16 → 16.5 |
| Tablet / iPad | **1** | 16 → 17 |

A phone has no spare width: a whole pixel on a 16px base is a 6.25% jump, which
is enough to push a label onto a second line in a dense row. Half a pixel lets
someone find a size that still fits. Tablets have the room, so they step by a
whole pixel and reach a given size in half the presses.

Both reach the same range, `STEP_RANGE_PX` (4px, so +/-25% on body text):
a phone in 8 presses each way, a tablet in 4. Widening the range by adding
presses rather than enlarging the step means a step someone already saved
keeps its exact size.

`isTablet()` measures the **shorter** screen edge, so the step does not flip on
rotation. It is resolved once when `scaleConfig` is imported; a tablet dragged
narrow in split-screen keeps the step it started with, which is not worth
making every stylesheet reactive for.

`STEP_PX`, `STEP_RANGE_PX` and the two reference sizes in
[`scaleConfig.js`](./scaleConfig.js) are the entire tuning surface. The tests
assert the *mechanism* (one step moves a reference size by exactly `STEP_PX`,
scaling stays proportional, a phone steps finer than a tablet), so they hold
whatever you tune those to.

## How the setting reaches the whole app

Nothing at a call site multiplies anything. Scaling happens once, at the leaf:

| Layer                | Covers                                      | File |
| -------------------- | ------------------------------------------- | ---- |
| `Text` / `TextInput` | every string, **and every vector icon**     | `ScaledText.js` |
| `Svg`                | every `.svg` asset icon                     | `ScaledSvg.js` |
| `scaleIconBox()`     | fixed-size Views/Images that *wrap* an icon | `../utils/Values.js` |

`installScaling.js`, imported at the top of `index.js`, replaces react-native's
`Text` and `TextInput` exports with the wrappers. React Native declares its
exports as configurable lazy getters, so they can be redefined; screens read
`Text` off that object at render time, which is why all 251 files using a raw
`<Text>` are covered without being edited.

Two consequences worth knowing:

- **`React.memo` cannot block it.** Each wrapper subscribes to the store
  itself, so a memoised ancestor that skips re-rendering is irrelevant.
- **Vector icons come along for free.** `react-native-vector-icons` draws a
  glyph as a `<Text>` whose `fontFamily` is the icon font. The wrapper spots
  that (`scaleConfig.isIconFontFamily`) and scales it on the *icon* setting
  rather than the text one. `react-native-paper` icons route through the same
  library, so they are covered too.

`.svg` assets are handled by a `resolveRequest` rule in `metro.config.js` that
points `react-native-svg` at `ScaledSvg.js` — but **only for imports coming
from a `.svg` file**. Hand-written `react-native-svg` code (the chart screens)
keeps the real `Svg` and is not resized by an icon setting.

### The one thing that is not automatic

A `View` or `Image` with a fixed `width`/`height` that *contains* an icon.
Nothing scales those, and a fixed box around a grown icon clips it. Pass those
through `scaleIconBox()`:

```js
avatar: iconSize => ({
  width: scaleIconBox(IconSizes.LARGE),
  height: scaleIconBox(IconSizes.LARGE),
}),
```

It reads the live scale, so it must be called from inside a style factory that
runs on every render — not from a module-level `StyleSheet.create`, which only
ever runs once. The component re-renders because it reads `useFontSize()`.

### Why style factories still take a `fontSize` / `iconSize` argument

`increaseFontSize()` and `increaseIconSize()` are gone — sizes are now written
plainly (`fontSize: FontsValues.SMALLSEMI`) and scaled by the wrappers.

What remains is the threading: `styles.row(iconSize)`, and `iconSize` passed
down as a prop. Many of those parameters now look unused, but the pattern is
load-bearing wherever the factory calls `scaleIconBox()`. The step value
changes whenever the user changes the setting, which re-renders the component
and re-invokes the factory so `scaleIconBox()` reads the new scale. Removing
the argument would freeze those icon containers at their launch size.

## Tokens

```js
import {theme} from '../theme';

title: {
  fontSize: theme.fontSize.lg,
  fontFamily: theme.fontFamily.bold,
  marginBottom: theme.spacing.sm,
  borderRadius: theme.radius.base,
},
```

| Token               | Scale                                            |
| ------------------- | ------------------------------------------------ |
| `theme.fontSize`    | `xxs` 10 … `base` 16 … `display` 30               |
| `theme.iconSize`    | `xxs` 13 … `base` 24 … `giant` 60                 |
| `theme.spacing`     | 4pt grid, `none` 0 … `huge` 40                    |
| `theme.radius`      | `none` 0 … `pill` 999                             |
| `theme.fontFamily`  | `regular` / `medium` / `bold` / `black` / `base`  |
| `theme.lineHeight`  | multipliers (`tight` 1.2 … `relaxed` 1.6)         |
| `theme.fontWeight`  | `light` 300 … `heavy` 800                         |
| `theme.control`     | button/input sizing — see below                   |

**Always go through the `theme` namespace, never `import {fontSize}`.** Most
style factories in this codebase take a `fontSize` or `iconSize` *parameter*
(`headertext: fontSize => ({...})`), which shadows a module-level import of the
same name — `fontSize.base` would silently become `undefined.base` at runtime.
142 of the 175 files migrated off `FontsValues` had exactly that shape. The
named exports still exist for the theme's own internals; application code uses
`theme.`.

Write tokens plainly and let the wrappers scale them.

### `pxNN` entries

Alongside the named steps you will see entries like `fontSize.px17` and
`iconSize.px44`. Those are sizes the app already used that sit between steps of
the design scale. They exist so retiring `FontsValues` / `IconSizes` was
pixel-for-pixel rather than a redesign. Prefer a named step in new code, and
snap a `pxNN` to its nearest neighbour when you are next in that screen — and
when Figma confirms the intended value.

### What was retired

These are **gone** from `src/utils/Values.js`, along with all ~3,150 of their
call sites. Every number they held now lives in `src/theme/tokens`.

| Retired | Replaced by |
| ------- | ----------- |
| `FontsValues` | `theme.fontSize` |
| `IconSizes` | `theme.iconSize` |
| `FontsFamily` | `theme.fontFamily` |
| `LettersSpacing` | `theme.letterSpacing` |
| `FontWeight` | `theme.fontWeight` |
| `FontStyle` | `theme.fontStyle` |
| `RadiusValues` | `theme.radius` |
| `increaseFontSize()` / `increaseIconSize()` | nothing — the wrappers scale automatically |

Their names could not be trusted: `SMALLSEMI` (15) was bigger than `SMALL`
(14), `EXTRALARGE` (23) smaller than `SIZE25`, every `SOFIAPRO*` family pointed
at Roboto, and `LettersSpacing.EMTIGHT` (0.8) was the *widest* value in the set.
Two keys did not exist at all and silently resolved to `undefined`
(`FontsValues.FONT30`, `FontWeight.NORMAL`).

`__tests__/theme-tokens-test.js` pins every migrated value to what it rendered
before, so the swap is provably pixel-for-pixel.

### What is deliberately still a literal

Every `fontSize` in the app is a token — there are zero numeric literals left.
Icon sizes are tokenised too, except for 24 props that are **not icon glyphs**
and so do not move with the icon setting:

| Left alone | Why |
| ---------- | --- |
| `<ActivityIndicator size={…}>` | a spinner, not an icon |
| `<Avatar.Text size={…}>` (`atoms/Avatar`), `<Badge>`, `<Image>` | fixed containers — they are Views, so the wrappers never touch them. Writing `theme.iconSize.*` here would imply they scale when they do not. Use `scaleIconBox()` if you want one to track the icon setting. |
| anything above 120px | artwork, not an icon. `ScaledSvg` applies the same threshold (`MAX_SCALED_SVG_PX`). |

`paddingValues` and the string-alias objects (`alignProps`, `FlexProps`,
`JustifyContentProps`, `ModalPositions`, …) also remain in `Values.js`.
`paddingValues` holds off-grid numbers (3, 5, 7, 13, 18) that cannot map onto
the 4pt `spacing` scale without moving layout, and the alias objects merely
rename string literals (`alignProps.ITEMSCENTER` is `'center'`). Neither
duplicates a token.

## The device font settings

### Font size: followed

Text follows the device's own font size (iOS Text Size / Dynamic Type,
Android Font size) on every iPhone, iPad, Android phone and tablet, on top of
the in-app step:

```
text size = declared fontSize x in-app step x osTextScaleFor(device font scale)
```

`osTextScaleFor` (`scaleConfig.js`) bounds the device factor:

- **never below 1** - a device set smaller than default does not shrink the app;
- **never above `MAX_OS_FONT_SCALE` (2)** - Android's maximum. Only iOS's Larger
  Accessibility Sizes (up to 3.6x) are capped.

The device size is where Adjust Icon/Text starts from, whatever the device is
set to: step 0 draws exactly the device size, and Larger / Smaller move from
it. The ceiling on what is drawn (`MAX_TEXT_SCALE` / `MAX_ICON_SCALE`) is the
device ceiling times `APP_HEADROOM` (1.125) - 2.25x text, about 1.69x icons -
so Larger still has room on a device already at its largest size, then the
modal disables it.

### Chrome: grows a little, then stops

A header bar is one row with a fixed set of controls; at 2x its title and
icons cannot all fit, and hiding actions in a menu changes the design. So,
like iOS and Android's own navigation bars, the bar grows with the settings
only up to a limit, while the screen content below it keeps growing fully:

```jsx
<ScaleLimit text={1.3} icon={1.3}>...header bar...</ScaleLimit>
```

Every Text, TextInput, icon glyph, `.svg` icon and `atoms/Avatar` inside is
drawn at most that many times its designed size; Smaller still applies, and
nested limits keep the tighter one. A popover opened from the bar
(`AnchoredPopover`) lifts the limit again with `ScaleLimitReset`, because a
menu is content. `scaleIconBox()` is not limited - inside a limited region,
size an icon box with `useLimitedIconScale()` or give it no fixed size.
Used by the home header (`molecules/Header`).

`<ScaleLimit exact text={a} icon={b}>` draws a region at exactly that size
instead. The Adjust Icon/Text modal uses it to stay at the device size while
the user presses Larger / Smaller, so its buttons hold still; only the "A" and
logo previews, and the "largest size" note, follow the setting.

It is applied by the wrappers in JS, not by React Native: `allowFontScaling`
is still forced to `false` so the OS factor cannot apply twice. That is also
what lets it skip icons - icon glyphs scale on the icon setting only, because
an icon box does not grow. The store follows `Dimensions` `change`, so a new
device setting applies without a restart.

A call site can still use React Native's own props on a `Text` / `TextInput`:

| Prop | Effect |
| ---- | ------ |
| `allowFontScaling={false}` | ignore the device size (decorative glyphs - e.g. the passcode dots) |
| `maxFontSizeMultiplier={n}` | follow it only up to `n` (e.g. the work order tab labels, 1.2) |

### Making layouts survive it

What the wrappers handle for you, once text is scaled up:

- a `Text` / single-line `TextInput` with a fixed `height` gets it turned into a
  `minHeight` (and `width === height` badges into `minWidth`), so it grows
  instead of clipping. A multiline input keeps its box and scrolls.
- on Android, a single-line `TextInput` defaults to `numberOfLines={1}`.

What you still do at the call site:

| Symptom | Fix |
| ------- | --- |
| text clipped by a fixed-height **parent** `View` | `height` -> `minHeight` |
| a row runs off the screen | `flexWrap: 'wrap'` on the row, `flexShrink: 1` on the text |
| a column squeezed to a sliver by its neighbour | `minWidth` on it and `flexWrap` on the row, so the neighbour drops below |
| content taller than a modal | put everything below the title in the `ScrollView` |
| header titles, tab labels, fixed-width table cells | `numberOfLines={1}` + `adjustsFontSizeToFit` - chrome, not content |
| something positioned `absolute` over text | lay it out in flow beside the text |
| long Android placeholder wraps and clips | see `CustomSearchDropdown` - drawn as one ellipsized `Text` |

### Bold text: undone

| OS setting | Undone by |
| ---------- | --------- |
| iOS Bold Text | JS, in `ScaledText.js` (`unboldSystemWeight`). The store follows `AccessibilityInfo.isBoldTextEnabled` / `boldTextChanged`; while it is on, system-font text asks for one weight lighter, which iOS's one-up bump lands back on the designed weight (Medium has no exact inverse and comes out Regular). Bundled fonts - the app's Roboto, icon fonts - are never changed by Bold Text and are left alone. |
| Android Bold text (12+) | `MainActivity.attachBaseContext` pins `fontWeightAdjustment` to 0. JS cannot see this setting, and TextView applies it at draw time, after React Native has measured. |

### Changing a device setting no longer crashes the app

Android recreates the activity when Font size, Bold text, Display size or the
language changes. `MainActivity.onCreate` passes `null` to `super.onCreate`, as
react-native-screens requires - passing the saved state made it try to restore
its fragments and crash ("Screen fragments should never be restored").

### Avatars

Initials sit in a fixed-size circle, so they keep their designed size: use
`Avatar.Text` from `src/components/atoms/Avatar.js`, not straight from
react-native-paper. It caps the device font size for the label and fixes
paper's `lineHeight: size / fontScale`, which assumes React Native's own font
scaling.

Images and SVG icons are sized in dp/pt, so the font settings never reach
them. What does resize them is Android **Display size** and iOS **Display
Zoom**, which change the screen's logical size rather than fonts; those are
left alone and absorbed by `scale()` / `moderateScale()` below.

## Device sizing vs the user setting

These are two different axes and they are kept apart:

| Axis | Driven by | Applied by |
| ---- | --------- | ---------- |
| User setting | Adjust Icon/Text | the wrappers, automatically |
| Device size | screen dimensions | `scale()` / `moderateScale()` from [`../utils/Responsive.js`](../utils/Responsive.js), written at the call site |

`scale()` measures against the **shorter edge** of the viewport, so a screen
gets the same padding whichever way the device is held. That matters because
spacing usually lives in a module-level `StyleSheet.create`, which runs once at
import: scaling off `width` meant a phone launched in landscape got 2.16x the
padding it gets in portrait, and it could never correct itself on rotation.
Phone-portrait — the design baseline — is unchanged by this.

When a component needs the *live* orientation or dimensions (a layout that
genuinely differs between portrait and landscape), use the `useResponsive()`
hook rather than the plain functions, because it re-renders on rotation:

```js
const {isLandscape, isTablet, width} = useResponsive();
<View style={[styles.card, isLandscape && styles.cardLandscape]} />
```

Most of the app's padding and margin is still written as plain numbers
(~3,500 of them). Those are deliberately left alone: routing them all through
`scale()` would change the layout of every screen on every device. Use the
`spacing` tokens and `moderateScale()` in new code, and convert a screen's
values when you are already working on it.

`FontsValues`, `IconSizes` and `FontsFamily` in `src/utils/Values.js` are
deprecated, but still imported by ~176 files. They are now derived from these
tokens, so each number is defined once. `__tests__/theme-tokens-test.js` pins
their resolved values — if you change a token and that test fails, you were
about to resize screens across the app.

## Tenant coloration

The mobile port of the web app's `features/theme/theme.js`. The `/auth/login`
response carries three sets of theme colours, and each colour resolves on its
own to the first valid one of:

1. the **user's** (`user_setting.setting_data.colors`: `user_primary_color` /
   `user_secondary_color` / `user_tertiary_color`, saved from web's User
   Profile and User Setup; a response without `user_setting` keeps them)
2. the **division's** (`color_primary` / `color_secondary` / `color_tertiary`)
3. the **sponsor's** (`sponsor_color_*`)
4. the application default (`#FFFFFF` / `#4189CD` / `#1A60A3`)

The field names live in one place: `USER_SETTING_COLOR_FIELDS` and
`LOGIN_COLOR_FIELDS` in `themeColors.js`.

The roles are the same as web's:

| Login colour      | Palette key | Paints | Web variable |
| ----------------- | ----------- | ------ | ------------ |
| `color_primary`   | `body`      | screen and card surfaces | `--bodycolor` |
| `color_secondary` | `header`    | the header bar and filled buttons | `--headercolor` |
| `color_tertiary`  | `tertiary`  | the active nav state: focused tab, underlines | `--tertiarycolor` |

Each has a computed text colour (`bodyText`, `headerText`, `tertiaryText`):
black or white, whichever reads on it. Never pair a tenant colour with a fixed
text colour.

Hyperlink text on the body (underlined "Workflows(8)", a customer phone, a
manual name) uses `link`: the secondary (`header`) colour, mixed toward
`bodyText` until it has 3:1 contrast with the body. Tertiary drawn on the body
(an active tab label, an accent line) uses `tertiaryInk`, built the same way;
as a fill keep `tertiary` + `tertiaryText`. Don't use `Colors.LINK`,
`Colors.LibText` or `Colors.blue7` for link text.

```js
const themeColors = useThemeColors();
<View style={{backgroundColor: themeColors.header}}>
  <SvgTint color={themeColors.headerText} surface={themeColors.header}>
    <SearchIcon />            {/* repainted to read on the header */}
  </SvgTint>
</View>
```

`<SvgTint>` is how an icon takes its colour from the surface it sits on. Our
`.svg` assets have hard-coded fills, so inside an `SvgTint` the `Svg` wrapper
repaints them: ink goes to `color`, and light detail lines go to `surface`.
Outside one, nothing changes.

`ModalHeader` (every modal's title bar) is themed the same way as web's
`.modal-header`: `header` fill, `headerText` title and icons. Content a caller
passes into it (a node title, `right` actions, a vector `closeIcon`) should be
coloured `Colors.modalHeaderText`; inside the bar that token becomes
`headerText`.

Buttons follow web's `.cmnbtn`: filled with `header` and its `headerText`, and
`tertiary` while pressed. `DynamicButton` does this itself (unless the caller
gives it its own `backgroundColor`); a hand-built button gets the same colours
from `buttonPaint(useThemeColors(), pressed)`.

The store (`src/store/themeColorStore.js`) is set in `applyLoginResponse` and
cleared on logout. It persists only the three sources and always recomputes the
palette from them.

### The user's own colours (User Profile)

Same as web's User Profile, the user edits their three colours on the
Profile's **Details** tab (`ProfileUser/components/utils/UserColorsSection.jsx`
and `UserColorPickerModal.jsx`). They load from `usersetting/fetch`
(`setting_data.colors`) and the Details Save posts them with
`mergeUserSettingAsync` (`UserService.js`), then calls `setUserThemeColors`, so
the app re-themes at once. **Reset to Defaults** sets the colours that apply
without the user's (division, then sponsor, then default:
`useUserColorDefaults`). As on web, no two of the three may be the same.
The picker matches web's SketchPicker: a saturation/brightness panel and a hue
bar (react-native-svg gradients, dragged with a `PanResponder`), a preview,
Hex/R/G/B fields and the same presets. There is no alpha, because theme colours
are opaque `#RRGGBB`.

`usersetting/add` replaces the whole `setting_data` blob, which also holds the
schedule and web's table settings. Always save a section through
`mergeUserSettingAsync`, never `saveUserSettingAsync` directly.

### Body colour, app-wide

Same as web, where `body { background-color: var(--bodycolor) }` and cards
use it too, with text in `--bodycolortxt`. Mobile screens hard-code white, so
`installScaling.js` also swaps react-native's `View`, `ScrollView`,
`FlatList`, `SectionList`, `VirtualizedList`, `KeyboardAvoidingView`,
`Pressable`, `TouchableOpacity`, `TouchableHighlight` and `ImageBackground`
for wrappers (`SurfaceTint.js`) that, at render time:

- paint an opaque white background (`style` and `contentContainerStyle`)
  with the body colour. Pale greys, coloured fills and translucent white keep
  their own colour;
- make every element with a background of its own a surface. The Text,
  TextInput and Svg wrappers repaint the neutral ink inside it for that
  colour: unset, black or grey text and dark neutral `.svg` paint take the
  contrast colour. Coloured ink (links, statuses, a red `*`) and pale greys
  are left alone. On a light surface nothing is repainted;
- treat inputs like web's: a white field takes the body colour, and its text
  and placeholder read on it.

`ThemeSurfaceRoot` (in `App.tsx`) turns this on, and `Navigation.js` gives
the navigator the body colour as its background. While the body colour is
white, the wrappers do no work at all and the app looks exactly as before.

A `<Modal>` drops the opening screen's tint. Its own white cards are painted
and tinted like any other surface.

**Edges.** A body-coloured card over a body-coloured screen has no visible edge,
so inside a `<Modal>` the first white (or `themeColors.body`) surface down each
branch, the dialog card, gets a 1px border in the body's contrast colour at half
strength (`modalEdgeColor`). Nothing inside the card is outlined. A full-screen
page (`flex` with no rounded corners) gets no border, and a coloured border keeps
its colour. An overlay that is not a `<Modal>` (a Paper `Portal`) wraps its
content in `<ModalEdge>` to get the same treatment (see `TitleTooltipModal.js`).
The drawer gets a right-edge border in the same colour (`DrawerNavigation.js`).

What the wrappers cannot see needs a hand:

- `Animated.View`, and components that render react-native internals
  directly (react-native-paper, some third-party views), are not wrapped.
  Paint them with `useThemeColors().body`, and wrap the content in
  `<Surface color={fill}>` when the fill is not white.
- A themed fill (buttons via `buttonPaint`, tag chips) wraps its content in
  `<Surface color={fill}>`, so its computed text colour is not repainted.
  `ThemedPressable`, `DynamicButton`, `AddTagFace` and `TagItems` already do.
- PNG icons (`<Image>`) are not tinted. Web inverts them on a dark body
  (`--bodyimg`); here, give them `tintColor` where they sit on the body.

```js
const themeColors = useThemeColors();
<Animated.View style={{backgroundColor: themeColors.body}}>
  <BodySurface>{/* text and icons read on it */}</BodySurface>
</Animated.View>
```

**A wrapper renders the same element tree on every path.** The body colour
turns on and off at runtime (login applies the tenant's colours, logout clears
them, a User Profile save changes them). If a wrapper returns `<Base/>` while
the body is white and `<Provider><Base/></Provider>` once it is coloured, React
sees a new element type and remounts everything under it, the whole navigator
included: screens lose their state and mount effects run again. That once re-ran
`Login`'s mount `logout()` mid-sign-in and wiped the device id and token. So the
fast path keeps the providers and passes the inherited values through
(`makeSurfacePainted` in `SurfaceTint.js`); do the same in any new wrapper, and
add a case to `__tests__/theme-body-surface-test.js`.

About 150 files still use `Colors.blue7`, which is the tertiary default. Move a
screen to `useThemeColors()` when you are working on it.

### Soft primary and Soft layers (Profile -> Details -> Colors)

Two device-only switches under the Colors title (`themeColorStore`'s
`softBody` / `softLayers`, persisted with the colour sources; not part of the
Details Save, not on web yet). Off, nothing on this page applies. Both switches
use `switchPaint(themeColors, on)`: the tertiary thumb over a faded track.

- **Soft primary** (`softenBodyColor`): the body keeps the primary's hue but is
  held in a calm band - lightness 93-100 % and saturation <= 30 % when it takes
  black text, lightness 8-20 % and saturation <= 40 % when it takes white text.
  A colour already in its band is unchanged (white stays white).
- **Soft layers** (only on top of Soft primary; greyed out without it): the
  YouTube Music look app-wide, built from the body and its text colour only.
  The palette gains `soft: true` and `surface1`, `surface2`, `outline`, `track`,
  `textSecondary`, `textMuted`, `gradient`, `gradientImage` (all `null` when
  off). `ThemeSurfaceRoot` provides them to the painters (`SoftLayersContext`,
  `SoftOutlineContext`), which then treat a white (or body-coloured) background
  by its shape:

  | Shape | Painted |
  |---|---|
  | rounded corners or a border | `surface1` (a card layer) |
  | `position: 'absolute'`, `zIndex`, `elevation` | the body, solid |
  | first `flex` / `flexGrow` / `height: '100%'` down a branch | the body + `experimental_backgroundImage` gradient |
  | anything else under a gradient or a card | `transparent` |
  | anything else | the body (as before) |

  Neutral grey borders take `outline`; coloured borders keep theirs. On a dark
  surface, mid-grey text (`isMidGreyInk`) takes a quieter tier instead of full
  white. A `<Modal>` starts again (its page gets its own gradient). The element
  tree is the same with the switch on or off, so flipping it never remounts.
- Screens that set colours by hand still win: a `themeColors.body` fill counts
  as white, but any other fill or text colour is left alone. Use
  `themeColors.soft ? themeColors.surface1 : ...` when a screen needs to opt in
  by hand.

## Files

| File               | Role |
| ------------------ | ---- |
| `tokens/`          | The design values. Start here. |
| `themeColors.js`   | Tenant coloration: resolve order, contrast, palette. |
| `SvgTint.js`       | Repaints `.svg` icons on a themed surface. |
| `SurfaceTint.js`   | App-wide body colour: painted surfaces, tinted ink. |
| `BodySurface.js`   | `ThemeSurfaceRoot` (turns it on) and `<BodySurface>`. |
| `scaleConfig.js`   | Step arithmetic, clamping, icon-font registry. |
| `scaleStore.js`    | Current steps + persistence (MMKV, synchronous so there is no resize flash on launch). |
| `ScaledText.js`    | The `Text` / `TextInput` wrappers. |
| `ScaledSvg.js`     | The `Svg` wrapper for `.svg` icons. |
| `ScaleLimit.js`    | `ScaleLimit` / `ScaleLimitReset`: size limits for chrome such as a header bar. |
| `installScaling.js`| Swaps the react-native exports. Imported first in `index.js`. |
| `index.js`         | Public entry point. |

The user-facing control is `src/components/organisms/TextManagerModal.js`;
`src/components/FontSizeContext.js` bridges the store to the ~190 screens that
already call `useFontSize()`.
