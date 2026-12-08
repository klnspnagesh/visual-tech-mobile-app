/**
 * Tenant coloration: the colours on the login response resolve per colour in
 * the order User -> Division -> Sponsor -> application default, and every
 * text colour is computed for contrast against the colour it sits on (the
 * mobile port of web's features/theme/theme.js).
 */
import React from 'react';
import {StyleSheet} from 'react-native';
import {
  DEFAULT_THEME_COLORS,
  DEFAULT_THEME_PALETTE,
  buildThemePalette,
  getContrastTextColor,
  getLinkColor,
  softenBodyColor,
  getPlaceholderColor,
  getSafeErrorColor,
  resolveThemeColors,
  themeSourcesFromLogin,
  userColorsFromSettingData,
  validThemeColor,
} from '../src/theme/themeColors';
import {tintPaint, tintProps, tintTree} from '../src/theme/SvgTint';
import {isOpaqueWhite, neutralInkTone, surfaceTintFor} from '../src/theme/themeColors';
import {
  BodyColorContext,
  makeSurfacePainted,
  paintSurfaceStyle,
  tintPlaceholderColor,
  tintTextStyle,
  useSurfaceTint,
  ModalEdge,
  modalEdgeColor,
  modalEdgeStyle,
  withSurfaceTintReset,
} from '../src/theme/SurfaceTint';
import TestRenderer from 'react-test-renderer';
import {
  clearThemeColors,
  getThemeColors,
  setThemeColorsFromLogin,
} from '../src/store/themeColorStore';

// The user's colours as /auth/login sends them (web's USER_SETTING_COLOR_FIELDS).
const userSetting = colors => ({user_setting: {setting_data: {colors}}});

const LOGIN = {
  ...userSetting({user_primary_color: '#111111'}),
  color_primary: '#222222',
  color_secondary: '#333333',
  sponsor_color_primary: '#444444',
  sponsor_color_secondary: '#555555',
  sponsor_color_tertiary: '#666666',
};

describe('validThemeColor', () => {
  it('accepts #rgb and #rrggbb, expanding shorthand', () => {
    expect(validThemeColor('#abc')).toBe('#AABBCC');
    expect(validThemeColor(' #4189cd ')).toBe('#4189CD');
  });

  it('treats anything else as not configured', () => {
    ['', null, undefined, 'blue', '#12345', 'rgb(0,0,0)', 42].forEach(value =>
      expect(validThemeColor(value)).toBe(''),
    );
  });
});

describe('resolve order: user -> division -> sponsor -> default', () => {
  it('takes each colour from the first source that has one', () => {
    expect(resolveThemeColors(themeSourcesFromLogin(LOGIN))).toEqual({
      color_primary: '#111111', // user
      color_secondary: '#333333', // division
      color_tertiary: '#666666', // sponsor
    });
  });

  it('skips an invalid colour as if it were missing', () => {
    const sources = themeSourcesFromLogin({
      ...userSetting({user_secondary_color: 'not-a-colour'}),
      color_secondary: '#00FF00',
    });
    expect(resolveThemeColors(sources).color_secondary).toBe('#00FF00');
  });

  it('reads the user colours from user_setting.setting_data.colors, as web does', () => {
    const colors = {
      user_primary_color: '#101010',
      user_secondary_color: '#202020',
      user_tertiary_color: '#303030',
    };
    const expected = {
      color_primary: '#101010',
      color_secondary: '#202020',
      color_tertiary: '#303030',
    };
    expect(userColorsFromSettingData({colors})).toEqual(expected);
    // web also accepts setting_data as a one-element array
    expect(userColorsFromSettingData([{colors}])).toEqual(expected);
    // and as a JSON string of either, as usersetting/fetch can return it
    expect(userColorsFromSettingData(JSON.stringify([{colors}]))).toEqual(expected);
    expect(userColorsFromSettingData(JSON.stringify({colors}))).toEqual(expected);
    expect(themeSourcesFromLogin({user_setting: {setting_data: JSON.stringify({colors})}}).user).toEqual(expected);
    expect(userColorsFromSettingData('not json').color_primary).toBe('');
    expect(themeSourcesFromLogin(userSetting(colors)).user).toEqual(expected);
    // the old flat fields are not where the API puts them
    expect(themeSourcesFromLogin({user_color_primary: '#101010'}).user.color_primary).toBe('');
  });

  it('writes the user colours back in the setting_data.colors shape web saves', () => {
    const {userColorsToSettingData} = require('../src/theme/themeColors');
    const colors = {color_primary: '#abc', color_secondary: '', color_tertiary: 'bad'};
    expect(userColorsToSettingData(colors)).toEqual({
      user_primary_color: '#AABBCC',
      user_secondary_color: '',
      user_tertiary_color: '',
    });
    // Round trip through the reader.
    expect(userColorsFromSettingData({colors: userColorsToSettingData(colors)})).toEqual({
      color_primary: '#AABBCC',
      color_secondary: '',
      color_tertiary: '',
    });
  });

  it('falls back to the application default when nobody has a colour', () => {
    expect(resolveThemeColors(themeSourcesFromLogin({}))).toEqual(DEFAULT_THEME_COLORS);
    expect(resolveThemeColors(undefined)).toEqual(DEFAULT_THEME_COLORS);
  });
});

