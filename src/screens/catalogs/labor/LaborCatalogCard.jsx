import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {
  CatalogQuantityCounter,
  catalogColors,
  catalogTextStyles,
} from '../../../components/catalog';
import {theme} from '../../../theme';
import {moderateScale, scale} from '../../../utils/Responsive';
import {labor_catalog_test_ids} from '../../../utils/AutomationTestId';
import {formatLaborHours, formatLaborPrice} from './laborCatalogModel';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {LABOR_CATALOG_TOUR_ID} from './LaborCatalogWalkthrough';

const DEFAULT_FIELDS = ['name', 'category', 'status', 'description', 'hours', 'price'];

/**
 * Row view card (Figma "Catalog Inventory Cards"). The name opens the details page.
 * fields: what this catalog shows (SERVICE_CATALOGS) - flat rate has no service,
 *         status or hours.
 */
const LaborCatalogCard = ({
  item,
  quantity,
  fields = DEFAULT_FIELDS,
  onAdd,
  onIncrement,
  onRemove,
  onOpenDetails,
}) => {
  // Page tour: every card registers; the tour points at the topmost one.
  const cardTourRef = useWalkthroughTarget(LABOR_CATALOG_TOUR_ID, 'card');
  const quantityTourRef = useWalkthroughTarget(LABOR_CATALOG_TOUR_ID, 'quantity');

  return (
    <View ref={cardTourRef} collapsable={false} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.info}>
          <Pressable
            testID={labor_catalog_test_ids.open_details(item.id)}
            accessible={true}
            accessibilityLabel={labor_catalog_test_ids.open_details(item.id)}
            accessibilityRole="link"
            onPress={() => onOpenDetails(item)}>
            <Text style={catalogTextStyles.link} numberOfLines={1}>
              {item.name}
            </Text>
          </Pressable>
          {fields.includes('category') && item.category ? (
            <Text style={catalogTextStyles.body}>{item.category}</Text>
          ) : null}
        </View>
        {fields.includes('status') ? (
          <Text style={[catalogTextStyles.tagBold, item.isActive ? styles.active : styles.inactive]}>
            {item.isActive ? 'Active' : 'Inactive'}
          </Text>
        ) : null}
      </View>

      {item.description ? <Text style={catalogTextStyles.body}>{item.description}</Text> : null}

      <View style={styles.bottom}>
        <View style={styles.cost}>
          <View style={styles.price}>
            <Text style={catalogTextStyles.tag}>$</Text>
            <Text style={catalogTextStyles.bodyBold}>{formatLaborPrice(item.price)}</Text>
          </View>
          {fields.includes('hours') ? (
            <Text style={catalogTextStyles.body}>{`Total hrs: ${formatLaborHours(item.hours)}`}</Text>
          ) : null}
        </View>
        <View ref={quantityTourRef} collapsable={false}>
          <CatalogQuantityCounter
            quantity={quantity}
            onAdd={() => onAdd(item)}
            onIncrement={() => onIncrement(item)}
            onRemove={() => onRemove(item)}
            testID={labor_catalog_test_ids.counter(item.id)}
          />
        </View>
      </View>
    </View>
  );
};

export default React.memo(LaborCatalogCard);

const styles = StyleSheet.create({
  card: {
    padding: scale(theme.spacing.xs),
    borderWidth: 1,
    borderColor: catalogColors.border,
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: catalogColors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  info: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  active: {
    color: catalogColors.active,
  },
  inactive: {
    color: catalogColors.inactive,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  cost: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  price: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.xxs),
  },
});
