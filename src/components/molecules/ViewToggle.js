import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import ListIcon from '../../assets/Images/RowView.svg';
import GridIcon from '../../assets/Images/TableView.svg';

const ViewToggle = ({
  viewMode,
  onChangeMode,
  listTestID,
  gridTestID,
  style,
  toggleBtnStyle,
  iconSize = 18,
}) => (
  <View style={[styles.viewToggle, style]}>
    <Pressable
      testID={listTestID}
      accessibilityLabel={listTestID}
      onPress={() => onChangeMode('list')}
      style={[styles.toggleBtn, toggleBtnStyle, viewMode === 'list' && styles.toggleBtnActive]}
    >
      <ListIcon width={iconSize} height={iconSize} fill={viewMode === 'list' ? '#1A1A1A' : '#757575'} />
    </Pressable>
    <Pressable
      testID={gridTestID}
      accessibilityLabel={gridTestID}
      onPress={() => onChangeMode('grid')}
      style={[styles.toggleBtn, toggleBtnStyle, viewMode === 'grid' && styles.toggleBtnActive]}
    >
      <GridIcon width={iconSize} height={iconSize} fill={viewMode === 'grid' ? '#1A1A1A' : '#757575'} />
    </Pressable>
  </View>
);

export default ViewToggle;

const styles = StyleSheet.create({
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#e0e0e0',
    borderRadius: 8,
    padding: 3,
    gap: 2,
    marginRight: 8,
  },
  toggleBtn: {
    width: 34,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: 'transparent',
  },
  toggleBtnActive: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
});