describe('contrast', () => {
  it('puts black text on light colours and white on dark ones', () => {
    expect(getContrastTextColor('#FFFFFF')).toBe('#000000');
    expect(getContrastTextColor('#F0F0F0')).toBe('#000000');
    expect(getContrastTextColor('#1A60A3')).toBe('#FFFFFF');
    expect(getContrastTextColor('#000000')).toBe('#FFFFFF');
  });

  it('defaults to black for an unparseable colour (light grounds)', () => {
    expect(getContrastTextColor(undefined)).toBe('#000000');
    expect(getContrastTextColor('nonsense')).toBe('#000000');
  });

  it('keeps error text readable on a red body', () => {
    expect(getSafeErrorColor('#FFFFFF')).toBe('red');
    expect(getSafeErrorColor('#D02020')).toBe('#000000');
  });

  it('picks a placeholder that reads on the body', () => {
    expect(getPlaceholderColor('#FFFFFF')).toBe('#000000CC');
    expect(getPlaceholderColor('#101010')).toBe('#FFFFFFCC');
  });
});

describe('palette', () => {
  it('matches web for the default theme', () => {
    expect(DEFAULT_THEME_PALETTE).toMatchObject({
      body: '#FFFFFF',
      bodyText: '#000000',
      header: '#4189CD',
      headerText: '#FFFFFF',
      tertiary: '#1A60A3',
      tertiaryText: '#FFFFFF',
      tertiary15: 'rgba(26, 96, 163, 0.15)',
      tertiary50: '#F0F0F0',
    });
  });

  it('gives a light header dark text', () => {
    const palette = buildThemePalette({color_secondary: '#FFE066'});
    expect(palette.header).toBe('#FFE066');
    expect(palette.headerText).toBe('#000000');
  });

  it('uses a half-strength tertiary when the body is not white', () => {
    expect(buildThemePalette({color_primary: '#222222'}).tertiary50).toBe(
      'rgba(26, 96, 163, 0.5)',
    );
  });

  it('colours links with the secondary colour on the default theme', () => {
    expect(DEFAULT_THEME_PALETTE.link).toBe('#4189CD');
  });

  it('keeps a secondary colour that reads on the body for links', () => {
    expect(buildThemePalette({color_primary: '#1E1E1E', color_secondary: '#F2D16B'}).link).toBe('#F2D16B');
  });

  it('keeps the default tertiary for ink on the body', () => {
    expect(DEFAULT_THEME_PALETTE.tertiaryInk).toBe(DEFAULT_THEME_PALETTE.tertiary);
  });

  it('tints a tertiary that would not read on the body for ink', () => {
    // Dark blue tertiary on a dark grey body: a lighter blue, not the raw one or white.
    const palette = buildThemePalette({color_primary: '#3A3A3A', color_tertiary: '#1A60A3'});
    expect(palette.tertiary).toBe('#1A60A3');
    expect(palette.tertiaryInk).not.toBe('#1A60A3');
    expect(palette.tertiaryInk).not.toBe('#FFFFFF');
    expect(palette.tertiaryInk).toBe(getLinkColor('#1A60A3', '#3A3A3A'));
  });

  it('tints the secondary colour until it reads when it would not', () => {
    // Contrast against the body, WCAG formula.
    const lum = hex => {
      const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a, b) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    // Dark header on a dark body -> a lighter shade of it, not plain white.
    const darkLink = buildThemePalette({color_primary: '#1E1E1E', color_secondary: '#222244'}).link;
    expect(darkLink).not.toBe('#FFFFFF');
    expect(ratio(darkLink, '#1E1E1E')).toBeGreaterThanOrEqual(3);
    // Light header on a white body -> a darker shade of it, not plain black.
    const lightLink = buildThemePalette({color_secondary: '#F2D16B'}).link;
    expect(lightLink).not.toBe('#000000');
    expect(ratio(lightLink, '#FFFFFF')).toBeGreaterThanOrEqual(3);
    // Unparseable body -> the body text colour, as before.
    expect(getLinkColor('#4189CD', 'nope')).toBe('#000000');
  });
});

