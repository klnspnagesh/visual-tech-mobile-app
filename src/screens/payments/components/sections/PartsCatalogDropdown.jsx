import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  // ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import Strings from '../../../../utils/Strings';
import Search from '../../../workorder/search/Search';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../../assets/Images/save.svg';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import { notesTagsTypes, partsCostMethod } from '../../../../utils/constants';
import {
  getPartsDataAync,
  savePartsToCartAsync,
} from '../../../../services/PartsService';
import { generateUuiduuidv4 } from '../../../../services/Uuid';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import { getOne } from '../../../workflow/WorkFlowUtils/viewFormUtils';
import { MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import {
  getPartsByWarehouse,
  getAllWarehousesParts,
  applyPendingReservations,
} from '../../../../sqlDatabase/LocalDbComponents/DbParts';
import { getPendingReservationsByWarehouse } from '../../../../sqlDatabase/LocalDbComponents/DbRegistryCart';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import usePartsStore from '../../../../store/PartsStore';
import { showGlobalToast } from '../../../../utils/GlobalToast';
import CartItemCounter from '../../../../components/CartItemCounter';
import SerialCatalogCard from '../../../Parts/SerialCatalogCard';
import Icon from 'react-native-vector-icons/Ionicons';
import { renameText } from '../../../../Hooks/usePageNames';
import { addCatalogSelectionToCart } from '../../../estimate/data/proposalData';
import { CATALOG_TYPE } from '../../../catalogs/catalogTypes';

// Rows shown per search; the full catalog (paging, filters, serials) stays on the Parts screen.
const MAX_RESULTS = 50;
const SEARCH_DEBOUNCE_MS = 500;
// CartItemCounter's qty box takes up to 4 digits.
const MAX_QTY = 9999;
const LIST_MAX_H = 320;
const DROPDOWN_GAP = 4;
const SEARCH_ROW_MARGIN_BOTTOM = 8;

// Same key the Parts screen cart uses: one row per part per warehouse.
const rowKey = item => item.part_number + (item?.WhsCode || '');
const isSerialPart = item =>
  partsCostMethod.includes(String(item?.cost_method));
// Serials not already on a work order (matched ones are allocated; removing them is the
// Parts screen's job, not an add flow's).
const availableSerials = item =>
  (Array.isArray(item?.data) ? item.data : []).filter(s => !s.matched);
// Cost method 7 serials carry an edited cost; its starting value and limits follow
// PartsList.updateSerialChange / handleEditCost.
const isCostEditSerial = item => String(item?.cost_method) === '7';
const serialTotalCost = s =>
  Number(s?.cost || 0) + Number(s?.old_edit_cost || 0);
const countCheckedSerials = serials =>
  Object.values(serials).filter(s => s.isChecked).length;
const hasManufacturer = item =>
  item.manufacturer_code?.trim() !== '' &&
  item.manufacturer_description?.trim() !== '';

// Online: the catalog API. Offline: the locally synced parts, as PartsScreen.getPartsList does.
const searchCatalog = async (text, custNo) => {
  const network = await InternetConnectionCheck();
  if (!network) {
    const whsCode = useLoginDetailsStore.getState()[Strings.WAREHOUSECODE];
    let localRows = await getPartsByWarehouse(whsCode);
    let reservations = await getPendingReservationsByWarehouse(whsCode);
    if (localRows.length === 0) {
      localRows = await getAllWarehousesParts();
      reservations = {};
    }
    const q = text.toLowerCase();
    return applyPendingReservations(localRows, reservations)
      .map(row => ({ ...row, WhsCode: row.whs_code }))
      .filter(
        item =>
          item.part_number?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q),
      )
      .filter(hasManufacturer)
      .slice(0, MAX_RESULTS);
  }
  const customerObj = await getOne(
    'SELECT * FROM customer WHERE customer_id = ?',
    [MathTruncStringHandler(custNo)],
  );
  const res = await getPartsDataAync({
    itemNo: text,
    customer_interface_number: customerObj?.interface_number,
    pageNo: 1,
    pageSize: MAX_RESULTS,
  });
  return (Array.isArray(res) ? res : []).filter(hasManufacturer);
};

