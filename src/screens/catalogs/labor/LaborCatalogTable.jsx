import React, {useCallback, useMemo} from 'react';
import {
  ActivityIndicator,
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  CatalogQuantityCounter,
  catalogColors,
  catalogTextStyles,
} from '../../../components/catalog';
import {theme} from '../../../theme';
import {combinedTextScale} from '../../../theme/scaleConfig';
import {
  selectFontScale,
  selectIconScale,
  selectOsTextScale,
  useAppScaleStore,
} from '../../../theme/scaleStore';
import Colors from '../../../utils/Colors';
import {moderateScale, scale} from '../../../utils/Responsive';
import {labor_catalog_test_ids} from '../../../utils/AutomationTestId';
import {formatLaborHours, formatLaborPrice} from './laborCatalogModel';

const HEADER_HEIGHT = 40;
const ROW_HEIGHT = 56;
// Wide enough for the counter (84) - the 48 in Figma clips it.
const ACTIONS_WIDTH = 100;
const LOAD_MORE_THRESHOLD = 200;
const FIT_CELL = {numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5};
// Column titles capped alike so they come out one size.
const HEADER_CELL = {...FIT_CELL, maxFontSizeMultiplier: 1.2};

// Figma "Table Assets - Labor and Parts" column widths.
const COLUMNS = [
  {key: 'name', title: 'Labor Name', width: 150},
  {key: 'category', title: 'Service', width: 132},
  {key: 'status', title: 'Status', width: 114, align: 'center'},
  {key: 'description', title: 'Description', width: 178},
  {key: 'hours', title: 'Total Hrs', width: 74, align: 'center'},
  {key: 'price', title: 'Total Price', width: 110, align: 'center'},
];

const renderCell = (column, item, onOpenDetails) => {
  switch (column.key) {
    case 'name':
      return (
        <Pressable
          testID={labor_catalog_test_ids.open_details(item.id)}
          accessible={true}
          accessibilityLabel={labor_catalog_test_ids.open_details(item.id)}
          accessibilityRole="link"
          onPress={() => onOpenDetails(item)}>
          <Text style={catalogTextStyles.link} numberOfLines={2}>
            {item.name}
          </Text>
        </Pressable>
      );
    case 'status':
      return (
        <View style={[styles.statusPill, !item.isActive && styles.statusPillInactive]}>
          <Text
            style={[catalogTextStyles.tag, item.isActive ? styles.active : styles.inactive]}
            {...FIT_CELL}>
            {item.isActive ? 'Active' : 'Inactive'}
          </Text>
        </View>
      );
    case 'hours':
      return (
        <Text style={catalogTextStyles.body} {...FIT_CELL}>
          {formatLaborHours(item.hours)}
        </Text>
      );
    case 'price':
      return (
        <Text style={catalogTextStyles.body} {...FIT_CELL}>
          {`$${formatLaborPrice(item.price)}`}
        </Text>
      );
    default:
      return (
        <Text style={catalogTextStyles.body} numberOfLines={2}>
          {item[column.key]}
        </Text>
      );
  }
};

/**
 * Table view (Figma "Labor Catalog / Table View"): scrollable columns with a
 * fixed actions column on the right, sharing one vertical scroll.
 * fields / nameLabel: the catalog's columns and name header (SERVICE_CATALOGS);
 * all columns and "Labor Name" when not given.
 */