describe('store', () => {
  afterEach(() => clearThemeColors());

  it('applies the login response and clears back to the default', () => {
    setThemeColorsFromLogin({
      color_secondary: '#FFE066',
      ...userSetting({user_tertiary_color: '#000080'}),
    });
    expect(getThemeColors()).toMatchObject({
      header: '#FFE066',
      headerText: '#000000',
      tertiary: '#000080',
    });

    clearThemeColors();
    expect(getThemeColors()).toEqual(DEFAULT_THEME_PALETTE);
  });

  it('re-themes from a profile save, keeping the division and sponsor colours', () => {
    const {setUserThemeColors} = require('../src/store/themeColorStore');
    setThemeColorsFromLogin({color_secondary: '#FFE066', sponsor_color_tertiary: '#000080'});

    setUserThemeColors({color_tertiary: '#C0FFEE', color_primary: 'nope'});
    expect(getThemeColors()).toMatchObject({
      body: DEFAULT_THEME_PALETTE.body, // invalid user colour is ignored
      header: '#FFE066', // division
      tertiary: '#C0FFEE', // user wins over sponsor
    });

    // Cleared user colours fall back to the division / sponsor again.
    setUserThemeColors({});
    expect(getThemeColors().tertiary).toBe('#000080');
  });

  it('keeps the user colours when a response has no user_setting, clears them when it has empty ones', () => {
    setThemeColorsFromLogin(userSetting({user_tertiary_color: '#000080'}));
    setThemeColorsFromLogin({color_secondary: '#FFE066'});
    expect(getThemeColors().tertiary).toBe('#000080');

    setThemeColorsFromLogin({user_setting: {setting_data: {}}});
    expect(getThemeColors().tertiary).toBe(DEFAULT_THEME_PALETTE.tertiary);
  });
});

describe('ModalHeader', () => {
  const {act, create} = require('react-test-renderer');
  const {Text, StyleSheet} = require('react-native');
  const Colors = require('../src/utils/Colors').default;
  const ModalHeader = require('../src/components/molecules/ModalHeader').default;

  afterEach(() => act(() => clearThemeColors()));

  const render = element => {
    let tree;
    act(() => {
      tree = create(element);
    });
    return tree;
  };
  const colorOf = node => StyleSheet.flatten(node.props.style)?.color;

  it('fills the bar with the header colour and uses its contrast text', () => {
    act(() => setThemeColorsFromLogin({color_secondary: '#FFE066'}));
    const tree = render(<ModalHeader title="Filters" titleTestID="title" />);

    const bar = tree.root.findAll(
      n => StyleSheet.flatten(n.props.style)?.backgroundColor === '#FFE066',
    );
    expect(bar.length).toBeGreaterThan(0);
    expect(colorOf(tree.root.findByProps({testID: 'title'}))).toBe('#000000');
  });

  it('swaps Colors.modalHeaderText in caller nodes, and only that colour', () => {
    const tree = render(
      <ModalHeader
        title={<Text testID="node-title" style={{color: Colors.modalHeaderText}}>Cart</Text>}
        right={<Text testID="status" style={{color: Colors.gray4}}>busy</Text>}
      />,
    );

    // Default header #4189CD takes white text.
    expect(colorOf(tree.root.findByProps({testID: 'node-title'}))).toBe('#FFFFFF');
    expect(colorOf(tree.root.findByProps({testID: 'status'}))).toBe(Colors.gray4);
  });
});

