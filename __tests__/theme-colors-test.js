/**
 * Tenant coloration: the colours on the login response resolve per colour in
 * the order User -> Division -> Sponsor -> application default, and every
 * text colour is computed for contrast against the colour it sits on (the
 * mobile port of web's features/theme/theme.js).
 */
import React from 'react';
import {
  DEFAULT_THEME_COLORS,
  DEFAULT_THEME_PALETTE,
  buildThemePalette,
  getContrastTextColor,
  getPlaceholderColor,
  getSafeErrorColor,
  resolveThemeColors,
  themeSourcesFromLogin,
  userColorsFromSettingData,
  validThemeColor,
} from '../src/theme/themeColors';
import {tintPaint, tintProps, tintTree} from '../src/theme/SvgTint';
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
    expect(themeSourcesFromLogin(userSetting(colors)).user).toEqual(expected);
    // the old flat fields are not where the API puts them
    expect(themeSourcesFromLogin({user_color_primary: '#101010'}).user.color_primary).toBe('');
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
