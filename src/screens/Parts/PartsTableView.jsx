import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  Modal,
  Dimensions,
  useWindowDimensions,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { scale, isTablet, responsiveFont } from '../../utils/Responsive';
import { parts_test_ids } from '../../utils/AutomationTestId';
import CartItemCounter from '../../components/CartItemCounter';
import {theme} from '../../theme';
import { partsCostMethod, PARTS_STATUS_OPTIONS } from '../../utils/constants';
import Colors from '../../utils/Colors';
import { getRolePermission, useRolePermission } from '../../utils/rolePermissions';
import EmptyListView from '../../components/molecules/EmptyListView';
import Strings from '../../utils/Strings';
import usePartsStore from '../../store/PartsStore';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import CloseRoundIcon from '../../assets/Images/CloseRound.svg';
import CheckRing from '../../assets/Images/CheckRing.svg';
import { renameText } from '../../Hooks/usePageNames';

const PART_WIDTH = isTablet() ? 130 : scale(110);
const DESC_WIDTH = scale(200);
const STOCK_WIDTH = isTablet() ? 90 : scale(80);
const WHS_WIDTH = isTablet() ? 100 : scale(90);
const NET_PRICE_WIDTH = isTablet() ? 100 : scale(90);
const EXT_PRICE_WIDTH = isTablet() ? 100 : scale(90);
const STATUS_WIDTH = isTablet() ? 100 : scale(90);
const CART_COL_WIDTH = isTablet() ? 170 : scale(130);
const HEADER_HEIGHT = 40;
const ROW_HEIGHT = isTablet() ? 50 : 60;

// Header labels and short fixed-format values (warehouse, stock, prices,
// status) sit in fixed-width columns. At a large text size they shrink to fit
// their column instead of breaking mid-word.
const FIT_CELL = {numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5};
// Column titles: capped alike so they come out one size - shrink-to-fit
// alone sized each title to its own column, so they all differed.
const HEADER_CELL = {...FIT_CELL, maxFontSizeMultiplier: 1.2};

