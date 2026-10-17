import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import Colors from './Colors';
import { WINDOWHEIGHT } from './constants';
import {theme} from '../theme';
import { FlexProps } from './Values';

const StepTableComponent = ({ tableData, fontSize = 14 }) => {
  return (
    <View style={styles.tableContainer}>
      <FlatList
        data={tableData?.sort((a, b) => a.line_number - b.line_number)}
        keyExtractor={(_, index) => index.toString()}
        stickyHeaderIndices={[0]}
        ListHeaderComponent={
          <View style={styles.listHeaderRow}>
            <Text style={[styles.headerCell, styles.cellBorder, {color: Colors.black}]}>Name</Text>
            <Text style={[styles.headerCell, styles.cellBorder, {color: Colors.black}]}>
              Step Type
            </Text>
          </View>
        }
        renderItem={({item}) => (
          <View style={styles.tableRow}>
            <View
              style={[
                styles.cell,
                styles.cellBorder,
                {flexDirection: 'row', alignItems: 'center'},
              ]}>
              <Text
                style={{
                  flexShrink: 1,
                  fontSize,
                  fontFamily: theme.fontFamily.regular,
                  color: Colors.black,
                }}>
                {item.step_name}
              </Text>
            </View>
            <Text
              style={[styles.cell, styles.cellBorder, {color: Colors.black}]}>
              {item.step_type}
            </Text>
          </View>
        )}
        showsVerticalScrollIndicator={true}
        nestedScrollEnabled={true}
      />
    </View>
  );
};

export default StepTableComponent;

const styles = StyleSheet.create({
  tableContainer: {
    marginTop: 10,
    width: '95%',
    alignSelf: 'center',
    maxHeight: WINDOWHEIGHT * 0.25,
  },
  tableRow: {
    flexDirection: 'row',
  },
  listHeaderRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    backgroundColor: Colors.white,
    zIndex: 10,
    elevation: 4,
  },
  headerCell: {
    flex: 1,
    fontWeight: 'bold',
    fontSize: theme.fontSize.sm,
    padding: 5,
    fontFamily: theme.fontFamily.bold
  },
  cell: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    padding: 5,
    fontFamily: theme.fontFamily.regular
  },
  cellBorder: {
    borderWidth: 1,
    borderColor: Colors.gray4,
  },
  required: fontSize => ({
  fontSize: theme.fontSize.sm,
  fontFamily: theme.fontFamily.bold,
  color: Colors.red,
}),

});