describe('buttons', () => {
  const {act, create} = require('react-test-renderer');
  const {StyleSheet} = require('react-native');
  const {buttonPaint} = require('../src/theme/themeColors');
  const DynamicButton = require('../src/components/DynamicButton').default;

  afterEach(() => act(() => clearThemeColors()));

  const render = element => {
    let tree;
    act(() => {
      tree = create(element);
    });
    return tree;
  };
  // The host view carries the resolved style; Pressable itself, a function.
  const containerStyle = tree => {
    const {style} = tree.root.findAll(n => n.props.testID === 'btn' && n.props.style)[0].props;
    return StyleSheet.flatten(typeof style === 'function' ? style({pressed: false}) : style);
  };

  it('fills with the header colour, and tertiary while pressed (web hover/press)', () => {
    expect(buttonPaint(DEFAULT_THEME_PALETTE)).toEqual({fill: '#4189CD', text: '#FFFFFF'});
    expect(buttonPaint(DEFAULT_THEME_PALETTE, true)).toEqual({fill: '#1A60A3', text: '#FFFFFF'});
  });

  it('paints DynamicButton in the tenant colour with its contrast label', () => {
    act(() => setThemeColorsFromLogin({color_secondary: '#FFE066'}));
    const tree = render(<DynamicButton testID="btn" title="Save" textStyle={{color: '#050709'}} />);

    expect(containerStyle(tree)).toMatchObject({backgroundColor: '#FFE066', borderColor: '#FFE066'});
    const label = tree.root.findAll(n => n.props.children === 'Save' && n.props.style)[0];
    expect(StyleSheet.flatten(label.props.style).color).toBe('#000000');
  });

  it('paints a hand-built ThemedPressable button, its label and spinner', () => {
    const {Text: RNText, ActivityIndicator} = require('react-native');
    const ThemedPressable = require('../src/components/atoms/ThemedPressable').default;
    const {ButtonLabel, ButtonSpinner} = require('../src/components/atoms/ThemedPressable');

    act(() => setThemeColorsFromLogin({color_secondary: '#FFE066', color_tertiary: '#000080'}));
    const tree = render(
      <ThemedPressable testID="btn" style={{borderColor: '#BDBDBD', borderWidth: 1}}>
        <ButtonLabel style={{color: '#123456'}}>Save</ButtonLabel>
        <ButtonSpinner color="#1A60A3" />
      </ThemedPressable>,
    );

    const pressable = tree.root.findAll(n => n.props.testID === 'btn' && typeof n.props.style === 'function')[0];
    expect(StyleSheet.flatten(pressable.props.style({pressed: false}))).toMatchObject({
      backgroundColor: '#FFE066',
      borderColor: '#FFE066',
      borderWidth: 1,
    });
    expect(StyleSheet.flatten(pressable.props.style({pressed: true})).backgroundColor).toBe('#000080');
    expect(StyleSheet.flatten(tree.root.findByType(RNText).props.style).color).toBe('#000000');
    expect(tree.root.findByType(ActivityIndicator).props.color).toBe('#000000');
  });

  it('fills the Add Tag pill like web .add-tag-btn, keeping the caller pill style', () => {
    const {Text: RNText, View} = require('react-native');
    const {AddTagFace} = require('../src/components/molecules/AddTagChip');

    act(() => setThemeColorsFromLogin({color_secondary: '#202020'}));
    const tree = render(
      <AddTagFace
        style={{borderRadius: 20, backgroundColor: '#CCCCCC'}}
        textStyle={{color: 'black'}}
        pointerEvents="none"
      />,
    );

    const pill = tree.root.findAllByType(View).find(v => v.props.pointerEvents === 'none');
    expect(StyleSheet.flatten(pill.props.style)).toMatchObject({borderRadius: 20, backgroundColor: '#202020'});
    // The vector plus icon renders a Text too.
    const label = tree.root.findAllByType(RNText).find(t => t.props.children === 'Add Tag');
    expect(StyleSheet.flatten(label.props.style).color).toBe('#FFFFFF');
  });

  it('leaves a button with its own background alone', () => {
    const tree = render(
      <DynamicButton testID="btn" title="x" style={{backgroundColor: 'transparent'}} textStyle={{color: '#123456'}} />,
    );

    expect(containerStyle(tree).backgroundColor).toBe('transparent');
    const label = tree.root.findAll(n => n.props.children === 'x' && n.props.style)[0];
    expect(StyleSheet.flatten(label.props.style).color).toBe('#123456');
  });
});

