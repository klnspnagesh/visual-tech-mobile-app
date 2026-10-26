/**
 * App-wide text / icon scaling.
 *
 * Covers the arithmetic the setting is specified in (one step = 4px on a 16px
 * body / 24px icon) and the style transform that applies it to every <Text>.
 */
import {
  fontPxForStep,
  fontScaleForStep,
  iconPxForStep,
  iconScaleForStep,
  isIconFontFamily,
  clampStep,
  FONT_BASE_PX,
  ICON_BASE_PX,
  MAX_STEP,
  MIN_STEP,
  STEP_PX,
} from '../src/theme/scaleConfig';
import { scaleTextStyle } from '../src/theme/ScaledText';

const flatten = style =>
  Array.isArray(style) ? Object.assign({}, ...style.flat(Infinity)) : style;

describe('step arithmetic', () => {
  it('moves each reference size by exactly STEP_PX per step', () => {
    expect(fontPxForStep(0)).toBe(FONT_BASE_PX);
    expect(iconPxForStep(0)).toBe(ICON_BASE_PX);
    expect(fontPxForStep(1) - fontPxForStep(0)).toBe(STEP_PX);
    expect(fontPxForStep(0) - fontPxForStep(-1)).toBe(STEP_PX);
    expect(iconPxForStep(1) - iconPxForStep(0)).toBe(STEP_PX);
    expect(iconPxForStep(0) - iconPxForStep(-1)).toBe(STEP_PX);
  });

  it('never lets the range reach an unreadable size', () => {
    expect(fontPxForStep(MIN_STEP)).toBeGreaterThanOrEqual(10);
    expect(iconPxForStep(MIN_STEP)).toBeGreaterThanOrEqual(12);
    expect(MAX_STEP).toBeGreaterThan(MIN_STEP);
  });

  it('is a no-op at step 0', () => {
    expect(fontScaleForStep(0)).toBe(1);
    expect(iconScaleForStep(0)).toBe(1);
  });

  it('scales proportionally, so the type hierarchy is preserved', () => {
    const k = fontScaleForStep(1);
    // The reference size lands exactly on base + one step ...
    expect(FONT_BASE_PX * k).toBeCloseTo(FONT_BASE_PX + STEP_PX, 10);
    // ... and every other size moves by that same ratio, rather than by a
    // flat offset that would pull small and large text together.
    expect(10 * k).toBeCloseTo(10 * (1 + STEP_PX / FONT_BASE_PX), 10);
    expect(22 * k).toBeCloseTo(22 * (1 + STEP_PX / FONT_BASE_PX), 10);
    expect(22 * k - 10 * k).toBeGreaterThan(22 - 10); // the gap widens
  });

  it('clamps steps to the supported range', () => {
    expect(clampStep(99)).toBe(MAX_STEP);
    expect(clampStep(-99)).toBe(MIN_STEP);
    expect(clampStep(undefined)).toBe(0);
    expect(clampStep('nonsense')).toBe(0);
  });
});

describe('icon font detection', () => {
  it('recognises the vector-icon families the app renders', () => {
    expect(isIconFontFamily('Ionicons')).toBe(true);
    expect(isIconFontFamily('MaterialIcons')).toBe(true);
    expect(isIconFontFamily('MaterialCommunityIcons')).toBe(true);
    expect(isIconFontFamily('FontAwesome5_Solid')).toBe(true);
  });

  it('does not mistake the app text fonts for icons', () => {
    ['Roboto', 'Roboto-Bold', 'RobotoMedium', 'SofiaProRegular'].forEach(f =>
      expect(isIconFontFamily(f)).toBe(false),
    );
    expect(isIconFontFamily(undefined)).toBe(false);
  });
});

