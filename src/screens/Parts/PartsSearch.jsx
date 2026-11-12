import React from 'react';
import {
  View,
  StyleSheet,
  Pressable,
} from 'react-native';

import Search from '../workorder/search/Search';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import { SearchDimensions, scaleIconBox } from '../../utils/Values';
import { scale } from '../../utils/Responsive';
import { useFontSize } from '../../components/FontSizeContext';

import ListIcon from '../../assets/Images/RowView.svg';
import GridIcon from '../../assets/Images/TableView.svg';
import FilterIcon from '../../assets/Images/Filter.svg';

import { parts_test_ids } from '../../utils/AutomationTestId';
import { getRolePermission } from '../../utils/rolePermissions';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';

// walkthroughTourId: the page tour that points at the view toggle and filter
// button; null registers nothing.
const PartsSearch = ({ partsData, onChangeText, value, viewMode, setViewMode, onFocus, onBlur, onFilterPress, isOffline, walkthroughTourId = null }) => {
  const canFilterPartsList = getRolePermission('parts.list.filters') && !isOffline;
  const viewTourRef = useWalkthroughTarget(walkthroughTourId, 'view');
  const filterTourRef = useWalkthroughTarget(walkthroughTourId, 'filter');
  // Re-renders on an icon size change so the button boxes grow with their icons.
  useFontSize();

  const renderViewToggle = () => (
    <View ref={viewTourRef} collapsable={false} style={styles.viewToggle}>
      <Pressable
        onPress={() => setViewMode('list')}
        testID={parts_test_ids.parts_list_toggle}
        accessible={true}
        accessibilityLabel={parts_test_ids.parts_list_toggle}
        style={[
          styles.toggleBtn,
          styles.toggleBtnBox(),
          viewMode === 'list' && styles.toggleBtnActive,
        ]}
      >
        <ListIcon width={theme.iconSize.base} height={theme.iconSize.base} fill={viewMode === 'list' ? '#1A1A1A' : '#757575'} />
      </Pressable>

      <Pressable
        onPress={() => setViewMode('grid')}
        testID={parts_test_ids.parts_grid_toggle}
        accessible={true}
        accessibilityLabel={parts_test_ids.parts_grid_toggle}
        style={[
          styles.toggleBtn,
          styles.toggleBtnBox(),
          viewMode === 'grid' && styles.toggleBtnActive,
        ]}
      >
        <GridIcon width={theme.iconSize.base} height={theme.iconSize.base} fill={viewMode === 'grid' ? '#1A1A1A' : '#757575'} />
      </Pressable>
    </View>
  );

  return (
    <View style={styles.container}>

      {/* List / Grid Toggle */}
      {renderViewToggle()}

      {/* Search */}
      <Search
        onChangeText={onChangeText}
        value={value}
        placeholder={Strings.CatalogSearch}
        borderWidth={1}
        borderColor={Colors.gray4}
        elevation={5}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.white}
        inputStyle={styles.inputStyle}
        containerStyle={styles.searchContainer}
        borderBottomWidth={4}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
        onFocus={onFocus}
        onBlur={onBlur}
        automationTestId={parts_test_ids.parts_search_input}
      />

      {/* Filter */}
      {canFilterPartsList && (
        <Pressable
          ref={filterTourRef}
          testID={parts_test_ids.parts_filter_button}
          accessible={true}
          accessibilityLabel={parts_test_ids.parts_filter_button}
          style={[styles.iconBtn, styles.iconBtnBox()]}
          onPress={onFilterPress}>
          <FilterIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </Pressable>
      )}
    </View>
  );
};

export default React.memo(PartsSearch);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
    paddingVertical: 8,
    backgroundColor: Colors.white,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#e0e0e0',
    borderRadius: 8,
    padding: 3,
    gap: 2,
  },
  toggleBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: 'transparent',
  },
  // Sized around the icon (theme.iconSize.base), so they grow with the icon
  // size setting by as much as the icon does.
  toggleBtnBox: () => ({
    width: scaleIconBox(theme.iconSize.base) + 14,
    height: scaleIconBox(theme.iconSize.base) + 12,
  }),
  toggleBtnActive: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  searchContainer: {
    flex: 1,
    alignSelf: 'center',
  },
  iconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: Colors.white,
  },
  iconBtnBox: () => ({
    width: scaleIconBox(theme.iconSize.base) + 12,
    height: scaleIconBox(theme.iconSize.base) + 16,
  }),
  inputStyle: {
    fontSize: theme.fontSize.sm,
    height: 42,
    marginTop: scale(2),
  },
});