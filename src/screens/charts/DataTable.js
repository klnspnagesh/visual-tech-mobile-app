import React, {useMemo} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';

import {SERIES_COLORS} from './Charts';
import {charts_test_ids} from '../../utils/AutomationTestId';
import {renameText} from '../../Hooks/usePageNames';

const WO_COL_W = 90;
const DATE_COL_W = 90;
const WORKFLOW_COL_W = 100;
const COL_W = 72;
// Fixed-width cells: keep short values on one line, shrinking to fit at large text.
const FIT_CELL = {numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5};

const DataTable = React.memo(
  ({activeSeries, activeLabels, fontSize, hiddenFields, onToggleField, onDateHeaderPress, onWoHeaderPress, onWoCellPress}) => {
    const colWidths = useMemo(
      () => activeLabels.map(lbl => Math.max(COL_W, lbl.length * 8 + 16)),
      [activeLabels],
    );
    
    const hasData =  activeSeries.length !== 0 || activeLabels.length !== 0 && activeSeries.some(s => s.values.some(v => v !== 0 && v != null));
    
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tableScroll}>
        <View>
          <View style={styles.tableRow}>
            
            <Pressable
              testID={charts_test_ids.chart_table_wo_header}
              accessible={true}
              accessibilityLabel={charts_test_ids.chart_table_wo_header}
              onPress={() => onWoHeaderPress?.(activeSeries) } disabled={false}>
             
              <View style={[styles.tableStaticHeaderCell, {width: WO_COL_W}]}>
                <Text style={styles.tableStaticHeaderText(fontSize)}>{renameText('Work Order')}</Text>
                <MaterialIcons name="arrow-drop-down" size={theme.iconSize.xs} color={Colors.black} />
              </View>
            </Pressable>
            <Pressable
              testID={charts_test_ids.chart_table_date_header}
              accessible={true}
              accessibilityLabel={charts_test_ids.chart_table_date_header}
              onPress={onDateHeaderPress}>
              <View style={[styles.tableStaticHeaderCell, {width: DATE_COL_W}]}>
               
                <Text style={styles.tableStaticHeaderText(fontSize)}>Date</Text>
                 <MaterialIcons name="calendar-today" size={theme.iconSize.px14} color={Colors.black} />
              </View>
            </Pressable>
            <View style={[styles.tableStaticHeaderCell, {width: WORKFLOW_COL_W}]}>
              <Text style={styles.tableStaticHeaderText(fontSize)}>Workflow Name</Text>
            </View>
            {activeLabels.map((lbl, i) => {
              const isHidden = hiddenFields?.has(i);
              return (
                <Pressable
                  key={i}
                  testID={charts_test_ids.chart_table_field_toggle(i)}
                  accessible={true}
                  accessibilityLabel={charts_test_ids.chart_table_field_toggle(i)}
                  onPress={() => onToggleField?.(i)}
                  style={[
                    styles.tableHeaderCell,
                    {
                      width: colWidths[i],
                      backgroundColor: isHidden ? 'white' : SERIES_COLORS[i % SERIES_COLORS.length],
                      borderWidth: isHidden ? 1 : 0,
                      borderColor: Colors.gray5,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.tableHeaderText(fontSize),
                      {color: isHidden ? Colors.black2 : 'white'},
                    ]}>
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {hasData && activeSeries.map((s, ri) => (
            <View key={ri} style={[styles.tableRow, ri % 2 === 1 && styles.tableRowAlt]}>
              <Pressable
                testID={charts_test_ids.chart_table_wo_cell(ri)}
                accessible={true}
                accessibilityLabel={charts_test_ids.chart_table_wo_cell(ri)}
                onPress={() => onWoCellPress?.(s)} style={[styles.tableCell, {width: WO_COL_W}]}>
                <Text style={styles.tableCellText(fontSize)} {...FIT_CELL}>
                  {s.workorder ?? '—'}
                </Text>
              </Pressable>
              <View style={[styles.tableCell, {width: DATE_COL_W}]}>
                <Text style={styles.tableCellText(fontSize)} {...FIT_CELL}>
                  {s.label}
                </Text>
              </View>
              <View style={[styles.tableCell, {width: WORKFLOW_COL_W}]}>
                <Text style={styles.tableCellText(fontSize)} {...FIT_CELL}>
                  {s.workflowname || '—'}
                </Text>
              </View>
              {s.values.map((v, ci) => (
                <View key={ci} style={[styles.tableCell, {width: colWidths[ci]}]}>
                  <Text style={styles.tableCellText(fontSize)} {...FIT_CELL}>{v !== 0 ? v : '—'}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    );
  },
);

export default DataTable;

const styles = StyleSheet.create({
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
    tableStaticHeaderCell: {
      flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderBottomWidth:1,
    borderRightWidth: 1,
    borderRightColor: Colors.gray5,
    borderBottomColor: Colors.gray5,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  tableHeaderText: fontSize => ({
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.xs,
    color: Colors.white,
    textAlign: 'center',
  }),
    tableStaticHeaderText: fontSize => ({
    flexShrink: 1,
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.xs,
    color: Colors.black,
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
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.black2,
    textAlign: 'center',
  }),
  
});
