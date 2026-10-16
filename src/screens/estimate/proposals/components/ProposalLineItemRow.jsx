import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { formColors, formStyles } from '../../../../components/form';
import {
  CatalogQuantityCounter,
  catalogTextStyles,
} from '../../../../components/catalog';
import ActionMenu, {
  ACTION_MENU_ENTRY,
} from '../../../../components/molecules/ActionMenu';
import { theme } from '../../../../theme';
import { scale } from '../../../../utils/Responsive';
import { estimate_edit_sections_test_ids } from '../../../../utils/AutomationTestId';
import textStyles from '../../details/estimateDetails.styles';
import { MANUAL_ITEM_TYPES, PROPOSAL_ITEM_TYPE } from '../proposalItemTypes';
import KebabIcon from '../../../../assets/Images/HeaderKebab.svg';
import DragDotsIcon from '../../../../assets/Images/DragDots.svg';
import InfoIcon from '../../../../assets/Images/InfoMain.svg';
import EyeIcon from '../../../../assets/Images/Eye.svg';
import EyeClosedIcon from '../../../../assets/Images/EyeClosed.svg';
import menuStyles from './proposalMenu.styles';

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };
// Figma "Proposal Line Item BASE" metrics.
const ROW_HEIGHT = 36;
const PRICE_WIDTH = 68;
const COUNTER_SLOT_WIDTH = 131;
const COUNTER_WIDTH = 95;

const toPrice = text => {
  const value = parseFloat(String(text).replace(/[^0-9.]/g, ''));
  return Number.isFinite(value) ? value : 0;
};

const MANUAL_PLACEHOLDER = {
  [PROPOSAL_ITEM_TYPE.FLAT_RATE]: 'Flat rate item',
  [PROPOSAL_ITEM_TYPE.MISC]: 'Miscellaneous item',
};

/** "Part #: 123456   Mfr Part #: 454328", else the description. */
const toDetailsText = lineItem => {
  const numbers = [
    lineItem.partNumber ? `Part #: ${lineItem.partNumber}` : null,
    lineItem.mfrPartNumber ? `Mfr Part #: ${lineItem.mfrPartNumber}` : null,
  ].filter(Boolean);
  return numbers.length ? numbers.join('   ') : lineItem.description ?? '';
};

/**
 * Figma "Proposal Line Item BASE": name, unit price, quantity counter, the
 * line menu and (unless hidden) the details line under it. Flat rate and
 * miscellaneous lines are typed in, so their name and price are editable;
 * catalog lines (parts / labor) show what was picked.
 */