const LaborCatalogTable = ({
  items,
  fields,
  nameLabel,
  quantityOf,
  onAdd,
  onIncrement,
  onRemove,
  onOpenDetails,
  onEndReached,
  isLoadingMore,
  ListEmptyComponent,
  ListFooterComponent,
}) => {
  const columns = useMemo(
    () =>
      COLUMNS.filter(column => !fields || fields.includes(column.key)).map(column =>
        column.key === 'name' && nameLabel ? {...column, title: nameLabel} : column,
      ),
    [fields, nameLabel],
  );

  const handleScroll = useCallback(
    ({nativeEvent: {layoutMeasurement, contentOffset, contentSize}}) => {
      if (layoutMeasurement.height + contentOffset.y >= contentSize.height - LOAD_MORE_THRESHOLD) {
        onEndReached?.();
      }
    },
    [onEndReached],
  );

  // The columns and the actions column are separate trees, so their rows share
  // one height - grown with the text, or with the counter's icons if those are
  // larger, instead of measured.
  const fontScale = useAppScaleStore(selectFontScale);
  const osTextScale = useAppScaleStore(selectOsTextScale);
  const iconScale = useAppScaleStore(selectIconScale);
  const textScale = combinedTextScale(fontScale, osTextScale);
  const headerScale = combinedTextScale(
    fontScale,
    Math.min(osTextScale, HEADER_CELL.maxFontSizeMultiplier),
  );
  const headerHeight = {height: PixelRatio.roundToNearestPixel(scale(HEADER_HEIGHT) * headerScale)};
  const rowHeight = {height: PixelRatio.roundToNearestPixel(scale(ROW_HEIGHT) * Math.max(textScale, iconScale))};

  if (!items.length) {
    return ListEmptyComponent ?? null;
  }

  return (
    <ScrollView
      onScroll={handleScroll}
      scrollEventThrottle={200}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}>
      <View style={styles.table}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.columns}>
          <View>
            <View style={[styles.headerRow, headerHeight]}>
              {columns.map(column => (
                <View key={column.key} style={[styles.cell, {width: scale(column.width)}]}>
                  <Text style={catalogTextStyles.bodyBold} {...HEADER_CELL}>
                    {column.title}
                  </Text>
                </View>
              ))}
            </View>
            {items.map(item => (
              <View key={item.id} style={[styles.row, rowHeight]}>
                {columns.map(column => (
                  <View
                    key={column.key}
                    style={[
                      styles.cell,
                      {width: scale(column.width)},
                      column.align === 'center' && styles.cellCentered,
                    ]}>
                    {renderCell(column, item, onOpenDetails)}
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.actions}>
          <View style={headerHeight} />
          {items.map(item => (
            <View key={item.id} style={[styles.actionCell, rowHeight]}>
              <CatalogQuantityCounter
                quantity={quantityOf(item.id)}
                onAdd={() => onAdd(item)}
                onIncrement={() => onIncrement(item)}
                onRemove={() => onRemove(item)}
                testID={labor_catalog_test_ids.counter(item.id)}
              />
            </View>
          ))}
        </View>
      </View>
      {isLoadingMore ? <ActivityIndicator style={styles.loadingMore} color={Colors.blue7} /> : null}
      {ListFooterComponent ?? null}
    </ScrollView>
  );
};

export default React.memo(LaborCatalogTable);

const styles = StyleSheet.create({
  content: {
    paddingBottom: scale(theme.spacing.xxl),
  },
  table: {
    flexDirection: 'row',
  },
  columns: {
    flex: 1,
    borderWidth: 1,
    borderColor: catalogColors.border,
    borderTopLeftRadius: moderateScale(theme.radius.base),
    backgroundColor: catalogColors.surface,
  },
  headerRow: {
    flexDirection: 'row',
  },
  row: {
    flexDirection: 'row',
    borderTopWidth: 0.5,
    borderTopColor: catalogColors.border,
  },
  cell: {
    justifyContent: 'center',
    padding: scale(theme.spacing.sm),
  },
  cellCentered: {
    alignItems: 'center',
  },
  statusPill: {
    paddingHorizontal: scale(theme.spacing.base),
    paddingVertical: scale(theme.spacing.xs),
    borderWidth: 1,
    borderColor: catalogColors.active,
    borderRadius: moderateScale(20),
  },
  statusPillInactive: {
    borderColor: catalogColors.inactive,
  },
  active: {
    color: catalogColors.active,
  },
  inactive: {
    color: catalogColors.inactive,
  },
  actions: {
    // A floor: the counter widens as its icons and quantity grow.
    minWidth: scale(ACTIONS_WIDTH),
    flexShrink: 0,
    // Same outer border as the columns so the rows line up exactly.
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: catalogColors.border,
    backgroundColor: catalogColors.surface,
    borderTopRightRadius: moderateScale(theme.radius.base),
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.3,
    shadowRadius: 2.5,
    elevation: 3,
  },
  actionCell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: catalogColors.border,
  },
  loadingMore: {
    marginVertical: scale(theme.spacing.md),
  },
});
