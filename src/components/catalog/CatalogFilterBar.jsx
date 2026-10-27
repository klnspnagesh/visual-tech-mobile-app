import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {moderateScale, scale} from '../../utils/Responsive';
import {SearchDimensions, scaleIconBox} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import Search from '../../screens/workorder/search/Search';
import ActionMenu from '../molecules/ActionMenu';
import RowViewIcon from '../../assets/Images/RowView.svg';
import TableViewIcon from '../../assets/Images/TableView.svg';
import FilterIcon from '../../assets/Images/FilterAlt.svg';

const VIEW_OPTION_WIDTH = 38;
const VIEW_OPTION_HEIGHT = 36;

export const CATALOG_VIEW_MODE = {
  ROW: 'row',
  TABLE: 'table',
};

const VIEW_MODES = [
  {mode: CATALOG_VIEW_MODE.ROW, Icon: RowViewIcon},
  {mode: CATALOG_VIEW_MODE.TABLE, Icon: TableViewIcon},
];

/**
 * Figma "Mobile Catalog Content / Filter bar": row/table switch, search
 * field and the filter menu.
 *
 * onFilterPress: filter button opens the caller's filter sheet, or
 * filterItems:   ActionMenu items ([{ key, label, onPress }]) for a dropdown
 *                instead; the button is hidden when neither is given.
 * testIDs:       { rowView, tableView, search, filter }
 */
const CatalogFilterBar = ({
  viewMode,
  onViewModeChange,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search catalog',
  onFilterPress,
  filterItems = [],
  testIDs = {},
}) => {
  // Re-renders on the icon setting, so the toggle boxes keep up with their icons.
  useFontSize();
  const viewOptionBox = {
    width: scaleIconBox(scale(VIEW_OPTION_WIDTH)),
    height: scaleIconBox(scale(VIEW_OPTION_HEIGHT)),
  };

  return (
    <View style={styles.bar}>
      <View style={styles.viewSwitch}>
        {VIEW_MODES.map(({mode, Icon}) => {
          const isChosen = viewMode === mode;
          const testID = mode === CATALOG_VIEW_MODE.ROW ? testIDs.rowView : testIDs.tableView;
          return (
            <Pressable
              key={mode}
              testID={testID}
              accessible={true}
              accessibilityLabel={testID}
              accessibilityRole="button"
              accessibilityState={{selected: isChosen}}
              onPress={() => onViewModeChange(mode)}
              style={[styles.viewOption, viewOptionBox, isChosen && styles.viewOptionChosen]}>
              {/* These two .svg files have no fill of their own - it must be passed. */}
              <Icon
                width={theme.iconSize.base}
                height={theme.iconSize.base}
                fill={isChosen ? Colors.black2 : Colors.gray6}
              />
            </Pressable>
          );
        })}
      </View>

      <Search
        value={searchValue}
        onChangeText={onSearchChange}
        placeholder={searchPlaceholder}
        borderWidth={1}
        borderColor={Colors.gray4}
        borderBottomWidth={4}
        borderBottomColor={Colors.shadowColor}
        elevation={5}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.white}
        isIconVisible={true}
        containerStyle={styles.search}
        inputStyle={styles.searchInput}
        automationTestId={testIDs.search}
      />

      {onFilterPress ? (
        <Pressable
          testID={testIDs.filter}
          accessible={true}
          accessibilityLabel={testIDs.filter}
          accessibilityRole="button"
          onPress={onFilterPress}
          style={styles.filterButton}>
          <FilterIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </Pressable>
      ) : (
        <ActionMenu items={filterItems} triggerStyle={styles.filterButton} triggerTestID={testIDs.filter}>
          <FilterIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </ActionMenu>
      )}
    </View>
  );
};

export default React.memo(CatalogFilterBar);

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
    paddingVertical: scale(theme.spacing.xs),
  },
  viewSwitch: {
    flexDirection: 'row',
    gap: scale(2),
    padding: scale(3),
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: '#e0e0e0',
  },
  // Sized at render (viewOptionBox): a fixed box clipped the icon once it grew.
  viewOption: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: moderateScale(6),
    backgroundColor: 'transparent',
  },
  viewOptionChosen: {
    backgroundColor: Colors.white,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  search: {
    flex: 1,
    alignSelf: 'center',
  },
  searchInput: {
    fontSize: theme.fontSize.sm,
    height: 42,
    marginTop: scale(2),
  },
  filterButton: {
    padding: scale(6),
    borderRadius: moderateScale(theme.radius.base),
  },
});
