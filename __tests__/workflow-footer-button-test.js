/**
 * The "Update Work Order Status" button must render identically on a phone and
 * a tablet.
 *
 * It used to be `width: (WINDOWWIDTH * 58) / 100` — a share of the SCREEN,
 * while its label and icon are a fixed size. That gave a ~200pt button on a
 * phone (narrower than its own contents) and a ~430pt one on a tablet, with
 * the label adrift in the middle. It was also captured once at import, so it
 * kept the launch orientation's width after a rotation.
 *
 * It is now sized by its contents, floored and capped. This test pins that:
 * the resolved style must not vary with the viewport.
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

const button = () =>
  require('../src/screens/workflow/WorkFlowStyles').WorkFlowStyles.cmpltBtnSubView;

const PHONE = [375, 812];
const TABLET = [810, 1080];
const TABLET_LANDSCAPE = [1080, 810];

describe('the workflow footer button', () => {
  it('resolves to the same style on phone and tablet', () => {
    const phone = withViewport(...PHONE, button);
    const tablet = withViewport(...TABLET, button);
    expect(tablet).toEqual(phone);
  });

  it('does not change when the device is rotated', () => {
    const portrait = withViewport(...TABLET, button);
    const landscape = withViewport(...TABLET_LANDSCAPE, button);
    expect(landscape).toEqual(portrait);
  });

  it('is sized by its contents, not by the screen', () => {
    const style = withViewport(...PHONE, button);
    // No fixed width at all - the button hugs its label.
    expect(style.width).toBeUndefined();
    // ... but it cannot collapse, and it cannot span a tablet.
    expect(style.minWidth).toBeGreaterThan(0);
    expect(style.maxWidth).toBeGreaterThan(style.minWidth);
  });

  it('uses minHeight so a larger text setting cannot clip the label', () => {
    const style = withViewport(...PHONE, button);
    expect(style.height).toBeUndefined();
    expect(style.minHeight).toBeGreaterThanOrEqual(36);
  });
});
