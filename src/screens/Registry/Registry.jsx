import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { alignProps, FlexProps, FontsFamily, increaseIconSize, JustifyContentProps, RegistryCategories } from '../../utils/Values';
import CartIcon from '../../assets/Images/CartFilled.svg';
import ListIcon from '../../assets/Images/RowView.svg';
import GridIcon from '../../assets/Images/TableView.svg';
import QrIcon from '../../assets/Images/QrCode.svg';
import CollectPaymentIcon from '../../assets/Images/InvoiceFilled.svg';
import IncurredExpensesQRModal from '../payments/PaymentModals/IncurredExpensesQRModal';
import { useFontSize } from '../../components/FontSizeContext';
import { SubNavigation } from '../../navigation/SubNavigation';
import AddCartItemModal from '../../Models/AddCartModal';
import Colors from '../../utils/Colors';
import { EventRegister } from 'react-native-event-listeners';
import Strings from '../../utils/Strings';
import {addPartToCartApi, getRegistryDataAync } from '../../services/PartsService';
import useRegistryStore from '../../store/RegistryStore';
import usePartsStore from '../../store/PartsStore';
import {useIsFocused } from '@react-navigation/native';
import { notesTagsTypes, partsCostMethod, PARTSSCREEN, APPLY_COLLECT_PAYMENTS, completedStatus } from '../../utils/constants';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import PartsIcon from '../../assets//Images/parts_add.svg';
import PartsCancelDiscardModal from '../Parts/modal/PartsCancelDiscardModal';
import SaveIcon from '../../assets/Images/save.svg';
import CartList from '../Parts/CartList';
import { useLoginDetailsStore } from '../../store/globalStore';
import { registry_test_ids } from '../../utils/AutomationTestId';
import { getRolePermission } from '../../utils/rolePermissions';

