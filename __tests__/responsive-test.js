/**
 * Layout scaling must not depend on which way the device is being held.
 *
 * The previous implementation scaled off `width`, so the same screen got 2.16x
 * the padding in landscape that it got in portrait — and because styles are
 * built in a module-level StyleSheet.create that runs once, which of the two
 * you got depended on the orientation the app launched in.
 */
/**
 * Mocks the viewport for one module load.
 *
 * The spy has to be installed on the react-native instance INSIDE the isolated
 * registry: a spy on the outer `Dimensions` is not seen by modules required
 * within jest.isolateModules, which silently makes a test like this pass
 * against any implementation.
 */
const withViewport = (width, height, fn) => {
  let out;
  jest.isolateModules(() => {
    const RN = require('react-native');
    const spy = jest
      .spyOn(RN.Dimensions, 'get')
      .mockReturnValue({width, height, scale: 2, fontScale: 1});
    try {
      out = fn();
    } finally {
      spy.mockRestore();
    }
  });
  return out;
};

const load = () => require('../src/utils/Responsive');

describe('scale() is orientation-independent', () => {
  const cases = [
    ['iPhone 11', 375, 812],
    ['iPhone 14 Pro Max', 430, 932],
    ['iPad 10.2"', 810, 1080],
  ];

  it.each(cases)('%s gives the same value portrait and landscape', (_n, w, h) => {
    const portrait = withViewport(w, h, () => load().scale(16));
    const landscape = withViewport(h, w, () => load().scale(16));
    expect(landscape).toBe(portrait);
  });

  it.each(cases)('%s reports the same device class either way', (_n, w, h) => {
    expect(withViewport(h, w, () => load().isTablet())).toBe(
      withViewport(w, h, () => load().isTablet()),
    );
  });
});

describe('the phone-portrait baseline is untouched', () => {
  it('renders 1:1 on the 375pt design width', () => {
    expect(withViewport(375, 812, () => load().scale(16))).toBe(16);
    expect(withViewport(375, 812, () => load().moderateScale(16))).toBe(16);
  });

  it('still grows on a larger device', () => {
    expect(withViewport(810, 1080, () => load().scale(16))).toBeGreaterThan(16);
  });

  it('dampens that growth for moderateScale', () => {
    const s = withViewport(810, 1080, () => load().scale(16));
    const ms = withViewport(810, 1080, () => load().moderateScale(16));
    expect(ms).toBeGreaterThan(16);
    expect(ms).toBeLessThan(s);
  });
});

describe('device classification', () => {
  it('treats a 600dp short edge as the tablet threshold', () => {
    expect(withViewport(599, 900, () => load().isTablet())).toBe(false);
    expect(withViewport(600, 900, () => load().isTablet())).toBe(true);
  });
});

describe('scaleControl() - thumb-sized controls, not screen-sized', () => {
  // The camera shutter: scale() made it 147pt on an iPad and 186pt on an iPad
  // Pro against 68pt on a phone, because it is linear in screen width.
  const SHUTTER = 68;

  it('leaves the phone baseline untouched', () => {
    expect(withViewport(375, 812, () => load().scaleControl(SHUTTER))).toBe(SHUTTER);
  });

  it('caps growth on a tablet instead of scaling linearly', () => {
    const linear = withViewport(810, 1080, () => load().scale(SHUTTER));
    const capped = withViewport(810, 1080, () => load().scaleControl(SHUTTER));
    expect(linear).toBeGreaterThan(140); // the bug
    expect(capped).toBeLessThanOrEqual(SHUTTER * 1.25);
    expect(capped).toBeGreaterThan(SHUTTER); // still a little bigger
  });

  it('does not keep growing on an even larger screen', () => {
    const ipad = withViewport(810, 1080, () => load().scaleControl(SHUTTER));
    const ipadPro = withViewport(1024, 1366, () => load().scaleControl(SHUTTER));
    expect(ipadPro).toBe(ipad);
  });

  it('is orientation-independent like the other helpers', () => {
    expect(withViewport(1080, 810, () => load().scaleControl(SHUTTER))).toBe(
      withViewport(810, 1080, () => load().scaleControl(SHUTTER)),
    );
  });

  it('honours a custom growth cap', () => {
    expect(withViewport(810, 1080, () => load().scaleControl(100, 1))).toBe(100);
  });
});
