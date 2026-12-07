import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useNavigation} from '@react-navigation/native';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useFontSize} from '../../components/FontSizeContext';
import Colors, { SERIES_COLORS } from '../../utils/Colors';
import {theme} from '../../theme';

import ChartFilledIcon from '../../assets/Images/Reports.svg';
import LineUpIcon from '../../assets/Images/LineUp.svg';
import ColumnChartIcon from '../../assets/Images/ColumnChart.svg';
import PieChartIcon from '../../assets/Images/PieChart.svg';
import FullScreenIcon from '../../assets/Images/FullScreen.svg';
import {getEqptReportsHistoryAsync} from '../../services/EquipmentServices';
import {getLabelWorkflowsByEquipmentId} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {
  BarChart,
  buildYLabels,
  CHART_BAR,
  CHART_LINE,
  CHART_PIE,
  LineChart,
  PieChart,
} from './Charts';
import Strings from '../../utils/Strings';
import DataTable from './DataTable';
import TableViewHeader from './TableViewHeader';
import ChartDateSelector from './chartModals/ChartDateSelector';
import ChartWoRangeSelector from './chartModals/ChartWoRangeSelector';
import {charts_test_ids} from '../../utils/AutomationTestId';
import EmptyListView from '../../components/molecules/EmptyListView';
import { WORK_ORDER_PARENT } from '../workflow/WorkflowParent';

const TOGGLE_ITEMS = [
  {type: CHART_LINE, SvgIcon: LineUpIcon},
  {type: CHART_BAR, SvgIcon: ColumnChartIcon},
  {type: CHART_PIE, SvgIcon: PieChartIcon},
];