describe('scaleTextStyle', () => {
  it('returns the style untouched when nothing is scaled', () => {
    const style = { fontSize: 16 };
    expect(scaleTextStyle(style, 1, 1, false)).toBe(style);
  });

  it('scales a declared fontSize and its lineHeight together', () => {
    const out = flatten(
      scaleTextStyle(
        { fontSize: 16, lineHeight: 20, color: 'red' },
        1.25,
        1,
        false,
      ),
    );
    expect(out.fontSize).toBe(20);
    expect(out.lineHeight).toBe(25);
    expect(out.color).toBe('red'); // everything else survives
  });

  it('scales an icon glyph on the icon setting, not the text setting', () => {
    const out = flatten(
      scaleTextStyle({ fontSize: 24, fontFamily: 'Ionicons' }, 2, 1.5, false),
    );
    expect(out.fontSize).toBe(36); // 24 * iconScale, not * fontScale
  });

  it('scales a sizeless top-level Text off the React Native default', () => {
    const out = flatten(scaleTextStyle({ color: 'blue' }, 2, 1, false));
    expect(out.fontSize).toBe(28); // 14 * 2
  });

  it('leaves a sizeless nested Text alone so it keeps inheriting', () => {
    const style = { color: 'blue' };
    expect(scaleTextStyle(style, 2, 1, true)).toBe(style);
  });

  it('still scales a nested Text that declares its own size', () => {
    const out = flatten(scaleTextStyle({ fontSize: 12 }, 2, 1, true));
    expect(out.fontSize).toBe(24);
  });

  it('handles an array style and keeps the caller last-wins order', () => {
    const out = flatten(
      scaleTextStyle([{ fontSize: 10 }, { fontSize: 16 }], 1.25, 1, false),
    );
    expect(out.fontSize).toBe(20); // the winning 16, scaled
  });
});

describe('step size depends on the device', () => {
  // STEP_PX is resolved when the module is evaluated, so the device class has
  // to be in place before the require - hence doMock over a Dimensions spy,
  // which would not be visible inside jest.isolateModules.
  const loadFor = tablet => {
    let mod;
    jest.isolateModules(() => {
      jest.doMock('../src/utils/Responsive', () => ({
        ...jest.requireActual('../src/utils/Responsive'),
        isTablet: () => tablet,
      }));
      mod = require('../src/theme/scaleConfig');
    });
    jest.dontMock('../src/utils/Responsive');
    return mod;
  };

  it('steps by half a pixel on a phone', () => {
    expect(loadFor(false).STEP_PX).toBe(0.5);
  });

  it('steps by a whole pixel on a tablet', () => {
    expect(loadFor(true).STEP_PX).toBe(1);
  });

  it('lands the reference size on base + step on each', () => {
    const phone = loadFor(false);
    expect(phone.fontPxForStep(1)).toBe(16.5);
    expect(phone.iconPxForStep(1)).toBe(24.5);
    expect(phone.fontPxForStep(-1)).toBe(15.5);

    const tablet = loadFor(true);
    expect(tablet.fontPxForStep(1)).toBe(17);
    expect(tablet.iconPxForStep(1)).toBe(25);
  });

  it('gives a phone a finer adjustment than a tablet', () => {
    expect(loadFor(false).STEP_PX).toBeLessThan(loadFor(true).STEP_PX);
  });

  it('keeps a phone step under 5% of the base size', () => {
    const phone = loadFor(false);
    expect(phone.STEP_PX / phone.FONT_BASE_PX).toBeLessThan(0.05);
  });

  it('stays proportional at half-pixel steps', () => {
    const phone = loadFor(false);
    const k = phone.fontScaleForStep(1);
    expect(16 * k).toBeCloseTo(16.5, 10);
    expect(10 * k).toBeCloseTo(10 * (16.5 / 16), 10); // same ratio, not +0.5
  });
});

