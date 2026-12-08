import React, {useMemo} from 'react';
import {useThemeColors} from '../store/themeColorStore';
import {
  BodyColorContext,
  SoftLayersContext,
  SoftOutlineContext,
  Surface,
} from './SurfaceTint';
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
  const {body, soft, surface1, outline, gradientImage} = useThemeColors();
  // Soft layers paint a white body too (cards, gradient), so the body is
  // provided even when it is white.
  const value = useMemo(() => (!soft && isOpaqueWhite(body) ? null : body), [body, soft]);
  const layers = useMemo(
    () => (soft ? {card: surface1, gradientImage} : null),
    [soft, surface1, gradientImage],
  );
  // The same tree whether Soft layers is on or off (see the README's "Body
  // colour, app-wide"), so flipping it never remounts the app.
  return (
    <BodyColorContext.Provider value={value}>
      <SoftLayersContext.Provider value={layers}>
        <SoftOutlineContext.Provider value={soft ? outline : null}>
          <BodySurface>{children}</BodySurface>
        </SoftOutlineContext.Provider>
      </SoftLayersContext.Provider>
    </BodyColorContext.Provider>
  );
};

export default BodySurface;
