// Division QR codes on the phone (VTM-logo-qr-codes): the design read from the
// login's division_preferences, the presets shared with the web, and the SVG
// built for the QR Code modal. The logo pixels are made up here; reading a real
// logo file needs Skia on a device (the Appium runbook covers it).

jest.mock('../src/services/ApiClient', () => ({ ninePackApi: { get: jest.fn() } }));
jest.mock('../src/store/globalStore', () => {
  const state = { current: {} };
  const useLoginDetailsStore = (selector) => (selector ? selector(state.current) : state.current);
  useLoginDetailsStore.getState = () => state.current;
  useLoginDetailsStore.__set = (next) => {
    state.current = next;
  };
  return { useLoginDetailsStore };
});
jest.mock('../src/utils/logoQr/nativeLogo', () => ({ loadDivisionLogo: jest.fn() }));

import { ninePackApi } from '../src/services/ApiClient';
import { useLoginDetailsStore } from '../src/store/globalStore';
import {
  DIVISION_QR_KEY,
  getDivisionQrDesign,
  normalizeQrDesign,
  parseDivisionPreferences,
  qrDesignFromLogin,
} from '../src/services/QrSettingsService';
import { buildDivisionQrSvg, plainQrColors } from '../src/components/useDivisionLogoQr';
import {
  cleanQrStyle,
  createLogoQr,
  presetForMode,
  presetForSettings,
  samplerFromRGBA,
} from '../src/utils/logoQr';

// A 64x64 logo: dark blue disc on transparent.
const fakeLogo = () => {
  const w = 64;
  const data = new Uint8ClampedArray(w * w * 4);
  for (let y = 0; y < w; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      if ((x - 32) ** 2 + (y - 32) ** 2 < 28 ** 2) {
        data[i] = 10; data[i + 1] = 60; data[i + 2] = 140; data[i + 3] = 255;
      }
    }
  }
  return { sampler: samplerFromRGBA(data, w, w), logo: { href: 'data:image/png;base64,iVBORw0KGgo=' } };
};

const SHARE =
  'https://vtweb.example.com/#/WoDetails/woid%3D48213%26assign_id%3D7/9917/U2FsdGVkX1-q8Zk2b3Jv0aQ1mP7dT4xYc9eL2wN6sRuH0=/U2FsdGVkX19fK3vB8nL5tQ2wE6rY1uI4oP7aS0dF9gH=/42/1/false';

// A login response as the API sends it (only the keys that matter here).
const loginWith = (division_preferences) => ({ company_id: 12, user_id: 5, division_preferences });

beforeEach(() => {
  ninePackApi.get.mockReset();
  useLoginDetailsStore.__set({});
});

describe('design from the login division_preferences', () => {
  it('reads the look and style from an object', () => {
    const design = qrDesignFromLogin(loginWith({
      master_form_id: 3245,
      qr_logo_mode: 'center',
      qr_style: { dot_color: '#0A5A9C', eye_shape: 'circle' },
    }));
    expect(design).toEqual({ mode: 'center', style: { dot_color: '#0a5a9c', eye_shape: 'circle' } });
  });

  it('reads a JSON string', () => {
    const raw = JSON.stringify({ qr_logo_mode: 'artistic', qr_style: { background: '#fafafa' } });
    expect(qrDesignFromLogin(loginWith(raw))).toEqual({ mode: 'artistic', style: { background: '#fafafa' } });
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['an empty string', ''],
    ['malformed JSON', '{"qr_logo_mode": "center",'],
    ['a JSON array', '["center"]'],
    ['a number', 7],
    ['no QR keys', { master_form_id: 3245 }],
  ])('%s: plain code (off, no style)', (_name, raw) => {
    expect(qrDesignFromLogin(loginWith(raw))).toEqual({ mode: 'off', style: {} });
  });

  it('no login data at all: off', () => {
    expect(qrDesignFromLogin(undefined)).toEqual({ mode: 'off', style: {} });
  });

  it('drops an unknown look, bad colors and bad shapes, keeps the rest', () => {
    const design = qrDesignFromLogin(loginWith({
      qr_logo_mode: 'rainbow',
      qr_style: {
        dot_color: 'red', background: '#fff', eye_color: '#B5121B',
        dot_shape: 'star', eye_shape: 'rounded', extra: 'x',
      },
    }));
    expect(design).toEqual({ mode: 'off', style: { eye_color: '#b5121b', eye_shape: 'rounded' } });
  });

  it('parseDivisionPreferences passes objects through and never throws', () => {
    const prefs = { qr_logo_mode: 'center' };
    expect(parseDivisionPreferences(prefs)).toBe(prefs);
    expect(parseDivisionPreferences('not json')).toEqual({});
  });

  it('getDivisionQrDesign reads the login store, with no request', () => {
    useLoginDetailsStore.__set({ [DIVISION_QR_KEY]: { mode: 'center', style: { dot_color: '#0a5a9c' } } });
    expect(getDivisionQrDesign()).toEqual({ mode: 'center', style: { dot_color: '#0a5a9c' } });
    expect(ninePackApi.get).not.toHaveBeenCalled();
  });

  it('getDivisionQrDesign: nothing stored (offline before any login) or junk stored is off', () => {
    expect(getDivisionQrDesign()).toEqual({ mode: 'off', style: {} });
    useLoginDetailsStore.__set({ [DIVISION_QR_KEY]: 'center' });
    expect(getDivisionQrDesign()).toEqual({ mode: 'off', style: {} });
    expect(normalizeQrDesign({ mode: 'artistic', style: { dot_shape: 'blob' } })).toEqual({ mode: 'artistic', style: {} });
  });
});