const CatalogRow = React.memo(
  ({
    item,
    count,
    onAdd,
    onIncrement,
    onDecrement,
    onSetCount,
    onDelete,
    editingPartNumber,
    setEditingPartNumber,
    onRowLayout,
    serialPicks,
    serialsOpen,
    onToggleSerials,
    onSerialCheck,
    onSerialCost,
  }) => {
    const key = rowKey(item);
    const serial = isSerialPart(item);
    const price = Number(item?.net_price ?? item?.unit_price ?? 0);
    const serials = availableSerials(item);
    return (
      <View
        style={styles.rowContainer}
        testID={payments_test_ids.invoice_card_parts_catalog_row(key)}
      >
        {/* Measured for the list's whole-row height, so it excludes the serial bar and list below. */}
        <View style={styles.row} onLayout={onRowLayout}>
          <View style={styles.rowBody}>
            <Text style={styles.rowTitle} numberOfLines={1}>
              {item?.manufacturer_description || item?.part_number}
            </Text>
            <Text style={styles.rowMeta} numberOfLines={1}>
              Part # : {item?.part_number}
              {item?.WhsCode ? `  ·  Whs : ${item.WhsCode}` : ''}
            </Text>
            {/* {!!item?.description && (
          <Text style={styles.rowMeta} numberOfLines={1}>{item.description}</Text>
        )} */}
            <Text style={styles.rowPrice}>
              ${price.toFixed(2)}
              <Text style={styles.rowMeta}>{`   ${
                item?.quantity_on_hand ?? 0
              } in Stock`}</Text>
            </Text>
          </View>
          {/* The Parts screen's own counter: + to add, then delete / - / qty / +. For a serial
            part, + opens its serials and the qty is read-only (as on the Parts screen). */}
          <CartItemCounter
            containerStyle={styles.counterInFlow}
            floatingStyle={styles.counterInFlow}
            item={item}
            value={count}
            disable={serial && count > 0}
            handleAddPress={serial ? onToggleSerials : onAdd}
            handleIncrement={onIncrement}
            handleDecrement={onDecrement}
            handleManualChange={onSetCount}
            onDeletePress={onDelete}
            editingPartNumber={editingPartNumber}
            setEditingPartNumber={setEditingPartNumber}
          />
        </View>
        {/* A serial part's qty comes from its checked serials; this bar opens them. */}
        {serial && (
          <Pressable
            style={styles.serialBar}
            onPress={() => onToggleSerials(item)}
            hitSlop={4}
            testID={payments_test_ids.invoice_card_parts_catalog_serial_toggle(
              key,
            )}
            accessible={true}
            accessibilityLabel={payments_test_ids.invoice_card_parts_catalog_serial_toggle(
              key,
            )}
          >
            <Text style={styles.serialBarText}>
              {`${renameText('Serial Parts')}${count > 0 ? ` · ${count} selected` : ''}`}
            </Text>
            <Icon
              name={serialsOpen ? 'chevron-up' : 'chevron-down'}
              size={theme.iconSize.xs}
              color={Colors.blue7}
            />
          </Pressable>
        )}
        {serial && serialsOpen && (
          <View style={styles.serialList}>
            {serials.length === 0 ? (
              <Text style={styles.emptyText}>
                {renameText(Strings.NO_SERIAL_PARTS_TO_ADD)}
              </Text>
            ) : (
              serials.map((s, index) => {
                const pick = serialPicks?.[s.serialNo];
                return (
                  <SerialCatalogCard
                    key={s.serialNo ?? index}
                    serialNo={s.serialNo}
                    isLastItem={index === serials.length - 1}
                    checked={!!pick?.isChecked}
                    cost={s.cost}
                    editCost={pick?.cost ?? ''}
                    defaultEditCost={s.edit_cost}
                    costMethod={String(item.cost_method)}
                    costErrorMsg={pick?.errorMsg}
                    onPress={() => onSerialCheck(item, s)}
                    onChangeText={cost => onSerialCost(item, s, cost)}
                    titleStyle={styles.serialNoText}
                  />
                );
              })
            )}
          </View>
        )}
      </View>
    );
  },
);