describe('icon tint', () => {
  const tint = {color: '#FFFFFF', surface: '#4189CD'};

  it('repaints ink in the surface text colour and light detail in the surface', () => {
    expect(tintPaint('#3A3D41', tint)).toBe('#FFFFFF');
    expect(tintPaint('currentColor', tint)).toBe('#FFFFFF');
    expect(tintPaint('white', tint)).toBe('#4189CD');
    expect(tintPaint('#FFF', tint)).toBe('#4189CD');
  });

  it('leaves none, transparent and references alone', () => {
    ['none', 'transparent', 'url(#pattern0)'].forEach(value =>
      expect(tintPaint(value, tint)).toBe(value),
    );
  });

  it('returns the same props object when nothing changes', () => {
    const props = {fill: 'none', d: 'M0 0'};
    expect(tintProps(props, tint)).toBe(props);
  });

  it('turns off again inside an SvgTint with no colour (the modal close icon)', () => {
    const {act, create} = require('react-test-renderer');
    const {SvgTint, SvgTintContext} = require('../src/theme/SvgTint');
    const seen = [];
    const Probe = ({id}) => {
      seen.push([id, React.useContext(SvgTintContext)]);
      return null;
    };
    act(() => {
      create(
        <SvgTint color="#FFFFFF" surface="#4189CD">
          <Probe id="bar" />
          <SvgTint color={null}>
            <Probe id="close" />
          </SvgTint>
        </SvgTint>,
      );
    });
    expect(seen).toEqual([
      ['bar', {color: '#FFFFFF', surface: '#4189CD'}],
      ['close', null],
    ]);
  });

  it('walks the tree but skips the given types', () => {
    const Path = () => null;
    const Defs = () => null;
    const tree = [
      React.createElement(Path, {key: 'a', fill: '#3A3D41'}),
      React.createElement(Defs, {key: 'b'}, React.createElement(Path, {fill: '#3A3D41'})),
    ];
    const [path, defs] = tintTree(tree, tint, [Defs]);
    expect(path.props.fill).toBe('#FFFFFF');
    expect(defs.props.children.props.fill).toBe('#3A3D41');
  });
});