const Registry = ({ navigation, route, isReadOnly, onReadOnlyPress }) => {
  const { RegistrycartCounter, RegistrypartSerialChecksApiData, RegistryHandleBulkDataCartCounter, RegistrySetPartSerialChecksApiData } = useRegistryStore();
  const { handleBulkDataCartCounter, partsViewMode, setPartsViewMode } = usePartsStore();
  const canAddToCart = getRolePermission('parts.cart.add');
  const canSaveCart = getRolePermission('parts.cart.save');
  const isWoCompleted = completedStatus.includes(route?.params?.woObject?.status);
  const { iconSize } = useFontSize();
  const isFocused = useIsFocused()
  const iconSizeValue = increaseIconSize(24, iconSize);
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
    if (hideSaveIcon) {
      navWarningDiscardRef.current = () => SubNavigation({ to: selectedType, params: route?.params, navigation });
      setNavWarningModalVisible(true);
      return;
    }
    SubNavigation({
      to: selectedType,
      params: route?.params,
      navigation: navigation,
    });
  }

  const toggleAddCartModal = () => {
    if (isReadOnly) return onReadOnlyPress?.();
    if (hideSaveIcon) {
      navWarningDiscardRef.current = () => SubNavigation({ to: PARTSSCREEN, params: route?.params, navigation });
      setNavWarningModalVisible(true);
      return;
    }
    SubNavigation({
      to: PARTSSCREEN,
      params: route?.params,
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
    };
    return acc;
  }, {});
  RegistryHandleBulkDataCartCounter({type:"BULK_DATA", data:bulkCart});

  // Reset to empty so the save payload only includes serials the user
  // explicitly checks/unchecks in this session. Pre-existing matched serials
  // must NOT be included — re-sending them causes the API to reject or
  // double-count them. Display state comes from productData (item.matched),
  // not from this store, so nothing breaks visually.
  RegistrySetPartSerialChecksApiData({});
};


  const getPartsinCartList = async (isLoad) => {
    setLoading(isLoad);   
    const interface_number = 
      route?.params?.interfacenumber
    ;

    try {
      const res = await getRegistryDataAync(interface_number);
      await handleCartResponse(res)
    } catch (error) {
    }
    finally {
      setLoading(false);
    }
  };

  const handleCartResponse = (response) => {
   // if(response?.length > 0) {
   //      setProductData(response);
   //      prepopulateCart(response)
   //    } else {
   //      setProductData([]);
   //      RegistryHandleBulkDataCartCounter({type:"RESET_CART"})
   //      handleBulkDataCartCounter({ type: 'RESET_CART' });
   //    }
   const cartItems = (response || []).filter(item => {
     const isSerialTracked = partsCostMethod.includes(String(item?.cost_method ?? ''));
     return isSerialTracked || (item?.line_item_count || 0) > 0;
   });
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



  const totalPartsCount = Object.values(RegistrycartCounter || {}).reduce(
    (acc, curr) => acc + (curr?.count || 0),
    0
  );

  
  



  const closeMessageModal = () => {
    setMessageModalVisible(false);
    setShowMessage('');
  };

 const handleSave = async () => {
  if (isReadOnly) return onReadOnlyPress?.();
  if(disableSave) return
  try {
    setSaveLoading(true)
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
    const payload = Object.entries(RegistrycartCounter)
      .filter(([_, item]) => item?.isChange)
      .map(([line_item_id, item]) => ({
        itemno: productData.find((val) => val.line_item_id === Number(line_item_id))?.part_number || '',
        line_item_id: Number(line_item_id) || 0,
        description: item.description,
        whscode: item?.whscode,
        cost_method: item?.costMethod,
            interface_number: String(line_item_id) ,
        ...handleSerialPartdata(line_item_id, item),
        ...apiCommonData,
      }));
    // ✅ Single API call with array
    
    // return
    if (payload.length > 0) {
      const response = await addPartToCartApi(payload);
      if (response?.success !== false) {
        setHideSaveIcon(false);
        getPartsinCartList(false);
      }
    }

  } catch (err) {
    console.error(err);
  } finally {
    setSaveLoading(false);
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
    <View style={styles.viewToggle}>
      <Pressable 
        testID={registry_test_ids.registry_list}
        accessible={true}
        accessibilityLabel={registry_test_ids.registry_list}
        onPress={() => setViewMode('list')}
        style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
      >
        <ListIcon width={24} height={24} fill={viewMode === 'list' ? '#1A1A1A' : '#757575'} />
      </Pressable>
      <Pressable
       testID={registry_test_ids.registry_grid}
       accessible={true}
       accessibilityLabel={registry_test_ids.registry_grid}
        onPress={() => setViewMode('grid')}
        style={[styles.toggleBtn, viewMode === 'grid' && styles.toggleBtnActive]}
      >
        <GridIcon width={24} height={24} fill={viewMode === 'grid' ? '#1A1A1A' : '#757575'} />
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
         <View style={styles.header}>
          <View>
  <Text style={styles.headerTitle}>
          $ Incurred Expenses
          </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', alignItems: 'center'}}>
            {/* <Pressable onPress={() => setQrModalVisible(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 4 }}>
              <QrIcon
                width={iconSizeValue}
                height={iconSizeValue}
              />
            </Pressable> */}
            {!isWoCompleted && (
              <Pressable
                testID={registry_test_ids.registry_collect_payment}
                accessible={true}
                accessibilityLabel={registry_test_ids.registry_collect_payment}
                onPress={() => {
                  if (isReadOnly) return onReadOnlyPress?.();
                  navigation.navigate(APPLY_COLLECT_PAYMENTS, {
                    woObject: route?.params?.woObject,
                    customerName: route?.params?.customerName,
                    custNo: route?.params?.custNo,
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
    <View style={styles.header}>
   
      <Pressable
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
          <Text style={styles.headerTitle}>
            Cart {totalPartsCount > 0 && `(${totalPartsCount})`}
          </Text>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 16, justifyContent: 'center', alignItems: 'center'}}>
          {renderViewToggle()}
          {hideSaveIcon && canSaveCart && (
            <Pressable
              testID={registry_test_ids.registry_save}
              accessible={true}
              accessibilityLabel={registry_test_ids.registry_save}
              onPress={handleSave}>
              {saveLoading ? <ActivityIndicator size="small" color={Colors.blue7} /> : <SaveIcon width={26} height={26} />}
            </Pressable>
          )}
          {canAddToCart && (
            <Pressable
              testID={registry_test_ids.registry_add_parts}
              accessible={true}
              accessibilityLabel={registry_test_ids.registry_add_parts}
              style={styles.toggleBtn}
              onPress={toggleAddCartModal}>
              <PartsIcon width={26} height={26} />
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
        isReadOnly={isReadOnly}
        onReadOnlyPress={onReadOnlyPress}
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
  },
  headerTitle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    fontSize: 18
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