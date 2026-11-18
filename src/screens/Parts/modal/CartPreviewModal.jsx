import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useRoute } from '@react-navigation/native';
import {theme} from '../../../theme';
import { SearchDimensions } from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import { completedStatus, partsCostMethod, PARTS_STATUS_OPTIONS } from '../../../utils/constants';
import usePartsStore from '../../../store/PartsStore';
import { scale } from '../../../utils/Responsive';
import Strings from '../../../utils/Strings';
import { getCompanyLogoSource } from '../../../services/LocalDeviceStorage';
import Search from '../../workorder/search/Search';
import CartItemCounter from '../../../components/CartItemCounter';
import SaveIcon from '../../../assets/Images/save.svg';
import SerialCatalogCard from '../SerialCatalogCard';
import PartImage, { NO_PART_IMAGE } from '../PartImage';
import { parts_test_ids } from '../../../utils/AutomationTestId';
import { getRolePermission, useRolePermission, useRolePermissionsReady } from '../../../utils/rolePermissions';
import EmptyListView from '../../../components/molecules/EmptyListView';
import ModalHeader from '../../../components/molecules/ModalHeader';

const CartPreviewModal = ({ visible, onClose, onSave, saveLoading }) => {
  const route = useRoute();
  const isWoCompleted = completedStatus.includes(route?.params?.woObject?.status);
  const { cartCounter, setCartCounter, handleBulkDataCartCounter, partSerialChecksApiData, setPartSerialChecksApiData, queueSerialUncheck, lineStatusByKey, setLineStatus, isSavingCart } = usePartsStore();
  const canEditCart = getRolePermission('parts.cart.edit');
  // Same store the catalog card's pill writes to; DynamicScreenHeader's Save
  // reads lineStatusByKey for each non-serial line.
  // Live permission read: until permissions load, don't show the pills as
  // denied (handleStatusChange re-checks before writing).
  const canEditCartLive = useRolePermission('parts.cart.edit');
  const permissionsReady = useRolePermissionsReady();
  const statusDisabled = (permissionsReady && !canEditCartLive) || isWoCompleted || !!saveLoading || isSavingCart;
  const handleStatusChange = useCallback((compositeKey, option) => {
    if (!getRolePermission('parts.cart.edit')) return;
    setLineStatus(compositeKey, option);
  }, [setLineStatus]);

  // Status dropdown: same pill + anchored list as PartsCatalogCard, but one
  // list for the whole sheet, drawn inside this Modal (not a second Modal on
  // top of it). statusMenu = { item, x, width, pillTop, pillBottom, top, ready }.
  const statusPillRefs = useRef({});
  const [statusMenu, setStatusMenu] = useState(null);
  const openStatusKey = statusMenu?.item?.compositeKey;

  const openStatusMenu = useCallback((item) => {
    if (statusDisabled) return;
    statusPillRefs.current[item.compositeKey]?.measureInWindow((x, y, width, height) => {
      setStatusMenu({ item, x, width, pillTop: y, pillBottom: y + height, top: y + height, ready: false });
    });
  }, [statusDisabled]);

  const onStatusMenuLayout = (e) => {
    const { height } = e.nativeEvent.layout;
    setStatusMenu(prev => {
      if (!prev) return prev;
      const windowHeight = Dimensions.get('window').height;
      const fitsBelow = prev.pillBottom + height <= windowHeight;
      const top = fitsBelow ? prev.pillBottom : Math.max(0, prev.pillTop - height);
      if (prev.ready && Math.abs(top - prev.top) < 0.5) return prev;
      return { ...prev, top, ready: true };
    });
  };
  const canRemoveFromCart = canEditCart && getRolePermission('parts.cart.remove');
  const canSaveCart = getRolePermission('parts.cart.save');
  const [search, setSearch] = useState('');
  const [partslogo, setPartslogo] = useState(null);
  const [editingPartNumber, setEditingPartNumber] = useState(null);

  useEffect(() => {
    if (visible) {
      getCompanyLogoSource().then(setPartslogo);
    } else {
      setStatusMenu(null);
    }
  }, [visible]);

  const cartData = useMemo(() =>
    Object.entries(cartCounter)
      .map(([compositeKey, item]) => ({
        ...item,
        compositeKey,
        lineStatus: lineStatusByKey[compositeKey] ?? item.lineStatus,
      }))
      .filter(item =>
        !search.trim() ||
        (item.part_number || '').toLowerCase().includes(search.toLowerCase()) ||
        (item.description || '').toLowerCase().includes(search.toLowerCase())
      ),
    [cartCounter, lineStatusByKey, search]
  );

  const totalCount = useMemo(
    () => Object.values(cartCounter).reduce((acc, item) => acc + (item?.count || 0), 0),
    [cartCounter]
  );

  const handleIncrement = useCallback((item) =>
    setCartCounter({ part_number: item.part_number, operation: 'INC', isChange: true, costMethod: item.costMethod, whscode: item.whscode }),
    [setCartCounter]
  );

  const handleDecrement = useCallback((item) => {
    if (item.count <= 1) {
      if (!canRemoveFromCart) return;
      setCartCounter({ part_number: item.part_number, operation: 'REMOVE', whscode: item.whscode });
    } else {
      setCartCounter({ part_number: item.part_number, operation: 'DEC', isChange: true, costMethod: item.costMethod, whscode: item.whscode });
    }
  }, [setCartCounter, canRemoveFromCart]);

  const handleRemove = useCallback((item) => {
    if (!canRemoveFromCart) return;
    setCartCounter({ part_number: item.part_number, operation: 'REMOVE', whscode: item.whscode });
  }, [setCartCounter, canRemoveFromCart]);

  const handleManualChange = useCallback((item, inputValue) => {
    if (inputValue === '' || inputValue === '0') {
      return setCartCounter({ part_number: item.part_number, operation: 'INPUT', quantity: 0, isChange: true, costMethod: item.costMethod, whscode: item.whscode });
    }
    const num = parseInt(inputValue, 10);
    if (!isNaN(num) && num > 0) {
      setCartCounter({ part_number: item.part_number, operation: 'INPUT', quantity: num, isChange: true, costMethod: item.costMethod, whscode: item.whscode });
    }
  }, [setCartCounter]);

  const handleClearAll = useCallback(() => {
    if (!canRemoveFromCart) return;
    const currentSerialData = usePartsStore.getState().partSerialChecksApiData;
    const toUncheck = [];
    Object.entries(currentSerialData).forEach(([partNumber, serials]) => {
      Object.entries(serials).forEach(([serialNo, data]) => {
        if (data?.isChecked) toUncheck.push({ partNumber, serialNo });
      });
    });
    if (toUncheck.length > 0) queueSerialUncheck(toUncheck);
    setPartSerialChecksApiData({});
    handleBulkDataCartCounter({ type: 'RESET_CART' });
  }, [handleBulkDataCartCounter, setPartSerialChecksApiData, queueSerialUncheck, canRemoveFromCart]);

  const handleSerialToggle = useCallback((serialNo, partNumber, costMethod, whscode) => {
    const isCurrentlyChecked = usePartsStore.getState().partSerialChecksApiData?.[partNumber]?.[serialNo]?.isChecked;
    if (isCurrentlyChecked) {
      queueSerialUncheck({ partNumber, serialNo });
    }
    setPartSerialChecksApiData(prev => {
      const partData = prev?.[partNumber] || {};
      if (isCurrentlyChecked) {
        const updatedPart = { ...partData };
        delete updatedPart[serialNo];
        if (Object.keys(updatedPart).length === 0) {
          const updated = { ...prev };
          delete updated[partNumber];
          return updated;
        }
        return { ...prev, [partNumber]: updatedPart };
      }
      return { ...prev, [partNumber]: { ...partData, [serialNo]: { ...partData[serialNo], isChecked: true } } };
    });
    setCartCounter({
      part_number: partNumber,
      operation: isCurrentlyChecked ? 'DEC' : 'INC',
      isChange: true,
      costMethod,
      whscode,
    });
  }, [setPartSerialChecksApiData, setCartCounter]);

  const handleSerialCostEdit = useCallback((cost, serialNo, partNumber) => {
    setPartSerialChecksApiData(prev => ({
      ...prev,
      [partNumber]: {
        ...prev?.[partNumber],
        [serialNo]: {
          ...prev?.[partNumber]?.[serialNo],
          isChecked: Number(cost) > 0,
          cost,
        },
      },
    }));
  }, [setPartSerialChecksApiData]);

  const renderItem = useCallback(({ item }) => {
    const price = ((item.net_price ?? 0) * item.count).toFixed(2);
    const stock = item.quantity_on_hand;
    const isSerialPart = partsCostMethod.includes(String(item.costMethod));
    const serialEntries = Object.entries(partSerialChecksApiData?.[item.part_number] ?? {});

    return (
      <View style={styles.itemCard}>
        <View style={styles.itemRow}>
          {/* Image */}
          <View style={styles.imageWrapper}>
            {partslogo ? (
              <PartImage image={NO_PART_IMAGE} fallbackSource={partslogo} style={styles.partImage} logoSize={scale(theme.iconSize.xl)} />
            ) : (
              <View style={styles.imagePlaceholder} />
            )}
          </View>
          {/* Details */}
          <View style={styles.itemDetails}>
            <View style={styles.itemTopRow}>
              <Text numberOfLines={2} style={styles.partName}>{item.manufacturer_description || item.description || item.part_number}</Text>
              {/* Serialized lines carry no status (not sent on save), so only they keep the badge;
                  other lines edit it with the pill under the stock count. */}
              {isSerialPart && item.lineStatus ? (
                <View style={styles.lineStatusBadge}>
                  <Text style={styles.lineStatusText}>{item.lineStatus}</Text>
                </View>
              ) : null}
            </View>
            {item.manufacturer_code ? (
              <Text style={styles.infoText}>Manufacture # : {item.manufacturer_code}</Text>
            ) : null}
            <Text style={styles.infoText}>Part # : {item.part_number}</Text>
            {item.whscode ? (
              <Text style={styles.infoText}>Warehouse : {item.whscode}</Text>
            ) : null}
            <Text style={styles.priceText}>${price}</Text>
            {item.description ? (
              <Text style={styles.infoText}>Description : {item.description}</Text>
            ) : null}
            <View style={styles.stockCounterRow}>
              {/* Stock with the status pill under it, like PartsCatalogCard. */}
              <View style={styles.stockStatusColumn}>
                {stock != null ? (
                  <Text style={styles.stockBadge}>{stock} in Stock</Text>
                ) : null}
                {!isSerialPart && (
                  <Pressable
                    ref={ref => { statusPillRefs.current[item.compositeKey] = ref; }}
                    testID={parts_test_ids.cart_preview_status(item.part_number, item.whscode)}
                    accessible={true}
                    accessibilityLabel={parts_test_ids.cart_preview_status(item.part_number, item.whscode)}
                    disabled={statusDisabled}
                    style={[
                      styles.statusPill,
                      openStatusKey === item.compositeKey && styles.statusPillActive,
                      statusDisabled && styles.statusPillDisabled,
                    ]}
                    onPress={() => openStatusMenu(item)}
                  >
                    <Text
                      style={[styles.statusPillText, openStatusKey === item.compositeKey && styles.statusPillTextActive]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.5}
                    >
                      {item.lineStatus ?? 'Status'}
                    </Text>
                    <Icon
                      name={openStatusKey === item.compositeKey ? 'chevron-up' : 'chevron-down'}
                      size={theme.iconSize.xs}
                      color={openStatusKey === item.compositeKey ? Colors.white : Colors.blue7}
                    />
                  </Pressable>
                )}
              </View>
              {!isSerialPart && (
                <View style={styles.counterRow}>
                  <CartItemCounter
                    containerStyle={styles.counterInFlow}
                    floatingStyle={styles.counterInFlow}
                    handleAddPress={handleIncrement}
                    handleDecrement={handleDecrement}
                    handleIncrement={handleIncrement}
                    handleManualChange={handleManualChange}
                    onDeletePress={handleRemove}
                    item={item}
                    value={item.count}
                    disable={false}
                    isWoCompleted={isWoCompleted}
                    editingPartNumber={editingPartNumber}
                    setEditingPartNumber={setEditingPartNumber}
                  />
                </View>
              )}
            </View>
          </View>
        </View>
        {serialEntries?.length > 0 && (
          <View style={styles.serialContainer}>
            {serialEntries?.map(([serialNo, data], index) => (
              <SerialCatalogCard
                key={serialNo}
                serialNo={serialNo}
                isLastItem={index === serialEntries.length - 1}
                checked={data?.isChecked}
                cost={data?.originalCost ?? data?.cost}
                editCost={data?.cost ?? ''}
                onPress={() => handleSerialToggle(serialNo, item.part_number, item.costMethod, item.whscode)}
                onChangeText={(cost) => handleSerialCostEdit(cost, serialNo, item.part_number)}
                costMethod={item.costMethod}
                costErrorMsg={data?.errorMsg}
              />
            ))}
          </View>
        )}
      </View>
    );
  }, [partslogo, partSerialChecksApiData, handleIncrement, handleDecrement, handleRemove, handleManualChange, editingPartNumber, setEditingPartNumber, handleSerialToggle, handleSerialCostEdit, openStatusMenu, openStatusKey, statusDisabled]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior="padding"
      >
      <View style={styles.overlay}>
        <Pressable
          testID={parts_test_ids.cart_preview_modal_backdrop}
          accessible={true}
          accessibilityLabel={parts_test_ids.cart_preview_modal_backdrop}
          style={styles.backdrop}
          onPress={onClose}
        />
        <View style={styles.container}>

          {/* Drag handle */}
          <View style={styles.dragHandle} />

          {/* Header */}
          {/* <View style={styles.header}> */}
            {/* <Text style={styles.title}>Current Cart ({totalCount})</Text> */}
            {/* <View style={styles.headerActions}> */}
              {/* {canRemoveFromCart && ( */}
                {/* <Pressable */}
                  {/* testID={parts_test_ids.cart_preview_modal_clear_all} */}
                  {/* accessible={true} */}
                  {/* accessibilityLabel={parts_test_ids.cart_preview_modal_clear_all} */}
                  {/* onPress={handleClearAll} */}
                  {/* hitSlop={8} */}
                  {/* style={styles.headerIcon}> */}
                  {/* <Icon */}
                    {/* name="trash-outline" */}
                    {/* size={theme.iconSize.px22} */}
                    {/* color={Colors.black || '#000'} */}
                    {/* // color={Colors.modalHeaderText} */}
                  {/* /> */}
                {/* </Pressable> */}
              {/* )} */}
              {/* <Pressable */}
                {/* testID={parts_test_ids.cart_preview_modal_close} */}
                {/* accessible={true} */}
                {/* accessibilityLabel={parts_test_ids.cart_preview_modal_close} */}
                {/* onPress={onClose} */}
                {/* hitSlop={8} */}
                {/* style={styles.headerIcon}> */}
                {/* <Icon */}
                  {/* name="close" */}
                  {/* size={theme.iconSize.base} */}
                  {/* color={Colors.black || '#000'} */}
                  {/* // color={Colors.modalHeaderText} */}
                {/* /> */}
              {/* </Pressable> */}
            {/* </View> */}
          {/* </View> */}
          <ModalHeader
            title={`Current Cart (${totalCount})`}
            inset={{top: 0, horizontal: scale(16)}}
            radius={0}
            style={styles.modalHeaderBar}
            right={
              canRemoveFromCart ? (
                <Pressable
                  testID={parts_test_ids.cart_preview_modal_clear_all}
                  accessible={true}
                  accessibilityLabel={parts_test_ids.cart_preview_modal_clear_all}
                  onPress={handleClearAll}
                  hitSlop={8}>
                  <Icon
                    name="trash-outline"
                    size={theme.iconSize.px22}
                    color={Colors.modalHeaderText}
                  />
                </Pressable>
              ) : null
            }
            onClose={onClose}
            closeTestID={parts_test_ids.cart_preview_modal_close}
            closeIcon={
              <Icon
                name="close"
                size={theme.iconSize.base}
                color={Colors.modalHeaderText}
              />
            }
          />

          {/* Search */}
          <View>

        <Search
          onChangeText={setSearch}
          value={search}
          placeholder="Search cart"
          borderWidth={1}
          borderColor={Colors.gray4}
          elevation={5}
          width={'100%'}
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.white}
          inputStyle={styles.containerStyle}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
        />
      </View>

          {/* List */}
          <FlatList
            data={cartData}
            keyExtractor={(item, index) => `${item.part_number}_${index}`}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={true}
            contentContainerStyle={{ flexGrow: 1, marginTop: scale(2) }}
            ListEmptyComponent={
              <EmptyListView message={Strings.NO_PARTS_ADDED_YET}  />
            }
          />

          {/* Save Cart */}
          {canSaveCart && (
            <Pressable
              testID={parts_test_ids.cart_preview_modal_save}
              accessible={true}
              accessibilityLabel={parts_test_ids.cart_preview_modal_save}
              style={styles.saveButton}
              onPress={onSave}
              disabled={saveLoading}>
              {saveLoading ? (
                <ActivityIndicator size="small" color={Colors.black} />
              ) : (
                <>
                  <Text style={styles.saveText}>Save Cart</Text>
                      <SaveIcon
                        width={theme.iconSize.px22}
                        height={theme.iconSize.px22}
                        style={{ marginLeft: scale(6) }}
                      />

                </>
              )}
            </Pressable>
          )}

        </View>
      </View>

      {/* Status dropdown list, anchored under (or above) the tapped pill. */}
      {statusMenu && (
        <Pressable
          style={styles.statusMenuBackdrop}
          onPress={() => setStatusMenu(null)}
          testID={parts_test_ids.cart_preview_status_backdrop(statusMenu.item.part_number, statusMenu.item.whscode)}
          // Not accessible: it wraps the menu's own controls, and an accessible
          // container hides its children (and their testIDs) from iOS automation.
          accessible={false}
          accessibilityLabel={parts_test_ids.cart_preview_status_backdrop(statusMenu.item.part_number, statusMenu.item.whscode)}
        >
          <View
            onLayout={onStatusMenuLayout}
            style={[
              styles.statusDropdownList,
              {
                top: statusMenu.top,
                left: statusMenu.x,
                minWidth: statusMenu.width,
                opacity: statusMenu.ready ? 1 : 0,
              },
            ]}
          >
            {PARTS_STATUS_OPTIONS.map((option) => (
              <Pressable
                key={option}
                testID={parts_test_ids.cart_preview_status_item(statusMenu.item.part_number, statusMenu.item.whscode, option)}
                accessible={true}
                accessibilityLabel={parts_test_ids.cart_preview_status_item(statusMenu.item.part_number, statusMenu.item.whscode, option)}
                style={styles.statusDropdownItem}
                onPress={() => {
                  handleStatusChange(statusMenu.item.compositeKey, option);
                  setStatusMenu(null);
                }}
              >
                <Text
                  style={[
                    styles.statusDropdownItemText,
                    option === statusMenu.item.lineStatus && styles.statusDropdownItemTextSelected,
                  ]}
                >
                  {option}
                </Text>
                {option === statusMenu.item.lineStatus && (
                  <Icon name="checkmark" size={theme.iconSize.xs} color={Colors.blue7} />
                )}
              </Pressable>
            ))}
          </View>
        </Pressable>
      )}
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default memo(CartPreviewModal);

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },

  backdrop: {
    flex: 1,
  },

  container: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: scale(16),
    paddingBottom: scale(30),
    width: '100%',
    maxHeight: '85%',
  },

  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#ccc',
    alignSelf: 'center',
    marginVertical: scale(4),
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scale(4),
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the container padding so the red bar runs edge to edge
    // (it stays below the drag handle).
    marginHorizontal: -scale(16),
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
  },

  title: {
    flexShrink: 1,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    // color: Colors.modalHeaderText,
    fontWeight: '600',
  },

  modalHeaderBar: {
    marginBottom: scale(4),
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerIcon: {
    marginLeft: scale(12),
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: scale(8),
    paddingHorizontal: scale(10),
    marginBottom: scale(10),
    height: scale(40),
  },

  searchIcon: {
    marginRight: scale(6),
  },

  searchInput: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
    padding: 0,
  },

  itemCard: {
    borderWidth: 1.5,
    borderColor: "#ccc",
    borderRadius: scale(8),
    marginBottom: scale(6),
    padding: scale(8),
    backgroundColor: Colors.white,
  },

  itemRow: {
    flexDirection: 'row',
  },

  imageWrapper: {
    width: scale(60),
    height: scale(60),
    borderRadius: scale(6),
    overflow: 'hidden',
    marginRight: scale(10),
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },

  partImage: {
    width: '100%',
    height: '100%',
  },

  imagePlaceholder: {
    width: scale(60),
    height: scale(60),
    backgroundColor: '#eee',
    borderRadius: scale(6),
  },

  itemDetails: {
    flex: 1,
  },

  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },

  partName: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.bold,
    marginRight: scale(6),
  },

  stockBadge: {
    color: Colors.DEFAULTGREEN,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
  },

  infoText: {
    fontSize: theme.fontSize.xs,
    color: Colors.black,
    fontFamily: theme.fontFamily.regular,
    marginTop: scale(1),
  },

  priceText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    marginTop: scale(2),
  },

  stockStatusColumn: {
    flexShrink: 1,
  },

  // Status pill under the stock count. Pill/list styles mirror PartsCatalogCard's.
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'flex-start',
    marginTop: 2,
    minWidth: 110,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    gap: 4,
    backgroundColor: Colors.white,
  },
  statusPillActive: {
    backgroundColor: Colors.blue7,
  },
  statusPillDisabled: {
    opacity: 0.5,
  },
  statusPillText: {
    flexShrink: 1,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
  },
  statusPillTextActive: {
    color: Colors.white,
  },
  statusMenuBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.modalbgColor,
  },
  statusDropdownList: {
    position: 'absolute',
    marginTop: 2,
    minWidth: 110,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.blue7,
    borderRadius: 6,
    elevation: 5,
    shadowColor: Colors.black,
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
    fontSize: theme.fontSize.xs,
    color: Colors.black,
  },
  statusDropdownItemTextSelected: {
    color: Colors.blue7,
    fontFamily: theme.fontFamily.bold,
  },

  stockCounterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: scale(8),
    rowGap: scale(4),
    marginTop: scale(4),
  },

  // The counter sits in flow beside the stock text (it used to float over it),
  // and drops onto its own line when a large text size leaves no room.
  counterRow: {
    minHeight: 40,
    marginLeft: 'auto',
    justifyContent: 'center',
  },

  counterInFlow: {
    flex: 0,
    position: 'relative',
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: scale(40),
  },

  saveButton: {
    // marginTop: scale(12),
    // backgroundColor: Colors.blue7 || '#1A73E8',
    paddingVertical: scale(4),
    borderRadius: scale(8),
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor:'#ccc',
    borderBottomWidth:4,
  },

  saveText: {
    color: Colors.black,
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.medium,
  },
    containerStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    height: 42,
    marginTop: 2,
  },

  lineStatusBadge: {
    backgroundColor: Colors.blue7,
    borderRadius: 4,
    paddingHorizontal: scale(8),
    paddingVertical: scale(2),
  },

  lineStatusText: {
    color: Colors.white,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.px11,
  },

  serialContainer: {
    marginTop: scale(8),
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: scale(6),
    borderWidth: 0.5,
    borderColor: '#ccc',
    borderRadius: 8,
    overflow: 'hidden',
  },
});