describe('presets (same as the web)', () => {
  it('off and unknown looks have no preset', () => {
    expect(presetForMode('off')).toBeNull();
    expect(presetForMode('rainbow')).toBeNull();
    expect(presetForMode(undefined)).toBeNull();
  });

  it('center: H correction, logo 0.26, version 5+, round dots, ring-and-dot eyes in the logo color', () => {
    const p = presetForMode('center');
    expect(p).toMatchObject({ errorLevel: 'H', logoScale: 0.26, minVersion: 5 });
    expect(p.qrStyle).toMatchObject({
      logoMode: 'solid', logoClear: true, logoClearShape: 'circle', dotScale: 0.88,
      dotShape: 'round', eyeShape: 'circle', dotColor: 'logo', eyeColor: 'logo', eyeInnerColor: 'logo',
    });
  });

  it('center: the clear badge removes some modules, under 15% of the code', () => {
    const p = presetForMode('center');
    const { sampler, logo } = fakeLogo();
    const { layout, grid, svg } = createLogoQr(SHARE, {
      errorLevel: p.errorLevel, minVersion: p.minVersion, logoScale: p.logoScale, style: p.qrStyle, sampler, logo,
    });
    expect(grid.errorLevel).toBe('H');
    expect(grid.version).toBeGreaterThanOrEqual(5);
    expect(layout.clear.shape).toBe('circle');
    expect(layout.stats.cleared).toBeGreaterThan(0);
    expect(layout.stats.cleared / (layout.size * layout.size)).toBeLessThan(0.15);
    // Dots and eyes take the logo's main color.
    expect(svg).toContain(`fill="${sampler.dominantColor}"`);
  });

  it('artistic: dots mode with ring-and-dot eyes in the logo color', () => {
    const p = presetForMode('artistic');
    expect(p.errorLevel).toBe('H');
    expect(p.qrStyle).toMatchObject({ logoMode: 'dots', eyeShape: 'circle', eyeColor: 'logo', eyeInnerColor: 'logo' });
  });

  it('cleanQrStyle ignores non-objects', () => {
    expect(cleanQrStyle(null)).toEqual({});
    expect(cleanQrStyle('x')).toEqual({});
  });
});

