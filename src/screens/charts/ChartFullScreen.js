import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Share from 'react-native-share';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {scale} from '../../utils/Responsive';
import {useFontSize} from '../../components/FontSizeContext';
import Colors, { SERIES_COLORS } from '../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import LineUpIcon from '../../assets/Images/LineUp.svg';
import ColumnChartIcon from '../../assets/Images/ColumnChart.svg';
import PieChartIcon from '../../assets/Images/PieChart.svg';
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
import DataTable from './DataTable';
import TableViewHeader from './TableViewHeader';

import ArrowIcon from '../../assets/Images/arrow.svg';
import ChartDateSelector from './chartModals/ChartDateSelector';
import ChartWoRangeSelector from './chartModals/ChartWoRangeSelector';
import {generateChartPdf} from './generateChartPdf';
import {SubNavigation} from '../../navigation/SubNavigation';
import {PDFCOMVIEW} from '../../utils/constants';
import {charts_test_ids} from '../../utils/AutomationTestId';

const TOGGLE_ITEMS = [
  {type: CHART_LINE, SvgIcon: LineUpIcon},
  {type: CHART_BAR, SvgIcon: ColumnChartIcon},
  {type: CHART_PIE, SvgIcon: PieChartIcon},
];

const ChartFullScreen = ({route, navigation}) => {
  const {equipmentId, initialChartType, recordLabel, equipmentObject} = route.params;
  const {fontSize, iconSize} = useFontSize();
  const [chartType, setChartType] = useState(initialChartType ?? CHART_LINE);
  const [historyData, setHistoryData] = useState([]);
  const [allWorkOrders, setAllWorkOrders] = useState([]);
  const [labelWorkflowMap, setLabelWorkflowMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [hiddenFields, setHiddenFields] = useState(new Set());
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [woModalVisible, setWoModalVisible] = useState(false);
  const [woFrom, setWoFrom] = useState('');
  const [woTo, setWoTo] = useState('');
  const [savedFilterWos, setSavedFilterWos] = useState([]);
  const [fetchTrigger, setFetchTrigger] = useState(0);
  const [generating, setGenerating] = useState(false);
  const dateFilterRef = useRef({type: 'initial', fromDate: null, toDate: null, specificDates: [], fromWo: '', toWo: '', specificWos: []});
  const {height} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const chartHeight = (height - insets.top - insets.bottom) * 0.6;

  const avatariconSizeValue = useMemo(() => increaseIconSize(30, iconSize), [iconSize]);
  const toggleIconSize = useMemo(() => increaseIconSize(22, iconSize), [iconSize]);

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
    getLabelWorkflowsByEquipmentId(equipmentId)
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

  const filteredHistoryData = historyData;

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

  const isViewDisabled = useMemo(
    () => activeLabels.length > 0 && activeLabels.every((_, i) => hiddenFields.has(i)),
    [activeLabels, hiddenFields],
  );

  const handleToggleView = useCallback(() => {
    if (isViewDisabled) {
      setHiddenFields(new Set());
    } else {
      setHiddenFields(new Set(activeLabels.map((_, i) => i)));
    }
  }, [isViewDisabled, activeLabels]);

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
        workorder: s.workorder,
        workflowname: s.workflowname,
        work_order_id: s.work_order_id,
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
        : 'Pie Graph',
    [chartType],
  );

  const availableDates = useMemo(
    () =>
      historyData
        .filter(r => r.created_date)
        .map(r => new Date(r.created_date)),
    [historyData],
  );

  const handleDateApply = useCallback((type, newFrom, newTo, newSpecificDates) => {
    dateFilterRef.current = {type, fromDate: newFrom, toDate: newTo, specificDates: newSpecificDates || [], fromWo: '', toWo: '', specificWos: []};
    setFromDate(newFrom);
    setToDate(newTo);
    setDateModalVisible(false);
    setFetchTrigger(t => t + 1);
  }, []);

  const handleWoApply = useCallback(({fromWo: fw, toWo: tw, selectedWos: sw}) => {
    const swList = sw ?? [];
    let woType = 'initial';
    if (swList.length > 0) woType = 'workorder';
    else if (fw || tw) woType = 'workorderrange';
    dateFilterRef.current = {type: woType, fromDate: null, toDate: null, specificDates: [], fromWo: fw || '', toWo: tw || '', specificWos: swList};
    setWoFrom(fw);
    setWoTo(tw);
    setSavedFilterWos(swList);
    setWoModalVisible(false);
    setFetchTrigger(t => t + 1);
  }, []);

  const handleExportPdf = useCallback(async () => {
    if (generating) return;
    setGenerating(true);
    try {
      const filePath = await generateChartPdf({chartTitle, activeLabels: chartActiveLabels, activeSeries: chartActiveSeries, recordLabel,equipmentObject});
      await Share.open({url: `file://${filePath}`, type: 'application/pdf', failOnCancel: false});
    } catch (err) {
      Alert.alert('Error', 'Failed to generate PDF.');
    } finally {
      setGenerating(false);
    }
  }, [generating, chartTitle, chartActiveLabels, chartActiveSeries, recordLabel, equipmentObject]);

  const handleViewInComPdf = useCallback(async () => {
    if (generating) return;
    setGenerating(true);
    try {
      const filePath = await generateChartPdf({chartTitle, activeLabels: chartActiveLabels, activeSeries: chartActiveSeries, recordLabel, equipmentObject});
      const pdfFileName = [recordLabel, equipmentObject?.note].filter(Boolean).join(' - ') || 'Chart Report';
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {fileName: pdfFileName, filePath, action: 'view'},
      });
    } catch (err) {
      Alert.alert('Error', 'Failed to open PDF.');
    } finally {
      setGenerating(false);
    }
  }, [generating, chartTitle, chartActiveLabels, chartActiveSeries, recordLabel, equipmentObject, navigation]);

  const handleWoCellPress = useCallback(() => {
    setWoModalVisible(true);
  }, []);

  const handleGoBack = useCallback(() => navigation.goBack(), [navigation]);
  const handleOpenDateModal = useCallback(() => setDateModalVisible(true), []);
  const handleCloseDateModal = useCallback(() => setDateModalVisible(false), []);
  const handleCloseWoModal = useCallback(() => setWoModalVisible(false), []);
  const handleWoHeaderPress = useCallback(() => {
    setWoModalVisible(true);
  }, []);


  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          testID={charts_test_ids.chart_fullscreen_back}
          accessible={true}
          accessibilityLabel={charts_test_ids.chart_fullscreen_back}
          onPress={handleGoBack} style={styles.backBtn}>
       
             <ArrowIcon width={avatariconSizeValue} height={avatariconSizeValue} />
        </Pressable>
        <Text style={styles.headerTitle(fontSize)}>{chartTitle}</Text>

