/**
 * Pins the token values to the exact pixel sizes the app was rendering before
 * FontsValues / IconSizes / FontsFamily were retired.
 *
 * Those three maps used to be the app's source of sizes and are now gone; the
 * ~2,200 call sites read these tokens instead. If a number below changes, real
 * screens resize. Change one deliberately and update it here in the same
 * commit, so the diff says so out loud.
 */
import {
  fontFamily,
  fontSize,
  fontStyle,
  fontWeight,
  iconSize,
  letterSpacing,
  radius,
  spacing,
} from '../src/theme';
import {theme} from '../src/theme';

describe('font sizes still render at their previous values', () => {
  it('matches the retired FontsValues numbers, plus the literals folded in', () => {
    expect({...fontSize}).toEqual({
      px9: 9, xxs: 10, px11: 11, xs: 12, px13: 13, sm: 14, md: 15,
      base: 16, px17: 17, lg: 18, px19: 19, xl: 20, px22: 22, xxl: 24,
      px25: 25, px26: 26, display: 30, px35: 35,
    });
  });
});

describe('icon sizes still render at their previous values', () => {
  it('matches the retired IconSizes numbers', () => {
    expect({...iconSize}).toEqual({
      px7: 7, px10: 10, px12: 12, xxs: 13, px14: 14, px15: 15, xs: 16,
      px18: 18, sm: 20, px22: 22, px23: 23, base: 24, px25: 25, px26: 26,
      px27: 27, lg: 28, px29: 29, xl: 30, px32: 32, xxl: 40, px44: 44,
      px45: 45, huge: 48, px50: 50, px55: 55, giant: 60,
    });
  });
});

describe('font families still resolve to the same faces', () => {
  it('matches the retired FontsFamily mapping', () => {
    // jest-react-native reports Platform.OS as 'ios'.
    expect({...fontFamily}).toEqual({
      regular: 'Roboto-Regular',
      medium: 'Roboto-Medium',
      bold: 'Roboto-Bold',
      black: 'Roboto-Black',
      base: 'Roboto',
    });
  });
});

describe('the retired LettersSpacing / FontWeight / FontStyle / RadiusValues', () => {
  it('still resolve to the same letter spacing', () => {
    expect(letterSpacing.tight).toBe(0.2); // was LettersSpacing.NORMAL
    expect(letterSpacing.normal).toBe(0.3); // was LettersSpacing.MEDIUM
    expect(letterSpacing.wide).toBe(0.5); // was LettersSpacing.EMSMALLWide
    expect(letterSpacing.wider).toBe(0.6); // was LettersSpacing.EMWIDER
    expect(letterSpacing.widest).toBe(0.8); // was EMTIGHT / PXWIDE
    expect(letterSpacing.loose).toBe(1.5); // was LettersSpacing.EMLARGE
  });

  it('still resolve to the same weights', () => {
    expect(fontWeight.medium).toBe('500'); // was FontWeight.WEIGHT_500
    expect(fontWeight.semibold).toBe('600'); // was FontWeight.WEIGHT_600
    expect(fontWeight.heavy).toBe('800'); // was FontWeight.WEIGHT_800
    // FontWeight.BOLD was the string 'bold', which React Native treats as 700.
    expect(fontWeight.bold).toBe('700');
    // FontWeight.NORMAL was never a key - it resolved to undefined, which
    // renders as the default weight, the same as '400'.
    expect(fontWeight.regular).toBe('400');
  });

  it('still resolve to the same style and radius', () => {
    expect(fontStyle.normal).toBe('normal'); // was FontStyle.NORMAL
    expect(radius.lg).toBe(10); // was RadiusValues.RADIUS_10
    expect(radius.base).toBe(8); // was RadiusValues.RADIUS_8
  });
});

describe('control sizing', () => {
  it('keeps button heights ordered and tappable', () => {
    const {sm, md, lg} = theme.control.height;
    expect(sm).toBeLessThan(md);
    expect(md).toBeLessThan(lg);
    // The largest standard button must clear the 44pt touch target.
    expect(lg).toBeGreaterThanOrEqual(theme.hitTarget);
  });

  it('caps a stretched button so it cannot span a tablet', () => {
    expect(theme.control.maxWidth).toBeGreaterThan(theme.control.minWidth);
    expect(theme.control.maxWidth).toBeLessThan(600); // the tablet threshold
  });
});

describe('the theme namespace', () => {
  it('exposes every token group', () => {
    expect(Object.keys(theme).sort()).toEqual([
      'control', 'fontFamily', 'fontSize', 'fontStyle', 'fontWeight',
      'hitTarget', 'iconSize', 'letterSpacing', 'lineHeight', 'radius',
      'spacing',
    ]);
  });

  it('is the same object graph as the named exports', () => {
    expect(theme.fontSize).toBe(fontSize);
    expect(theme.iconSize).toBe(iconSize);
    expect(theme.fontFamily).toBe(fontFamily);
  });
});

describe('token scales', () => {
  it('anchors on the sizes the +/- setting is specified against', () => {
    expect(fontSize.base).toBe(16);
    expect(iconSize.base).toBe(24);
  });

  it('keeps every scale monotonically increasing', () => {
    const ordered = obj => {
      const values = Object.values(obj);
      expect(values).toEqual([...values].sort((a, b) => a - b));
    };
    ordered(fontSize);
    ordered(iconSize);
    ordered(spacing);
    ordered(radius);
  });

  it('keeps spacing on the 4pt grid above the hairline step', () => {
    Object.values(spacing)
      .filter(v => v >= 4)
      .forEach(v => expect(v % 4).toBe(0));
  });
});