describe('the device font size', () => {
  // Text follows the device's own font size (iOS Text Size, Android Font size)
  // on top of the in-app step - applied by the wrapper, never by React Native's
  // allowFontScaling, so it can be floored, capped and kept off icons.
  const loadWrappers = ({ tablet, os, osFontScale }) => {
    let mod;
    jest.isolateModules(() => {
      const RN = require('react-native');
      jest.spyOn(RN.PixelRatio, 'getFontScale').mockReturnValue(osFontScale);
      jest.doMock('../src/utils/Responsive', () => ({
        ...jest.requireActual('../src/utils/Responsive'),
        isTablet: () => tablet,
      }));
      // React and the renderer come from the same isolated registry as the
      // wrapper, or its hooks would run against a second copy of React.
      const IsolatedReact = require('react');
      const { act, create } = require('react-test-renderer');
      mod = {
        ...require('../src/theme/ScaledText'),
        // The same store instance the wrapper reads.
        store: require('../src/theme/scaleStore').useAppScaleStore,
        ...require('../src/theme/ScaleLimit'),
        h: IsolatedReact.createElement,
        render: (Component, props) =>
          act(() => {
            create(IsolatedReact.createElement(Component, props));
          }),
      };
    });
    jest.dontMock('../src/utils/Responsive');
    // React Native's exports are lazy getters, so at render time the wrapper
    // reads Platform from the main registry, not the isolated one.
    require('react-native').Platform.OS = os;
    return mod;
  };

  const originalOS = require('react-native').Platform.OS;
  afterAll(() => {
    require('react-native').Platform.OS = originalOS;
  });

  const received = [];
  const Base = props => {
    received.push(props);
    return null;
  };
  const lastStyle = () => flatten(received[received.length - 1].style);

  beforeEach(() => {
    received.length = 0;
  });

  const devices = [
    { name: 'iPhone', tablet: false, os: 'ios' },
    { name: 'iPad', tablet: true, os: 'ios' },
    { name: 'Android phone', tablet: false, os: 'android' },
    { name: 'Android tablet', tablet: true, os: 'android' },
  ];

  it.each(devices)(
    'grows text to match a 150% device font size on an $name',
    ({ tablet, os }) => {
      const { makeScaledText, render } = loadWrappers({
        tablet,
        os,
        osFontScale: 1.5,
      });
      render(makeScaledText(Base), { style: { fontSize: 16 }, children: 'a' });
      expect(lastStyle().fontSize).toBe(24);
    },
  );

  it.each(devices)(
    "keeps React Native's own OS scaling off on an $name, so it cannot apply twice",
    ({ tablet, os }) => {
      const { makeScaledText, makeScaledTextInput, render } = loadWrappers({
        tablet,
        os,
        osFontScale: 2,
      });
      render(makeScaledText(Base), { allowFontScaling: true, children: 'a' });
      render(makeScaledTextInput(Base), { allowFontScaling: true });
      expect(received).toHaveLength(2);
      received.forEach(props => expect(props.allowFontScaling).toBe(false));
    },
  );

  it('only ever makes text bigger: a smaller device size is ignored', () => {
    const { makeScaledText, render } = loadWrappers({
      tablet: false,
      os: 'android',
      osFontScale: 0.85,
    });
    render(makeScaledText(Base), { style: { fontSize: 16 }, children: 'a' });
    expect(lastStyle().fontSize).toBe(16);
  });

  it('caps at MAX_OS_FONT_SCALE (iOS accessibility sizes reach 3.6x)', () => {
    const { MAX_OS_FONT_SCALE } = require('../src/theme/scaleConfig');
    const { makeScaledText, render } = loadWrappers({
      tablet: false,
      os: 'ios',
      osFontScale: 3.57,
    });
    render(makeScaledText(Base), { style: { fontSize: 10 }, children: 'a' });
    expect(lastStyle().fontSize).toBe(10 * MAX_OS_FONT_SCALE);
  });

  it('grows icon glyphs with the device font size, capped at 1.5x', () => {
    const { MAX_OS_ICON_SCALE } = require('../src/theme/scaleConfig');
    const icon = { fontSize: 24, fontFamily: 'Ionicons' };

    // Follows a moderate device size exactly, like text...
    let w = loadWrappers({ tablet: false, os: 'ios', osFontScale: 1.25 });
    w.render(w.makeScaledText(Base), { style: icon, children: 'x' });
    expect(lastStyle().fontSize).toBe(30);

    // ...but stops at the icon cap where text goes on to 2x.
    w = loadWrappers({ tablet: false, os: 'ios', osFontScale: 2 });
    w.render(w.makeScaledText(Base), { style: icon, children: 'x' });
    expect(lastStyle().fontSize).toBe(24 * MAX_OS_ICON_SCALE);
    w.render(w.makeScaledText(Base), {
      style: { fontSize: 24 },
      children: 'a',
    });
    expect(lastStyle().fontSize).toBe(48);

    // And, like text, never shrinks below the designed size.
    w = loadWrappers({ tablet: false, os: 'android', osFontScale: 0.85 });
    w.render(w.makeScaledText(Base), { style: icon, children: 'x' });
    expect(lastStyle().fontSize).toBe(24);
  });

  it('folds the device factor into the store iconScale', () => {
    // 1.2x leaves headroom below the 1.5x icon ceiling.
    const w = loadWrappers({ tablet: false, os: 'ios', osFontScale: 1.2 });
    const stepScale = st => st.iconPx / 24; // ICON_BASE_PX
    const before = w.store.getState();
    expect(before.osIconScale).toBe(1.2);
    expect(before.iconScale).toBeCloseTo(stepScale(before) * 1.2, 10);

    // Changing the in-app step keeps the device factor.
    before.setIconStep(before.iconStep + 1);
    const after = w.store.getState();
    expect(after.iconScale).toBeCloseTo(stepScale(after) * 1.2, 10);
    expect(after.iconScale).toBeGreaterThan(before.iconScale);
    after.setIconStep(before.iconStep);
  });

  it('honours allowFontScaling={false} and maxFontSizeMultiplier', () => {
    const { makeScaledText, render } = loadWrappers({
      tablet: false,
      os: 'ios',
      osFontScale: 2,
    });
    render(makeScaledText(Base), {
      allowFontScaling: false,
      style: { fontSize: 16 },
      children: 'a',
    });
    expect(lastStyle().fontSize).toBe(16);

    render(makeScaledText(Base), {
      maxFontSizeMultiplier: 1.25,
      style: { fontSize: 16 },
      children: 'a',
    });
    expect(lastStyle().fontSize).toBe(20);
  });

  it("loosens the element's own fixed height so grown text is not clipped", () => {
    const { makeScaledText, makeScaledTextInput, render } = loadWrappers({
      tablet: false,
      os: 'android',
      osFontScale: 2,
    });
    render(makeScaledText(Base), {
      style: { fontSize: 10, height: 18, width: 18 },
      children: '3',
    });
    expect(lastStyle()).toMatchObject({ minHeight: 18, minWidth: 18 });
    expect(lastStyle().height).toBeUndefined();
    expect(lastStyle().width).toBeUndefined();

    render(makeScaledTextInput(Base), { style: { fontSize: 15, height: 42 } });
    expect(lastStyle()).toMatchObject({ minHeight: 42 });
    expect(lastStyle().height).toBeUndefined();

    // A multiline box keeps its size and scrolls inside.
    render(makeScaledTextInput(Base), {
      multiline: true,
      style: { fontSize: 15, height: 100 },
    });
    expect(lastStyle().height).toBe(100);
  });

  it('keeps a single-line Android input on one line, placeholder included', () => {
    const { makeScaledTextInput, render } = loadWrappers({
      tablet: false,
      os: 'android',
      osFontScale: 2,
    });
    render(makeScaledTextInput(Base), { placeholder: 'Search for reasons' });
    expect(received[0].numberOfLines).toBe(1);

    render(makeScaledTextInput(Base), { multiline: true, numberOfLines: 4 });
    expect(received[1].numberOfLines).toBe(4);
  });

  it('never lets shrink-to-fit go below the designed size', () => {
    const fit = {
      adjustsFontSizeToFit: true,
      numberOfLines: 1,
      minimumFontScale: 0.5,
    };

    // Default device size: shrink-to-fit is a no-op.
    let w = loadWrappers({ tablet: false, os: 'android', osFontScale: 1 });
    w.render(w.makeScaledText(Base), {
      ...fit,
      style: { fontSize: 16 },
      children: 'a',
    });
    expect(received[received.length - 1].minimumFontScale).toBe(1);

    // At 2x it may take back the growth - down to 16 - and no further.
    w = loadWrappers({ tablet: false, os: 'android', osFontScale: 2 });
    w.render(w.makeScaledText(Base), {
      ...fit,
      style: { fontSize: 16 },
      children: 'a',
    });
    const props = received[received.length - 1];
    expect(flatten(props.style).fontSize).toBe(32);
    expect(props.minimumFontScale).toBe(0.5);

    // A caller asking for a higher floor keeps it.
    w.render(w.makeScaledText(Base), {
      ...fit,
      minimumFontScale: 0.8,
      style: { fontSize: 16 },
      children: 'a',
    });
    expect(received[received.length - 1].minimumFontScale).toBe(0.8);
  });

  it('undoes iOS Bold Text on system-font text only', () => {
    const w = loadWrappers({ tablet: false, os: 'ios', osFontScale: 1 });
    const useAppScaleStore = w.store;
    const render = style => {
      w.render(w.makeScaledText(Base), { style, children: 'a' });
      return flatten(received[received.length - 1].style);
    };

    // Off: untouched.
    expect(render({ fontSize: 16 }).fontWeight).toBeUndefined();

    useAppScaleStore.setState({ iosBoldText: true });
    try {
      // One weight lighter, so iOS's one-up lands on the designed weight.
      expect(render({ fontSize: 16 }).fontWeight).toBe('300');
      expect(render({ fontSize: 16, fontWeight: 'bold' }).fontWeight).toBe(
        '500',
      );
      expect(render({ fontSize: 16, fontWeight: '600' }).fontWeight).toBe(
        '400',
      );
      // Bundled fonts and icon fonts never change with Bold Text.
      expect(
        render({ fontSize: 16, fontFamily: 'Roboto-Bold', fontWeight: '700' })
          .fontWeight,
      ).toBe('700');
      expect(
        render({ fontSize: 24, fontFamily: 'Ionicons' }).fontWeight,
      ).toBeUndefined();
    } finally {
      useAppScaleStore.setState({ iosBoldText: false });
    }
  });

  it('unboldSystemWeight leaves nested text alone', () => {
    const { unboldSystemWeight } = require('../src/theme/ScaledText');
    expect(unboldSystemWeight({ fontWeight: '700' }, true)).toBeNull();
    expect(unboldSystemWeight({ fontWeight: '700' }, false)).toEqual({
      fontWeight: '500',
    });
  });

  it('never draws past the ceilings, whatever the in-app step adds', () => {
    const {
      combinedTextScale,
      combinedIconScale,
      MAX_TEXT_SCALE,
      MAX_ICON_SCALE,
    } = require('../src/theme/scaleConfig');
    expect(combinedTextScale(9, 2)).toBe(MAX_TEXT_SCALE);
    expect(combinedTextScale(1.1, 1.2)).toBeCloseTo(1.32, 10);
    expect(combinedTextScale(0.875, 2)).toBeCloseTo(1.75, 10); // Smaller still works
    expect(combinedIconScale(9, 1.5)).toBe(MAX_ICON_SCALE);
  });

  it('moves from the device size both ways, even at the device maximum', () => {
    const {
      MAX_OS_FONT_SCALE,
      MAX_OS_ICON_SCALE,
      MAX_TEXT_SCALE,
      MAX_ICON_SCALE,
    } = require('../src/theme/scaleConfig');
    const w = loadWrappers({ tablet: false, os: 'android', osFontScale: 2 });
    const drawn = () => {
      w.render(w.makeScaledText(Base), { style: { fontSize: 16 }, children: 'a' });
      return lastStyle().fontSize;
    };
    try {
      // Step 0 is the device size, exactly.
      w.store.getState().setSteps(0, 0);
      expect(drawn()).toBe(16 * MAX_OS_FONT_SCALE);
      expect(w.store.getState().iconScale).toBe(MAX_OS_ICON_SCALE);

      // Larger still grows past the device's largest size...
      w.store.getState().setSteps(1, 1);
      expect(drawn()).toBeGreaterThan(16 * MAX_OS_FONT_SCALE);
      expect(w.store.getState().iconScale).toBeGreaterThan(MAX_OS_ICON_SCALE);

      // ...up to the ceiling, and no further.
      w.store.getState().setSteps(99, 99);
      expect(drawn()).toBeCloseTo(16 * MAX_TEXT_SCALE, 10);
      expect(w.store.getState().iconScale).toBeCloseTo(MAX_ICON_SCALE, 10);

      // Smaller goes below the device size.
      w.store.getState().setSteps(-1, -1);
      expect(drawn()).toBeLessThan(16 * MAX_OS_FONT_SCALE);
      expect(w.store.getState().iconScale).toBeLessThan(MAX_OS_ICON_SCALE);
    } finally {
      w.store.getState().setSteps(0, 0);
    }
  });

  it('reaches +/-STEP_RANGE_PX on every device, in finer steps on a phone', () => {
    const load = tablet => {
      let mod;
      jest.isolateModules(() => {
        jest.doMock('../src/utils/Responsive', () => ({
          ...jest.requireActual('../src/utils/Responsive'),
          isTablet: () => tablet,
        }));
        mod = require('../src/theme/scaleConfig');
      });
      jest.dontMock('../src/utils/Responsive');
      return mod;
    };
    const phone = load(false);
    const tablet = load(true);
    expect(phone.MAX_STEP).toBe(8);
    expect(tablet.MAX_STEP).toBe(4);
    for (const c of [phone, tablet]) {
      expect(c.fontPxForStep(c.MAX_STEP)).toBe(c.FONT_BASE_PX + c.STEP_RANGE_PX);
      expect(c.fontPxForStep(c.MIN_STEP)).toBe(c.FONT_BASE_PX - c.STEP_RANGE_PX);
    }
  });

  it('ScaleLimit holds text and icons inside it to its limit', () => {
    const w = loadWrappers({ tablet: false, os: 'android', osFontScale: 2 });
    const Text = w.makeScaledText(Base);
    const inLimit = (limits, style) =>
      w.render(w.ScaleLimit, {
        ...limits,
        children: w.h(Text, { style, children: 'a' }),
      });
    try {
      inLimit({ text: 1.3, icon: 1.25 }, { fontSize: 16 });
      expect(lastStyle().fontSize).toBe(Math.round(16 * 1.3)); // drawn to whole pixels

      // Icon glyphs take the icon limit.
      inLimit({ text: 1.3, icon: 1.25 }, { fontSize: 24, fontFamily: 'Ionicons' });
      expect(lastStyle().fontSize).toBe(30);

      // Nested limits keep the tighter one.
      w.render(w.ScaleLimit, {
        text: 1.5,
        children: w.h(w.ScaleLimit, {
          text: 1.2,
          children: w.h(Text, { style: { fontSize: 10 }, children: 'a' }),
        }),
      });
      expect(lastStyle().fontSize).toBe(12);

      // A reset (a popover opened from chrome) grows fully again.
      w.render(w.ScaleLimit, {
        text: 1.2,
        children: w.h(w.ScaleLimitReset, {
          children: w.h(Text, { style: { fontSize: 10 }, children: 'a' }),
        }),
      });
      expect(lastStyle().fontSize).toBe(20);

      // `exact` holds a region at one size whatever the step: the Adjust
      // Icon/Text modal stays at the device size while Larger is pressed.
      w.store.getState().setSteps(4, 4);
      inLimit({ text: 2, icon: 1.5, exact: true }, { fontSize: 10 });
      expect(lastStyle().fontSize).toBe(20);
      w.store.getState().setSteps(-4, -4);
      inLimit({ text: 2, icon: 1.5, exact: true }, { fontSize: 10 });
      expect(lastStyle().fontSize).toBe(20);

      // A limit only caps: below it (2x device, Smaller all the way = 1.5x)
      // the size is the user's, not the limit's.
      w.store.getState().setSteps(-8, -8);
      inLimit({ text: 1.6 }, { fontSize: 16 });
      expect(lastStyle().fontSize).toBeCloseTo(16 * 2 * 0.75, 10);
    } finally {
      w.store.getState().setSteps(0, 0);
    }
  });

  it('osIconScaleFor floors at 1 and caps at MAX_OS_ICON_SCALE', () => {
    const {
      osIconScaleFor,
      MAX_OS_ICON_SCALE,
    } = require('../src/theme/scaleConfig');
    expect(osIconScaleFor(0.8)).toBe(1);
    expect(osIconScaleFor(1.2)).toBe(1.2);
    expect(osIconScaleFor(3)).toBe(MAX_OS_ICON_SCALE);
    expect(osIconScaleFor(undefined)).toBe(1);
  });

  it('osTextScaleFor floors at 1, caps, and survives junk input', () => {
    const {
      osTextScaleFor,
      MAX_OS_FONT_SCALE,
    } = require('../src/theme/scaleConfig');
    expect(osTextScaleFor(0.8)).toBe(1);
    expect(osTextScaleFor(1.3)).toBe(1.3);
    expect(osTextScaleFor(9)).toBe(MAX_OS_FONT_SCALE);
    expect(osTextScaleFor(undefined)).toBe(1);
    expect(osTextScaleFor(NaN)).toBe(1);
  });
});
