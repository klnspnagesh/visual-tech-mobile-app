import React, {useMemo} from 'react';
import {useThemeColors} from '../store/themeColorStore';
import {BodyColorContext, Surface} from './SurfaceTint';
import {isOpaqueWhite} from './themeColors';

/**
 * Content drawn on the tenant's body colour (web's --bodycolor): neutral text
 * and icons inside are repainted to read on it (see SurfaceTint.js). The
 * caller paints the background itself, with useThemeColors().body.
 */
const BodySurface = ({children}) => {
  const themeColors = useThemeColors();
  return <Surface color={themeColors.body}>{children}</Surface>;
};

/**
 * Mounted once around the app (App.tsx): turns the body colour on for every
 * screen, as web's `body { background-color: var(--bodycolor) }` does. While
 * the colour is white it provides nothing and the wrappers do no work.
 */
export const ThemeSurfaceRoot = ({children}) => {
  const {body} = useThemeColors();
  const value = useMemo(() => (isOpaqueWhite(body) ? null : body), [body]);
  return (
    <BodyColorContext.Provider value={value}>
      <BodySurface>{children}</BodySurface>
    </BodyColorContext.Provider>
  );
};

export default BodySurface;