// Web paints screens with --bodycolor and their text with its contrast colour.
// On mobile a <BodySurface> repaints the app's fixed neutral ink instead
// (src/theme/SurfaceTint.js); these pin which ink it touches.
describe('body surface tint', () => {
  const DARK = '#1F2A44';
  const tint = surfaceTintFor(DARK);
  const colorOf = style =>
    [].concat(style).filter(Boolean).reduce((c, s) => s.color ?? c, undefined);

  it('repaints nothing on a light surface, so a light tenant only changes backgrounds', () => {
    expect(surfaceTintFor('#FFFFFF')).toBeNull();
    expect(surfaceTintFor('#F2E6C9')).toBeNull();
    expect(surfaceTintFor('white')).toBeNull();
  });

  it('gives white ink on a dark surface', () => {
    expect(tint).toEqual({color: '#FFFFFF', surface: DARK});
  });

  it('lets a surface that paints nothing keep the tint underneath', () => {
    expect(surfaceTintFor(undefined)).toBeUndefined();
    expect(surfaceTintFor('transparent')).toBeUndefined();
    expect(surfaceTintFor('rgba(0,0,0,0)')).toBeUndefined();
  });

  it('classes black and greys as neutral ink, and colours as not', () => {
    ['#000', '#000000', 'black', '#555', '#333333', '#60666C', 'gray'].forEach(c =>
      expect(neutralInkTone(c)).toBe('dark'),
    );
    ['#FFF', '#ccc', 'white'].forEach(c => expect(neutralInkTone(c)).toBe('light'));
    ['#1A60A3', '#0045E8', 'red', '#E53935', undefined].forEach(c =>
      expect(neutralInkTone(c)).toBeNull(),
    );
  });

  it('repaints unset and neutral dark text, and leaves coloured and pale text alone', () => {
    expect(colorOf(tintTextStyle({fontSize: 14}, tint, false))).toBe('#FFFFFF');
    expect(colorOf(tintTextStyle({color: '#555'}, tint, false))).toBe('#FFFFFF');
    expect(colorOf(tintTextStyle([{color: 'black'}], tint, false))).toBe('#FFFFFF');
    expect(colorOf(tintTextStyle({color: '#1A60A3'}, tint, false))).toBe('#1A60A3');
    expect(colorOf(tintTextStyle({color: '#ccc'}, tint, false))).toBe('#ccc');
  });

  it('lets nested text inherit its parent', () => {
    const style = {fontSize: 12};
    expect(tintTextStyle(style, tint, true)).toBe(style);
  });

  it('treats text with a background of its own as its own surface', () => {
    // A light chip keeps its dark label...
    expect(colorOf(tintTextStyle({backgroundColor: '#E0E0E0', color: '#000'}, tint, false))).toBe('#000');
    // ...a transparent one is still on the body.
    expect(colorOf(tintTextStyle({backgroundColor: 'transparent', color: '#000'}, tint, false))).toBe('#FFFFFF');
  });

  it('changes nothing outside a dark surface', () => {
    const style = {color: '#000'};
    expect(tintTextStyle(style, null, false)).toBe(style);
  });

  it('repaints only dark neutral svg paint on a body surface', () => {
    const svgTint = {...tint, neutralOnly: true};
    expect(tintPaint('#000000', svgTint)).toBe('#FFFFFF');
    expect(tintPaint('#1A60A3', svgTint)).toBe('#1A60A3');
    expect(tintPaint('#CCCCCC', svgTint)).toBe('#CCCCCC');
    expect(tintPaint('none', svgTint)).toBe('none');
  });
});