const ProposalLineItemRow = ({
  lineItem,
  showDetails = true,
  onChange,
  onRemove,
  onViewDetails,
}) => {
  // Typed-in flat rate / misc; a misc line picked from the Miscellaneous Catalog
  // (catalogId set) shows like a labor line.
  const isManual = MANUAL_ITEM_TYPES.includes(lineItem.type) && lineItem.catalogId == null;
  const detailsText = showDetails ? toDetailsText(lineItem) : '';
  const testID = estimate_edit_sections_test_ids.line_item(lineItem.key);
  // Typed text kept as-is so "12." survives while the price is being entered.
  const [priceText, setPriceText] = useState(
    lineItem.unitPrice ? String(lineItem.unitPrice) : '',
  );

  // Lines are shown to the customer unless turned off from this menu.
  const isCustomerVisible = lineItem.isCustomerVisible !== false;

  // Figma line menu: View Details | Remove / Add Customer View.
  const menuItems = useMemo(
    () => [
      // Catalog lines only - typed-in lines have no details page.
      {
        key: 'details',
        label: 'View Details',
        Icon: InfoIcon,
        visible: Boolean(onViewDetails),
        onPress: onViewDetails,
      },
      {
        key: 'details-divider',
        type: ACTION_MENU_ENTRY.DIVIDER,
        visible: Boolean(onViewDetails),
      },
      {
        key: 'customer-view',
        label: isCustomerVisible ? 'Remove Customer View' : 'Add Customer View',
        Icon: isCustomerVisible ? EyeClosedIcon : EyeIcon,
        onPress: () => onChange({ isCustomerVisible: !isCustomerVisible }),
      },
    ],
    [isCustomerVisible, onChange, onViewDetails],
  );

  return (
    <View style={styles.lineItem}>
      <View style={[styles.row, !isCustomerVisible && styles.hiddenFromCustomer]}>
        {/* Figma "Drag Icon" - reordering is not wired up yet. */}
        <View style={styles.dragSlot}>
          <DragDotsIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
        </View>
        <View style={[formStyles.fieldBox, styles.nameField]}>
          {isManual ? (
            <TextInput
              value={lineItem.name}
              onChangeText={name => onChange({ name })}
              placeholder={MANUAL_PLACEHOLDER[lineItem.type]}
              placeholderTextColor={formColors.placeholder}
              style={[formStyles.valueText, styles.input]}
            />
          ) : (
            <Text style={formStyles.valueText} numberOfLines={1}>
              {lineItem.name}
            </Text>
          )}
        </View>

        <View style={styles.price}>
          <Text style={catalogTextStyles.tag}>$</Text>
          {isManual ? (
            <TextInput
              value={priceText}
              onChangeText={text => {
                setPriceText(text);
                onChange({ unitPrice: toPrice(text) });
              }}
              placeholder="0"
              placeholderTextColor={formColors.placeholder}
              keyboardType="decimal-pad"
              style={[
                textStyles.secondaryText,
                textStyles.boldText,
                styles.input,
                styles.priceInput,
              ]}
            />
          ) : (
            <Text
              style={[textStyles.secondaryText, textStyles.boldText]}
              numberOfLines={1}
            >
              {lineItem.unitPrice}
            </Text>
          )}
        </View>

        <View style={styles.counterSlot}>
          <CatalogQuantityCounter
            quantity={lineItem.quantity}
            onIncrement={() => onChange({ quantity: lineItem.quantity + 1 })}
            // Trash takes one off; at 1 it removes the line (deleted on the server on Save).
            onRemove={() =>
              lineItem.quantity > 1 ? onChange({ quantity: lineItem.quantity - 1 }) : onRemove()
            }
            iconSize={theme.iconSize.base}
            style={styles.counter}
            testID={testID}
          />
        </View>

        <ActionMenu
          items={menuItems}
          triggerStyle={styles.menu}
          openTriggerStyle={menuStyles.openTrigger}
          itemLabelStyle={menuStyles.itemLabel}
          itemStyle={menuStyles.item}
          triggerTestID={`${testID}_menu`}
          hitSlop={HIT_SLOP}
        >
          <KebabIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
        </ActionMenu>
      </View>
      {detailsText ? (
        <Text style={[textStyles.secondaryText, styles.details]}>
          {detailsText}
        </Text>
      ) : null}
    </View>
  );
};

export default React.memo(ProposalLineItemRow);

const styles = StyleSheet.create({
  lineItem: {
    paddingTop: scale(theme.spacing.xs),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Hidden from the customer's copy - still part of the totals.
  hiddenFromCustomer: {
    opacity: 0.5,
  },
  // Lines up with the name field (after the drag icon).
  details: {
    paddingLeft: theme.iconSize.sm,
    paddingTop: scale(theme.spacing.xs),
  },
  dragSlot: {
    height: scale(ROW_HEIGHT),
    justifyContent: 'center',
  },
  nameField: {
    flex: 1,
    height: scale(ROW_HEIGHT),
    paddingVertical: 0,
  },
  input: {
    padding: 0,
    margin: 0,
    includeFontPadding: false,
  },
  price: {
    width: scale(PRICE_WIDTH),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(theme.spacing.xs),
  },
  priceInput: {
    flex: 1,
  },
  counterSlot: {
    width: scale(COUNTER_SLOT_WIDTH),
    alignItems: 'flex-end',
  },
  counter: {
    width: scale(COUNTER_WIDTH),
  },
  menu: {
    width: scale(32),
    height: scale(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
