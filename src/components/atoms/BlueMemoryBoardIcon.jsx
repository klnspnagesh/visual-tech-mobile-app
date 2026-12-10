import React from 'react';
import BlueMemoryBoardSvg from '../../assets/Images/BlueMemoryBoard.svg';
import {DEFAULT_THEME_COLORS, SvgTint, useThemeColors} from '../../theme';

/**
 * The "has a memory board note" icon. Its fill is the default tertiary, so on a
 * blue body it vanished. When the tenant's tertiary-on-body ink is not that
 * default blue, the circle and ring take tertiaryInk (tertiary kept readable on
 * the body) and the white M takes the body colour. The default theme renders
 * the SVG untouched.
 */
const BlueMemoryBoardIcon = props => {
  const themeColors = useThemeColors();
  const ink = themeColors.tertiaryInk;
  const icon = <BlueMemoryBoardSvg {...props} />;
  if (!ink || ink.toLowerCase() === DEFAULT_THEME_COLORS.color_tertiary.toLowerCase()) {
    return icon;
  }
  return (
    <SvgTint color={ink} surface={themeColors.body}>
      {icon}
    </SvgTint>
  );
};

export default BlueMemoryBoardIcon;
