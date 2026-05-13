import React, {useMemo} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
} from '../../utils/Values';
import {SERIES_COLORS} from './Charts';

const WO_COL_W = 90;
const DATE_COL_W = 90;
const COL_W = 72;

const DataTable = React.memo(
  ({activeSeries, activeLabels, fontSize, hiddenFields, onToggleField}) => {
    const colWidths = useMemo(
      () => activeLabels.map(lbl => Math.max(COL_W, lbl.length * 8 + 16)),
      [activeLabels],
    );
    if (activeSeries.length === 0 || activeLabels.length === 0) return null;
    const hasData = activeSeries.some(s => s.values.some(v => v !== 0 && v != null));
    if (!hasData) return null;
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tableScroll}>
        <View>
          <View style={styles.tableRow}>
            <View style={[styles.tableHeaderCell, {width: WO_COL_W}]}>
              <Text style={styles.tableHeaderText(fontSize)}>Work Order</Text>
            </View>
            <View style={[styles.tableHeaderCell, {width: DATE_COL_W}]}>
              <Text style={styles.tableHeaderText(fontSize)}>Date</Text>
            </View>
            {activeLabels.map((lbl, i) => {
              const isHidden = hiddenFields?.has(i);
              return (
                <Pressable
                  key={i}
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
          {activeSeries.map((s, ri) => (
            <View key={ri} style={[styles.tableRow, ri % 2 === 1 && styles.tableRowAlt]}>
              <View style={[styles.tableCell, {width: WO_COL_W}]}>
                <Text style={styles.tableCellText(fontSize)} numberOfLines={1}>
                  {s.workorder ?? '—'}
                </Text>
              </View>
              <View style={[styles.tableCell, {width: DATE_COL_W}]}>
                <Text style={styles.tableCellText(fontSize)} numberOfLines={1}>
                  {s.label}
                </Text>
              </View>
              {s.values.map((v, ci) => (
                <View key={ci} style={[styles.tableCell, {width: colWidths[ci]}]}>
                  <Text style={styles.tableCellText(fontSize)}>{v !== 0 ? v : '—'}</Text>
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
});
