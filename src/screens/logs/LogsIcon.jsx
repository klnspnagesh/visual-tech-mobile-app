import React from 'react';
// OLD: import FontAwesome6 from 'react-native-vector-icons/FontAwesome6';
import LogsFilledSvg from '../../assets/Images/logsFilled.svg';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';

// The Logs icon as web draws it: list lines beside a solid clock (the filled
// form of logs.svg), for the details-page Logs section and the All Logs drawer
// row. Takes the width/height/color props an SVG icon does; the colour fills
// both the lines and the clock.
// OLD: Font Awesome's solid clock-rotate-left.
// const LogsIcon = ({width = theme.iconSize.sm, color = Colors.shadow, style}) => (
//   <FontAwesome6 name="clock-rotate-left" iconStyle="solid" size={width} color={color} style={style} />
// );
const LogsIcon = ({width = theme.iconSize.sm, height = width, color = Colors.shadow, style}) => (
  <LogsFilledSvg width={width} height={height} color={color} style={style} />
);

export default LogsIcon;
