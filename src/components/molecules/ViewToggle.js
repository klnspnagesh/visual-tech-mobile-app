import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import { scaleIconBox } from '../../utils/Values';
import { useFontSize } from '../FontSizeContext';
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
}) => {
  // Re-renders on an icon size change so the default button box grows with
  // the glyph inside it (a caller's toggleBtnStyle still overrides it).
  useFontSize();
  const btnBox = styles.toggleBtnBox(iconSize);

  return (
    <View style={[styles.viewToggle, style]}>
      <Pressable
        testID={listTestID}
        accessibilityLabel={listTestID}
        onPress={() => onChangeMode('list')}
        style={[styles.toggleBtn, btnBox, toggleBtnStyle, viewMode === 'list' && styles.toggleBtnActive]}
      >
        <ListIcon width={iconSize} height={iconSize} fill={viewMode === 'list' ? '#1A1A1A' : '#757575'} />
      </Pressable>
      <Pressable
        testID={gridTestID}
        accessibilityLabel={gridTestID}
        onPress={() => onChangeMode('grid')}
        style={[styles.toggleBtn, btnBox, toggleBtnStyle, viewMode === 'grid' && styles.toggleBtnActive]}
      >
        <GridIcon width={iconSize} height={iconSize} fill={viewMode === 'grid' ? '#1A1A1A' : '#757575'} />
      </Pressable>
    </View>
  );
};

export default ViewToggle;

const styles = StyleSheet.create({
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#e0e0e0',
    borderRadius: 8,
    padding: 3,
    gap: 2,
    marginRight: 4,
  },
  toggleBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: 'transparent',
  },
  // 34 x 24 at the default size, growing by as much as the icon does.
  toggleBtnBox: iconSize => ({
    width: 34 + scaleIconBox(iconSize) - iconSize,
    height: 24 + scaleIconBox(iconSize) - iconSize,
  }),
  toggleBtnActive: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
});
