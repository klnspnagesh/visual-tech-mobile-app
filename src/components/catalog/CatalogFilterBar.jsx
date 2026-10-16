import React from 'react';
import {Pressable, StyleSheet, TextInput, View} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {moderateScale, scale} from '../../utils/Responsive';
import formStyles, {formColors} from '../form/form.styles';
import InputPlaceholder, {showsPlaceholderOverlay} from '../atoms/InputPlaceholder';
import ActionMenu from '../molecules/ActionMenu';
import RowViewIcon from '../../assets/Images/RowView.svg';
import TableViewIcon from '../../assets/Images/TableView.svg';
import SearchIcon from '../../assets/Images/SearchMain.svg';
import FilterIcon from '../../assets/Images/FilterAlt.svg';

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
  // See atoms/InputPlaceholder: Android wraps and clips a long placeholder at large text.
  const showPlaceholderOverlay = showsPlaceholderOverlay({
    placeholder: searchPlaceholder,
    isEmpty: !searchValue,
    multiline: false,
  });
  const searchInputStyle = [formStyles.valueText, formStyles.inputInWrap, styles.searchInput];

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
              style={[styles.viewOption, isChosen && styles.viewOptionChosen]}>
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

      <View style={[formStyles.fieldBox, styles.search]}>
        <View style={formStyles.inputWrap}>
          <TextInput
            value={searchValue}
            onChangeText={onSearchChange}
            placeholder={showPlaceholderOverlay ? undefined : searchPlaceholder}
            placeholderTextColor={formColors.placeholder}
            returnKeyType="search"
            autoCorrect={false}
            testID={testIDs.search}
            accessible={true}
            accessibilityLabel={testIDs.search}
            style={searchInputStyle}
          />
          {showPlaceholderOverlay ? (
            <View pointerEvents="none" style={formStyles.placeholderFrame}>
              <InputPlaceholder
                text={searchPlaceholder}
                style={searchInputStyle}
                color={formColors.placeholder}
              />
            </View>
          ) : null}
        </View>
        <SearchIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
      </View>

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
    gap: scale(theme.spacing.xs),
    padding: scale(theme.spacing.xxs),
    borderWidth: 1,
    borderColor: formColors.border,
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: formColors.surface,
  },
  viewOption: {
    padding: scale(theme.spacing.xs),
    borderRadius: moderateScale(6.667),
  },
  viewOptionChosen: {
    backgroundColor: formColors.surface,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.3,
    shadowRadius: 1,
    elevation: 2,
  },
  search: {
    flex: 1,
    minHeight: scale(36),
    paddingVertical: 0,
  },
  searchInput: {
    padding: 0,
    margin: 0,
    includeFontPadding: false,
  },
  filterButton: {
    padding: scale(6),
    borderRadius: moderateScale(theme.radius.base),
  },
});
