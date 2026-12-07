import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Pressable,
  Modal,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import {theme} from '../../theme';
import {
  alignProps,
  FlexProps,
  JustifyContentProps,
} from '../../utils/Values';

import Colors from '../../utils/Colors';
import { getRolePermission, useRolePermission, useRolePermissionsReady } from '../../utils/rolePermissions';
import DynamicScreenHeader from '../../components/DynamicScreenHeader';
import CartItemCounter from '../../components/CartItemCounter';
import usePartsStore from '../../store/PartsStore';
import useRegistryStore from '../../store/RegistryStore';
import { notesTagsTypes, partsCostMethod, PARTS_STATUS_OPTIONS } from '../../utils/constants';
import { parts_test_ids } from '../../utils/AutomationTestId';
import { deletePartAsync } from '../../services/PartsService';
import { deleteRegistryCartItem, removeItemFromRegistryCartSnapshot } from '../../sqlDatabase/LocalDbComponents/DbRegistryCart';
import { deletePendingTransactionByClientId } from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import ContactDeleteModal from '../workorderdetails/modals/ContactDeleteModal';
import Strings from '../../utils/Strings';
import PartImage, { usePartImage } from './PartImage';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { PARTS_DETAILS_TOUR_ID, PARTS_DETAILS_WALKTHROUGH_STEPS } from './PartsDetailsWalkthrough';
import { renameText } from '../../Hooks/usePageNames';

const STATUS_OPTIONS = PARTS_STATUS_OPTIONS;