{historyData.length > 0 && (
          <View style={styles.toggleContainer}>
            {TOGGLE_ITEMS.map(({type, SvgIcon}) => (
              <Pressable
                key={type}
                testID={charts_test_ids.chart_fullscreen_type_toggle(type)}
                accessible={true}
                accessibilityLabel={charts_test_ids.chart_fullscreen_type_toggle(type)}
                onPress={() => setChartType(type)}
                style={[
                  styles.toggleBtn,
                  chartType === type && styles.toggleBtnActive,
                ]}>
                <SvgIcon
                  width={toggleIconSize}
                  height={toggleIconSize}
                />
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {historyData.length > 0 && (
        <View style={styles.subHeaderRow}>
          <Pressable
            testID={charts_test_ids.chart_fullscreen_view_pdf}
            accessible={true}
            accessibilityLabel={charts_test_ids.chart_fullscreen_view_pdf}
            onPress={handleViewInComPdf} style={styles.viewPdfBtn} disabled={generating}>
            <MaterialIcons name="picture-as-pdf" size={16} color={Colors.white} />
            <Text style={styles.viewPdfBtnText(fontSize)}>View PDF</Text>
          </Pressable>
          <Pressable
            testID={charts_test_ids.chart_fullscreen_share}
            accessible={true}
            accessibilityLabel={charts_test_ids.chart_fullscreen_share}
            onPress={handleExportPdf} style={styles.viewPdfBtn} disabled={generating}>
            <MaterialIcons name="share" size={16} color={Colors.white} />
            <Text style={styles.viewPdfBtnText(fontSize)}>Share</Text>
          </Pressable>
        </View>
      )}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator color={Colors.blue7}  size={30}/>
          </View>
        ) : (
          <>
            { historyData.length === 0 ? (
          <Text style={styles.noDataText(fontSize)}>No data available</Text>
        ) : <View style={{minHeight: chartHeight}}>
              {chartType === CHART_LINE && (
                <LineChart
                  activeSeries={chartActiveSeries}
                  activeLabels={chartActiveLabels}
                  recordCount={recordCount}
                  yLabels={yLabels}
                  yMax={yMax}
                  fontSize={fontSize}
                  colors={chartSeriesColors}
                  chartHeight={chartHeight}
                  zoomEnabled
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
                  chartHeight={chartHeight}
                  zoomEnabled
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
            </View>}
            <TableViewHeader isViewDisabled={isViewDisabled} onToggle={handleToggleView} hasData={activeSeries.length > 0} />
            <DataTable
              activeSeries={activeSeries}
              activeLabels={activeLabels}
              fontSize={fontSize}
              hiddenFields={hiddenFields}
              onToggleField={toggleField}
              recordLabel={recordLabel}
              onDateHeaderPress={handleOpenDateModal}
              onWoHeaderPress={handleWoHeaderPress}
              onWoCellPress={handleWoCellPress}
            />
          </>
        )}
      </ScrollView>
      <ChartDateSelector
        visible={dateModalVisible}
        fromDate={fromDate}
        toDate={toDate}
        onApply={handleDateApply}
        onClose={handleCloseDateModal}
        fontSize={fontSize}
        availableDates={availableDates}
      />
      <ChartWoRangeSelector
        visible={woModalVisible}
        fromWo={woFrom}
        toWo={woTo}
        selectedWos={savedFilterWos}
        workOrders={allWorkOrders.length > 0 ? allWorkOrders : historyData}
        onApply={handleWoApply}
        onClose={handleCloseWoModal}
        fontSize={fontSize}
      />
    </SafeAreaView>
  );
};

export default ChartFullScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(4),
    // paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
  },
  headerTitle: fontSize => ({
    flex: 1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.black,
  }),
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.gray5,
    borderRadius: 8,
    padding: 3,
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
  subHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingHorizontal: scale(8),
    paddingVertical: 6,
    // borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  viewPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: scale(12),
    backgroundColor: Colors.blue7,
    borderColor: Colors.gray4,
  },
  viewPdfBtnText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.white,
  }),
  scrollContent: {
    flexGrow: 1,
    paddingVertical: 16,
    // alignItems: 'center',
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noDataText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray10,
    textAlign: 'center',
    paddingVertical: 20,
    alignSelf: 'center',
  }),
  dateRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: scale(4),
    paddingVertical: 8,
    borderBottomColor: Colors.gray5,
  },
  dateField: {
    flex: 1,
    borderWidth: 1,
    borderBottomWidth:4,
    borderColor: Colors.gray5,
    borderRadius: scale(6),
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: Colors.white,
  },
  dateLabel: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.VERYSMALL, fontSize),
    color: Colors.gray10,
    marginBottom: 2,
  }),
  dateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateValue: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    flex: 1,
  }),
});
