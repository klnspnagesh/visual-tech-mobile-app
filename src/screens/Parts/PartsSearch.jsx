import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import { PART_SEARCH_BY } from '../../utils/partSearch';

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
const PartsSearch = ({ partsData, onChangeText, value, viewMode, setViewMode, onFocus, onBlur, onFilterPress, isOffline, searchBy = '', onSearchByChange, searchByLabel, walkthroughTourId = null }) => {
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

  // Optional "Search by" chips. No name is written here: each chip's name comes from `searchByLabel`
  // (key -> name; screen preferences, keys parts.searchBy.*), and a chip without a name is not shown --
  // so with no names given, there are no chips. Never required: nothing picked searches every field;
  // tapping the picked chip again goes back to every field.
  const searchByOptions = PART_SEARCH_BY
    .map((opt) => ({ ...opt, name: (searchByLabel?.(opt.key) || '').trim() }))
    .filter((opt) => opt.name);
  const showSearchBy = searchByOptions.some((opt) => opt.value !== '');

  const renderSearchBy = () => (
    <View style={styles.searchByRow}>
      {searchByOptions.map((opt) => {
        const active = (searchBy || '') === opt.value;
        const id = parts_test_ids.parts_search_by(opt.value || 'all');
        return (
          <Pressable
            key={id}
            testID={id}
            accessible={true}
            accessibilityLabel={id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSearchByChange?.(active ? '' : opt.value)}
            style={[styles.searchByChip, active && styles.searchByChipActive]}>
            <Text
              style={[styles.searchByText, active && styles.searchByTextActive]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}>
              {opt.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={styles.outer}>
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
    {onSearchByChange && showSearchBy && renderSearchBy()}
    </View>
  );
};

export default React.memo(PartsSearch);

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  searchByRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(6),
    paddingBottom: 6,
  },
  searchByChip: {
    paddingHorizontal: scale(10),
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: Colors.white,
  },
  searchByChipActive: {
    borderColor: '#4189CD',
    backgroundColor: '#EAF2FB',
  },
  searchByText: {
    fontSize: theme.fontSize.sm,
    color: '#757575',
  },
  searchByTextActive: {
    color: '#1A1A1A',
  },
  // The search row. Its width comes from `outer` (flex: 1 in the screen's row); it only stretches here.
  container: {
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