const SerialCheckboxRow = memo(({ serialItem, itemH, isChecked, isLast, onSerialCheck, item, serialDataKey, isWoCompleted }) => {
  const canEditCart = getRolePermission('parts.cart.edit') && !isWoCompleted;
  return (
    <View
      style={[
        styles.serialCheckboxRow,
        itemH ? { height: itemH } : undefined,
        item?.cost_method === '7' && styles.serialCheckboxRowTop,
        !isLast && styles.serialCheckboxRowBorder,
      ]}
    >
      <View style={styles.checkboxWrapper}>
        <Pressable
          testID={parts_test_ids.parts_table_serial_checkbox(serialItem?.serialNo)}
          accessible={true}
          accessibilityLabel={parts_test_ids.parts_table_serial_checkbox(serialItem?.serialNo)}
          disabled={!canEditCart}
          onPress={() => onSerialCheck?.(serialItem, serialDataKey, item.cost_method, item.description, item.WhsCode, item)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <View style={[styles.checkboxBox, isChecked && styles.checkboxBoxChecked]}>
            {isChecked && <Icon name="checkmark" size={theme.iconSize.px12} color="#fff" />}
          </View>
        </Pressable>
      </View>
    </View>
  );
});

const StatusCell = memo(({ partNumber, status, onStatusChange, disabled }) => {
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [statusAnchor, setStatusAnchor] = useState(null);
  const statusPillRef = useRef(null);

  const openStatusDropdown = () => {
    statusPillRef.current?.measureInWindow((x, y, width, height) => {
      setStatusAnchor({
        x,
        width,
        pillTop: y,
        pillBottom: y + height,
        top: y + height,
        ready: false,
      });
      setStatusModalVisible(true);
    });
  };

  const onStatusDropdownLayout = (e) => {
    const { height } = e.nativeEvent.layout;
    setStatusAnchor(prev => {
      if (!prev) return prev;
      const windowHeight = Dimensions.get('window').height;
      const fitsBelow = prev.pillBottom + height <= windowHeight;
      const top = fitsBelow ? prev.pillBottom : Math.max(0, prev.pillTop - height);
      if (prev.ready && Math.abs(top - prev.top) < 0.5) return prev;
      return { ...prev, top, ready: true };
    });
  };

  return (
    <View style={styles.statusCellWrapper}>
      <Pressable
        ref={statusPillRef}
        testID={parts_test_ids.parts_table_status(partNumber)}
        accessible={true}
        accessibilityLabel={parts_test_ids.parts_table_status(partNumber)}
        disabled={disabled}
        style={[styles.statusPill, statusModalVisible && styles.statusPillActive]}
        onPress={openStatusDropdown}
      >
        <Text style={[styles.statusPillText, statusModalVisible && styles.statusPillTextActive]} {...FIT_CELL}>
          {status ?? 'Status'}
        </Text>
        {!disabled && (
          <Icon
            name={statusModalVisible ? 'chevron-up' : 'chevron-down'}
            size={theme.iconSize.xs}
            color={statusModalVisible ? Colors.white : Colors.blue7}
          />
        )}
      </Pressable>
      <Modal
        animationType="none"
        transparent={true}
        visible={statusModalVisible}
        onRequestClose={() => setStatusModalVisible(false)}
      >
        <Pressable
          style={styles.statusModalBackdrop}
          onPress={() => setStatusModalVisible(false)}
          testID={parts_test_ids.parts_table_status_backdrop(partNumber)}
          // Not accessible: it wraps the menu's own controls, and an accessible
          // container hides its children (and their testIDs) from iOS automation.
          accessible={false}
          accessibilityLabel={parts_test_ids.parts_table_status_backdrop(partNumber)}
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
              {PARTS_STATUS_OPTIONS.map((option) => (
                <Pressable
                  key={option}
                  testID={parts_test_ids.parts_table_status_item(partNumber, option)}
                  accessible={true}
                  accessibilityLabel={parts_test_ids.parts_table_status_item(partNumber, option)}
                  style={styles.statusDropdownItem}
                  onPress={() => {
                    onStatusChange?.(option);
                    setStatusModalVisible(false);
                  }}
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
    </View>
  );
});

const PartsTableView = ({
  data = [],
  RegistrycartCounter = {},
  handleIncrement,
  handleDecrement,
  handleAddPress,
  handleManualChange,
  onDeletePress,
  editingPartNumber,
  setEditingPartNumber,
  navigateToPartsDetails,
  counterKeyField = 'part_number',
  getCounterKey,
  hasSearched,
  isSearching,
  screenName,
  onSerialCheck,
  partSerialChecksApiData,
  onEditCost,
  loadMore,
  loadingMore,
  isWoCompleted,
  getStatus,
  onStatusChange,
  canEditStatus,
  refreshing = false,
  onRefresh,
  isReadOnly,
  // Qty the WO already has of a part (Parts Catalog opened from Registry),
  // counted toward the over-stock check.
  getSavedQty,
}) => {
  const isSavingCart = usePartsStore((state) => state.isSavingCart);

  // Over-stock warning, same as PartsCatalogCard's list view: once per part per
  // screen visit, on the first change that leaves the quantity above stock
  // (even if it was already above: 5 in stock, 6 saved, 6 -> 7 warns). Parts
  // acknowledged with Continue are remembered here by counter key.
  const [stockModal, setStockModal] = useState({ visible: false, message: '', onProceed: null });
  const stockAckRef = useRef(new Set());
  const closeStockModal = useCallback(() => setStockModal(prev => ({ ...prev, visible: false })), []);

  const getKey = useCallback(
    (item) => String(getCounterKey ? getCounterKey(item) : item?.[counterKeyField]),
    [getCounterKey, counterKeyField],
  );

  const getQty = useCallback(
    (item) => RegistrycartCounter?.[getKey(item)]?.count || 0,
    [getKey, RegistrycartCounter],
  );

  const warnAndProceed = useCallback((item, onProceed) => {
    const stock = item?.quantity_on_hand;
    setStockModal({
      visible: true,
      message: stock < 1
        ? `Out of stock,\n Are you sure you want to add it?`
        : `You are trying to add more than the available stock. Only ${stock} are in stock. Continue anyway?`,
      onProceed: () => {
        stockAckRef.current.add(getKey(item));
        onProceed();
      },
    });
  }, [getKey]);

  const crossesStock = useCallback((item, nextQty) => {
    const stock = item?.quantity_on_hand;
    const savedQty = getSavedQty?.(item) || 0;
    // Only on an increase: clearing / lowering the box (blur sends '0') must
    // not warn just because savedQty alone is already over stock.
    return !isReadOnly && stock != null && nextQty > getQty(item) &&
      nextQty + savedQty > stock && !stockAckRef.current.has(getKey(item));
  }, [isReadOnly, getKey, getQty, getSavedQty]);

  const handleIncrementGuarded = useCallback((item) => {
    if (crossesStock(item, getQty(item) + 1)) {
      warnAndProceed(item, () => handleIncrement(item));
      return;
    }
    handleIncrement(item);
  }, [crossesStock, getQty, warnAndProceed, handleIncrement]);

  const handleAddPressGuarded = useCallback((item) => {
    if (crossesStock(item, 1)) {
      warnAndProceed(item, () => handleAddPress(item));
      return;
    }
    handleAddPress(item);
  }, [crossesStock, warnAndProceed, handleAddPress]);

  const handleManualChangeGuarded = useCallback((item, text) => {
    if (crossesStock(item, Number(text))) {
      warnAndProceed(item, () => handleManualChange(item, text));
      return;
    }
    handleManualChange(item, text);
  }, [crossesStock, warnAndProceed, handleManualChange]);
  const canEditCart = getRolePermission('parts.cart.edit') && !isWoCompleted && !isSavingCart;
  // Reactive - this view is memoized, so a getState() read would hold the
  // pre-fetch value for the life of the mount. See PartsCatalogCard.
  const canViewPartsDetails = useRolePermission('parts.details.view');
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  // scrollAreaWidth = container inner width minus the sticky cart column
  // subtract 2×scale(8) for container margin and 2 for container borderWidth
  const scrollAreaWidth = width - 2 * scale(8) - 2 - CART_COL_WIDTH;
  const descWidth = isTablet()
    ? scrollAreaWidth - PART_WIDTH - WHS_WIDTH - STOCK_WIDTH - NET_PRICE_WIDTH - (screenName === 'Registry' ? EXT_PRICE_WIDTH : 0) - STATUS_WIDTH - 20
    : isLandscape
    ? width * 0.6
    : DESC_WIDTH;

  const headerScrollRef = useRef(null);
  const contentScrollRef = useRef(null);
  const pendingRowHeights = useRef({});
  const rowHeightRafRef = useRef(null);
  const pendingSerialRowHeights = useRef({});
  const serialRowHeightRafRef = useRef(null);

  const [rowHeights, setRowHeights] = useState({});
  const [serialRowHeights, setSerialRowHeights] = useState({});
  const [expandedPart, setExpandedPart] = useState(null);

  const toggleExpand = useCallback((key) => {
    setExpandedPart(prev => (prev === key ? null : key));
  }, []);

  const handleRowLayout = useCallback((key, height) => {
    pendingRowHeights.current[key] = height;
    if (rowHeightRafRef.current) return;
    rowHeightRafRef.current = requestAnimationFrame(() => {
      rowHeightRafRef.current = null;
      const pending = pendingRowHeights.current;
      pendingRowHeights.current = {};
      setRowHeights(prev => {
        let changed = false;
        const next = { ...prev };
        for (const k in pending) {
          if (prev[k] !== pending[k]) { next[k] = pending[k]; changed = true; }
        }
        return changed ? next : prev;
      });
    });
  }, []);

  const handleContentScroll = useCallback((event) => {
    const x = event.nativeEvent.contentOffset.x;
    headerScrollRef.current?.scrollTo({ x, animated: false });
  }, []);

  const handleVerticalScrollEnd = useCallback((event) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isNearEnd = layoutMeasurement.height + contentOffset.y >= contentSize.height - 50;
    if (isNearEnd && loadMore) {
      loadMore();
    }
  }, [loadMore]);

  const handleSerialRowLayout = useCallback((partKey, serialKey, h) => {
    if (!pendingSerialRowHeights.current[partKey]) {
      pendingSerialRowHeights.current[partKey] = {};
    }
    pendingSerialRowHeights.current[partKey][serialKey] = h;
    if (serialRowHeightRafRef.current) return;
    serialRowHeightRafRef.current = requestAnimationFrame(() => {
      serialRowHeightRafRef.current = null;
      const pending = pendingSerialRowHeights.current;
      pendingSerialRowHeights.current = {};
      setSerialRowHeights(prev => {
        let changed = false;
        const next = { ...prev };
        for (const pk in pending) {
          for (const sk in pending[pk]) {
            if (prev[pk]?.[sk] !== pending[pk][sk]) {
              if (!next[pk]) next[pk] = { ...(prev[pk] ?? {}) };
              next[pk][sk] = pending[pk][sk];
              changed = true;
            }
          }
        }
        return changed ? next : prev;
      });
    });
  }, []);

  const renderSerialRows = useCallback((item) => {
    const partKey = (getCounterKey ? getCounterKey(item) : item?.[counterKeyField])?.toString();
    const serialId = item?.[counterKeyField];
    return (
      <View style={styles.serialContainer}>
        {item.data.map((serialItem, si) => {
          const isLastSerial = si === item.data.length - 1;
          const serialKey = serialItem.serialNo ?? si;
          const editCostVal =
            partSerialChecksApiData?.[serialId]?.[serialItem.serialNo]?.cost ??
            serialItem.edit_cost ?? '';
          const errorMsg =
            partSerialChecksApiData?.[serialId]?.[serialItem.serialNo]?.errorMsg;

          return (
            <View
              key={serialKey}
              style={[!isLastSerial && styles.serialRowBorder]}
              onLayout={(e) => handleSerialRowLayout(partKey, serialKey, e.nativeEvent.layout.height)}
            >
              <View style={styles.serialRow}>
                <View style={styles.serialContent}>
                  <Text style={styles.serialNo}>{serialItem.serialNo}</Text>
                </View>
              </View>

              {item.cost_method === '7' && (
                <View style={styles.costRow}>
                  <TextInput
                    testID={parts_test_ids.parts_table_cost_input(serialItem?.serialNo)}
                    accessible={true}
                    accessibilityLabel={parts_test_ids.parts_table_cost_input(serialItem?.serialNo)}
                    style={[styles.costInput, !!errorMsg && styles.costInputError]}
                    value={String(editCostVal)}
                    maxLength={10}
                    onChangeText={(cost) => onEditCost?.(cost, serialItem, item)}
                    placeholder="Enter Cost"
                    placeholderTextColor="#bbb"
                    keyboardType="decimal-pad"
                    editable={canEditCart}
                  />
                  <Text style={styles.costLabel}>/ {serialItem.cost}</Text>
                </View>
              )}
              {!!errorMsg && <Text style={styles.costError}>{errorMsg}</Text>}
            </View>
          );
        })}
      </View>
    );
  }, [counterKeyField, getCounterKey, partSerialChecksApiData, handleSerialRowLayout, onEditCost, canEditCart]);

  const safeData = Array.isArray(data) ? data : [];

  const rows = useMemo(() =>
    safeData.map((item, index) => {
      const counterKey = getCounterKey ? getCounterKey(item) : item?.[counterKeyField];
      const key = counterKey?.toString() ?? String(index);
      const qty = RegistrycartCounter?.[counterKey]?.count || 0;
      const isSerialPart =
        partsCostMethod.includes(item?.cost_method) && Array.isArray(item?.data) && item.data.length > 0;
      const isLast = index === safeData.length - 1;
      const netPrice = Number(item?.net_price ?? item?.unit_price ?? 0);
      const itemPrice = item?.line_item_count === qty
        ? Number(item?.extended_price ?? 0)
        : netPrice * qty;
      return { item, key, counterKey, qty, isSerialPart, isLast, netPrice, itemPrice };
    }),
  [safeData, getCounterKey, counterKeyField, RegistrycartCounter]);

  return (
    <View style={styles.container}>
      <ShowMessageModal
        messageModalVisible={stockModal.visible}
        showMessage={stockModal.message}
        centerMessage={true}
        multipleActions={true}
        primaryResponseButton="Continue"
        secondaryResponseButton="Cancel"
        primaryButtonIcon={CheckRing}
        secondaryButtonIcon={CloseRoundIcon}
        handleMessageModal={() => { closeStockModal(); stockModal.onProceed?.(); }}
        closeModal={closeStockModal}
      />
      {/* Sticky header — outside the vertical ScrollView so it never scrolls away */}
      <View style={styles.stickyHeaderRow}>
        <ScrollView
          horizontal
          ref={headerScrollRef}
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalScroll}
        >
          <View style={[styles.scrollableHeader, { minHeight: HEADER_HEIGHT, width: PART_WIDTH + descWidth + WHS_WIDTH + STOCK_WIDTH + NET_PRICE_WIDTH + (screenName === 'Registry' ? EXT_PRICE_WIDTH : 0) + STATUS_WIDTH + 20 }]}>
            <Text style={styles.headerPart} {...HEADER_CELL}>{renameText('Part Number')}</Text>
            <Text style={[styles.headerDesc, { width: descWidth }]} {...HEADER_CELL}>Description</Text>
            <Text style={styles.headerWhs} {...HEADER_CELL}>Warehouse</Text>
            <Text style={styles.headerStock} {...HEADER_CELL}>Stock</Text>
            <Text style={styles.headerNetPrice} {...HEADER_CELL}>Net Price</Text>
            {screenName === 'Registry' && <Text style={styles.headerExtPrice} {...HEADER_CELL}>Ext. Price</Text>}
            <Text style={styles.headerStatus} {...HEADER_CELL}>Status</Text>
          </View>
        </ScrollView>
        <View style={[styles.cartHeaderCell, { minHeight: HEADER_HEIGHT }]}>
          <Text style={styles.cartHeaderText} {...HEADER_CELL}>Cart</Text>
        </View>
      </View>

      {/* Outer vertical ScrollView — handles up/down scrolling for the entire table */}
      <ScrollView
        style={styles.verticalScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={handleVerticalScrollEnd}
        scrollEventThrottle={16}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          ) : undefined
        }
      >
        {safeData?.length === 0 && !isSearching && (
          <EmptyListView
            message={
              screenName === 'Registry'
                ? Strings.NO_CART_ITEMS
                : !hasSearched
                ? Strings.SEARCH_A_PART_NUMBER
                : Strings.NO_PARTS_FOUND_CAP
            }
          />
        )}
        <View style={styles.tableWrapper}>

          {/* LEFT: horizontal ScrollView for scrollable columns */}
          <ScrollView
            horizontal
            ref={contentScrollRef}
            onScroll={handleContentScroll}
            scrollEventThrottle={16}
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
            style={styles.horizontalScroll}
          >
            <View>
              {/* Rows */}
              {rows.length > 0 && (
                rows.map(({ item, key, isSerialPart, isLast, netPrice, itemPrice }) => {
                  const isExpanded = expandedPart === key;

                  return (
                    <View
                      key={key}
                      style={[styles.itemContainer, isLast && styles.lastItemContainer]}
                      onLayout={(e) => handleRowLayout(key, e.nativeEvent.layout.height)}
                    >
                      {isSerialPart ? (
                        <Pressable
                          testID={parts_test_ids.parts_table_row_expand(item?.part_number)}
                          accessible={true}
                          accessibilityLabel={parts_test_ids.parts_table_row_expand(item?.part_number)}
                          style={styles.rowContent}
                          onPress={() => toggleExpand(key)}
                        >
                          <Icon name={isExpanded ? 'chevron-down' : 'chevron-forward'} size={theme.iconSize.px14} color="black" style={styles.chevron} />
                          <Text style={styles.partNumber}>{item?.part_number}</Text>
                          <Text
                            testID={parts_test_ids.parts_table_description_link(item?.part_number)}
                            accessible={true}
                            accessibilityLabel={parts_test_ids.parts_table_description_link(item?.part_number)}
                            style={[styles.description, { width: descWidth }, !canViewPartsDetails && styles.descriptionPlain]}
                            onPress={canViewPartsDetails ? () => navigateToPartsDetails?.(item) : undefined}
                          >
                            {item?.description}
                          </Text>
                          <Text style={styles.whsText} {...FIT_CELL}>{item?.WhsCode ?? '-'}</Text>
                          <Text style={styles.stockText} {...FIT_CELL}>{item?.quantity_on_hand ?? '-'}</Text>
                          <Text style={styles.netPriceText} {...FIT_CELL}>${netPrice.toFixed(2)}</Text>
                          {screenName === 'Registry' && <Text style={styles.extPriceText} {...FIT_CELL}>${itemPrice.toFixed(2)}</Text>}
                          <View style={styles.statusCellWrapper} />
                        </Pressable>
                      ) : (
                        <View style={styles.rowContent}>
                          <Text style={styles.partNumber}>{item?.part_number}</Text>
                          <Text
                            testID={parts_test_ids.parts_table_description_link(item?.part_number)}
                            accessible={true}
                            accessibilityLabel={parts_test_ids.parts_table_description_link(item?.part_number)}
                            style={[styles.description, { width: descWidth }, !canViewPartsDetails && styles.descriptionPlain]}
                            onPress={canViewPartsDetails ? () => navigateToPartsDetails?.(item) : undefined}
                          >
                            {item?.description}
                          </Text>
                          <Text style={styles.whsText} {...FIT_CELL}>{item?.WhsCode ?? '-'}</Text>
                          <Text style={styles.stockText} {...FIT_CELL}>{item?.quantity_on_hand ?? '-'}</Text>
                          <Text style={styles.netPriceText} {...FIT_CELL}>${netPrice.toFixed(2)}</Text>
                          {screenName === 'Registry' && <Text style={styles.extPriceText} {...FIT_CELL}>${itemPrice.toFixed(2)}</Text>}
                          {screenName === 'Registry' && !canEditStatus?.(item) ? (
                            <Text style={styles.statusText} {...FIT_CELL}>{item?.LineStatus ?? '-'}</Text>
                          ) : (
                            <StatusCell
                              partNumber={item?.part_number}
                              status={getStatus?.(item)}
                              onStatusChange={(newStatus) => onStatusChange?.(item, newStatus)}
                              disabled={!canEditCart}
                            />
                          )}
                        </View>
                      )}
                      {isSerialPart && isExpanded && renderSerialRows(item)}
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>

          {/* RIGHT: sticky cart column — never scrolls horizontally */}
          <View style={[styles.cartSection, rows.length === 0 && { borderLeftWidth: 0 }]}>
            {rows.map(({ item, key, qty, isSerialPart, isLast }) => {
              const cellHeight = rowHeights[key];

              if (isSerialPart) {
                const partSerialHeights = serialRowHeights[key] ?? {};
                const isExpanded = expandedPart === key;
                return (
                  <View
                    key={key}
                    style={[
                      styles.cartCell,
                      styles.serialCartCell,
                      { height: cellHeight ?? ROW_HEIGHT },
                      isLast && styles.lastCartCell,
                    ]}
                  >
                    <View style={[{ height: ROW_HEIGHT }, styles.serialHeaderCartCell]}>
                      <CartItemCounter
                        handleAddPress={handleAddPress}
                        handleDecrement={handleDecrement}
                        handleIncrement={handleIncrement}
                        handleManualChange={handleManualChange}
                        onDeletePress={onDeletePress}
                        value={qty}
                        item={item}
                        setEditingPartNumber={setEditingPartNumber}
                        editingPartNumber={editingPartNumber}
                        containerStyle={styles.counterContainer}
                        floatingStyle={styles.counterFloating}
                        vertical
                        disable
                        isWoCompleted={isWoCompleted}
                      />
                    </View>
                    {isExpanded && item.data.map((serialItem, si) => {
                      const serialKey = serialItem.serialNo ?? si;
                      const serialDataKey = item?.[counterKeyField];
                      return (
                        <SerialCheckboxRow
                          key={serialKey}
                          serialItem={serialItem}
                          itemH={partSerialHeights[serialKey]}
                          isChecked={
                            !!serialItem.matched ||
                            !!partSerialChecksApiData?.[serialDataKey]?.[serialItem.serialNo]?.isChecked ||
                            (item.cost_method === '7' && !!(partSerialChecksApiData?.[serialDataKey]?.[serialItem.serialNo]?.cost ?? serialItem.edit_cost))
                          }
                          isLast={si === item.data.length - 1}
                          onSerialCheck={onSerialCheck}
                          item={item}
                          serialDataKey={serialDataKey}
                          isWoCompleted={isWoCompleted}
                        />
                      );
                    })}
                  </View>
                );
              }

              return (
                <View
                  key={key}
                  style={[
                    styles.cartCell,
                    { height: cellHeight ?? ROW_HEIGHT },
                    isLast && styles.lastCartCell,
                  ]}
                >
                  <CartItemCounter
                    handleAddPress={handleAddPressGuarded}
                    handleDecrement={handleDecrement}
                    handleIncrement={handleIncrementGuarded}
                    handleManualChange={handleManualChangeGuarded}
                    onDeletePress={onDeletePress}
                    value={qty}
                    item={item}
                    setEditingPartNumber={setEditingPartNumber}
                    editingPartNumber={editingPartNumber}
                    containerStyle={styles.counterContainer}
                    floatingStyle={styles.counterFloating}
                    vertical
                    isSerialPart={false}
                    onSerialCheck={onSerialCheck}
                    partNumber={item.part_number}
                    costMethod={item.cost_method}
                    description={item.description}
                    disable={partsCostMethod.includes(item?.cost_method)}
                    isWoCompleted={isWoCompleted}
                  />
                </View>
              );
            })}
          </View>
        </View>
        {loadingMore && (
          <Text style={styles.loadingMoreText}>Loading more...</Text>
        )}
      </ScrollView>
    </View>
  );
};

export default memo(PartsTableView);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    margin: scale(8),
    borderWidth: 1,
    borderRadius: 8,
    borderColor: '#ccc',
    overflow: 'hidden',
  },

  stickyHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    backgroundColor: '#f2f2f2',
  },

  verticalScroll: {
    flex: 1,
  },

  tableWrapper: {
    flexDirection: 'row',
  },

  // Left: horizontal scroll area
  horizontalScroll: {
    flex: 1,
  },

  scrollableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
    paddingHorizontal: 10,
  },

  headerPart: {
    width: PART_WIDTH,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
  },

  headerDesc: {
    width: DESC_WIDTH,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
  },

  headerWhs: {
    width: WHS_WIDTH,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
  },

  headerStock: {
    width: STOCK_WIDTH,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
  },

  headerNetPrice: {
    width: NET_PRICE_WIDTH,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
  },

  headerExtPrice: {
    width: EXT_PRICE_WIDTH,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
  },

  headerStatus: {
    width: STATUS_WIDTH,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
  },

  whsText: {
    width: WHS_WIDTH,
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
    color: '#333',
  },

  stockText: {
    width: STOCK_WIDTH,
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
    color: '#333',
  },

  netPriceText: {
    width: NET_PRICE_WIDTH,
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
    color: '#333',
    fontWeight: '700',
  },

  extPriceText: {
    width: EXT_PRICE_WIDTH,
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
    color: '#333',
  },

  statusText: {
    width: STATUS_WIDTH,
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
    color: '#333',
  },

  statusCellWrapper: {
    width: STATUS_WIDTH,
    alignItems: 'center',
  },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minWidth: STATUS_WIDTH - 10,
    maxWidth: STATUS_WIDTH,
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

  statusPillText: {
    flexShrink: 1,
    color: Colors.blue7,
    fontFamily: theme.fontFamily.medium,
    fontSize: isTablet() ? responsiveFont(7.5) : responsiveFont(12),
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
    fontSize: isTablet() ? responsiveFont(7.5) : responsiveFont(12),
    color: Colors.black,
  },

  statusDropdownItemTextSelected: {
    color: Colors.blue7,
    fontFamily: theme.fontFamily.bold,
  },

  itemContainer: {
    borderTopWidth: 1,
    borderColor: '#eee',
  },

  lastItemContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: ROW_HEIGHT,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  partNumber: {
    width: PART_WIDTH,
    fontSize: theme.fontSize.sm,
    marginLeft:5
  },

  description: {
    width: DESC_WIDTH,
    fontSize: theme.fontSize.sm,
    color: '#1a73e8',
    textDecorationLine: 'underline',
  },

  descriptionPlain: {
    color: '#333',
    textDecorationLine: 'none',
  },

  // Right: sticky cart column
  cartSection: {
    width: CART_COL_WIDTH,
    backgroundColor: '#fff',
    borderLeftWidth: 1,
    borderLeftColor: '#ccc',
  },

  cartHeaderCell: {
    backgroundColor: '#f2f2f2',
    justifyContent: 'center',
    alignItems: 'center',
    width: CART_COL_WIDTH,
  },

  cartHeaderText: {
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
  },

  cartCell: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(5),
    paddingVertical: 0,
  },

  serialCartCell: {
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingVertical: 0,
  },

  serialHeaderCartCell: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  serialCheckboxRow: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },

  serialCheckboxRowTop: {
    justifyContent: 'flex-start',
    paddingTop: 11,
  },

  serialCheckboxRowBorder: {
    // borderBottomWidth:1,
    borderBottomColor: '#c0c0c0',
  },

  checkboxWrapper: {
    transform: [{ scale: 1.5 }],
    marginRight: '5%',
  },

  checkboxBox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderRadius: 2,
    borderColor: '#dcdcdc',
    justifyContent: 'center',
    alignItems: 'center',
  },

  checkboxBoxChecked: {
    borderColor: Colors.blue7,
    backgroundColor: Colors.blue7,
  },

  lastCartCell: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  counterContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  counterFloating: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: CART_COL_WIDTH - scale(10),
  },

  chevron: {
    fontSize: theme.fontSize.lg,
    color: 'black',
    // marginLeft: 6,
  },

  serialContainer: {
    marginHorizontal: 4,
    marginBottom: 4,
    overflow: 'hidden',
  },

  serialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    // backgroundColor: '#f5f5f5',
    // borderBottomWidth: 0.5,
    borderBottomColor: '#ccc',
  },

  serialHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap:7
  },

  serialHeaderText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: isTablet() ? responsiveFont(7.5) : responsiveFont(13),
    color: Colors.black,
  },

  serialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  serialRowBorder: {
    // borderBottomWidth: 1,
    borderBottomColor: '#c0c0c0',
  },

  serialContent: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },

  serialNo: {
    fontSize: theme.fontSize.sm,
    fontWeight: '700',
    color: '#222',
  },

  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginTop:4
    // marginHorizontal: scale(8),
    // paddingVertical: scale(6),
    // gap: scale(6),
  },

  costInput: {
    borderWidth: 1,
    borderColor: '#dcdcdc',
    borderRadius: 8,
    fontSize: isTablet() ? responsiveFont(8) : 16,
    fontWeight: '500',
    color: '#222',
    // padding: isTablet() ? 4 : 6,
    width: isTablet() ? 100 : scale(100),
  },

  costInputError: {
    borderColor: '#e53935',
  },

  costLabel: {
    fontSize: isTablet() ? responsiveFont(8) : 16,
    fontWeight: '700',
    color: '#222',
    marginLeft:4
  },

  costError: {
    fontSize: scale(10),
    color: '#e53935',
    marginTop: scale(2),
    marginLeft: scale(8),
  },

  loadingMoreText: {
    textAlign: 'center',
    paddingVertical: 12,
    fontSize: theme.fontSize.sm,
    color: 'black',
    fontFamily: theme.fontFamily.medium,
  },
});
