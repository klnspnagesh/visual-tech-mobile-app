import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import {theme} from '../../theme';
import { alignProps, FlexProps, JustifyContentProps, RegistryCategories } from '../../utils/Values';
import CartIcon from '../../assets/Images/CartFilled.svg';
import ListIcon from '../../assets/Images/RowView.svg';
import GridIcon from '../../assets/Images/TableView.svg';
import QrIcon from '../../assets/Images/QrCode.svg';
import CollectPaymentIcon from '../../assets/Images/InvoiceFilled.svg';
import IncurredExpensesQRModal from '../payments/PaymentModals/IncurredExpensesQRModal';
import { SubNavigation } from '../../navigation/SubNavigation';
import AddCartItemModal from '../../Models/AddCartModal';
import Colors from '../../utils/Colors';
import { EventRegister } from 'react-native-event-listeners';
import Strings from '../../utils/Strings';
import { saveRegistryCartChangesAsync, getRegistryDataAync } from '../../services/PartsService';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import { getRegistryCartItems, cacheRegistryCartSnapshot, getRegistryCartSnapshot, applyRegistryCartChangesToSnapshot, applyRegistryPayloadToItems, updateRegistryCartItemCount } from '../../sqlDatabase/LocalDbComponents/DbRegistryCart';
import { getUnsyncedRegistryCartEdits, checkForExistedTransaction, UpdateReqBodyInTransactionBasedOnClientId } from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import useRegistryStore from '../../store/RegistryStore';
import usePartsStore from '../../store/PartsStore';
import {useIsFocused } from '@react-navigation/native';
import { notesTagsTypes, partsCostMethod, PARTSSCREEN, APPLY_COLLECT_PAYMENTS /* , completedStatus */ } from '../../utils/constants';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import PartsIcon from '../../assets//Images/parts_add.svg';
import PartsCancelDiscardModal from '../Parts/modal/PartsCancelDiscardModal';
import SaveIcon from '../../assets/Images/save.svg';
import CartList from '../Parts/CartList';
import { useLoginDetailsStore } from '../../store/globalStore';
import { registry_test_ids } from '../../utils/AutomationTestId';
import { getRolePermission } from '../../utils/rolePermissions';
import useIsConnected from '../../components/atoms/useIsConnected';
import TabWalkthrough from '../../components/organisms/walkthrough/TabWalkthrough';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { REGISTRY_TOUR_ID, REGISTRY_WALKTHROUGH_STEPS } from './RegistryWalkthrough';