describe('division style overrides', () => {
  it('a code color also colors the corners when no corner color is set', () => {
    const { qrStyle } = presetForSettings('center', { dot_color: '#0a5a9c' });
    expect(qrStyle).toMatchObject({ dotColor: '#0a5a9c', eyeColor: '#0a5a9c', eyeInnerColor: '#0a5a9c' });
  });

  it('a corner color wins for the corners', () => {
    const { qrStyle } = presetForSettings('center', { dot_color: '#0a5a9c', eye_color: '#b5121b' });
    expect(qrStyle).toMatchObject({ dotColor: '#0a5a9c', eyeColor: '#b5121b', eyeInnerColor: '#b5121b' });
  });

  it('background and shapes replace the look defaults; the look keeps the rest', () => {
    const p = presetForSettings('center', { background: '#fffbe6', dot_shape: 'square', eye_shape: 'rounded' });
    expect(p.errorLevel).toBe('H');
    expect(p.qrStyle).toMatchObject({ background: '#fffbe6', dotShape: 'square', eyeShape: 'rounded', logoClear: true });
  });

  it('off with a style: plain look in the division colors', () => {
    const p = presetForSettings('off', { dot_color: '#0a5a9c' });
    expect(p).toMatchObject({ errorLevel: 'M', logoScale: 0 });
    expect(p.qrStyle).toMatchObject({ dotColor: '#0a5a9c', dotShape: 'square', eyeShape: 'square' });
  });
});

describe('buildDivisionQrSvg (what the QR Code modal draws)', () => {
  it('center with the logo: logo code, logo embedded, logo color', () => {
    const loaded = fakeLogo();
    const { svg, withLogo } = buildDivisionQrSvg(SHARE, { mode: 'center', style: {} }, loaded);
    expect(withLogo).toBe(true);
    expect(svg).toMatch(/^<svg /);
    expect(svg).toContain('href="data:image/png;base64,iVBORw0KGgo="');
    expect(svg).toContain(`fill="${loaded.sampler.dominantColor}"`);
  });

  it('center with a division code color: dots in that color', () => {
    const { svg } = buildDivisionQrSvg(SHARE, { mode: 'center', style: { dot_color: '#0a5a9c' } }, fakeLogo());
    expect(svg).toContain('fill="#0a5a9c"');
  });

  it('artistic with the logo builds too', () => {
    const out = buildDivisionQrSvg(SHARE, { mode: 'artistic', style: {} }, fakeLogo());
    expect(out.withLogo).toBe(true);
    expect(out.svg).toMatch(/^<svg /);
  });

  it('off with no style, or colors only: the plain code (null svg) in the division colors', () => {
    expect(buildDivisionQrSvg(SHARE, { mode: 'off', style: {} }, null)).toEqual({ svg: null, withLogo: false });
    const colorsOnly = { mode: 'off', style: { dot_color: '#0a5a9c', background: '#fffbe6' } };
    expect(buildDivisionQrSvg(SHARE, colorsOnly, null).svg).toBeNull();
    expect(plainQrColors(colorsOnly)).toEqual({ color: '#0a5a9c', backgroundColor: '#fffbe6' });
    expect(plainQrColors(undefined)).toEqual({ color: '#000000', backgroundColor: '#ffffff' });
  });

  it('off with shapes the plain generator cannot draw: a styled code without a logo', () => {
    const { svg, withLogo } = buildDivisionQrSvg(SHARE, { mode: 'off', style: { dot_shape: 'round' } }, fakeLogo());
    expect(withLogo).toBe(false);
    expect(svg).toMatch(/^<svg /);
    expect(svg).not.toContain('<image');
  });

  it('a logo look offline or with no logo stored: the plain code', () => {
    expect(buildDivisionQrSvg(SHARE, { mode: 'center', style: {} }, null).svg).toBeNull();
    expect(buildDivisionQrSvg(SHARE, { mode: 'center', style: {} }, { sampler: null, logo: null }).svg).toBeNull();
    // ...still in the division's shapes when it has them.
    const styled = buildDivisionQrSvg(SHARE, { mode: 'center', style: { eye_shape: 'circle' } }, null);
    expect(styled.withLogo).toBe(false);
    expect(styled.svg).not.toContain('<image');
  });

  it('a stored design with junk is cleaned before drawing', () => {
    expect(buildDivisionQrSvg(SHARE, { mode: 'rainbow', style: { dot_shape: 'blob' } }, fakeLogo()).svg).toBeNull();
  });

  it('no value, or text too long for any QR code: no crash, plain code', () => {
    expect(buildDivisionQrSvg('', { mode: 'center', style: {} }, fakeLogo()).svg).toBeNull();
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(buildDivisionQrSvg('x'.repeat(5000), { mode: 'center', style: {} }, fakeLogo()).svg).toBeNull();
    spy.mockRestore();
  });
});
