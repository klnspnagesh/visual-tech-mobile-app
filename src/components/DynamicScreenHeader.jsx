import {Dimensions, StyleSheet, Text,View,Pressable, ActivityIndicator} from 'react-native'
import React, {useEffect, useMemo, useState} from 'react'
import {theme} from '../theme';
import { alignProps, FlexProps, JustifyContentProps } from '../utils/Values'
import Colors from '../utils/Colors'
import ArrowIcon from '../assets/Images/arrow.svg';
import ShareIcon from '../assets/Images/share.svg';
import BarCodeIcon from '../assets/Images/Bar_code_outline.svg';
import CartIcon from '../assets/Images/Cart.svg';
import SaveIcon from '../assets/Images/save.svg';
import usePartsStore from '../store/PartsStore';
import useRegistryStore from '../store/RegistryStore';
import {  Badge } from 'react-native-paper';
import { savePartsToCartAsync, saveRegistryCartChangesAsync } from '../services/PartsService';
import { applyRegistryCartChangesToSnapshot } from '../sqlDatabase/LocalDbComponents/DbRegistryCart';
import { generateUuiduuidv4 } from '../services/Uuid';
import { dynamic_screen_header_test_ids } from '../utils/AutomationTestId';
import Strings from '../utils/Strings';
import { notesTagsTypes, partsCostMethod } from '../utils/constants';
import { useRoute } from '@react-navigation/native';
import useWorkflowDataStore from '../screens/workflow/WorkflowStore/stores/WorkflowDataStore';
import { updateStepComplete } from '../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { processWorkflowCompletion } from '../screens/workflow/components/utils/CompletionUtils/wfCompleteEvaluation';
import { itemValidation } from '../screens/workflow/components/utils/workflowStepUtils';
import BarcodeScanner from '../screens/Parts/modal/BarcodeScanner';
import { useLoginDetailsStore } from '../store/globalStore';
import PartsCancelDiscardModal from '../screens/Parts/modal/PartsCancelDiscardModal';
import CartPreviewModal from '../screens/Parts/modal/CartPreviewModal';
import { getRolePermission } from '../utils/rolePermissions';
import { useRenamedText } from '../Hooks/usePageNames';
import { CATALOG_TYPE } from '../screens/catalogs/catalogTypes';
import useIsConnected from './atoms/useIsConnected';
import CommonSyncIcon from '../screens/workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from './organisms/DataSyncModal';

const { width } = Dimensions.get('window');

