import React, {createContext, useContext, useMemo} from 'react';
import {selectIconScale, useAppScaleStore} from './scaleStore';

/**
 * =========================================================
 * APP-WIDE TEXT / ICON SCALING - LIMITS FOR CHROME
 * =========================================================
 *
 * Screen content grows all the way with the text and icon settings. App
 * chrome - a header bar - does not need to, and cannot: it is one row with a
 * fixed set of controls, and at 2x its title and icons no longer fit beside
 * each other. iOS and Android treat their own navigation bars the same way:
 * the bar grows a little with the text size, then stops.
 *
 *   <ScaleLimit text={1.3} icon={1.3}>
 *     ...header...
 *   </ScaleLimit>
 *
 * Every Text, TextInput, icon glyph, .svg icon and atoms/Avatar inside is
 * drawn at most `text` / `icon` times its designed size, whatever the device
 * font size and Adjust Icon/Text add. Smaller still applies. Nested limits
 * keep the tighter of the two.
 *
 * With `exact`, the region is drawn at exactly `text` / `icon` instead - for a
 * screen that must hold still while the size setting changes under it (the
 * Adjust Icon/Text modal itself, where only the previews may move). scaleIconBox() reads the store directly and is
 * not limited - give a limited region's icon boxes no fixed size, or size
 * them with useLimitedIconScale().
 */
/**
 * How far an app header bar follows the text and icon settings: 30% larger at
 * most, the way iOS and Android grow their own navigation bars. Shared by the
 * home header and the screen headers so they all stop at the same size.
 */
export const HEADER_SCALE_LIMIT = 1.3;

const ScaleLimitContext = createContext(null);

export const ScaleLimit = ({text, icon, exact = false, children}) => {
  const parent = useContext(ScaleLimitContext);
  const value = useMemo(
    () =>
      exact
        ? {text, icon, exact: true}
        : {
            text: tighter(parent?.text, text),
            icon: tighter(parent?.icon, icon),
            exact: false,
          },
    [parent, text, icon, exact],
  );
  return (
    <ScaleLimitContext.Provider value={value}>
      {children}
    </ScaleLimitContext.Provider>
  );
};

const tighter = (a, b) => {
  if (typeof a !== 'number') {
    return typeof b === 'number' ? b : undefined;
  }
  return typeof b === 'number' ? Math.min(a, b) : a;
};

/**
 * Lifts any ScaleLimit above it. For content that opens out of chrome - a
 * menu or popover a header button shows - which should grow like any other
 * screen content.
 */
export const ScaleLimitReset = ({children}) => (
  <ScaleLimitContext.Provider value={null}>{children}</ScaleLimitContext.Provider>
);

/**
 * The limits in force here: {text, icon, exact}, text / icon undefined when
 * unlimited.
 */
export const useScaleLimit = () => useContext(ScaleLimitContext);

/**
 * `scale`, held to `limit` when there is one - or replaced by it in an
 * `exact` region. Otherwise never raises a smaller scale.
 */
export const applyLimit = (scale, limit, exact = false) => {
  if (typeof limit !== 'number') {
    return scale;
  }
  return exact ? limit : Math.min(scale, limit);
};

/**
 * The icon multiplier drawn here: the store's iconScale (in-app step x device
 * font size), held to the nearest ScaleLimit. For an icon box or avatar that
 * has to match the icons inside a limited region.
 */
export const useLimitedIconScale = () => {
  const limit = useScaleLimit();
  return applyLimit(useAppScaleStore(selectIconScale), limit?.icon, limit?.exact);
};
