import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CatalogInventoryCard,
  catalogColors,
  catalogTextStyles,
} from '../../../../components/catalog';
import { estimate_details_test_ids } from '../../../../utils/AutomationTestId';
import { theme } from '../../../../theme';
import { scale } from '../../../../utils/Responsive';
import { scaleIconBox } from '../../../../utils/Values';
import { selectIconScale, useAppScaleStore } from '../../../../theme/scaleStore';
import { CATALOG_TYPE, SERVICE_CATALOGS } from '../../../catalogs/catalogTypes';
import { formatLaborHours } from '../../../catalogs/labor/laborCatalogModel';
import { formatAmount } from '../../proposals/proposalTotals';
import {
  cartEntryUnitPrice,
  cartTotal,
  groupCartEntries,
} from '../../store/estimateCartModel';
import CartIcon from '../../../../assets/Images/CartOutline.svg';
import AddCatalogIcon from '../../../../assets/Images/parts_add.svg';
import RowViewIcon from '../../../../assets/Images/RowView.svg';
import CategoriesViewIcon from '../../../../assets/Images/menu.svg';
import PartsIcon from '../../../../assets/Images/parts_Outline.svg';
import LaborIcon from '../../../../assets/Images/Technician.svg';
import MiscIcon from '../../../../assets/Images/miscoutline.svg';
import FlatRateIcon from '../../../../assets/Images/BoxOpen.svg';
import { useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import { ESTIMATE_REGISTRY_TOUR_ID } from '../EstimateRegistryWalkthrough';
import { renameText } from '../../../../Hooks/usePageNames';

const ICON_SIZE = theme.iconSize.sm;
const VIEW_TOGGLE_SIZE = 36;
const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

/** Rows: every item as a card. Categories: Parts / Labor / Miscellaneous groups. */
const CART_VIEW = { ROWS: 'rows', CATEGORIES: 'categories' };

const CART_GROUPS = {
  [CATALOG_TYPE.PARTS]: { label: 'Parts', Icon: PartsIcon },
  [CATALOG_TYPE.FLAT_RATE]: { label: 'Flat Rate', Icon: FlatRateIcon },
  [CATALOG_TYPE.LABOR]: { label: 'Labor', Icon: LaborIcon },
  [CATALOG_TYPE.MISC]: { label: 'Miscellaneous', Icon: MiscIcon },
};

const toPartCard = (entry, partsLogo) => {
  const part = entry.item;
  const stock = Number(part.quantity_on_hand) || 0;
  return {
    imageSource: part.image_url ? { uri: part.image_url } : partsLogo,
    title:
      part.description || part.manufacturer_description || part.part_number,
    tag: {
      label: `${stock} in Stock`,
      color: stock > 0 ? catalogColors.active : catalogColors.inactive,
    },
    lines: [
      part.part_number && `${renameText('Part Number:')} ${part.part_number}`,
      part.manufacturer_code &&
        `${renameText('Manufacturer Part Number:')} ${part.manufacturer_code}`,
    ].filter(Boolean),
    footerLine: part.WhsCode ? `Warehouse: ${part.WhsCode}` : null,
  };
};

/** Labor / flat rate / misc catalog item card; shows only what its catalog has (flat rate: no service, status or hours). */
const toLaborCard = entry => {
  const labor = entry.item;
  const fields =
    SERVICE_CATALOGS[entry.type]?.fields ?? SERVICE_CATALOGS[CATALOG_TYPE.LABOR].fields;
  let tag = null;
  if (fields.includes('status')) {
    tag = labor.isActive
      ? { label: 'Active', color: catalogColors.active }
      : { label: 'Inactive', color: catalogColors.inactive };
  }
  return {
    title: labor.name,
    tag,
    lines: [
      fields.includes('category') ? labor.category : null,
      labor.description,
    ].filter(Boolean),
    footerLine: fields.includes('hours')
      ? `Total hrs: ${formatLaborHours(labor.hours)}`
      : null,
  };
};

/**
 * Figma "Incurred Expensed Cart" (Estimate Registry): Cart title, the
 * "Catalogs (n)  Total $x" block whose add icon opens the parts catalog
 * (labor is reached from its filters), then the items as cards (Rows) or
 * as collapsible groups per catalog with a subtotal (Categories). The view
 * icon shows the current view and switches to the other. Tapping "Cart"
 * collapses the whole block; tapping "Catalogs" collapses just the items.
 *
 * onOpenCatalog:     open the catalog that hands its picks back
 * onOpenItem(entry): open the item's catalog details page
 */
const EstimateDetailCartSection = ({
  entries = [],
  partsLogo,
  onOpenCatalog,
  onOpenItem,
}) => {
  const total = useMemo(() => cartTotal(entries), [entries]);
  const groups = useMemo(() => groupCartEntries(entries), [entries]);
  const [view, setView] = useState(CART_VIEW.ROWS);
  const [expandedTypes, setExpandedTypes] = useState([]);
  const [cartExpanded, setCartExpanded] = useState(true);
  const [itemsExpanded, setItemsExpanded] = useState(true);
  const ViewIcon = view === CART_VIEW.ROWS ? RowViewIcon : CategoriesViewIcon;
  useAppScaleStore(selectIconScale); // re-render so the view toggle box tracks the icon size
  const viewToggleSize = scaleIconBox(scale(VIEW_TOGGLE_SIZE));
  // Page tour (EstimateRegistryWalkthrough) targets.
  const cartTourRef = useWalkthroughTarget(ESTIMATE_REGISTRY_TOUR_ID, 'cart');
  const catalogTourRef = useWalkthroughTarget(ESTIMATE_REGISTRY_TOUR_ID, 'catalog');
  const cartViewTourRef = useWalkthroughTarget(ESTIMATE_REGISTRY_TOUR_ID, 'cartView');

  const toggleView = useCallback(
    () =>
      setView(current =>
        current === CART_VIEW.ROWS ? CART_VIEW.CATEGORIES : CART_VIEW.ROWS,
      ),
    [],
  );

  const toggleGroup = useCallback(
    type =>
      setExpandedTypes(current =>
        current.includes(type)
          ? current.filter(expanded => expanded !== type)
          : [...current, type],
      ),
    [],
  );

  const renderCard = entry => {
    // Labor, Flat Rate and Miscellaneous Catalog items share the service card.
    const isServiceItem =
      entry.type === CATALOG_TYPE.LABOR ||
      (entry.type !== CATALOG_TYPE.PARTS && entry.catalogId != null);
    const card = isServiceItem ? toLaborCard(entry) : toPartCard(entry, partsLogo);
    return (
      <CatalogInventoryCard
        key={entry.key}
        {...card}
        price={formatAmount(cartEntryUnitPrice(entry))}
        quantity={entry.quantity}
        onTitlePress={() => onOpenItem(entry)}
        testID={estimate_details_test_ids.cart_item(entry.key)}
      />
    );
  };

  const renderGroup = group => {
    const { Icon } = CART_GROUPS[group.type];
    const label = renameText(CART_GROUPS[group.type].label);
    const expanded = expandedTypes.includes(group.type);
    return (
      <View key={group.type} style={styles.group}>
        <Pressable
          style={styles.groupHeader}
          testID={estimate_details_test_ids.cart_group(group.type)}
          accessible={true}
          accessibilityLabel={estimate_details_test_ids.cart_group(group.type)}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => toggleGroup(group.type)}
        >
          <Icon width={ICON_SIZE} height={ICON_SIZE} />
          <Text style={[catalogTextStyles.bodyBold, styles.groupTitle]}>
            {`${label} (${group.entries.length})`}
          </Text>
          <Text style={catalogTextStyles.body}>
            {'Subtotal '}
            <Text style={styles.subtotal}>{`$${formatAmount(
              group.subtotal,
            )}`}</Text>
          </Text>
        </Pressable>
        {expanded ? group.entries.map(renderCard) : null}
      </View>
    );
  };

  return (
    <View
      style={styles.section}
      testID={estimate_details_test_ids.cart_section}
    >
      <Pressable
        ref={cartTourRef}
        style={styles.title}
        testID={estimate_details_test_ids.cart_header}
        accessible={true}
        accessibilityLabel={estimate_details_test_ids.cart_header}
        accessibilityRole="button"
        accessibilityState={{ expanded: cartExpanded }}
        onPress={() => setCartExpanded(expanded => !expanded)}
      >
        <CartIcon width={ICON_SIZE} height={ICON_SIZE} />
        <Text style={styles.titleText}>Cart</Text>
      </Pressable>

      {cartExpanded ? (
        <View style={styles.catalogBlock}>
          <View style={styles.catalogHeader}>
            <Pressable
              style={styles.catalogSummary}
              testID={estimate_details_test_ids.cart_catalogs_header}
              accessible={true}
              accessibilityLabel={
                estimate_details_test_ids.cart_catalogs_header
              }
              accessibilityRole="button"
              accessibilityState={{ expanded: itemsExpanded }}
              onPress={() => setItemsExpanded(expanded => !expanded)}
            >
              <Text
                style={catalogTextStyles.bodyBold}
              >{`Catalogs (${entries.length})`}</Text>
              <View style={styles.total}>
                <Text style={catalogTextStyles.body}>Total</Text>
                <Text style={catalogTextStyles.bodyBold}>{`$${formatAmount(
                  total,
                )}`}</Text>
              </View>
            </Pressable>
            <View style={styles.catalogIcons}>
              <Pressable
                ref={catalogTourRef}
                testID={estimate_details_test_ids.cart_open_catalog}
                accessible={true}
                accessibilityLabel={estimate_details_test_ids.cart_open_catalog}
                accessibilityRole="button"
                hitSlop={HIT_SLOP}
                onPress={onOpenCatalog}
              >
                <AddCatalogIcon width={ICON_SIZE} height={ICON_SIZE} />
              </Pressable>
              <Pressable
                ref={cartViewTourRef}
                style={[
                  styles.viewToggle,
                  { width: viewToggleSize, height: viewToggleSize },
                ]}
                testID={estimate_details_test_ids.cart_view_toggle}
                accessible={true}
                accessibilityLabel={estimate_details_test_ids.cart_view_toggle}
                accessibilityRole="button"
                onPress={toggleView}
              >
                <ViewIcon
                  width={ICON_SIZE}
                  height={ICON_SIZE}
                  fill={catalogColors.strongText}
                />
              </Pressable>
            </View>
          </View>

          {itemsExpanded &&
            (view === CART_VIEW.ROWS
              ? entries.map(renderCard)
              : groups.map(renderGroup))}
        </View>
      ) : null}
    </View>
  );
};

export default React.memo(EstimateDetailCartSection);

const styles = StyleSheet.create({
  section: {
    width: '100%',
    gap: scale(theme.spacing.xs),
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.xs),
    paddingTop: scale(theme.spacing.sm),
    paddingBottom: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.xs),
  },
  // Figma "Sectional Bold" - 16 / 24
  titleText: {
    ...catalogTextStyles.sectional,
    fontFamily: theme.fontFamily.bold,
    color: catalogColors.strongText,
  },
  catalogBlock: {
    gap: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.xs),
  },
  catalogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.md),
  },
  catalogSummary: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingRight: scale(theme.spacing.sm),
  },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.xs),
    paddingLeft: scale(theme.spacing.sm),
    paddingRight: scale(theme.spacing.xs),
  },
  catalogIcons: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.md),
  },
  group: {
    gap: scale(theme.spacing.xs),
  },
  groupHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: scale(theme.spacing.xs),
    paddingVertical: scale(theme.spacing.xs),
  },
  // Grows from its content width, so at large text the subtotal wraps below.
  groupTitle: {
    flexGrow: 1,
    flexShrink: 1,
  },
  subtotal: {
    color: catalogColors.strongText,
  },
  viewToggle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