// Web: `body { background-color: var(--bodycolor) }` and cards on it too. The
// wrapped react-native components paint white backgrounds with the body
// colour and make every filled element a surface for the ink inside it.
describe('app-wide body colour', () => {
  const BODY = '#1F2A44';

  it('treats only opaque white as the body surface', () => {
    ['#fff', '#FFFFFF', 'white', '#FFFFFFFF', 'rgb(255,255,255)', 'rgba(255,255,255,1)'].forEach(c =>
      expect(isOpaqueWhite(c)).toBe(true),
    );
    ['#F2F2F2', '#E0E0E0', 'rgba(255,255,255,0.5)', '#FFFFFF80', 'transparent', undefined].forEach(c =>
      expect(isOpaqueWhite(c)).toBe(false),
    );
  });

  it('paints a white background with the body colour and keeps other fills', () => {
    const white = paintSurfaceStyle({backgroundColor: '#fff', padding: 4}, BODY);
    expect(white.surface).toBe(BODY);
    expect(StyleSheet.flatten(white.style)).toEqual({backgroundColor: BODY, padding: 4});

    const grey = {backgroundColor: '#E0E0E0'};
    expect(paintSurfaceStyle(grey, BODY)).toEqual({style: grey, surface: '#E0E0E0'});

    const none = {padding: 4};
    expect(paintSurfaceStyle(none, BODY)).toEqual({style: none, surface: undefined});
  });

  it('does nothing while the body colour is white', () => {
    const style = {backgroundColor: '#fff'};
    expect(paintSurfaceStyle(style, null)).toEqual({style, surface: undefined});
  });

  it('gives a field on a dark surface a readable placeholder', () => {
    const tint = surfaceTintFor(BODY);
    expect(tintPlaceholderColor('#999999', tint)).toBe('#FFFFFFCC');
    expect(tintPlaceholderColor(undefined, tint)).toBe('#FFFFFFCC');
    expect(tintPlaceholderColor('#1A60A3', tint)).toBe('#1A60A3');
    expect(tintPlaceholderColor('#999999', null)).toBe('#999999');
  });

  describe('a wrapped component', () => {
    const Box = props => React.createElement('Box', props);
    const PaintedBox = makeSurfacePainted(Box, ['style', 'contentContainerStyle']);
    const seen = [];
    const Probe = () => {
      seen.push(useSurfaceTint());
      return null;
    };
    const render = (body, props) => {
      seen.length = 0;
      let tree;
      TestRenderer.act(() => {
        tree = TestRenderer.create(
          React.createElement(
            BodyColorContext.Provider,
            {value: body},
            React.createElement(PaintedBox, props, React.createElement(Probe)),
          ),
        );
      });
      return tree.root.findByType('Box').props;
    };

    it('paints white with the body colour and tints its content for it', () => {
      const props = render(BODY, {style: {backgroundColor: '#fff'}});
      expect(StyleSheet.flatten(props.style).backgroundColor).toBe(BODY);
      expect(seen[0]).toEqual({color: '#FFFFFF', surface: BODY});
    });

    it('makes a light grey fill its own surface with dark ink', () => {
      render(BODY, {style: {backgroundColor: '#E0E0E0'}});
      expect(seen[0]).toBeNull();
    });

    it('paints a list content box too', () => {
      const props = render(BODY, {contentContainerStyle: {backgroundColor: 'white'}});
      expect(StyleSheet.flatten(props.contentContainerStyle).backgroundColor).toBe(BODY);
    });

    it('paints a pressable style function per press state', () => {
      const props = render(BODY, {
        style: ({pressed}) => ({backgroundColor: pressed ? '#1A60A3' : '#fff'}),
      });
      expect(StyleSheet.flatten(props.style({pressed: false})).backgroundColor).toBe(BODY);
      expect(StyleSheet.flatten(props.style({pressed: true})).backgroundColor).toBe('#1A60A3');
    });

    it('passes everything through untouched while the body colour is white', () => {
      const style = {backgroundColor: '#fff'};
      const props = render(null, {style});
      expect(props.style).toBe(style);
      expect(seen[0]).toBeNull();
    });

    // A login whose body colour is not white turned the colour on under a
    // mounted Login screen; a re-mount re-ran its logout() and lost the colours.
    it('keeps its content mounted when the body colour turns on or off', () => {
      let mounts = 0;
      const Screen = () => {
        React.useEffect(() => {
          mounts += 1;
        }, []);
        return null;
      };
      const h = React.createElement;
      const tree = body =>
        h(BodyColorContext.Provider, {value: body}, h(PaintedBox, {style: {backgroundColor: '#fff'}}, h(Screen)));
      let rendered;
      TestRenderer.act(() => {
        rendered = TestRenderer.create(tree(null));
      });
      TestRenderer.act(() => rendered.update(tree('#000000')));
      TestRenderer.act(() => rendered.update(tree(null)));
      expect(mounts).toBe(1);
    });
  });

  // On a body-coloured screen a body-coloured dialog card has no edge, so the
  // card (the first white surface in a modal) is outlined.
  describe('dialog edges', () => {
    const EDGE = 'rgba(255, 255, 255, 0.5)';
    const Box = props => React.createElement('Box', props);
    const PaintedBox = makeSurfacePainted(Box);
    const Dialog = withSurfaceTintReset(({children}) => children);
    const h = React.createElement;
    const boxes = (body, tree) => {
      let rendered;
      TestRenderer.act(() => {
        rendered = TestRenderer.create(h(BodyColorContext.Provider, {value: body}, tree));
      });
      return rendered.root.findAllByType('Box').map(b => StyleSheet.flatten(b.props.style));
    };
    const card = {backgroundColor: '#fff', borderRadius: 10};

    it('uses the body contrast colour at half strength', () => {
      expect(modalEdgeColor(BODY)).toBe(EDGE);
      expect(modalEdgeColor('#F8E71C')).toBe('rgba(0, 0, 0, 0.5)');
    });

    it('outlines the card in a modal, and nothing inside it', () => {
      const [outer, inner] = boxes(
        BODY,
        h(Dialog, null,
          h(PaintedBox, {style: {backgroundColor: 'rgba(0,0,0,0.5)'}},
            h(PaintedBox, {style: card},
              h(PaintedBox, {style: {backgroundColor: '#fff'}})))),
      ).slice(1);
      expect(outer).toMatchObject({backgroundColor: BODY, borderWidth: 1, borderColor: EDGE});
      expect(inner.borderWidth).toBeUndefined();
    });

    it('leaves a card on a screen and a full-screen page in a modal alone', () => {
      const [onScreen] = boxes(BODY, h(PaintedBox, {style: card}));
      expect(onScreen.borderWidth).toBeUndefined();
      const [page] = boxes(BODY, h(Dialog, null, h(PaintedBox, {style: {flex: 1, backgroundColor: '#fff'}})));
      expect(page.borderWidth).toBeUndefined();
    });

    it('outlines a card already painted with the body colour', () => {
      const [byHand] = boxes(BODY, h(Dialog, null, h(PaintedBox, {style: {backgroundColor: BODY}})));
      expect(byHand).toMatchObject({borderWidth: 1, borderColor: EDGE});
    });

    it('outlines the card in a Portal through ModalEdge', () => {
      const [bubble] = boxes(BODY, h(ModalEdge, null, h(PaintedBox, {style: card})));
      expect(bubble).toMatchObject({borderWidth: 1, borderColor: EDGE});
    });

    it('does nothing while the body colour is white', () => {
      const [white] = boxes(null, h(Dialog, null, h(PaintedBox, {style: card})));
      expect(white).toEqual(card);
    });

    it('keeps a coloured border and repaints a grey one', () => {
      expect(modalEdgeStyle({borderWidth: 2, borderColor: '#D0021B'}, BODY)).toEqual({});
      expect(modalEdgeStyle({borderWidth: 1, borderColor: 'gray'}, BODY)).toEqual({borderColor: EDGE});
    });
  });
});

