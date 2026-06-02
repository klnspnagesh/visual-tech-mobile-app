import React from 'react';
import {G, Line, Path, Rect, Text as SvgText} from 'react-native-svg';
import {FontsFamily} from '../utils/Values';

export const TIP_W = 140;
export const TIP_H = 66;
const TIP_PAD = 10;
const TIP_BG = '#1E2025';
const ARROW_H = 8;
const ARROW_W = 12;
const PAD_TOP = 8;

/**
 * SVG tooltip for charts. Render inside an <Svg> element.
 *
 * Props:
 *   tooltip   – { cx, tipY, date, value, field, color } | null
 *   svgWidth  – total SVG width (used to clamp tooltip horizontally)
 *   padLeft   – left padding of the chart plot area
 *   padRight  – right padding of the chart plot area
 */
const ChartTooltip = ({tooltip, svgWidth, padLeft, padRight}) => {
  if (!tooltip) return null;

  const {cx, tipY, date, value, field, color} = tooltip;

  const arrowBelow = tipY - TIP_H - ARROW_H - 4 < PAD_TOP;
  const tx = Math.min(
    Math.max(cx - TIP_W / 2, padLeft),
    svgWidth - padRight - TIP_W,
  );
  const ty = arrowBelow
    ? tipY + ARROW_H + 4
    : tipY - TIP_H - ARROW_H - 4;
  const acx = Math.min(Math.max(cx, tx + ARROW_W), tx + TIP_W - ARROW_W);
  const arrowPath = arrowBelow
    ? `M ${acx - ARROW_W / 2} ${ty} L ${acx + ARROW_W / 2} ${ty} L ${acx} ${ty - ARROW_H} Z`
    : `M ${acx - ARROW_W / 2} ${ty + TIP_H} L ${acx + ARROW_W / 2} ${ty + TIP_H} L ${acx} ${ty + TIP_H + ARROW_H} Z`;
  const coverY = arrowBelow ? ty : ty + TIP_H;

  return (
    <G>
      <Rect
        x={tx}
        y={ty}
        width={TIP_W}
        height={TIP_H}
        fill={TIP_BG}
        stroke={color}
        strokeWidth={1.5}
        rx={6}
      />
      <Path
        d={arrowPath}
        fill={TIP_BG}
        stroke={color}
        strokeWidth={1}
        strokeLinejoin="round"
      />
      <Line
        x1={acx - ARROW_W / 2 + 1}
        y1={coverY}
        x2={acx + ARROW_W / 2 - 1}
        y2={coverY}
        stroke={TIP_BG}
        strokeWidth={2}
      />
      <SvgText
        x={tx + TIP_PAD}
        y={ty + 16}
        fontSize={10}
        fill="#9E9E9E"
        fontFamily={FontsFamily.SOFIAPROREGULAR}>
        {date}
      </SvgText>
      <SvgText
        x={tx + TIP_PAD}
        y={ty + 34}
        fontSize={14}
        fill="white"
        fontFamily={FontsFamily.SOFIAPROBOLD}>
        {value}
      </SvgText>
      <SvgText
        x={tx + TIP_PAD}
        y={ty + 54}
        fontSize={11}
        fill={color}
        fontFamily={FontsFamily.SOFIAPROSEMIBOLD}>
        {field}
      </SvgText>
    </G>
  );
};

export default React.memo(ChartTooltip);
