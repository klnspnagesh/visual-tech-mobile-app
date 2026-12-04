import React from 'react';
import LogsFilledSvg from '../../assets/Images/logsFilled.svg';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';


const LogsIcon = ({width = theme.iconSize.sm, height = width, color = Colors.shadow, style}) => (
  <LogsFilledSvg width={width} height={height} color={color} style={style} />
);

export default LogsIcon;