describe('soft primary (softenBodyColor)', () => {
  it('leaves white and an already calm colour as they are', () => {
    expect(softenBodyColor('#FFFFFF')).toBe('#FFFFFF');
    expect(softenBodyColor('#1E1E1E')).toBe('#1E1E1E');
  });

  it('turns a loud dark colour deep and muted, keeping its hue', () => {
    // Bright blue takes white text, so it goes to the dark band.
    const soft = softenBodyColor('#0000FF');
    const [r, g, b] = [1, 3, 5].map(i => parseInt(soft.slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(g);
    expect(Math.max(r, g, b)).toBeLessThanOrEqual(0.2 * 2 * 255); // l <= 0.2
  });

  it('turns a loud light colour pale, keeping its hue', () => {
    // Bright yellow takes black text, so it goes to the light band.
    const soft = softenBodyColor('#FFE000');
    const [r, g, b] = [1, 3, 5].map(i => parseInt(soft.slice(i, i + 2), 16));
    expect(Math.min(r, g, b)).toBeGreaterThanOrEqual(200);
    expect(b).toBeLessThan(r);
  });

  it('only changes the body when switched on', () => {
    const colors = {color_primary: '#0000FF'};
    expect(buildThemePalette(colors).body).toBe('#0000FF');
    expect(buildThemePalette(colors, {softBody: true}).body).toBe(softenBodyColor('#0000FF'));
    expect(buildThemePalette({}, {softBody: true}).body).toBe(DEFAULT_THEME_PALETTE.body);
  });
});
