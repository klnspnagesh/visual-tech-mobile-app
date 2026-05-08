import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useFontSize} from '../../../components/FontSizeContext';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import ChartFilledIcon from '../../../assets/Images/Reports.svg';
import LineUpIcon from '../../../assets/Images/LineUp.svg';
import ColumnChartIcon from '../../../assets/Images/ColumnChart.svg';
import PieChartIcon from '../../../assets/Images/PieChart.svg';
import {getEqptReportsHistoryAsync} from '../../../services/EquipmentServices';
import {
  BarChart,
  buildYLabels,
  CHART_BAR,
  CHART_LINE,
  CHART_PIE,
  LineChart,
  PieChart,
  SERIES_COLORS,
} from './Charts';
import { scale } from '../../../utils/Responsive';


const TOGGLE_ITEMS = [
  {type: CHART_LINE, SvgIcon: LineUpIcon},
  {type: CHART_BAR, SvgIcon: ColumnChartIcon},
  {type: CHART_PIE, SvgIcon: PieChartIcon},
];

const DATE_COL_W = 90;
const COL_W = 72;

const DataTable = React.memo(({activeSeries, activeLabels, fontSize}) => {
  if (activeSeries.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tableScroll}>
      <View>
        <View style={styles.tableRow}>
          <View style={[styles.tableHeaderCell, {width: DATE_COL_W}]}>
            <Text style={styles.tableHeaderText(fontSize)}>Record</Text>
          </View>
          {activeLabels.map((lbl, i) => (
            <View key={i} style={[styles.tableHeaderCell, {width: COL_W, backgroundColor: SERIES_COLORS[i % SERIES_COLORS.length]}]}>
              <Text style={styles.tableHeaderText(fontSize)} numberOfLines={2}>{lbl}</Text>
            </View>
          ))}
        </View>
        {activeSeries.map((s, ri) => (
          <View key={ri} style={[styles.tableRow, ri % 2 === 1 && styles.tableRowAlt]}>
            <View style={[styles.tableCell, {width: DATE_COL_W}]}>
              <Text style={styles.tableCellText(fontSize)} numberOfLines={1}>{s.label}</Text>
            </View>
            {s.values.map((v, ci) => (
              <View key={ci} style={[styles.tableCell, {width: COL_W}]}>
                <Text style={styles.tableCellText(fontSize)}>{v !== 0 ? v : '—'}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
});

const EquipmentReportsHistory = ({equipmentId}) => {
  const {fontSize, iconSize} = useFontSize();
  const [chartType, setChartType] = useState(CHART_LINE);
  const [isExpanded, setIsExpanded] = useState(true);
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!equipmentId) return;
    setLoading(true);
    getEqptReportsHistoryAsync(equipmentId)
      .then(res => {
        if (res?.success && Array.isArray(res.data)) {
          setHistoryData(res.data);
        }
      })
      .catch(err => console.log('Reports fetch error', err))
      .finally(() => setLoading(false));
  }, [equipmentId]);




  const extraFieldKeys = useMemo(() => {
    const keySet = new Set();
    historyData.forEach(record => {
      if (record.chart_fields && typeof record.chart_fields === 'object') {
        Object.keys(record.chart_fields).forEach(k => keySet.add(k));
      }
    });
    return Array.from(keySet);
  }, [historyData]);

  const parsedSeries = useMemo(() => {
    const sorted = [...historyData].sort((a, b) => {
      const da = a.created_date ? new Date(a.created_date).getTime() : 0;
      const db = b.created_date ? new Date(b.created_date).getTime() : 0;
      return da - db;
    });
    return sorted.map((record, idx) => {
      const values = extraFieldKeys.map(key => {
        const n = parseFloat(record.chart_fields?.[key]);
        return isNaN(n) ? 0 : n;
      });
      const dateLabel = record.created_date
        ? new Date(record.created_date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          })
        : `#${idx + 1}`;
      return {label: dateLabel, values};
    });
  }, [historyData, extraFieldKeys]);

  const activeIndices = useMemo(
    () =>
      extraFieldKeys.map((_, i) => i).filter(i =>
        parsedSeries.some(s => s.values[i] !== null),
      ),
    [parsedSeries, extraFieldKeys],
  );

  const activeLabels = useMemo(
    () => activeIndices.map(i => extraFieldKeys[i]),
    [activeIndices, extraFieldKeys],
  );

  const activeSeries = useMemo(
    () =>
      parsedSeries.map(s => ({
        label: s.label,
        values: activeIndices.map(i => s.values[i]),
      })),
    [parsedSeries, activeIndices],
  );

  const iconSizeValue = useMemo(() => increaseIconSize(24, iconSize), [iconSize]);

  const {yMax, yLabels, recordCount, fieldCount} = useMemo(() => {
    const allValues = activeSeries.flatMap(s => s.values);
    const maxVal = Math.max(...allValues, 1);
    const computedYMax = Math.ceil(maxVal / 100) * 100 || 100;
    return {
      yMax: computedYMax,
      yLabels: buildYLabels(computedYMax),
      recordCount: activeSeries.length,
      fieldCount: activeLabels.length,
    };
  }, [activeSeries, activeLabels]);

  const chartTitle = useMemo(
    () =>
      chartType === CHART_LINE
        ? 'Line Graph'
        : chartType === CHART_BAR
        ? 'Bar Graph'
        : 'Pie Graph ',
    [chartType],
  );

  const toggleExpanded = useCallback(() => setIsExpanded(v => !v), []);

  return (
    <View>
      <Pressable onPress={toggleExpanded}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <ChartFilledIcon width={iconSizeValue} height={iconSizeValue} />
            <Text style={styles.sectionTitle(fontSize)}>Reports & History</Text>
          </View>
        </View>
      </Pressable>

      {isExpanded && (
        <View style={styles.body}>
          {historyData.length > 0 && (
            <View style={styles.toggleContainer}>
              {TOGGLE_ITEMS.map(({type, SvgIcon}) => (
                <Pressable
                  key={type}
                  onPress={() => setChartType(type)}
                  style={[
                    styles.toggleBtn,
                    chartType === type && styles.toggleBtnActive,
                  ]}>
                  <SvgIcon
                    width={increaseIconSize(24, iconSize)}
                    height={increaseIconSize(24, iconSize)}
                  />
                </Pressable>
              ))}
            </View>
          )}

          {historyData.length > 0 && (
            <View style={styles.chartTitleRow}>
              <Text
                style={styles.chartTitleText(fontSize)}
                numberOfLines={1}
                ellipsizeMode="tail">
                {chartTitle}
              </Text>
            </View>
          )}

       

          {loading ? (
            <ActivityIndicator color={Colors.blue7} style={styles.loader} />
          ) : historyData.length === 0 ? (
            <Text style={styles.noDataText(fontSize)}>No data available</Text>
          ) : (
            <>
              <View style={styles.chartWrapper}>
                {chartType === CHART_LINE && (
                  <LineChart
                    activeSeries={activeSeries}
                    activeLabels={activeLabels}
                    recordCount={recordCount}
                    yLabels={yLabels}
                    yMax={yMax}
                    fontSize={fontSize}
                  />
                )}
                {chartType === CHART_BAR && (
                  <BarChart
                    activeSeries={activeSeries}
                    activeLabels={activeLabels}
                    recordCount={recordCount}
                    fieldCount={fieldCount}
                    yLabels={yLabels}
                    yMax={yMax}
                    fontSize={fontSize}
                  />
                )}
                {chartType === CHART_PIE && (
                  <PieChart activeSeries={activeSeries} fontSize={fontSize} />
                )}
              </View>
              <View>
                <Text style={styles.title}>Table View</Text>
              </View>
              <DataTable
                activeSeries={activeSeries}
                activeLabels={activeLabels}
                fontSize={fontSize}
              />
            </>
          )}

          {/* {!loading && chartType !== CHART_PIE && activeLabels.length > 0 && (
            <View style={styles.multiLegend}>
              {activeLabels.map((lbl, i) => (
                <View key={i} style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendDot,
                      {backgroundColor: SERIES_COLORS[i % SERIES_COLORS.length]},
                    ]}
                  />
                  <Text style={styles.legendText(fontSize)}>{lbl}</Text>
                </View>
              ))}
            </View>
          )} */}
        </View>
      )}
    </View>
  );
};

export default EquipmentReportsHistory;

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginLeft: 2,
    marginRight: 10,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
  }),
  body: {
    paddingHorizontal: 4,
    paddingTop: 6,
  },
  noDataText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray10,
    textAlign: 'center',
    paddingVertical: 20,
  }),
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.gray5,
    borderRadius: 8,
    padding: 3,
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  toggleBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnActive: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  chartTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  chartTitleText: fontSize => ({
    flex: 1,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black2,
    letterSpacing: 0.12,
    marginRight: 6,
  }),
  chartWrapper: {
    alignItems: 'flex-start',
    marginHorizontal: -4,
  },
  loader: {
    marginVertical: 20,
  },
  multiLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 4,
    marginTop: 6,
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
  tableScroll: {
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableRowAlt: {
    backgroundColor: Colors.gray5,
  },
  tableHeaderCell: {
    paddingVertical: 6,
    paddingHorizontal: 6,
    backgroundColor: Colors.blue7,
    borderRightWidth: 1,
    borderRightColor: Colors.gray5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tableHeaderText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.white,
    textAlign: 'center',
  }),
  tableCell: {
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderRightWidth: 1,
    borderRightColor: Colors.gray5,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
    justifyContent: 'center',
  },
  tableCellText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.black2,
    textAlign: 'center',
  }),
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    textDecorationLine: 'underline',
    padding: scale(4),
    marginTop: scale(6),
  },
});