const PartsDetails = ({ navigation, route }) => {
  const canViewPartsDetails = getRolePermission('parts.details.view');
  const partDetails = route?.params || {};
  const { width, height } = useWindowDimensions();
  const isSmallScreen = width < 375;
  const isLandscape = width > height;

  const { cartCounter, setCartCounter, lineStatusByKey, setLineStatus, isSavingCart } = usePartsStore();
  const { RegistrycartCounter, RegistrySetCartCounter } = useRegistryStore();
  const [editingPartNumber, setEditingPartNumber] = useState(null);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [statusAnchor, setStatusAnchor] = useState(null);
  const [partsDeleteModal, setPartsDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const statusPillRef = useRef(null);
  const partImage = usePartImage(partDetails?.image_url);
  // Page tour: the sections it points at, and the ScrollView it scrolls to reach them.
  const tourScrollRef = useRef(null);
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(PARTS_DETAILS_TOUR_ID, tourScrollRef, tourScrollYRef);
  const imageTourRef = useWalkthroughTarget(PARTS_DETAILS_TOUR_ID, 'image');
  const infoTourRef = useWalkthroughTarget(PARTS_DETAILS_TOUR_ID, 'info');
  const statusTourRef = useWalkthroughTarget(PARTS_DETAILS_TOUR_ID, 'status');
  const quantityTourRef = useWalkthroughTarget(PARTS_DETAILS_TOUR_ID, 'quantity');
  const handleTourScroll = e => {
    tourScrollYRef.current = e.nativeEvent.contentOffset.y;
  };

  // Items opened from the Registry cart (CartList) live in useRegistryStore,
  // keyed by line_item_id — they're already-saved order lines, unlike Parts
  // Catalog items which aren't linked to a line until added to the cart.
  const isRegistryItem = partDetails?.line_item_id !== undefined && partDetails?.line_item_id !== null;

  const compositeKey = (partDetails?.part_number || '') + (partDetails?.WhsCode || '');
  const quantity = isRegistryItem
    ? RegistrycartCounter[partDetails.line_item_id]?.count || 0
    : cartCounter[compositeKey]?.count || 0;
  // Registry lines: a pending pick in RegistrycartCounter wins over the saved
  // LineStatus (saved by DynamicScreenHeader's Save, rolled back by Discard).
  const status = (isRegistryItem
    ? (RegistrycartCounter[partDetails.line_item_id]?.lineStatus ?? partDetails?.LineStatus)
    : (lineStatusByKey[compositeKey] || partDetails?.LineStatus)) || undefined;
  const isCostMethod = partsCostMethod.includes(String(partDetails?.cost_method));
  // Catalog items always get the dropdown; Registry lines only when CartList
  // said so (isStatusEditable — not serialized, synced, editable, WO open).
  // The permission is re-read live: the flag may have been set before role
  // permissions finished loading.
  const canEditCartLive = useRolePermission('parts.cart.edit');
  const permissionsReady = useRolePermissionsReady();
  const showStatusDropdown = isRegistryItem
    ? !!partDetails?.isStatusEditable && (!permissionsReady || canEditCartLive)
    : true;

  const onStatusSelect = (option) => {
    setStatusModalVisible(false);
    if (isSavingCart) return;
    if (!isRegistryItem) return setLineStatus(compositeKey, option);
    if (!getRolePermission('parts.cart.edit')) return;
    RegistrySetCartCounter({
      lineItemId: partDetails.line_item_id,
      operation: 'STATUS',
      isChange: true,
      costMethod: String(partDetails?.cost_method ?? ''),
      whscode: partDetails?.WhsCode,
      lineStatus: option,
    });
  };

  const openStatusDropdown = () => {
    if (isSavingCart) return;
    statusPillRef.current?.measureInWindow((x, y, pillWidth, pillHeight) => {
      setStatusAnchor({
        x,
        width: pillWidth,
        pillTop: y,
        pillBottom: y + pillHeight,
        top: y + pillHeight,
        ready: false,
      });
      setStatusModalVisible(true);
    });
  };

  const onStatusDropdownLayout = (e) => {
    const { height: dropdownHeight } = e.nativeEvent.layout;
    setStatusAnchor(prev => {
      if (!prev) return prev;
      const windowHeight = Dimensions.get('window').height;
      const fitsBelow = prev.pillBottom + dropdownHeight <= windowHeight;
      const top = fitsBelow ? prev.pillBottom : Math.max(0, prev.pillTop - dropdownHeight);
      if (prev.ready && Math.abs(top - prev.top) < 0.5) return prev;
      return { ...prev, top, ready: true };
    });
  };

  const handleAddPress = () => {
    return isRegistryItem
      ? RegistrySetCartCounter({
          lineItemId: partDetails.line_item_id,
          operation: 'ADD',
          description: partDetails?.description,
          isChange: true,
          costMethod: String(partDetails?.cost_method ?? ''),
          whscode: partDetails?.WhsCode,
          lineStatus: status,
        })
      : setCartCounter({
          part_number: partDetails?.part_number,
          operation: 'ADD',
          description: partDetails?.description,
          manufacturer_description: partDetails?.manufacturer_description,
          isChange: true,
          costMethod: partDetails?.cost_method,
          net_price: partDetails?.net_price ?? partDetails?.unit_price ?? 0,
          quantity_on_hand: partDetails?.quantity_on_hand,
          manufacturer_code: partDetails?.manufacturer_code,
          whscode: partDetails?.WhsCode,
          lineStatus: status,
        });
  };

  const handleIncrement = () =>
    isRegistryItem
      ? RegistrySetCartCounter({
          lineItemId: partDetails.line_item_id,
          operation: 'INC',
          isChange: true,
          costMethod: String(partDetails?.cost_method ?? ''),
          whscode: partDetails?.WhsCode,
          lineStatus: status,
        })
      : setCartCounter({
          part_number: partDetails?.part_number,
          operation: 'INC',
          isChange: true,
          costMethod: partDetails?.cost_method,
          whscode: partDetails?.WhsCode,
          lineStatus: status,
        });

  const handleDecrement = () => {
    if (isRegistryItem) {
      return RegistrySetCartCounter({
        lineItemId: partDetails.line_item_id,
        operation: quantity === 1 ? 'REMOVE' : 'DEC',
        ...(quantity !== 1 && {
          isChange: true,
          costMethod: String(partDetails?.cost_method ?? ''),
          whscode: partDetails?.WhsCode,
          lineStatus: status,
        }),
      });
    }
    return quantity === 1
      ? setCartCounter({ part_number: partDetails?.part_number, operation: 'REMOVE', whscode: partDetails?.WhsCode })
      : setCartCounter({
          part_number: partDetails?.part_number,
          operation: 'DEC',
          isChange: true,
          costMethod: partDetails?.cost_method,
          whscode: partDetails?.WhsCode,
          lineStatus: status,
        });
  };

  const handleDeletePress = () => {
    setPartsDeleteModal(true);
  };

  const onConfirmDeletePart = async () => {
    try {
      setDeleteLoading(true);
      if (isRegistryItem && partDetails?.pending) {
        // Local-only (offline-added, not yet synced — see DbRegistryCart.
        // getRegistryCartItems and CartList.deleteApiCallHandler): no server
        // line_item_id exists to call DeleteItemWo with, so just drop the
        // local row and the queued add instead.
        await deleteRegistryCartItem(route?.params?.sono, partDetails.part_number, partDetails.WhsCode);
        await deletePendingTransactionByClientId(partDetails?.client_id, { itemNo: partDetails.part_number, whsCode: partDetails.WhsCode });
        RegistrySetCartCounter({ lineItemId: partDetails.line_item_id, operation: 'REMOVE' });
        navigation.goBack();
      } else if (isRegistryItem) {
        // Already-synced order line (see isRegistryItem above) — use the
        // offline-aware wrapper so a delete made with no connectivity gets
        // queued and replayed instead of silently failing (see CartList's
        // deleteApiCallHandler for the matching cart-list code path).
        const deleteApiObj = await deletePartAsync({
          wono: route?.params?.sono,
          itemNo: partDetails?.part_number,
          line_item_id: partDetails.line_item_id,
          reference_id: route?.params?.sono,
          reference_type: notesTagsTypes.work_order,
          whsCode: partDetails?.WhsCode,
          lineStatus: status,
        });
        if (deleteApiObj?.success !== false) {
          await removeItemFromRegistryCartSnapshot(route?.params?.sono, partDetails.line_item_id);
          RegistrySetCartCounter({ lineItemId: partDetails.line_item_id, operation: 'REMOVE' });
          navigation.goBack();
        }
      } else {
        // Non-registry catalog delete — use the offline-aware wrapper (same as
        // the isRegistryItem branch above) so a delete made with no connectivity
        // gets queued and replayed instead of silently failing.
        const deleteApiObj = await deletePartAsync({
          wono: route?.params?.sono,
          itemNo: partDetails?.part_number,
          line_item_id: 0,
          reference_id: route?.params?.sono,
          reference_type: notesTagsTypes.work_order,
          whsCode: partDetails?.WhsCode,
          lineStatus: status,
        });
        if (deleteApiObj?.success !== false) {
          setCartCounter({ part_number: partDetails?.part_number, operation: 'REMOVE', whscode: partDetails?.WhsCode });
        }
      }
    } catch (e) {
    } finally {
      setDeleteLoading(false);
      setPartsDeleteModal(false);
    }
  };

  const handleManualChange = (_item, inputValue) => {
    const num = parseInt(inputValue, 10);
    const normalizedQuantity = inputValue === '' || isNaN(num) ? 0 : num;
    if (isRegistryItem) {
      return RegistrySetCartCounter({
        lineItemId: partDetails.line_item_id,
        operation: 'INPUT',
        quantity: normalizedQuantity,
        isChange: true,
        costMethod: String(partDetails?.cost_method ?? ''),
        whscode: partDetails?.WhsCode,
        lineStatus: status,
      });
    }
    setCartCounter({
      part_number: partDetails?.part_number,
      operation: 'INPUT',
      quantity: normalizedQuantity,
      isChange: true,
      costMethod: partDetails?.cost_method,
      whscode: partDetails?.WhsCode,
      lineStatus: status,
    });
  };

  useEffect(() => {
    if (!canViewPartsDetails) {
      navigation.goBack();
    }
  }, [canViewPartsDetails]);

  const sectionTitleSize = isSmallScreen ? 16 : 18;
  // const extendedPrice = partDetails?.net_price * cartCounter?.[partDetails?.part_number]?.count ?? partDetails?.unit_price * cartCounter?.[partDetails?.part_number]?.count ?? 0

  if (!canViewPartsDetails) {
    return null;
  }

  return (
    <View style={styles.container}>
      <DynamicScreenHeader
        navigation={navigation}
        headerTitle={'Part Details'}
        filteredData={[partDetails]}
      />
      {/* 🔄 Scrollable Content */}
      <ScrollView
        ref={tourScrollRef}
        onScroll={handleTourScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        {/* IMAGE */}
        <View
          ref={imageTourRef}
          collapsable={false}
          style={[
            styles.imageContainer,
            { height: isLandscape ? 120 : 200 },
          ]}
        >
          <PartImage
            image={partImage}
            fallbackSource={partDetails?.partslogo}
            style={styles.productImage}
            // logoSize={theme.iconSize.giant}
            // Fills the 70% image box: 140px tall in portrait, 84px in landscape.
            logoSize={isLandscape ? theme.iconSize.giant : theme.iconSize.giant * 2}
          />
        </View>
 
        {/* PRODUCT INFO */}
        <View ref={infoTourRef} collapsable={false} style={styles.section}>
          <View style={styles.productInfoHeaderRow}>
            <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
              Product Information
            </Text>
            {isRegistryItem && !showStatusDropdown && status && (
              <View style={styles.registryStatusBadge}>
                <Text style={styles.registryStatusBadgeText}>{status}</Text>
              </View>
            )}
          </View>

          {[
            { label: 'Part Number', value: partDetails?.part_number },
            { label: 'Description', value: partDetails?.description },
            { label: 'Manufacturer Code', value: partDetails?.manufacturer_code },
            {
              label: 'Manufacturer Description',
              value: partDetails?.manufacturer_description,
            },
            //  { label:'Unit Price', value: `US$${partDetails?.unit_price ?? 0}` },
            { label: 'Net Price', value: `US$${partDetails?.net_price || 0}` },
            // {
            //   label: 'Extended Price',
            //   value: `US$${extendedPrice}`,
            // },
            {
              label: 'Quantity On Hand',
              value: `${partDetails?.quantity_on_hand ?? 0} in Stock`,
            },
          ].map((field, index) => (
            <View key={index} style={styles.fieldRow}>
              <Text style={styles.label}>{renameText(field.label)}:</Text>
              <Text style={styles.value}>{field.value || '-'}</Text>
            </View>
          ))}
        </View>

        {/* QUANTITY & STATUS */}
        <View style={styles.section}>
          <View style={styles.qtyStatusRow}>
            {!showStatusDropdown ? null : (
              <View ref={statusTourRef} collapsable={false} style={styles.statusGroup}>
                <Text style={styles.statusLabel}>Status:</Text>
                <Pressable
                  ref={statusPillRef}
                  testID={parts_test_ids.parts_catalog_card_status(partDetails?.part_number)}
                  accessible={true}
                  accessibilityLabel={parts_test_ids.parts_catalog_card_status(partDetails?.part_number)}
                  disabled={isSavingCart}
                  style={[styles.statusPill, statusModalVisible && styles.statusPillActive]}
                  onPress={openStatusDropdown}
                >
                  <Text style={[styles.statusPillText, statusModalVisible && styles.statusPillTextActive]}>
                    {status ?? 'Status'}
                  </Text>
                  <Icon
                    name={statusModalVisible ? 'chevron-up' : 'chevron-down'}
                    size={theme.iconSize.xs}
                    color={statusModalVisible ? Colors.white : Colors.blue7}
                  />
                </Pressable>
              </View>
            )}

            <View ref={quantityTourRef} collapsable={false} style={styles.qtyCounterAnchor}>
              <CartItemCounter
                containerStyle={styles.counterInFlow}
                floatingStyle={styles.counterInFlow}
                handleAddPress={handleAddPress}
                handleDecrement={handleDecrement}
                handleIncrement={handleIncrement}
                handleManualChange={handleManualChange}
                onDeletePress={handleDeletePress}
                item={partDetails}
                value={quantity}
                disable={isCostMethod}
                editingPartNumber={editingPartNumber}
                setEditingPartNumber={setEditingPartNumber}
              />
            </View>
          </View>
        </View>

        <Modal
          animationType="none"
          transparent={true}
          visible={statusModalVisible}
          onRequestClose={() => setStatusModalVisible(false)}
        >
          <Pressable
            style={styles.statusModalBackdrop}
            onPress={() => setStatusModalVisible(false)}
            testID={parts_test_ids.parts_catalog_card_status_backdrop(partDetails?.part_number)}
            // Not accessible: it wraps the menu's own controls, and an accessible
            // container hides its children (and their testIDs) from iOS automation.
            accessible={false}
            accessibilityLabel={parts_test_ids.parts_catalog_card_status_backdrop(partDetails?.part_number)}
          >
            {statusAnchor && (
              <View
                onLayout={onStatusDropdownLayout}
                style={[
                  styles.statusDropdownList,
                  {
                    position: 'absolute',
                    top: statusAnchor.top,
                    left: statusAnchor.x,
                    minWidth: statusAnchor.width,
                    opacity: statusAnchor.ready ? 1 : 0,
                  },
                ]}
              >
                {STATUS_OPTIONS.map((option) => (
                  <Pressable
                    key={option}
                    testID={parts_test_ids.parts_catalog_card_status_item(partDetails?.part_number, option)}
                    accessible={true}
                    accessibilityLabel={parts_test_ids.parts_catalog_card_status_item(partDetails?.part_number, option)}
                    style={styles.statusDropdownItem}
                    onPress={() => onStatusSelect(option)}
                  >
                    <Text
                      style={[
                        styles.statusDropdownItemText,
                        option === status && styles.statusDropdownItemTextSelected,
                      ]}
                    >
                      {option}
                    </Text>
                    {option === status && (
                      <Icon name="checkmark" size={theme.iconSize.xs} color={Colors.blue7} />
                    )}
                  </Pressable>
                ))}
              </View>
            )}
          </Pressable>
        </Modal>

        {partsDeleteModal && (
          <ContactDeleteModal
            isDeleteModal={partsDeleteModal}
            closeModal={() => setPartsDeleteModal(false)}
            handleDeleteItem={onConfirmDeletePart}
            deleteText={'Are you sure you want to delete the Part?'}
            deleteProgress={deleteLoading}
            deleteButtonText={Strings.DELETE}
            deleteProgressButtonText={Strings.DELETING}
            deleteCartLoader={deleteLoading}
          />
        )}

        {/* MANUALS */}
        {/* <View style={styles.section}>
          <Text style={[styles.sectionTitle, { fontSize: sectionTitleSize }]}>
            Product Detail Manual(s)
          </Text>
        </View>
 
        <View style={styles.manualThumbNailContainer}>
          <Text style={styles.manualTextStyle}>No Manuals Found</Text>
        </View> */}
      </ScrollView>
      <Walkthrough tourId={PARTS_DETAILS_TOUR_ID} steps={PARTS_DETAILS_WALKTHROUGH_STEPS} />
    </View>
  );
};
 
export default PartsDetails;
 
const styles = StyleSheet.create({
  manualTextStyle: {textAlign:'center',
    color:'#ccc',  },
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
 
  /* 🔑 THIS IS CRITICAL */
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
 
  imageContainer: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
 
  productImage: {
    width: '70%',
    height: '70%',
  },
 
  section: {
    paddingHorizontal: 8,
    marginTop: 8,
  },
 
  sectionTitle: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
fieldRow: {
  flexDirection: 'row',
  justifyContent: 'center',   // 👈 center horizontally
  alignItems: 'center',
  flexWrap: 'wrap',
  columnGap: 8,
  paddingVertical: 4,
},
  // A column of at least 160 that widens for large text instead of breaking
  // words; the value drops below it when both no longer fit on one line.
  label: {
    minWidth: 160,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
    letterSpacing: 0.5,
  },

  value: {
    flex: 1,
    minWidth: 120,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
  },

  qtyStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 6,
    paddingVertical: 4,
  },
  qtyCounterAnchor: {
    minWidth: 90,
    minHeight: 40,
    marginLeft: 'auto',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  // The counter sits in flow inside its anchor, so a taller counter at a large
  // text size grows the row rather than floating up over the fields above.
  counterInFlow: {
    flex: 0,
    position: 'relative',
  },

  productInfoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  registryStatusBadge: {
    backgroundColor: Colors.blue7,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  registryStatusBadgeText: {
    color: Colors.white,
    fontFamily: theme.fontFamily.medium,
  },
  statusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusLabel: {
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
    letterSpacing: 0.5,
  },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'flex-start',
    minWidth: 110,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
    backgroundColor: Colors.white,
  },
  statusPillActive: {
    backgroundColor: Colors.blue7,
  },
  statusPillText: {
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
  },
  statusPillTextActive: {
    color: Colors.white,
  },
  statusModalBackdrop: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  statusDropdownList: {
    marginTop: 2,
    minWidth: 110,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 6,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  statusDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  statusDropdownItemText: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  statusDropdownItemTextSelected: {
    color: Colors.blue7,
    fontFamily: theme.fontFamily.bold,
  },

  manualThumbNailContainer: {
    flexDirection: 'row',
    marginLeft: 10,
    marginTop: 5,
    alignSelf:'center'
  },
 
  manualThumbNail: {
    width: 40,
    height: 40,
    marginRight: 8,
  },
 
  footer: {
    marginTop: 10,
    paddingHorizontal: 12,
  },
 
  footerText: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
 
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
  cancelButton: {
    width: '45%',
    height: 37,
    backgroundColor: Colors.white,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderBottomWidth: 3,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
 
  buttonText2: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    letterSpacing: theme.letterSpacing.wider,
  },
});