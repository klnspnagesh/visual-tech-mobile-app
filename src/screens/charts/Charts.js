import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ScrollView, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import Svg, {Circle, G, Line, Path, Rect, Text as SvgText} from 'react-native-svg';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Colors, {SERIES_COLORS} from '../../utils/Colors';
import {FontsFamily, FontsValues, increaseFontSize} from '../../utils/Values';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ChartTooltip from '../../components/ChartTooltip';
import { charts_test_ids } from '../../utils/AutomationTestId';

const CHART_HEIGHT = 300;
const PAD_LEFT = 44;
const PAD_TOP = 8;
const PAD_RIGHT = 8;
const PAD_BOTTOM = 44;
const MIN_ZOOM = 1;
const MAX_ZOOM = 8;
const ANIM_DURATION = 1000;

export const CHART_LINE = 'line';
export const CHART_BAR = 'bar';
export const CHART_PIE = 'pie';
export { SERIES_COLORS };

export const buildYLabels = yMax => {
  const count = Math.round(yMax / 100);
  return Array.from({length: count + 1}, (_, i) => yMax - i * 100);
};

const polarToCartesian = (cx, cy, r, angleDeg) => {
  'worklet';
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad)};
};

const buildPiePath = (cx, cy, r, startAngle, endAngle) => {
  'worklet';
  const s = polarToCartesian(cx, cy, r, startAngle);
  const e = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y} Z`;
};

const NoData = React.memo(({fontSize}) => (
  <View style={styles.noData}>
    <Text style={styles.noDataText(fontSize)}>No data available</Text>
  </View>
));

const VLines = React.memo(({activeSeries, xPos, plotH}) => (
  <>
    {activeSeries.map((_, i) => {
      const x = xPos(i);
      return (
        <Line
          key={`vl-${i}`}
          x1={x}
          y1={PAD_TOP}
          x2={x}
          y2={PAD_TOP + plotH}
          stroke={Colors.gray5}
          strokeWidth={0.5}
          strokeDasharray="4,3"
        />
      );
    })}
  </>
));

const YAxis = React.memo(({yLabels, rightEdgeX, plotH}) => (
  <>
    {yLabels.map((val, i) => {
      const y = PAD_TOP + (i / (Math.max(yLabels.length - 1, 1))) * plotH;
      return (
        <G key={`yl-${i}`}>
          <Line
            x1={PAD_LEFT}
            y1={y}
            x2={rightEdgeX}
            y2={y}
            stroke={Colors.gray5}
            strokeWidth={0.5}
            strokeDasharray="4,3"
          />
          <SvgText
            x={PAD_LEFT - 4}
            y={y + 4}
            textAnchor="end"
            fontSize={9}
            fill={Colors.gray10}
            fontFamily={FontsFamily.SOFIAPROREGULAR}>
            {Math.round(val)}
          </SvgText>
        </G>
      );
    })}
  </>
));

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);

const PIE_EXPLODE_OFFSET = 12;

// Each pie slice sweeps clockwise from its start angle as the overall progress advances.
// When isSelected is true the slice slides outward along its mid-angle direction.
const AnimatedPieSlice = React.memo(({pieCx, pieCy, pieR, startAngle, endAngle, color, sweepProgress, midAngle, isSelected}) => {
  const offsetProgress = useSharedValue(0);

  useEffect(() => {
    offsetProgress.value = withTiming(isSelected ? 1 : 0, {duration: 300, easing: Easing.out(Easing.quad)});
  }, [isSelected]); // eslint-disable-line react-hooks/exhaustive-deps

  const txFinal = PIE_EXPLODE_OFFSET * Math.cos(((midAngle - 90) * Math.PI) / 180);
  const tyFinal = PIE_EXPLODE_OFFSET * Math.sin(((midAngle - 90) * Math.PI) / 180);

  const animProps = useAnimatedProps(() => {
    const swept = sweepProgress.value * 360;
    if (swept <= startAngle) return {d: `M ${pieCx} ${pieCy}`, opacity: 0};
    const visibleEnd = Math.min(endAngle, swept);
    const safeEnd =
      endAngle - startAngle >= 359.9 && visibleEnd >= endAngle
        ? startAngle + 359.9
        : visibleEnd;
    const tx = txFinal * offsetProgress.value;
    const ty = tyFinal * offsetProgress.value;
    return {d: buildPiePath(pieCx + tx, pieCy + ty, pieR, startAngle, safeEnd), opacity: 1};
  });
  return <AnimatedPath animatedProps={animProps} fill={color} />;
});

// Each bar grows from the baseline up to its final height
const AnimatedBar = React.memo(({progress, x, finalY, barW, barH, color}) => {
  const animProps = useAnimatedProps(() => ({
    height: barH * progress.value,
    y: finalY + barH * (1 - progress.value),
  }));
  return <AnimatedRect animatedProps={animProps} x={x} width={barW} fill={color} rx={2} />;
});

export const LineChart = React.memo(
  ({activeSeries, activeLabels, recordCount, yLabels, yMax, fontSize, colors, chartHeight: chartHeightProp, zoomEnabled = false}) => {
    const {width, height} = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const isLandscape = width > height;
    const [containerWidth, setContainerWidth] = useState(0);
    const [tooltip, setTooltip] = useState(null);
    const [zoomScale, setZoomScale] = useState(1);
    const [isPinching, setIsPinching] = useState(false);
    const savedScale = useSharedValue(1);
    const currentScale = useSharedValue(1);
    const progress = useSharedValue(0);

    useEffect(() => {
      progress.value = 0;
      progress.value = withTiming(1, {duration: ANIM_DURATION, easing: Easing.out(Easing.cubic)});
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const seriesAnimProps = useAnimatedProps(() => ({opacity: progress.value}));

    const onLayout = useCallback(e => {
      setContainerWidth(e.nativeEvent.layout.width);
    }, []);

    const pinchGesture = useMemo(() =>
      Gesture.Pinch()
        .onStart(() => {
          savedScale.value = currentScale.value;
          runOnJS(setIsPinching)(true);
        })
        .onUpdate(e => {
          const newScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, savedScale.value * e.scale));
          currentScale.value = newScale;
          runOnJS(setZoomScale)(newScale);
        })
        .onEnd(() => {
          runOnJS(setIsPinching)(false);
        })
        .onFinalize(() => {
          runOnJS(setIsPinching)(false);
        }),
    []); // eslint-disable-line react-hooks/exhaustive-deps

    const baseWidth = containerWidth || width - insets.left - insets.right;
    const chartWidth = baseWidth * zoomScale;
    const chartHeight = chartHeightProp ?? (isLandscape
      ? height - insets.top - insets.bottom
      : CHART_HEIGHT);
    const plotH = chartHeight - PAD_TOP - PAD_BOTTOM;
    const plotW = chartWidth - PAD_LEFT - PAD_RIGHT;

    const xPos = useCallback(
      i =>
        recordCount <= 1
          ? PAD_LEFT + plotW / 2
          : PAD_LEFT + (i / (recordCount - 1)) * plotW,
      [recordCount, plotW],
    );

    const safeYMax = yMax || 1;

    const handleSvgPress = useCallback(e => {
      const lx = e.nativeEvent.locationX;
      const ly = e.nativeEvent.locationY;
      let hit = null;
      let minDist = 20;
      activeLabels.forEach((label, si) => {
        const color = colors?.[si] ?? SERIES_COLORS[si % SERIES_COLORS.length];
        activeSeries.forEach((s, i) => {
          const v = s.values?.[si] ?? 0;
          if (v === 0) return;
          const dotX = xPos(i);
          const dotY = PAD_TOP + plotH - (v / safeYMax) * plotH;
          const dist = Math.sqrt((lx - dotX) ** 2 + (ly - dotY) ** 2);
          if (dist < minDist) {
            minDist = dist;
            hit = {cx: dotX, tipY: dotY, date: s.label, field: label, value: v, color};
          }
        });
      });
      setTooltip(hit);
    }, [activeLabels, colors, activeSeries, xPos, plotH, safeYMax]);

    // Axes and labels are static — no animation needed
    const svgBody = useMemo(() => (
      <>
        <YAxis yLabels={yLabels} rightEdgeX={chartWidth - PAD_RIGHT} plotH={plotH} />
        <VLines activeSeries={activeSeries} xPos={xPos} plotH={plotH} />
        {activeSeries.map((s, i) => {
          const lx = xPos(i);
          const ly = chartHeight - PAD_BOTTOM + 12;
          return (
            <SvgText
              key={`xl-${i}`}
              x={lx}
              y={ly}
              textAnchor="end"
              fontSize={9}
              fill={Colors.gray10}
              fontFamily={FontsFamily.SOFIAPROREGULAR}
              transform={`rotate(-45, ${lx}, ${ly})`}>
              {s.label}
            </SvgText>
          );
        })}
      </>
    ), [yLabels, chartWidth, plotH, activeSeries, xPos, chartHeight]);

    // Series paths and dots are wrapped in AnimatedG for the fade-in
    const seriesDataJSX = useMemo(() =>
      activeLabels.map((_, si) => {
        const color = colors?.[si] ?? SERIES_COLORS[si % SERIES_COLORS.length];
        const points = activeSeries.map((s, i) => ({
          x: xPos(i),
          y: PAD_TOP + plotH - ((s.values?.[si] ?? 0) / safeYMax) * plotH,
        }));
        const curvePath = points.reduce((d, p, i) => {
          if (i === 0) return `M ${p.x} ${p.y}`;
          return `${d} L ${p.x} ${p.y}`;
        }, '');
        return (
          <G key={`s-${si}`}>
            <Path
              d={curvePath}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {activeSeries.map((s, i) => {
              const v = s.values?.[si] ?? 0;
              if (v === 0) return null;
              const y = PAD_TOP + plotH - (v / safeYMax) * plotH;
              return (
                <Circle key={`dot-${i}`} cx={xPos(i)} cy={y} r={3} fill={color} />
              );
            })}
          </G>
        );
      }),
      [activeLabels, colors, activeSeries, xPos, plotH, safeYMax],
    );

    const hasData = activeSeries.some(s => s.values?.some(v => v !== 0 && v != null));
    if (recordCount === 0 || !hasData) return <NoData fontSize={fontSize} />;

    const chartContent = (
      <View style={styles.lineChartContainer} onLayout={onLayout}>
        <ScrollView
          horizontal
          scrollEnabled={zoomEnabled && zoomScale > 1 && !isPinching}
          showsHorizontalScrollIndicator={zoomEnabled && zoomScale > 1}
          bounces={false}>
          <Svg
            testID={charts_test_ids.chart_line_svg}
            accessible={true}
            accessibilityLabel={charts_test_ids.chart_line_svg}
            width={chartWidth} height={chartHeight} onPress={handleSvgPress}>
            {svgBody}
            <AnimatedG animatedProps={seriesAnimProps}>
              {seriesDataJSX}
            </AnimatedG>
            <ChartTooltip tooltip={tooltip} svgWidth={chartWidth} padLeft={PAD_LEFT} padRight={PAD_RIGHT} />
          </Svg>
        </ScrollView>
      </View>
    );

    return zoomEnabled ? (
      <GestureDetector gesture={pinchGesture}>{chartContent}</GestureDetector>
    ) : chartContent;
  },
);

export const BarChart = React.memo(
  ({activeSeries, activeLabels, recordCount, fieldCount, yLabels, yMax, fontSize, colors, chartHeight: chartHeightProp, zoomEnabled = false}) => {
    const {width, height} = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const isLandscape = width > height;
    const plotW = width - insets.left - insets.right - PAD_LEFT - PAD_RIGHT;
    const [tooltip, setTooltip] = useState(null);
    const [zoomScale, setZoomScale] = useState(1);
    const [isPinching, setIsPinching] = useState(false);
    const savedScale = useSharedValue(1);
    const currentScale = useSharedValue(1);
    const progress = useSharedValue(0);
    const chartHeight = chartHeightProp ?? (isLandscape
      ? height - insets.top - insets.bottom
      : CHART_HEIGHT);
    const plotH = chartHeight - PAD_TOP - PAD_BOTTOM;

    useEffect(() => {
      progress.value = 0;
      progress.value = withTiming(1, {duration: ANIM_DURATION, easing: Easing.out(Easing.cubic)});
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const pinchGesture = useMemo(() =>
      Gesture.Pinch()
        .onStart(() => {
          savedScale.value = currentScale.value;
          runOnJS(setIsPinching)(true);
        })
        .onUpdate(e => {
          const newScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, savedScale.value * e.scale));
          currentScale.value = newScale;
          runOnJS(setZoomScale)(newScale);
        })
        .onEnd(() => {
          runOnJS(setIsPinching)(false);
        })
        .onFinalize(() => {
          runOnJS(setIsPinching)(false);
        }),
    []); // eslint-disable-line react-hooks/exhaustive-deps

    const seriesCount = fieldCount || 1;
    const MIN_BAR_W = 10;
    const BAR_GAP = 1.5;
    const GROUP_PAD = 10;
    const safeYMax = yMax || 1;

    const naturalGroupW = plotW / (recordCount || 1);
    const minGroupW = seriesCount * (MIN_BAR_W + BAR_GAP) + GROUP_PAD;
    const groupW = Math.max(naturalGroupW, minGroupW) * zoomScale;
    const barW = Math.min((groupW - GROUP_PAD) / seriesCount - BAR_GAP, 48);
    const svgW = PAD_LEFT + groupW * recordCount + PAD_RIGHT;
    const needsHScroll = svgW > width - insets.left - insets.right;

    const handleSvgPress = useCallback(e => {
      const lx = e.nativeEvent.locationX;
      const ly = e.nativeEvent.locationY;
      let hit = null;
      activeLabels.forEach((label, si) => {
        const color = colors?.[si] ?? SERIES_COLORS[si % SERIES_COLORS.length];
        activeSeries.forEach((s, i) => {
          const v = s.values?.[si] ?? 0;
          if (v === 0) return;
          const groupX = PAD_LEFT + i * groupW + groupW / 2;
          const totalW = seriesCount * (barW + BAR_GAP);
          const x = groupX - totalW / 2 + si * (barW + BAR_GAP);
          const barH = (v / safeYMax) * plotH;
          const y = PAD_TOP + plotH - barH;
          if (lx >= x && lx <= x + barW && ly >= y && ly <= PAD_TOP + plotH) {
            hit = {cx: x + barW / 2, tipY: y, date: s.label, field: label, value: v, color};
          }
        });
      });
      setTooltip(hit);
    }, [activeLabels, colors, activeSeries, groupW, seriesCount, barW, plotH, safeYMax]);

    // Axes and labels are static — bars are rendered separately with animation
    const svgBody = useMemo(() => (
      <>
        {yLabels.map((val, i) => {
          const y = PAD_TOP + (i / (Math.max(yLabels.length - 1, 1))) * plotH;
          return (
            <G key={`yl-${i}`}>
              <Line
                x1={PAD_LEFT} y1={y} x2={svgW - PAD_RIGHT} y2={y}
                stroke={Colors.gray5} strokeWidth={0.5} strokeDasharray="4,3"
              />
              <SvgText
                x={PAD_LEFT - 4} y={y + 4} textAnchor="end" fontSize={9}
                fill={Colors.gray10} fontFamily={FontsFamily.SOFIAPROREGULAR}>
                {Math.round(val)}
              </SvgText>
            </G>
          );
        })}
        {activeSeries.map((s, i) => {
          const lx = PAD_LEFT + i * groupW + groupW / 2;
          const ly = chartHeight - PAD_BOTTOM + 12;
          return (
            <SvgText
              key={`xl-${i}`}
              x={lx}
              y={ly}
              textAnchor="end"
              fontSize={9}
              fill={Colors.gray10}
              fontFamily={FontsFamily.SOFIAPROREGULAR}
              transform={`rotate(-45, ${lx}, ${ly})`}>
              {s.label}
            </SvgText>
          );
        })}
      </>
    ), [yLabels, plotH, svgW, activeSeries, groupW, chartHeight]);

    // Each bar is an AnimatedBar that grows upward from the baseline
    const animatedBarsJSX = activeLabels.flatMap((_, si) => {
      const color = colors?.[si] ?? SERIES_COLORS[si % SERIES_COLORS.length];
      return activeSeries.map((s, i) => {
        const v = s.values?.[si] ?? 0;
        const groupX = PAD_LEFT + i * groupW + groupW / 2;
        const totalW = seriesCount * (barW + BAR_GAP);
        const x = groupX - totalW / 2 + si * (barW + BAR_GAP);
        const barH = (v / safeYMax) * plotH;
        const finalY = PAD_TOP + plotH - barH;
        return (
          <AnimatedBar
            key={`bar-${si}-${i}`}
            progress={progress}
            x={x}
            finalY={finalY}
            barW={barW}
            barH={barH}
            color={color}
          />
        );
      });
    });

    const hasData = activeSeries.some(s => s.values?.some(v => v !== 0 && v != null));
    if (recordCount === 0 || !hasData) return <NoData fontSize={fontSize} />;

    const chartContent = (
      <View style={{height: chartHeight}}>
        <ScrollView
          horizontal
          scrollEnabled={needsHScroll && (!zoomEnabled || !isPinching)}
          showsHorizontalScrollIndicator={false}>
          <Svg
            testID={charts_test_ids.chart_bar_svg}
            accessible={true}
            accessibilityLabel={charts_test_ids.chart_bar_svg}
            width={svgW} height={chartHeight} onPress={handleSvgPress}>
            {svgBody}
            {animatedBarsJSX}
            <ChartTooltip tooltip={tooltip} svgWidth={svgW} padLeft={PAD_LEFT} padRight={PAD_RIGHT} />
          </Svg>
        </ScrollView>
      </View>
    );

    return zoomEnabled ? (
      <GestureDetector gesture={pinchGesture}>{chartContent}</GestureDetector>
    ) : chartContent;
  },
);

export const PieChart = React.memo(({activeSeries, activeLabels, fontSize, colors}) => {
  const cx = 120, cy = 120, r = 100, pieH = 260;
  const svgW = cx * 2 + 10;
  const [selectedIndex, setSelectedIndex] = useState(null);
  const progress = useSharedValue(0);

  const sliceData = (activeLabels ?? [])
    .map((label, fi) => ({
      total: (activeSeries ?? []).reduce((sum, s) => sum + (s.values?.[fi] ?? 0), 0),
      label,
      fi,
    }))
    .filter(d => d.total > 0);

  useEffect(() => {
    if (sliceData.length === 0) return;
    progress.value = 0;
    progress.value = withTiming(1, {duration: ANIM_DURATION, easing: Easing.out(Easing.cubic)});
  }, [sliceData.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const labelsAnimProps = useAnimatedProps(() => ({opacity: progress.value}));

  const total = sliceData.reduce((s, d) => s + d.total, 0) || 1;
  let currentAngle = 0;

  const slices = sliceData.map(d => {
    const pct = d.total / total;
    const angle = pct * 360;
    const midAngle = currentAngle + angle / 2;
    const lx = cx + r * 0.62 * Math.cos(((midAngle - 90) * Math.PI) / 180);
    const ly = cy + r * 0.62 * Math.sin(((midAngle - 90) * Math.PI) / 180);
    const path = buildPiePath(cx, cy, r, currentAngle, currentAngle + angle);
    const startAngle = currentAngle;
    currentAngle += angle;
    return {
      path,
      color: colors?.[d.fi] ?? SERIES_COLORS[d.fi % SERIES_COLORS.length],
      pct: (pct * 100).toFixed(1),
      label: d.label,
      total: d.total,
      lx,
      ly,
      midAngle,
      startAngle,
      endAngle: currentAngle,
    };
  });

  const handleSvgPress = useCallback(e => {
    const tapX = e.nativeEvent.locationX;
    const tapY = e.nativeEvent.locationY;
    const dx = tapX - cx;
    const dy = tapY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > r) {
      setSelectedIndex(null);
      return;
    }
    let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    if (angle < 0) angle += 360;
    const hitIndex = slices.findIndex(s => angle >= s.startAngle && angle < s.endAngle);
    if (hitIndex !== -1) {
      setSelectedIndex(prev => (prev === hitIndex ? null : hitIndex));
    } else {
      setSelectedIndex(null);
    }
  }, [slices]);

  if (sliceData.length === 0) return <NoData fontSize={fontSize} />;

  return (
    <View style={styles.pieContainer}>
    <View style={styles.pieRow}>
      <Svg
        testID={charts_test_ids.chart_pie_svg}
        accessible={true}
        accessibilityLabel={charts_test_ids.chart_pie_svg}
        width={svgW} height={pieH} onPress={handleSvgPress}>
        {slices.length === 1 ? (
          <AnimatedPieSlice
            pieCx={cx} pieCy={cy} pieR={r}
            startAngle={0} endAngle={359.9}
            midAngle={0}
            color={slices[0].color}
            sweepProgress={progress}
            isSelected={selectedIndex === 0}
          />
        ) : (
          slices.map((s, i) => (
            <AnimatedPieSlice
              key={`p-${i}`}
              pieCx={cx} pieCy={cy} pieR={r}
              startAngle={s.startAngle} endAngle={s.endAngle}
              midAngle={s.midAngle}
              color={s.color}
              sweepProgress={progress}
              isSelected={selectedIndex === i}
            />
          ))
        )}
        <AnimatedG animatedProps={labelsAnimProps}>
          {slices.length === 1 ? (
            <SvgText
              x={cx}
              y={cy}
              textAnchor="middle"
              fontSize={9}
              fill="white"
              fontFamily={FontsFamily.SOFIAPROBOLD}>
              {slices[0].pct}%
            </SvgText>
          ) : (
            slices.map((s, i) =>
              parseFloat(s.pct) >= 5 ? (
                <SvgText
                  key={`t-${i}`}
                  x={s.lx}
                  y={s.ly}
                  textAnchor="middle"
                  fontSize={9}
                  fill="white"
                  fontFamily={FontsFamily.SOFIAPROBOLD}>
                  {s.pct}%
                </SvgText>
              ) : null,
            )
          )}
        </AnimatedG>
      </Svg>
      <View style={styles.legend}>
        {slices.map((s, i) => (
          <View key={i} style={styles.legendItem}>
            <View style={[styles.legendDot, {backgroundColor: s.color}]} />
            <View style={[selectedIndex === i && {borderBottomWidth: 2, borderBottomColor: s.color, paddingBottom: 3, marginTop: 4}]}>
              <Text style={styles.legendText(fontSize)}>{s.label}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
    </View>
  );
});

const styles = StyleSheet.create({
  lineChartContainer: {
    width: '100%',
    alignSelf: 'stretch',
    minHeight: CHART_HEIGHT,
  },
  noData: {
    height: CHART_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  noDataText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray10,
  }),
  pieContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: {
    flexShrink: 1,
    paddingLeft: 10,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 3,
    marginRight: 12,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginRight: 6,
  },
  legendText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.black2,
  }),
});
