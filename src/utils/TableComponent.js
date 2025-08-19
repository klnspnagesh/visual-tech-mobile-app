import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import Colors from './Colors';
import { WINDOWHEIGHT } from './constants';

const TableComponent = ({ tableData }) => {
  return (
    <View style={styles.tableContainer}>
      <FlatList
        data={tableData}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={
          <View style={styles.tableRow}>
            <Text style={[styles.headerCell, styles.cellBorder]}>Name</Text>
            <Text style={[styles.headerCell, styles.cellBorder]}>StepType</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.tableRow}>
            <Text style={[styles.cell, styles.cellBorder]}>{item.name}</Text>
            <Text style={[styles.cell, styles.cellBorder]}>{item.stepType}</Text>
          </View>
        )}
        showsVerticalScrollIndicator={true}
        nestedScrollEnabled={true}
      />
    </View>
  );
};

export default TableComponent;

const styles = StyleSheet.create({
  tableContainer: {
    marginTop: 10,
    width:'95%',
    alignSelf:'center',
    maxHeight:WINDOWHEIGHT*25/100
    // overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
  },
  headerCell: {
    flex: 1,
    fontWeight: 'bold',
    fontSize: 14,
     padding: 5,
  },
  cell: {
    flex: 1,
    fontSize: 14,
    padding: 5,
  },
  cellBorder: {
    borderWidth: 1,
     borderColor: Colors.gray4,
  },
});
