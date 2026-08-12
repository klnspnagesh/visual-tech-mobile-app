import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Colors from '../../utils/Colors';
import {FontsFamily, FontsValues} from '../../utils/Values';
import {scale} from '../../utils/Responsive';
import {charts_test_ids} from '../../utils/AutomationTestId';

const TableViewHeader = ({isViewDisabled, onToggle, hasData}) => (

  <View style={styles.row}>
    <Text style={styles.title}>Table View</Text>
    {hasData && (
      <Pressable
        testID={charts_test_ids.chart_table_view_toggle}
        accessible={true}
        accessibilityLabel={charts_test_ids.chart_table_view_toggle}
        onPress={onToggle} style={styles.toggleBtn}>
        <Text style={styles.toggleText(isViewDisabled)}>
          {isViewDisabled ? 'Enable All' : 'Disable All'}
        </Text>
      </Pressable>
    )}
  </View>
);

export default TableViewHeader;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(4),
    marginTop: scale(6),
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    textDecorationLine: 'underline',
    marginLeft: 4,
  },
  toggleBtn: {
    paddingHorizontal: scale(10),
    paddingVertical: scale(4),
    borderRadius: 6,
  },
  toggleText: isDisabled => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: FontsValues.SMALL,
    color: isDisabled ? Colors.blue7 : Colors.black2,
  }),
});