// collapsed / onToggleCollapsed: the page's section store, so Expand / Collapse
// all opens and closes this section with the others. Without them the section
// keeps its own state (open to start).
const EquipmentReportsHistory = ({equipmentId, route, equiObject={}, collapsed, onToggleCollapsed}) => {
  const navigation = useNavigation();
  const {fontSize} = useFontSize();
  const recordLabel = (!route?.interfacenumber || route?.interfacenumber === '0' || route?.interfacenumber === 0)
    ? (route?.sono ?? 'Record')
    : route?.interfacenumber;
  const [chartType, setChartType] = useState(CHART_LINE);
  // OLD: const [isExpanded, setIsExpanded] = useState(true); - local only, so
  // the page's Expand / Collapse all skipped this section.
  const [ownExpanded, setOwnExpanded] = useState(true);
  const isControlled = typeof collapsed === 'boolean';
  const isExpanded = isControlled ? !collapsed : ownExpanded;
  const [historyData, setHistoryData] = useState([]);
  const [allWorkOrders, setAllWorkOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hiddenFields, setHiddenFields] = useState(new Set());
  const [labelWorkflowMap, setLabelWorkflowMap] = useState({});
  const [isViewDisabled, setIsViewDisabled] = useState(false);
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [specificDates, setSpecificDates] = useState([]);
  const [woModalVisible, setWoModalVisible] = useState(false);
  const [fetchTrigger, setFetchTrigger] = useState(0);
  const dateFilterRef = useRef({type: 'initial', fromDate: null, toDate: null, specificDates: [], fromWo: '', toWo: '', specificWos: []});
  const [fromWo, setFromWo] = useState('');
  const [toWo, setToWo] = useState('');
  const [savedFilterWos, setSavedFilterWos] = useState([]);

  const toggleField = useCallback(i => {
    setHiddenFields(prev => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!equipmentId) return;
    getLabelWorkflowsByEquipmentId(equipmentId, WORK_ORDER_PARENT)
      .then(labelMap => setLabelWorkflowMap(labelMap || {}))
      .catch(() => {});
  }, [equipmentId]);

  useEffect(() => {
    if (!equipmentId) return;
    setLoading(true);
    const {type, fromDate: fd, toDate: td, specificDates: sd, fromWo: fw, toWo: tw, specificWos: sw} = dateFilterRef.current;
    getEqptReportsHistoryAsync(equipmentId, {type, fromDate: fd, toDate: td, specificDates: sd, fromWo: fw, toWo: tw, specificWos: sw})
      .then(res => {
        if (res?.success && Array.isArray(res.data)) {
          setHistoryData(res.data);
          if (!fw && !tw && (!sw || sw.length === 0)) {
            setAllWorkOrders(res.data);
          }
        } else {
          setHistoryData([]);
        }
      })
      .catch(err => console.error('Reports fetch error', err))
      .finally(() => setLoading(false));
  }, [equipmentId, fetchTrigger]);

  const availableDates = useMemo(
    () =>
      historyData
        .filter(r => r.created_date)
        .map(r => new Date(r.created_date)),
    [historyData],
  );

  const hasChartData = useMemo(
    () =>
      allWorkOrders.some(
        record =>
          record.chart_fields &&
          typeof record.chart_fields === 'object' &&
          Object.values(record.chart_fields).some(v => v !== null && v !== undefined),
      ),
    [allWorkOrders],
  );

  const extraFieldKeys = useMemo(() => {
    const keySet = new Set();
    historyData.forEach(record => {
      if (record.chart_fields && typeof record.chart_fields === 'object') {
        Object.keys(record.chart_fields).forEach(k => keySet.add(k));
      }
    });
    return Array.from(keySet);
  }, [historyData]);

  const filteredHistoryData = historyData;

  const handleDateApply = useCallback((type, newFrom, newTo, newSpecificDates) => {
    dateFilterRef.current = {type, fromDate: newFrom, toDate: newTo, specificDates: newSpecificDates || []};
    setFromDate(newFrom);
    setToDate(newTo);
    setSpecificDates(newSpecificDates || []);
    setDateModalVisible(false);
    setFetchTrigger(t => t + 1);
  }, []);

  const handleWoCellPress = useCallback(() => {
    setWoModalVisible(true);
  }, []);

  const handleWoApply = useCallback(({fromWo: fw, toWo: tw, selectedWos: sw}) => {
    setFromWo(fw);
    setToWo(tw);
    setSavedFilterWos(sw);

    let woType = 'initial';
    if (sw.length > 0) woType = 'workorder';
    else if (fw || tw) woType = 'workorderrange';

    dateFilterRef.current = {type: woType, fromDate: null, toDate: null, specificDates: [], fromWo: fw, toWo: tw, specificWos: sw};
    setWoModalVisible(false);
    setFetchTrigger(t => t + 1);
  }, []);

  const parsedSeries = useMemo(() => {
    const sorted = [...filteredHistoryData].sort((a, b) => {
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
        ? (() => {
            const d = new Date(record.created_date);
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const yyyy = d.getFullYear();
            return `${mm}-${dd}-${yyyy}`;
          })()
        : `#${idx + 1}`;
      const workorder = record.sono ?? record.work_order_id ?? '';
      const workflowname =
        labelWorkflowMap[String(record.work_order_id)] ??
        record.workflow_name ??
        '';
      return {label: dateLabel, workorder, workflowname, work_order_id: record.work_order_id, values};
    });
  }, [filteredHistoryData, extraFieldKeys, labelWorkflowMap]);

  const activeIndices = useMemo(
    () =>
      extraFieldKeys
        .map((_, i) => i)
        .filter(i => parsedSeries.some(s => (s.values[i] ?? 0) !== 0)),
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
        workorder: s.workorder,
        workflowname: s.workflowname,
        work_order_id: s.work_order_id,
        values: activeIndices.map(i => s.values[i]),
      })),
    [parsedSeries, activeIndices],
  );

  const chartActiveLabels = useMemo(
    () => activeLabels.filter((_, i) => !hiddenFields.has(i)),
    [activeLabels, hiddenFields],
  );

  const chartActiveSeries = useMemo(
    () =>
      activeSeries.map(s => ({
        label: s.label,
        values: s.values.filter((_, i) => !hiddenFields.has(i)),
      })),
    [activeSeries, hiddenFields],
  );

  const chartSeriesColors = useMemo(
    () =>
      activeLabels
        .map((_, i) => i)
        .filter(i => !hiddenFields.has(i))
        .map(i => SERIES_COLORS[i % SERIES_COLORS.length]),
    [activeLabels, hiddenFields],
  );

  const iconSizeValue = 24;

  const {yMax, yLabels, recordCount, fieldCount} = useMemo(() => {
    const allValues = chartActiveSeries.flatMap(s => s.values);
    const maxVal = allValues.reduce((m, v) => (v > m ? v : m), 1);
    const computedYMax = Math.ceil(maxVal / 100) * 100 || 100;
    return {
      yMax: computedYMax,
      yLabels: buildYLabels(computedYMax),
      recordCount: chartActiveSeries.length,
      fieldCount: chartActiveLabels.length,
    };
  }, [chartActiveSeries, chartActiveLabels]);

  const chartTitle = useMemo(
    () =>
      chartType === CHART_LINE
        ? 'Line Graph'
        : chartType === CHART_BAR
        ? 'Bar Graph'
        : 'Pie Graph ',
    [chartType],
  );

  // OLD: const toggleExpanded = useCallback(() => setIsExpanded(v => !v), []);
  const toggleExpanded = useCallback(() => {
    if (isControlled) {
      onToggleCollapsed?.();
    } else {
      setOwnExpanded(v => !v);
    }
  }, [isControlled, onToggleCollapsed]);

  const handleToggleView = useCallback(() => {
    if (isViewDisabled) {
      setHiddenFields(new Set());
      setIsViewDisabled(false);
    } else {
      setHiddenFields(new Set(activeLabels.map((_, i) => i)));
      setIsViewDisabled(true);
    }
  }, [isViewDisabled, activeLabels]);

  const handleChartFullscreen = useCallback(() => {
    navigation?.navigate(Strings.CHART_FULLSCREEN, {
      equipmentId,
      initialChartType: chartType,
      recordLabel,
      equipmentObject:equiObject,

    });
  }, [navigation, equipmentId, chartType, recordLabel]);

  return (
    <View>
      {/* {hasChartData && (historyData?.length > 0 || fetchTrigger > 0) && */}
      <>
      <Pressable
        testID={charts_test_ids.chart_history_section_toggle}
        accessible={true}
        accessibilityLabel={charts_test_ids.chart_history_section_toggle}
        onPress={toggleExpanded}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <ChartFilledIcon width={iconSizeValue} height={iconSizeValue} />
            <Text style={styles.sectionTitle(fontSize)}>Reports & History</Text>
          </View>
        </View>
      </Pressable>

      {isExpanded && (
        <View style={styles.body}>
          {/* {historyData.length > 0 && ( */}
          {hasChartData && activeLabels.length > 0 && (
            <View style={styles.toggleContainer}>
              {TOGGLE_ITEMS.map(({type, SvgIcon}) => (
                <Pressable
                  key={type}
                  testID={charts_test_ids.chart_history_type_toggle(type)}
                  accessible={true}
                  accessibilityLabel={charts_test_ids.chart_history_type_toggle(type)}
                  onPress={() => setChartType(type)}
                  style={[
                    styles.toggleBtn,
                    chartType === type && styles.toggleBtnActive,
                  ]}>
                  <SvgIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                  />
                </Pressable>
              ))}
            </View>
          )}

          {historyData.length > 0 && activeSeries.some(s => s.values.some(v => v !== 0 && v != null)) && (
            <View style={styles.chartTitleRow}>
              <Text
                style={styles.chartTitleText(fontSize)}
                numberOfLines={1}
                ellipsizeMode="tail">
                {chartTitle} Representation of Item Usage.
              </Text>
              <Pressable
                testID={charts_test_ids.chart_history_fullscreen}
                accessible={true}
                accessibilityLabel={charts_test_ids.chart_history_fullscreen}
                onPress={handleChartFullscreen}
                >
                <FullScreenIcon
                  width={iconSizeValue}
                  height={iconSizeValue}
                />
              </Pressable>
            </View>
          )}

          {loading ? (
            <ActivityIndicator color={Colors.blue7} style={styles.loader} />
          ) : !hasChartData ? (
            <EmptyListView
              message={Strings.NO_EQUIPMENT_HISTORY}
              subtitle={Strings.NO_EQUIPMENT_HISTORY_HINT}
            />
          ) : (
            <>
              {/* {historyData.length === 0 ? ( */}
              {activeLabels.length === 0 ? (
            <EmptyListView message={Strings.NO_DATA_AVAILABLE}  />
          ) : (<View style={styles.chartWrapper}>
                {chartType === CHART_LINE && (
                  <LineChart
                    activeSeries={chartActiveSeries}
                    activeLabels={chartActiveLabels}
                    recordCount={recordCount}
                    yLabels={yLabels}
                    yMax={yMax}
                    fontSize={fontSize}
                    colors={chartSeriesColors}
                  />
                )}
                {chartType === CHART_BAR && (
                  <BarChart
                    activeSeries={chartActiveSeries}
                    activeLabels={chartActiveLabels}
                    recordCount={recordCount}
                    fieldCount={fieldCount}
                    yLabels={yLabels}
                    yMax={yMax}
                    fontSize={fontSize}
                    colors={chartSeriesColors}
                  />
                )}
                {chartType === CHART_PIE && (
                  <PieChart
                    activeSeries={chartActiveSeries}
                    activeLabels={chartActiveLabels}
                    fontSize={fontSize}
                    colors={chartSeriesColors}
                  />
                )}
              </View>)}
              <TableViewHeader isViewDisabled={isViewDisabled} onToggle={handleToggleView} hasData={activeSeries.length > 0} />
             
              
              <DataTable
                activeSeries={activeSeries}
                activeLabels={activeLabels}
                fontSize={fontSize}
                hiddenFields={hiddenFields}
                onToggleField={toggleField}
                onDateHeaderPress={() => setDateModalVisible(true)}
                onWoHeaderPress={() => {
                  setWoModalVisible(true);
                }}
                onWoCellPress={handleWoCellPress}
              />
            </>
          )}
        </View>
      )}
      </>
      {/* } */}
      <ChartDateSelector
        visible={dateModalVisible}
        fromDate={fromDate}
        toDate={toDate}
        specificDates={specificDates}
        onApply={handleDateApply}
        onClose={() => setDateModalVisible(false)}
        fontSize={fontSize}
        availableDates={availableDates}
      />

      <ChartWoRangeSelector
        visible={woModalVisible}
        fromWo={fromWo}
        toWo={toWo}
        selectedWos={savedFilterWos}
        workOrders={allWorkOrders.length > 0 ? allWorkOrders : historyData}
        onApply={handleWoApply}
        onClose={() => setWoModalVisible(false)}
        fontSize={fontSize}
      />
    </View>
  );
};

export default EquipmentReportsHistory;

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    // OLD: marginTop: 8 - section gaps tightened on the equipment Details tab.
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginLeft: 2,
    marginRight: 10,
  },
  sectionHeaderLeft: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: fontSize => ({
    flexShrink: 1,
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
  }),
  body: {
    paddingHorizontal: 4,
    paddingTop: 6,
  },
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
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black2,
    letterSpacing: 0.12,
    
  }),
  chartWrapper: {
    alignItems: 'flex-start',
    marginHorizontal: -4,
  },
  loader: {
    marginVertical: 20,
  },
});
