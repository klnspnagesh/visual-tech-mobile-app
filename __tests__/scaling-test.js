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
import {scaleTextStyle} from '../src/theme/ScaledText';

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
    const style = {fontSize: 16};
    expect(scaleTextStyle(style, 1, 1, false)).toBe(style);
  });

  it('scales a declared fontSize and its lineHeight together', () => {
    const out = flatten(
      scaleTextStyle({fontSize: 16, lineHeight: 20, color: 'red'}, 1.25, 1, false),
    );
    expect(out.fontSize).toBe(20);
    expect(out.lineHeight).toBe(25);
    expect(out.color).toBe('red'); // everything else survives
  });

  it('scales an icon glyph on the icon setting, not the text setting', () => {
    const out = flatten(
      scaleTextStyle({fontSize: 24, fontFamily: 'Ionicons'}, 2, 1.5, false),
    );
    expect(out.fontSize).toBe(36); // 24 * iconScale, not * fontScale
  });

  it('scales a sizeless top-level Text off the React Native default', () => {
    const out = flatten(scaleTextStyle({color: 'blue'}, 2, 1, false));
    expect(out.fontSize).toBe(28); // 14 * 2
  });

  it('leaves a sizeless nested Text alone so it keeps inheriting', () => {
    const style = {color: 'blue'};
    expect(scaleTextStyle(style, 2, 1, true)).toBe(style);
  });

  it('still scales a nested Text that declares its own size', () => {
    const out = flatten(scaleTextStyle({fontSize: 12}, 2, 1, true));
    expect(out.fontSize).toBe(24);
  });

  it('handles an array style and keeps the caller last-wins order', () => {
    const out = flatten(
      scaleTextStyle([{fontSize: 10}, {fontSize: 16}], 1.25, 1, false),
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