// In work order details the page tour runs only while the Registry tab is on
// show (TabWalkthrough).
const Registry = ({ navigation, route /* , isReadOnly, onReadOnlyPress */ }) => {
  const { RegistrycartCounter, RegistrypartSerialChecksApiData, RegistryHandleBulkDataCartCounter, RegistrySetPartSerialChecksApiData } = useRegistryStore();
  const { handleBulkDataCartCounter, partsViewMode, setPartsViewMode } = usePartsStore();
  const canAddToCart = getRolePermission('parts.cart.add');
  const canSaveCart = getRolePermission('parts.cart.save');
  // const isWoCompleted = completedStatus.includes(route?.params?.woObject?.status);
  const isFocused = useIsFocused()
  const isConnected = useIsConnected();
  const iconSizeValue = 24;
  const [addCartModal, setAddCartModal] = useState(false);
  const [CartViewExpanded, setCartViewExpanded] = useState(true);
  const [ProposalViewExpanded, setProposalViewExpanded] = useState(true);
  const [productData, setProductData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [isRefresh, setIsRefresh] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [disableSave, setDisableSave] = useState(false);
  const [hideSaveIcon, setHideSaveIcon] = useState(false)
  const [navWarningModalVisible, setNavWarningModalVisible] = useState(false);
  const [qrModalVisible, setQrModalVisible] = useState(false);
  // The page tour waits for the first cart load (loading starts false, so it
  // can't tell on its own).
  const [cartLoaded, setCartLoaded] = useState(false);
  const paymentTourRef = useWalkthroughTarget(REGISTRY_TOUR_ID, 'payment');
  const cartTourRef = useWalkthroughTarget(REGISTRY_TOUR_ID, 'cart');
  const viewTourRef = useWalkthroughTarget(REGISTRY_TOUR_ID, 'view');
  const saveTourRef = useWalkthroughTarget(REGISTRY_TOUR_ID, 'save');
  const addPartsTourRef = useWalkthroughTarget(REGISTRY_TOUR_ID, 'addParts');
  const viewMode = partsViewMode;
  const setViewMode = setPartsViewMode;

  const showRegistryCollapseHandle = () => {
    const shouldExpandAll = !(CartViewExpanded && ProposalViewExpanded);
    setCartViewExpanded(shouldExpandAll);
    setProposalViewExpanded(shouldExpandAll);
  };

  const showRegistryCollapseHandleRef = useRef(showRegistryCollapseHandle);
  showRegistryCollapseHandleRef.current = showRegistryCollapseHandle;
  const navWarningDiscardRef = useRef(null);

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_ALL_REGISTRY',
      _newStatus => {
        showRegistryCollapseHandleRef.current();
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, []);

  useEffect(() => {
    const sub = EventRegister.addEventListener('REGISTRY_SHOW_ADD_MODAL', () => {
      navWarningDiscardRef.current = () => navigation.goBack();
      setNavWarningModalVisible(true);
    });
    return () => EventRegister.removeEventListener(sub);
  }, []);

  const funExpand = item => {
    switch (item) {
      case RegistryCategories.CART:
        setCartViewExpanded(!CartViewExpanded);
        break;
      case RegistryCategories.PROPOSALS:
        setProposalViewExpanded(!ProposalViewExpanded);
        break;
      default:
        break;
    }
  };

  const handleNavigation = (selectedType) => {
    setAddCartModal(false);
    const params = selectedType === PARTSSCREEN ? { ...route?.params, fromRegistry: true } : route?.params;
    if (hideSaveIcon) {
      navWarningDiscardRef.current = () => SubNavigation({ to: selectedType, params, navigation });
      setNavWarningModalVisible(true);
      return;
    }
    SubNavigation({
      to: selectedType,
      params,
      navigation: navigation,
    });
  }

  const toggleAddCartModal = () => {
    // if (isReadOnly) return onReadOnlyPress?.();
    if (hideSaveIcon) {
      navWarningDiscardRef.current = () => SubNavigation({ to: PARTSSCREEN, params: { ...route?.params, fromRegistry: true }, navigation });
      setNavWarningModalVisible(true);
      return;
    }
    SubNavigation({
      to: PARTSSCREEN,
      params: { ...route?.params, fromRegistry: true },
      navigation: navigation,
    });
  };

const prepopulateCart = (apiData) => {
  // Create an object with the required shape
  const bulkCart = apiData.reduce((acc, item) => {
    acc[item.line_item_id] = {
      count: item.line_item_count || 0,
      description: item.description || "",
      // optional: other fields if needed
      isChange: false,
      costMethod: String(item.cost_method || ''),
      lineItemId: item.line_item_id,
      part_number: item.part_number,
      whscode: item.WhsCode || '',
      lineStatus: item.LineStatus,
    };
    return acc;
  }, {});
  RegistryHandleBulkDataCartCounter({type:"BULK_DATA", data:bulkCart});
  RegistrySetPartSerialChecksApiData({});
};

  const getPartsinCartList = async (isLoad) => {
    setLoading(isLoad);
    const interface_number =
      route?.params?.interfacenumber
    ;

    try {
      const network = await InternetConnectionCheck();
      if (!network) {
        // Offline: the server can't be refreshed, so rebuild from what's
        // cached locally — the last successful online response (see
        // cacheRegistryCartSnapshot below) layered with any parts added
        // locally while offline (queued in the parts_cart Transactions row)
        // that haven't synced yet. Reading from the snapshot/pending tables
        // instead of the in-memory list means this also works on a screen
        // that mounts fresh while already offline.
        const [snapshot, pendingItems] = await Promise.all([
          getRegistryCartSnapshot(route?.params?.sono),
          getRegistryCartItems(route?.params?.sono),
        ]);
        // Snapshot wins whenever a key is already known: it's the one being
        // kept current by applyRegistryCartChangesToSnapshot (see handleSave)
        // for existing lines. registry_cart's "pending" rows are only ever
        // meant for a part that has no server line_item_id yet (see
        // upsertRegistryCartItems) — a stale/leftover row there must never be
        // allowed to clobber an already-known line's just-saved quantity.
        const byKey = new Map(snapshot.map(item => [String(item.line_item_id), item]));
        pendingItems.forEach(item => {
          const key = String(item.line_item_id);
          if (!byKey.has(key)) {
            byKey.set(key, item);
          }
        });
        const merged = Array.from(byKey.values());
        setProductData(merged);
        prepopulateCart(merged);
        return;
      }
      const res = await getRegistryDataAync(interface_number);
      await handleCartResponse(res)
    } catch (error) {
    }
    finally {
      setLoading(false);
      setCartLoaded(true);
    }
  };

  const handleCartResponse = async (response) => {
   const rawCartItems = (response || []).filter(item => {
     const isSerialTracked = partsCostMethod.includes(String(item?.cost_method ?? ''));
     return isSerialTracked || (item?.line_item_count || 0) > 0;
   });
   // A quantity/serial edit saved while offline (or whose online save failed)
   // is queued and only reaches the server once TransactionUploader replays
   // it — which doesn't necessarily happen before connectivity returns. If
   // this GET lands first, it still reflects the server's pre-edit value;
   // reconciling it against any edits still sitting in the queue stops that
   // stale GET from reverting what the user just saved (the "save doesn't
   // seem to update" symptom from coming back online before the queue drains).
   const pendingEdits = await getUnsyncedRegistryCartEdits(route?.params?.sono);
   const cartItems = pendingEdits.length > 0
     ? applyRegistryPayloadToItems(rawCartItems, pendingEdits)
     : rawCartItems;
   cacheRegistryCartSnapshot(route?.params?.sono, cartItems);
   if(cartItems.length > 0) {
        setProductData(cartItems);
        prepopulateCart(cartItems)
      } else {
        setProductData([]);
        RegistryHandleBulkDataCartCounter({type:"BULK_DATA", data:{}})
        handleBulkDataCartCounter({ type: 'RESET_CART' });
      }
  }

  useEffect(() => {
    if (isFocused) {
      getPartsinCartList(true)
    }
  }, [isFocused])

  // Parts added from outside this tab without it losing focus (the AI
  // assistant's parts card opens in a Modal over it) only announce themselves
  // through partsChangeSignal. Skips the signal this tab sends after its own
  // save, which already reloads.
  const partsChangeSignal = usePartsStore(state => state.partsChangeSignal);
  const seenPartsSignal = useRef(partsChangeSignal.nonce);
  useEffect(() => {
    if (partsChangeSignal.nonce === seenPartsSignal.current) return;
    seenPartsSignal.current = partsChangeSignal.nonce;
    if (String(partsChangeSignal.sono) !== String(route?.params?.sono)) return;
    getPartsinCartList(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per signal only
  }, [partsChangeSignal]);

  const totalPartsCount = Object.values(RegistrycartCounter || {}).reduce(
    (acc, curr) => acc + (curr?.count || 0),
    0
  );

  
  

  const closeMessageModal = () => {
    setMessageModalVisible(false);
    setShowMessage('');
  };

 // The queued "add to cart" Transaction row created at add-time (see
 // savePartsToCartAsync in PartsService) freezes the qty that was true when the
 // part was first added offline — later increments/decrements only ever update
 // the local registry_cart display row (updateRegistryCartItemCount above), not
 // this queued row. Left alone, TransactionUploader replays the stale add-time
 // qty once connectivity returns, so the server (and the UI once it re-fetches)
 // ends up with the original count instead of the final one. Patch the queued
 // row's transaction_data here so the replay carries the latest count.
 const syncPendingTransactionQty = async (clientId, partNumber, whsCode, count) => {
   if (!clientId) return;
   try {
     const transactionData = await checkForExistedTransaction(clientId);
     if (!Array.isArray(transactionData)) return;
     const updated = transactionData.map(entry =>
       entry?.itemno === partNumber && (entry?.whscode || '') === (whsCode || '')
         ? { ...entry, qtyshipped: count }
         : entry,
     );
     await UpdateReqBodyInTransactionBasedOnClientId(clientId, JSON.stringify(updated));
   } catch (e) {
     // No matching unsynced transaction (e.g. it synced in the meantime) —
     // registry_cart's own count is already up to date, nothing else to do.
   }
 };

 const handleSave = async () => {
  // if (isReadOnly) return onReadOnlyPress?.();
  if(disableSave) return
  try {
    setSaveLoading(true)
    // Same in-flight flag the Parts Catalog save uses: the card/table status
    // controls and counters already disable on it.
    usePartsStore.getState().setIsSavingCart(true);
    const hasChange = Object.values(RegistrycartCounter || {}).some(
      item => item?.isChange === true
    );

    if (Object.values(RegistrycartCounter || {}).length < 1 || !hasChange) {
      return;
    }

    const userId = useLoginDetailsStore.getState()?.[Strings.USERINTERFACENUMBER];
    const referenceType = String(notesTagsTypes.work_order);

    const apiCommonData = {
      schrowid: 0,
      // serialnumbers: [],
      reference_type: referenceType,
      userid: userId,
      wono: String(route?.params?.sono),
      // interface_number: "0",
    };
    // ✅ Build array
    const changedEntries = Object.entries(RegistrycartCounter).filter(([_, item]) => item?.isChange);
    // A pending row (staged by upsertRegistryCartItems while offline) has no
    // server line_item_id yet — its key is the synthetic `pending-PART-WHS`
    // string from getRegistryCartItems, so Number(line_item_id) below would be
    // NaN. There's no existing server line to send to saveRegistryCartChangesAsync
    // either, so persist its new quantity straight to the local registry_cart
    // row instead of building an API payload entry for it.
    const pendingEntries = [];
    const payload = [];
    changedEntries.forEach(([line_item_id, item]) => {
      const productItem = productData.find((val) => String(val.line_item_id) === String(line_item_id));
      if (productItem?.pending) {
        pendingEntries.push({
          partNumber: productItem.part_number,
          whsCode: productItem.WhsCode,
          count: item.count,
          clientId: productItem.client_id,
        });
        return;
      }
      payload.push({
        itemno: productItem?.part_number || '',
        line_item_id: Number(line_item_id) || 0,
        description: item.description,
        whscode: item?.whscode,
        // Only when the status itself changed: a queued count-only edit
        // carrying the then-current status would undo a newer status on replay.
        ...(item?.lineStatus !== item?.originalLineStatus && { lineStatus: item.lineStatus }),
        cost_method: item?.costMethod,
            interface_number: String(line_item_id) ,
        ...handleSerialPartdata(line_item_id, item),
        ...apiCommonData,
      });
    });

    if (pendingEntries.length > 0) {
      await Promise.all(
        pendingEntries.map(async entry => {
          await updateRegistryCartItemCount(route?.params?.sono, entry.partNumber, entry.whsCode, entry.count);
          await syncPendingTransactionQty(entry.clientId, entry.partNumber, entry.whsCode, entry.count);
        }),
      );
    }

    // ✅ Single API call with array
    let saveSucceeded = pendingEntries.length > 0;
    if (payload.length > 0) {
      const response = await saveRegistryCartChangesAsync(payload);
      if (response?.success !== false) {
        // Keep the cached server cart (used for the offline fallback in
        // getPartsinCartList below) in sync with what was just saved — whether
        // it went through online or was queued for offline retry — so the
        // edited quantity/serials aren't reverted on the next offline
        // focus/refresh before the queued transaction gets to sync.
        await applyRegistryCartChangesToSnapshot(route?.params?.sono, payload);
        saveSucceeded = true;
      }
    }

    if (saveSucceeded) {
      setHideSaveIcon(false);
      // Awaited so isSavingCart (cleared in finally) stays on until the
      // refetch has replaced the cart — a status pick in between would be lost.
      await getPartsinCartList(false);
      usePartsStore.getState().notifyPartsChanged(route?.params?.sono);
      seenPartsSignal.current = usePartsStore.getState().partsChangeSignal.nonce;
    }

  } catch (err) {
  } finally {
    setSaveLoading(false);
    usePartsStore.getState().setIsSavingCart(false);
  }
};

const handleSerialPartdata = (lineItemId, item) => {
  const result = productData.find(cartItem=> cartItem?.line_item_id == lineItemId)
  if(partsCostMethod.includes(String(item.costMethod))) {
    const checked_serialnumbers = [];
  const unchecked_serialnumbers = []

    // Serials the user manually toggled — tracked in RegistrypartSerialChecksApiData
    const userToggledSerials = new Set(Object.keys(RegistrypartSerialChecksApiData?.[lineItemId] || {}));

    // Include API pre-matched serials that the user hasn't manually toggled
    (result?.data || []).forEach(serialItem => {
      const isPreMatched = serialItem?.matched === 1 || serialItem?.matched === true;
      const isToggled = userToggledSerials.has(serialItem.serialNo);
      if (!isToggled) {
        if (isPreMatched) {
          const entry = { SerialNo: serialItem.serialNo, matched: true };
          checked_serialnumbers.push(entry);
        } else {
          const entry = { SerialNo: serialItem.serialNo, matched: false };
          unchecked_serialnumbers.push(entry);
        }
      }
    });

    // Include user-toggled serials
    Object.entries(RegistrypartSerialChecksApiData?.[lineItemId] || {}).forEach(([serialNo, value]) => {
      const isChecked = value?.isChecked === 1 || value?.isChecked === true;

      const serialItem = (result?.data || []).find(s => s.serialNo === serialNo);
      const costEntry = (item.costMethod === "7" && value?.cost !== undefined)
        ? { Cost: Number(value.cost) - Number(serialItem?.edit_cost ?? 0) }
        : {};
      const entry = { SerialNo: serialNo, matched: isChecked, ...costEntry };
    if (isChecked) {
      checked_serialnumbers.push(entry);
    } else {
      unchecked_serialnumbers.push(entry);
      }
    });

    const returnValue = { serialnumbers: [{ checked_serialnumbers, unchecked_serialnumbers }], qtyshipped: checked_serialnumbers.length > 0 ? checked_serialnumbers.length : item.count };
    return returnValue;
  } else {
    return { serialnumbers: [], qtyshipped: item.count };
  }
}

  const renderViewToggle = () => (
    <View ref={viewTourRef} collapsable={false} style={styles.viewToggle}>
      <Pressable 
        testID={registry_test_ids.registry_list}
        accessible={true}
        accessibilityLabel={registry_test_ids.registry_list}
        onPress={() => setViewMode('list')}
        style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
      >
        <ListIcon width={theme.iconSize.base} height={theme.iconSize.base} fill={viewMode === 'list' ? '#1A1A1A' : '#757575'} />
      </Pressable>
      <Pressable
       testID={registry_test_ids.registry_grid}
       accessible={true}
       accessibilityLabel={registry_test_ids.registry_grid}
        onPress={() => setViewMode('grid')}
        style={[styles.toggleBtn, viewMode === 'grid' && styles.toggleBtnActive]}
      >
        <GridIcon width={theme.iconSize.base} height={theme.iconSize.base} fill={viewMode === 'grid' ? '#1A1A1A' : '#757575'} />
      </Pressable>
    </View>
  );

  const onRefresh = async () => {
    setIsRefresh(true);
    try {
      await getPartsinCartList(false);
    } finally {
      setIsRefresh(false);
    }
  };
useEffect(()=>{
  const hasChanges = Object.values(RegistrycartCounter || {}).some(
    item => item?.isChange === true
  );
  setHideSaveIcon(hasChanges)
}, [RegistrycartCounter])

useEffect(() => {
  if (!hideSaveIcon || !isFocused) return;
  const handler = BackHandler.addEventListener('hardwareBackPress', () => {
    navWarningDiscardRef.current = () => navigation.goBack();
    setNavWarningModalVisible(true);
    return true;
  });
  return () => handler.remove();
}, [hideSaveIcon, isFocused]);

  return (
    <View style={styles.container} pointerEvents={saveLoading ? 'none' : 'auto'}>
         {/* {totalPartsCount > 0 && ( */}
           <View style={styles.header}>
            <View style={styles.headerLeft}>
  {isConnected && (
  <Text
          style={styles.headerTitle}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}>
          $ Incurred Expenses
          </Text>
  )}
          </View>
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', alignItems: 'center'}}>
            {/* <Pressable onPress={() => setQrModalVisible(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 4 }}>
              <QrIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </Pressable> */}
            {/* !isWoCompleted && */ isConnected && (
              <Pressable
                ref={paymentTourRef}
                testID={registry_test_ids.registry_collect_payment}
                accessible={true}
                accessibilityLabel={registry_test_ids.registry_collect_payment}
                onPress={() => {
                  // if (isReadOnly) return onReadOnlyPress?.();
                  navigation.navigate(APPLY_COLLECT_PAYMENTS, {
                    woObject: {
                      ...route?.params?.woObject,
                      id: route?.params?.woObject?.id ?? route?.params?.sono,
                      assignmentId: route?.params?.woObject?.assignmentId ?? route?.params?.assignmentId,
                    },
                    customerName: route?.params?.customerName,
                    custNo: route?.params?.custNo,
                    interfacenumber: route?.params?.interfacenumber ?? route?.params?.woObject?.interfacenumber,
                  });
                }} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 4 }}>
                <CollectPaymentIcon
                  width={iconSizeValue}
                  height={iconSizeValue}
                />
              </Pressable>
            )}
            {/* <View style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 4 }}>
              <CollectPaymentIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </View> */}
          </View>

      </View>
         {/* )} */}
    <View style={styles.header}>
   
      <Pressable
        ref={cartTourRef}
        testID={registry_test_ids.registry_cart_header}
        accessible={true}
        accessibilityLabel={registry_test_ids.registry_cart_header}
        style={styles.headerLeft}
        onPress={() => funExpand(RegistryCategories.CART)}>
        <View style={styles.addButton}>
            <CartIcon
              width={iconSizeValue}
              height={iconSizeValue}
            />
          </View>
          <Text
            style={styles.headerTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            Cart {totalPartsCount > 0 && `(${totalPartsCount})`}
          </Text>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 16, justifyContent: 'center', alignItems: 'center'}}>
          {renderViewToggle()}
          {hideSaveIcon && canSaveCart && (
            <Pressable
              ref={saveTourRef}
              testID={registry_test_ids.registry_save}
              accessible={true}
              accessibilityLabel={registry_test_ids.registry_save}
              onPress={handleSave}>
              {saveLoading ? <ActivityIndicator size="small" color={Colors.blue7} /> : <SaveIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />}
            </Pressable>
          )}
          {canAddToCart && (
            <Pressable
              ref={addPartsTourRef}
              testID={registry_test_ids.registry_add_parts}
              accessible={true}
              accessibilityLabel={registry_test_ids.registry_add_parts}
              style={styles.toggleBtn}
              onPress={toggleAddCartModal}>
              <PartsIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
            </Pressable>
          )}
        </View>
      </View>
         
        <CartList
        data={productData}
        setFilteredData={setProductData}
        screenName={"Registry"}
        onRefresh={onRefresh}
        isRefresh={isRefresh}
        setDisableSave={setDisableSave}
        viewMode={viewMode}
        // isReadOnly={isReadOnly}
        // onReadOnlyPress={onReadOnlyPress}
        />

      
      {addCartModal && (
        <AddCartItemModal
          addCartModal={addCartModal}
          setAddCartModal={setAddCartModal}
          handleNavigation={handleNavigation}
        />
      )}

        {messageModalVisible && (<ShowMessageModal
          handleMessageModal={closeMessageModal}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />)}

        {navWarningModalVisible && (
          <PartsCancelDiscardModal
            visible={navWarningModalVisible}
            onCancel={() => setNavWarningModalVisible(false)}
            onDiscard={() => {
              setNavWarningModalVisible(false);
              RegistryHandleBulkDataCartCounter({ type: 'RESET_CART' });
              navWarningDiscardRef.current?.();
            }}
          />
        )}

        <IncurredExpensesQRModal
          visible={qrModalVisible}
          onClose={() => setQrModalVisible(false)}
          workOrderName={route?.params?.sono}
        />

        <TabWalkthrough
          tabKey="registry"
          tourId={REGISTRY_TOUR_ID}
          steps={REGISTRY_WALKTHROUGH_STEPS}
          ready={cartLoaded && !loading}
        />

    </View>
  );
};

export default Registry;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // padding: 10,
    // paddingHorizontal:scale(4),    paddingHorizontal:scale(4),
    backgroundColor: Colors.INWHITE,
    // marginTop:32
  },
  header: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal:8,
    marginTop:5,
  },
  headerLeft: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    gap: 8,
    // Gives way to the icons on the right at large text.
    flexShrink: 1,
  },
  headerTitle: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    fontSize: theme.fontSize.lg,
    flexShrink: 1,
  },
  addButton: {
    borderRadius: 20,
  },
  toggleBtn: {
  width: 38,
  height: 36,
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 6,
  backgroundColor: 'transparent',
},

toggleBtnActive: {
  backgroundColor: Colors.white,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.12,
  shadowRadius: 2,
  elevation: 2,
},

viewToggle: {
  flexDirection: 'row',
  backgroundColor: '#E0E0E0',
  borderRadius: 8,
  padding: 3,
  gap: 2,
},
});