const DynamicScreenHeader = ({ navigation, headerTitle, onBarcodeScanned, disableSave, warehouseChecked, onWarehouseToggle, filteredData }) => {
  const route = useRoute()
  const iconSizeValue = theme.iconSize.px22;
  const isSmallScreen = width < 375;
  const titleSize = isSmallScreen ? 18 : 20;
  const rt = useRenamedText();

  const { cartCounter, partSerialChecksApiData, setPartSerialChecksApiData, handleBulkDataCartCounter, lineStatusByKey, setIsSavingCart } = usePartsStore();
  const { RegistrycartCounter, RegistryHandleBulkDataCartCounter } = useRegistryStore();
  const canSaveCart = getRolePermission('parts.cart.save');
  const [loading, setLoading] = useState(false);
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [barcodeScannerVisible, setBarcodeScannerVisible] = useState(false);
  const [cartModalVisible, setCartModalVisible] = useState(false);
  const [dataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const IsConnected = useIsConnected();

  // Part Details can be opened either from the Parts Catalog (items tracked in
  // usePartsStore) or from the Registry cart (items tracked in useRegistryStore,
  // keyed by line_item_id) — the header needs to reflect whichever one applies.
  const isPartDetails = headerTitle === 'Part Details';

   const handleBackPress = () => { 
    
     const hasChange = Object.values(cartCounter || {}).some(
      item => item?.isChange === true
    ) || (isPartDetails && Object.values(RegistrycartCounter || {}).some(item => item?.isChange === true));
    if(hasChange){
     setMessageModalVisible(true);
    }else{
      navigation.goBack();
    }
  };

    const handleCartPress = () => {
    const hasItems = Object.keys(cartCounter || {}).length > 0;
    if (hasItems) {
      setCartModalVisible(true);
    } else {
      navigation.goBack();
    }
  }

  const totalPartsCount = useMemo(
    () => {
      const partsTotal = Object.values(cartCounter || {}).reduce((acc, curr) => acc + (curr?.count || 0), 0);
      const registryTotal = isPartDetails
        ? Object.values(RegistrycartCounter || {}).reduce((acc, curr) => acc + (curr?.count || 0), 0)
        : 0;
      return partsTotal + registryTotal;
    },
    [cartCounter, RegistrycartCounter, isPartDetails]
  );

  useEffect(() => {
    if (cartModalVisible && totalPartsCount === 0) {
      setCartModalVisible(false);
    }
  }, [totalPartsCount, cartModalVisible]);

  const hasUnsavedChange = useMemo(() => {
    const hasCartChange = Object.values(cartCounter || {}).some(item => item?.isChange === true);
    const hasRegistryChange = isPartDetails
      && Object.values(RegistrycartCounter || {}).some(item => item?.isChange === true);
    return hasCartChange || hasRegistryChange;
  }, [cartCounter, RegistrycartCounter, isPartDetails]);

const handleSerialPartdata = (partNumber, item) => {
  
  if(partsCostMethod.includes(item.costMethod)) {
    const checked_serialnumbers = [];
  const unchecked_serialnumbers = [];

  Object.entries(partSerialChecksApiData?.[partNumber] || {}).forEach(([serialNo, value]) => {
    const entry = { SerialNo: serialNo, matched: Boolean(value?.isChecked), cost: value?.cost };
    if (value) {
      checked_serialnumbers.push(entry);
    } else {
      unchecked_serialnumbers.push(entry);
    }
  });
   setPartSerialChecksApiData(prev => {
    const updatedState = { ...prev };
    delete updatedState[partNumber];
    return updatedState;
  });
  return  {serialnumbers:[{ checked_serialnumbers, unchecked_serialnumbers }], qtyshipped: item.count};
  }
  else {
    return { serialnumbers: [], qtyshipped: item.count }
  }
}

  // Changed cart rows in the shape the registry / warranty / proposals expect.
  const buildLocalCartItems = () => {
    const saveBatchId = Date.now();
    return Object.entries(cartCounter)
      .filter(([_, item]) => item?.isChange)
      .map(([compositeKey, item]) => {
        const section = filteredData?.find(
          s => s.part_number + (s?.WhsCode || '') === compositeKey
        );
        const serialCosts = partSerialChecksApiData?.[item.part_number] || {};
        const data = (section?.data || []).map(serialItem => {
          const cost = serialCosts?.[serialItem.serialNo]?.cost;
          return cost !== undefined ? { ...serialItem, edit_cost: cost } : serialItem;
        });
        return {
          line_item_id: `local-${compositeKey}-${saveBatchId}`,
          part_number: item.part_number,
          description: item.description,
          manufacturer_description: item.manufacturer_description,
          manufacturer_code: item.manufacturer_code,
          line_item_count: item.count,
          net_price: item.net_price ?? 0,
          quantity_on_hand: item.quantity_on_hand,
          cost_method: item.costMethod,
          WhsCode: item.whscode,
          // Status picked on the card / Current Cart lives in lineStatusByKey.
          LineStatus: lineStatusByKey[compositeKey] ?? item.lineStatus,
          data,
        };
      });
  };

 const handleSave = async () => {
  if(disableSave) return;
   try {
     const hasChange = Object.values(cartCounter || {}).some(
       item => item?.isChange === true
      );
     const hasRegistryChange = isPartDetails && Object.values(RegistrycartCounter || {}).some(
       item => item?.isChange === true
      );

      if ((Object.values(cartCounter || {}).length < 1 || !hasChange) && !hasRegistryChange) {
        return;
      }

      const onLocalSave = route?.params?.onLocalSave;
      if (onLocalSave) {
        onLocalSave(buildLocalCartItems());
        handleCartNavigation();
        return;
      }

      // Picking parts for another screen (e.g. an estimate proposal): hand the
      // cart back to it instead of saving to a work order.
      const returnTo = route?.params?.returnTo;
      if (returnTo) {
        const items = buildLocalCartItems();
        handleBulkDataCartCounter({ type: 'RESET_CART' });
        navigation.popTo(
          returnTo,
          { catalogSelection: { type: CATALOG_TYPE.PARTS, id: Date.now(), items } },
          { merge: true },
        );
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
        interface_number:"0",
        // interface_number:
        //  route?.params?.interfacenumber
        // ? String(route?.params?.interfacenumber)
        // : "0",
        line_item_id: 0,
      };
      // ✅ Build array
      const payload = Object.entries(cartCounter)
      .filter(([_, item]) => item?.isChange)
      .map(([compositeKey, item]) => ({
        itemno: item?.part_number,
        description: item.description,
        whscode: item?.whscode,
        cost_method: item?.costMethod,
        ...(!partsCostMethod.includes(String(item.costMethod)) && { lineStatus: lineStatusByKey[compositeKey] ?? item?.lineStatus }),
        ...handleSerialPartdata(item.part_number, item),
        ...apiCommonData,
      }));

      // Registry-sourced items (opened via the Registry cart's info icon) live
      // in RegistrycartCounter, keyed by line_item_id — resolve their part
      // number from filteredData (PartsDetails passes the viewed item through).
      const registryPayload = hasRegistryChange
        ? Object.entries(RegistrycartCounter)
            .filter(([_, item]) => item?.isChange)
            .map(([lineItemId, item]) => ({
              itemno: filteredData?.find(s => String(s?.line_item_id) === lineItemId)?.part_number || '',
              description: item.description,
              whscode: item?.whscode,
              // Only a changed status (see Registry.handleSave for why).
              ...(item?.lineStatus !== item?.originalLineStatus && { lineStatus: item.lineStatus }),
              serialnumbers: [],
              qtyshipped: item.count,
              ...apiCommonData,
              line_item_id: Number(lineItemId) || 0,
              interface_number: lineItemId,
            }))
        : [];

      const combinedPayload = [...payload, ...registryPayload];

    // Catalog adds (no server line_item_id yet) and registry-line edits (a real
    // line_item_id already exists) are queued through two different offline
    // mechanisms — see saveRegistryCartChangesAsync in PartsService for why
    // mixing an existing-line edit into savePartsToCartAsync's registry_cart
    // staging (meant only for brand-new adds) causes a stale row that can
    // shadow or get shadowed by the Registry screen's own snapshot cache.
    if (combinedPayload.length > 0) {
      setLoading(true);
      setIsSavingCart(true);
      const [catalogResponse, registryResponse] = await Promise.all([
        payload.length > 0
          ? savePartsToCartAsync(payload, await generateUuiduuidv4())
          : Promise.resolve({ success: true }),
        registryPayload.length > 0
          ? saveRegistryCartChangesAsync(registryPayload)
          : Promise.resolve({ success: true }),
      ]);
      if (catalogResponse?.success !== false && registryResponse?.success !== false) {
        if (registryPayload.length > 0) {
          await applyRegistryCartChangesToSnapshot(route?.params?.sono, registryPayload);
        }
        await completeAddPartsStep();
        usePartsStore.getState().notifyPartsChanged(route?.params?.sono);
        if (hasRegistryChange) {
          RegistryHandleBulkDataCartCounter({ type: 'COMMIT_CART' });
        }
        handleCartNavigation();
      }
    }

  } catch (err) {
  } finally {
    setLoading(false);
    setIsSavingCart(false);
  }
};

  const handleDiscard = () => {
    setMessageModalVisible(false);
    navigation.goBack();
    handleBulkDataCartCounter({ type: 'RESET_CART' });
    if (isPartDetails) {
      RegistryHandleBulkDataCartCounter({ type: 'RESET_CART' });
    }
  };

  const completeAddPartsStep = async () => {
    const stepId = route?.params?.completeStepOnPartsSave;
    if (!stepId) return;

    const { stepsById, updateStep } = useWorkflowDataStore.getState();
    const freshStep = stepsById[stepId] ?? stepsById[Number(stepId)];
    if (!freshStep || freshStep.step_complete == 1) return;

    if (itemValidation(freshStep, true, true).length > 0) return;

    updateStep(freshStep.workorder_step_id, { step_complete: 1 });
    await updateStepComplete(freshStep.workorder_step_id, false);
    await processWorkflowCompletion({
      specificStep: { ...freshStep, step_complete: 1 },
      sono: route?.params?.sono,
      assignmentId: route?.params?.assignmentId,
    });
  };

  const handleCartNavigation = () => {
    // Part Details for a Parts Catalog item is pushed on top of Parts Screen
    // (TopTabs/Registry -> Parts Screen -> Part Details), so saving directly
    // from here should land back on Registry, not the catalog list in between.
    // Registry-sourced Part Details (opened from the Registry cart) sits
    // directly on top of the Registry tab, so a single goBack already works.
    const isRegistryItemDetails = isPartDetails
      && route?.params?.line_item_id !== undefined
      && route?.params?.line_item_id !== null;
    // Only Registry's Part Details -> Parts Screen -> Part Details stack has
    // the extra Parts Screen hop to skip; other entry points (workflow "Add
    // Parts" step, warranty creation, Add Cart modal) push Parts Screen
    // directly on the caller, so a single goBack is correct there.
    if (isPartDetails && !isRegistryItemDetails && route?.params?.fromRegistry) {
      navigation.pop(2);
    } else {
      navigation.goBack();
    }
    handleBulkDataCartCounter({ type: 'RESET_CART' });
  }

  const handleCancel = () =>{
    setMessageModalVisible(false);
  }

  const handleBarcodeScan = () => {
    setBarcodeScannerVisible(true);
  };

  const handleBarcodeScanned = (barcode) => {
    setBarcodeScannerVisible(false);
    if (onBarcodeScanned) {
      onBarcodeScanned(barcode);
    }
  };

  const handleCloseScanner = () => {
    setBarcodeScannerVisible(false);
  };

  const handleOpenDataSyncModal = () => {
    setDataSyncModalVisible(true);
  };

  const closeSyncErrorModal = () => {
    setDataSyncModalVisible(false);
  };
  return (
    <>
    <View style={styles.header}>
      <View style={styles.leftsideView}>
      <Pressable
        testID={dynamic_screen_header_test_ids.back_button}
        accessible={true}
        accessibilityLabel={dynamic_screen_header_test_ids.back_button}
        onPress={handleBackPress}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        style={({ pressed }) => [
          styles.padding8,
          pressed && styles.pressedOpacity
        ]}
      >
 

        <ArrowIcon
          width={theme.iconSize.lg}
          height={theme.iconSize.lg}
        />
      </Pressable>
        {!IsConnected && (
          <Pressable
            testID={dynamic_screen_header_test_ids.data_sync_icon}
            accessible={true}
            accessibilityLabel={dynamic_screen_header_test_ids.data_sync_icon}
            onPress={handleOpenDataSyncModal}
          >
            <CommonSyncIcon SyncErrorMsgModal={handleOpenDataSyncModal} />
          </Pressable>
        )}
      </View>

      <View style={styles.centerTitleWrap} pointerEvents="none">
        <Text
          style={[styles.headerTitle, { fontSize: titleSize }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
        >
          {rt(headerTitle)}
        </Text>
      </View>

      <View style={styles.rightsideView}>
        {headerTitle === 'Parts Catalog' ? <Pressable
            testID={dynamic_screen_header_test_ids.barcode_button}
            accessible={true}
            accessibilityLabel={dynamic_screen_header_test_ids.barcode_button}
            style={styles.padding8}
            onPress={handleBarcodeScan}
          >
          <BarCodeIcon
            width={iconSizeValue}
            height={iconSizeValue}
          />
        </Pressable> : <Pressable style={styles.padding8}>
          {/* <ShareIcon
            width={iconSizeValue}
            height={iconSizeValue}
          /> */}
        </Pressable>}
        <View style={{ flexDirection: 'row' }}>
            {headerTitle !== 'Part Details' && (
              <Pressable
                testID={dynamic_screen_header_test_ids.cart_button}
                accessible={true}
                accessibilityLabel={dynamic_screen_header_test_ids.cart_button}
                style={styles.padding8}
                onPress={handleCartPress}
              >
                {totalPartsCount > 0 && (
                  <Badge
                    visible={totalPartsCount}
                    size={18}
                    style={styles.badgeStyle}
                  >
                    <Text style={styles.counterText}>
                      {totalPartsCount > 99 ? "99+" : totalPartsCount}
                    </Text>
                  </Badge>

                )}
                <CartIcon width={iconSizeValue} height={iconSizeValue}/>

              </Pressable>
            )}
            {((headerTitle === 'Part Details' && hasUnsavedChange) || (headerTitle !== 'Part Details' && canSaveCart && totalPartsCount > 0)) && (
              <Pressable
                testID={dynamic_screen_header_test_ids.save_button}
                accessible={true}
                accessibilityLabel={dynamic_screen_header_test_ids.save_button}
                style={styles.padding8}
                onPress={canSaveCart ? handleSave : undefined}
              >
                <View style={styles.saveIconBox}>
                  {loading ? <ActivityIndicator size="small" color={Colors.blue7} /> : <SaveIcon width={iconSizeValue} height={iconSizeValue}/>}
                </View>
              </Pressable>
            )}
          </View>

        </View>
        {dataSyncModalVisible && (
          <DataSyncModal
            ModalVisible={closeSyncErrorModal}
            handleModal={dataSyncModalVisible}
          />
        )}
        {messageModalVisible &&
             <PartsCancelDiscardModal
            visible={messageModalVisible}
            onDiscard={handleDiscard}
            onCancel={handleCancel}
          />
}
          {cartModalVisible &&
            <CartPreviewModal
              visible={cartModalVisible}
              onClose={() => setCartModalVisible(false)}
              onSave={handleSave}
              saveLoading={loading}
            />
          }
      </View> 
      

    
    {headerTitle === 'Parts Catalog' && (
      <BarcodeScanner
        visible={barcodeScannerVisible}
        onClose={handleCloseScanner}
        onBarcodeScanned={handleBarcodeScanned}
        warehouseChecked={warehouseChecked}
        onWarehouseToggle={onWarehouseToggle}
      />
    )}
    </>
  )
}

export default DynamicScreenHeader

const styles = StyleSheet.create({
  leftsideView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    flexShrink: 0,
  },
  // In the row, not absolute over it: the side icons grow with the icon
  // scale and a fixed 60px inset let the title run under them.
  centerTitleWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    marginHorizontal: 4,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  header: {
    position: 'relative',
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
  },
  headerTitle: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    letterSpacing: 0.5
  },
  rightsideView: {
    flexDirection: FlexProps.DIRECTIONROW,
    flexShrink: 0,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  padding8: {
    padding: 5,
    marginRight:5
},
saveIconBox: {
    width: theme.iconSize.px22,
    height: theme.iconSize.px22,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
},
badgeStyle:{
    position: "absolute",
    zIndex: 1,
    backgroundColor: Colors.red,
  },
  counterText: { 
color: Colors.white, 
 fontFamily: theme.fontFamily.medium
 },
  pressedOpacity: {
    opacity: 0.5,
  },
})