const PartsCatalogDropdown = ({
  sono,
  // Set when Collect Payment was opened from an estimate: parts go on the
  // estimate's cart, not on a work order (sono is the estimate's number then).
  estimateId,
  custNo,
  onListTouch,
  onOverlayHeightChange,
  accessory,
}) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [picked, setPicked] = useState(new Map());
  // Row keys whose serial list is open.
  const [openSerialKeys, setOpenSerialKeys] = useState({});
  const debounceRef = useRef(null);
  const searchIdRef = useRef(0);

  useEffect(() => () => clearTimeout(debounceRef.current), []);


  const onListTouchRef = useRef(onListTouch);
  onListTouchRef.current = onListTouch;
  const holdListTouch = useCallback(() => onListTouchRef.current?.(true), []);
  const releaseListTouch = useCallback(
    () => onListTouchRef.current?.(false),
    [],
  );
  useEffect(() => {
    if (!open) releaseListTouch();
    return releaseListTouch;
  }, [open, releaseListTouch]);


  const [searchRowHeight, setSearchRowHeight] = useState(0);
  const [dropdownHeight, setDropdownHeight] = useState(0);
  const onOverlayHeightChangeRef = useRef(onOverlayHeightChange);
  onOverlayHeightChangeRef.current = onOverlayHeightChange;
  const handleSearchRowLayout = useCallback(
    e => setSearchRowHeight(e.nativeEvent.layout.height),
    [],
  );
  const handleDropdownLayout = useCallback(
    e => setDropdownHeight(e.nativeEvent.layout.height),
    [],
  );
  const dropdownExtra =
    open && dropdownHeight > 0 ? DROPDOWN_GAP + dropdownHeight : 0;
  const overlayHeight = dropdownExtra > 0 ? searchRowHeight + dropdownExtra : 0;
  useEffect(() => {
    onOverlayHeightChangeRef.current?.(overlayHeight);
  }, [overlayHeight]);
  useEffect(() => () => onOverlayHeightChangeRef.current?.(0), []);

  const handleSearchChange = useCallback(
    text => {
      setQuery(text);
      setOpen(true);
      clearTimeout(debounceRef.current);
      const q = text.trim();
      searchIdRef.current += 1;
      if (!q) {
        setResults([]);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const requestId = searchIdRef.current;
      debounceRef.current = setTimeout(() => {
        searchCatalog(q, custNo)
          .then(list => requestId === searchIdRef.current && setResults(list))
          .catch(() => requestId === searchIdRef.current && setResults([]))
          .finally(
            () => requestId === searchIdRef.current && setIsLoading(false),
          );
      }, SEARCH_DEBOUNCE_MS);
    },
    [custNo],
  );

  const addItem = useCallback(item => {
    setPicked(prev => new Map(prev).set(rowKey(item), { item, count: 1 }));
  }, []);

  // Handlers take the catalog item, as CartItemCounter calls them.
  const incrementItem = useCallback(item => {
    const key = rowKey(item);
    setPicked(prev => {
      const cur = prev.get(key);
      if (!cur || cur.count >= MAX_QTY) return prev;
      return new Map(prev).set(key, { ...cur, count: cur.count + 1 });
    });
  }, []);

  const decrementItem = useCallback(item => {
    const key = rowKey(item);
    setPicked(prev => {
      const cur = prev.get(key);
      if (!cur) return prev;
      const next = new Map(prev);
      if (cur.count <= 1) next.delete(key);
      else next.set(key, { ...cur, count: cur.count - 1 });
      return next;
    });
  }, []);

  const deleteItem = useCallback(item => {
    const key = rowKey(item);
    setPicked(prev => {
      if (!prev.has(key)) return prev;
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  }, []);

  // Typing: a number sets the qty; empty or 0 drops the part (CartItemCounter keeps the
  // box on screen while it is being edited, and sends '0' on blur when left empty).
  const setItemCount = useCallback((item, text) => {
    const key = rowKey(item);
    const num = parseInt(text, 10);
    setPicked(prev => {
      const next = new Map(prev);
      if (!isNaN(num) && num > 0)
        next.set(key, { item, count: Math.min(num, MAX_QTY) });
      else if (text === '' || num === 0) next.delete(key);
      else return prev;
      return next;
    });
  }, []);

  const toggleSerials = useCallback(item => {
    const key = rowKey(item);
    setOpenSerialKeys(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  // Writes a serial part's serial picks; the entry is dropped once nothing is left in it.
  const setSerialPicks = (prev, item, serials) => {
    const key = rowKey(item);
    const next = new Map(prev);
    if (Object.keys(serials).length === 0) next.delete(key);
    else next.set(key, { item, count: countCheckedSerials(serials), serials });
    return next;
  };

  const checkSerial = useCallback((item, s) => {
    setPicked(prev => {
      const serials = { ...(prev.get(rowKey(item))?.serials || {}) };
      if (serials[s.serialNo]?.isChecked) {
        delete serials[s.serialNo];
      } else {
        serials[s.serialNo] = {
          isChecked: true,
          ...(isCostEditSerial(item) && { cost: serialTotalCost(s) }),
        };
      }
      return setSerialPicks(prev, item, serials);
    });
  }, []);

  // Cost method 7: same input rule and limits as PartsList.handleEditCost. A valid cost
  // above 0 checks the serial; an invalid one keeps its checked state and shows the error.
  const editSerialCost = useCallback((item, s, cost) => {
    if (!/^\d{0,2}\.?\d{0,2}$/.test(cost)) return;
    let errorMsg = '';
    if (Number(cost) > serialTotalCost(s)) {
      errorMsg = 'New edit cost must be less than or equal to total cost';
    } else if (Number(cost) < Number(s?.edit_cost || 0)) {
      errorMsg = 'Edit cost cannot be lesser than prevoius edit cost';
    }
    setPicked(prev => {
      const serials = { ...(prev.get(rowKey(item))?.serials || {}) };
      const cur = serials[s.serialNo] || {};
      serials[s.serialNo] = {
        ...cur,
        cost,
        errorMsg,
        isChecked: errorMsg ? !!cur.isChecked : Number(cost) > 0,
      };
      return setSerialPicks(prev, item, serials);
    });
  }, []);

  // The list shows whole rows only: its height is snapped down to a multiple of the first
  // row's height (rows share one layout), so the last visible row is never cut in half.
  // Until a row is measured it falls back to LIST_MAX_H.
  const [rowHeight, setRowHeight] = useState(0);
  const handleRowLayout = useCallback(
    e => setRowHeight(e.nativeEvent.layout.height),
    [],
  );
  const listMaxHeight =
    rowHeight > 0
      ? Math.max(1, Math.floor(LIST_MAX_H / rowHeight)) * rowHeight
      : LIST_MAX_H;

  // FlashList fills its parent (flex: 1) and ignores maxHeight, so it gets an explicit height:
  // its content height, capped at listMaxHeight. The height is kept with the results it was
  // measured for, so new results start at listMaxHeight instead of the previous list's height.
  const [measured, setMeasured] = useState({ list: null, height: 0 });
  const handleContentSizeChange = useCallback(
    (_w, h) => setMeasured({ list: results, height: h }),
    [results],
  );
  const contentHeight = measured.list === results ? measured.height : 0;
  const listHeight =
    contentHeight > 0 ? Math.min(listMaxHeight, contentHeight) : listMaxHeight;

  // Part number whose qty box has focus (CartItemCounter's own editing flag).
  const [editingPartNumber, setEditingPartNumber] = useState(null);

  // Rows hold no local state, so FlashList can recycle them; serial rows have an extra bar.
  const getItemType = useCallback(
    item => (isSerialPart(item) ? 'serial' : 'part'),
    [],
  );
  const listExtraData = useMemo(
    () => ({ picked, openSerialKeys, editingPartNumber }),
    [picked, openSerialKeys, editingPartNumber],
  );
  const renderCatalogRow = useCallback(
    ({ item, index }) => (
      <CatalogRow
        onRowLayout={index === 0 ? handleRowLayout : undefined}
        item={item}
        count={picked.get(rowKey(item))?.count ?? 0}
        onAdd={addItem}
        onIncrement={incrementItem}
        onDecrement={decrementItem}
        onSetCount={setItemCount}
        onDelete={deleteItem}
        editingPartNumber={editingPartNumber}
        setEditingPartNumber={setEditingPartNumber}
        serialPicks={picked.get(rowKey(item))?.serials}
        serialsOpen={!!openSerialKeys[rowKey(item)]}
        onToggleSerials={toggleSerials}
        onSerialCheck={checkSerial}
        onSerialCost={editSerialCost}
      />
    ),
    [
      handleRowLayout,
      picked,
      addItem,
      incrementItem,
      decrementItem,
      setItemCount,
      deleteItem,
      editingPartNumber,
      openSerialKeys,
      toggleSerials,
      checkSerial,
      editSerialCost,
    ],
  );

  const closeDropdown = useCallback(() => {
    clearTimeout(debounceRef.current);
    searchIdRef.current += 1;
    Keyboard.dismiss();
    setQuery('');
    setResults([]);
    setIsLoading(false);
    setPicked(new Map());
    setOpenSerialKeys({});
    setEditingPartNumber(null);
    setOpen(false);
  }, []);

  // Entries with nothing to save (a serial part whose only pick is an invalid cost) are left out.
  const toSave = Array.from(picked.values()).filter(p => p.count > 0);
  const hasCostError = Array.from(picked.values()).some(p =>
    Object.values(p.serials || {}).some(s => s.errorMsg),
  );

  // Same save as the estimate Registry tab's catalog hand-back.
  const saveToEstimateCart = async () => {
    setIsSaving(true);
    try {
      const result = await addCatalogSelectionToCart(estimateId, {
        type: CATALOG_TYPE.PARTS,
        items: toSave.map(({ item, count }) => ({ ...item, line_item_count: count })),
      });
      if (!result?.success) {
        showGlobalToast(result?.message || renameText('Parts could not be added.'));
        return;
      }
      closeDropdown();
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (isSaving || hasCostError || toSave.length === 0) return;
    if (estimateId != null) {
      await saveToEstimateCart();
      return;
    }
    const userId =
      useLoginDetailsStore.getState()?.[Strings.USERINTERFACENUMBER];

    const payload = toSave.map(({ item, count, serials }) => ({
      itemno: item.part_number,
      description: item.description,
      whscode: item.WhsCode,
      cost_method: item.cost_method,
      ...(isSerialPart(item)
        ? {
            serialnumbers: [
              {
                checked_serialnumbers: Object.entries(serials || {})
                  .filter(([, s]) => s.isChecked)
                  .map(([serialNo, s]) => ({
                    SerialNo: serialNo,
                    matched: true,
                    cost: s.cost,
                  })),
                unchecked_serialnumbers: [],
              },
            ],
          }
        : { lineStatus: item.LineStatus, serialnumbers: [] }),
      qtyshipped: count,
      schrowid: 0,
      reference_type: String(notesTagsTypes.work_order),
      userid: userId,
      wono: String(sono),
      interface_number: '0',
      line_item_id: 0,
    }));
    setIsSaving(true);
    try {
      const response = await savePartsToCartAsync(
        payload,
        await generateUuiduuidv4(),
      );
      if (response?.success === false) {
        showGlobalToast(
          response?.message ||
            renameText('Parts could not be added. They will retry when synced.'),
        );
        return;
      }
      closeDropdown();
      usePartsStore.getState().notifyPartsChanged(sono);
    } finally {
      setIsSaving(false);
    }
  };

  const pickedCount = toSave.length;
  const showClose = open || pickedCount > 0;
  // const saveDisabled = isSaving || hasCostError || pickedCount === 0;
  // Save only appears once a part is picked from search; until then the search fills the row.
  const showSave = pickedCount > 0 || isSaving;
  const saveDisabled = isSaving || hasCostError;

  return (
    <View
      style={[
        styles.wrapper,
        dropdownExtra > 0 && {
          height: overlayHeight,
          marginBottom: SEARCH_ROW_MARGIN_BOTTOM - dropdownExtra,
        },
      ]}
    >
      <View style={styles.searchRow} onLayout={handleSearchRowLayout}>
        <View style={styles.searchContainer}>
          <Search
            value={query}
            width={'100%'}
            onChangeText={handleSearchChange}
            onFocus={() => setOpen(true)}
            placeholder="Catalog search"
            backgroundColor={Colors.white}
            inputStyle={styles.searchInput}
            borderWidth={1}
            borderColor={Colors.shadowColor}
            borderBottomWidth={4}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
            automationTestId={payments_test_ids.invoice_card_parts_search_input}
          />
          {showClose && (
            <View style={styles.searchRightActions} pointerEvents="box-none">
              <Pressable
                onPress={closeDropdown}
                style={styles.searchActionBtn}
                hitSlop={4}
                testID={payments_test_ids.invoice_card_parts_catalog_close}
                accessible={true}
                accessibilityLabel={
                  payments_test_ids.invoice_card_parts_catalog_close
                }
              >
                <CloseMainIcon
                  width={theme.iconSize.base}
                  height={theme.iconSize.base}
                />
              </Pressable>
            </View>
          )}
        </View>
        {/* Replaces the "Add N parts" button under the list; hidden until a part is picked. */}
        {showSave && (
          <Pressable
            onPress={handleSave}
            disabled={saveDisabled}
            hitSlop={8}
            style={[styles.saveIconBtn, saveDisabled && !isSaving && styles.disabled]}
            testID={payments_test_ids.invoice_card_parts_catalog_save}
            accessible={true}
            accessibilityLabel={payments_test_ids.invoice_card_parts_catalog_save}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={Colors.blue7} />
            ) : (
              <SaveIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
            )}
          </Pressable>
        )}
        {accessory}
      </View>

      {open && (
        <View
          style={[styles.dropdown, { top: searchRowHeight + DROPDOWN_GAP }]}
          onLayout={handleDropdownLayout}
        >
          {isLoading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator size="small" color={Colors.blue7} />
            </View>
          ) : (
            <FlashList
              style={{ height: listHeight }}
              data={results}
              renderItem={renderCatalogRow}
              keyExtractor={rowKey}
              getItemType={getItemType}
              extraData={listExtraData}
              onContentSizeChange={handleContentSizeChange}
              nestedScrollEnabled
              persistentScrollbar
              showsVerticalScrollIndicator
              keyboardShouldPersistTaps="handled"
              onTouchStart={holdListTouch}
              onTouchEnd={releaseListTouch}
              onTouchCancel={releaseListTouch}
              onScrollEndDrag={releaseListTouch}
              // Blur a focused qty box before its row scrolls out and is recycled for another part.
              onScrollBeginDrag={editingPartNumber ? Keyboard.dismiss : undefined}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  {renameText(query.trim()
                    ? 'No parts found'
                    : 'Type a part number or description')}
                </Text>
              }
            />
            /* <ScrollView
              style={{ maxHeight: listMaxHeight }}
              nestedScrollEnabled
              persistentScrollbar
              showsVerticalScrollIndicator
              keyboardShouldPersistTaps="handled"
              onTouchStart={holdListTouch}
              onTouchEnd={releaseListTouch}
              onTouchCancel={releaseListTouch}
              onScrollEndDrag={releaseListTouch}
            >
              {results.length === 0 ? (
                <Text style={styles.emptyText}>
                  {query.trim()
                    ? 'No parts found'
                    : 'Type a part number or description'}
                </Text>
              ) : (
                results.map((item, index) => (
                  <CatalogRow
                    key={rowKey(item)}
                    onRowLayout={index === 0 ? handleRowLayout : undefined}
                    item={item}
                    count={picked.get(rowKey(item))?.count ?? 0}
                    onAdd={addItem}
                    onIncrement={incrementItem}
                    onDecrement={decrementItem}
                    onSetCount={setItemCount}
                    onDelete={deleteItem}
                    editingPartNumber={editingPartNumber}
                    setEditingPartNumber={setEditingPartNumber}
                    serialPicks={picked.get(rowKey(item))?.serials}
                    serialsOpen={!!openSerialKeys[rowKey(item)]}
                    onToggleSerials={toggleSerials}
                    onSerialCheck={checkSerial}
                    onSerialCost={editSerialCost}
                  />
                ))
              )}
            </ScrollView> */
          )}
          
        </View>
      )}
    </View>
  );
};

export default PartsCatalogDropdown;

const styles = StyleSheet.create({
  // Above the part cards after it, which the dropdown floats over.
  wrapper: {
    marginBottom: SEARCH_ROW_MARGIN_BOTTOM,
    zIndex: 10,
    elevation: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchContainer: {
    flex: 1,
    position: 'relative',
  },
  searchInput: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
  },
  searchRightActions: {
    position: 'absolute',
    right: 8,
    top: 0,
    bottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchActionBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 3,
  },
  dropdown: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 10,
    elevation: 6,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    overflow: 'hidden',
  },
  emptyContainer: {
    minHeight: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray6,
    padding: 12,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  rowMeta: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.px11,
    color: Colors.gray6,
  },
  rowPrice: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginTop: 2,
  },
  counterInFlow: {
    flex: 0,
    position: 'relative',
  },
  rowContainer: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  serialBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingBottom: 6,
  },
  serialBarText: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.px13,
    color: Colors.blue7,
  },
  // Serial numbers use the "Serial Parts" bar's font and size; 'normal' drops the card's bold.
  serialNoText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.px13,
    fontWeight: 'normal',
  },
  serialList: {
    marginHorizontal: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
  },
  disabled: {
    opacity: 0.35,
  },
  saveIconBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: theme.iconSize.sm,
  },
  saveBtn: {
    margin: 8,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.blue7,
    alignItems: 'center',
  },
  saveText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.white,
  },
});
