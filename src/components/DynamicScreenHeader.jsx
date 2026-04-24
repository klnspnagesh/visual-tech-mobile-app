import { Dimensions, StyleSheet, Text,View,Pressable, ActivityIndicator, Alert} from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { alignProps, FlexProps, FontsFamily, increaseIconSize, JustifyContentProps } from '../utils/Values'
import Colors from '../utils/Colors'
import ArrowIcon from '../assets/Images/arrow.svg';
import ShareIcon from '../assets/Images/share.svg';
import BarCodeIcon from '../assets/Images/Bar_code_outline.svg';
import CartIcon from '../assets/Images/Cart.svg';
import SaveIcon from '../assets/Images/save.svg';
import { useFontSize } from './FontSizeContext';
import { useTabData } from '../navigation/CreateTopTabContext/TabDataContext';
import {  Badge } from 'react-native-paper';
import { addPartToCartApi } from '../services/PartsService';
import Strings from '../utils/Strings';
import { notesTagsTypes, partsCostMethod } from '../utils/constants';
import { useRoute } from '@react-navigation/native';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import BarcodeScanner from '../screens/Parts/modal/BarcodeScanner';
import { useLoginDetailsStore } from '../store/globalStore';
import PartsCancelDiscardModal from '../screens/Parts/modal/PartsCancelDiscardModal';
import CartPreviewModal from '../screens/Parts/modal/CartPreviewModal';

const { width } = Dimensions.get('window');

const DynamicScreenHeader = ({ navigation, headerTitle, onBarcodeScanned, disableSave }) => {
  const route = useRoute()
  const { iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const isSmallScreen = width < 375;
  const titleSize = isSmallScreen ? 18 : 20;

  const { cartCounter, RegistrycartCounter, partSerialChecksApiData, setPartSerialChecksApiData, handleBulkDataCartCounter} = useTabData();
  const [loading, setLoading] = useState(false);
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [barcodeScannerVisible, setBarcodeScannerVisible] = useState(false);
  const [cartModalVisible, setCartModalVisible] = useState(false);
  




   const handleBackPress = () => {
     navigation.goBack();
    return // later will implment card modal for time being holding this 
    
     const hasChange = Object.values(cartCounter || {}).some(
      item => item?.isChange === true
    );
    if(hasChange){
     setMessageModalVisible(true);
    } else {
    }
  };


  const totalPartsCount = Object.values(RegistrycartCounter || {}).reduce(
  (acc, curr) => acc + curr?.count,
  0
);


const handleSerialPartdata = (partNumber, item) => {
  
  if(partsCostMethod.includes(item.costMethod)) {
    const checked_serialnumbers = [];
  const unchecked_serialnumbers = [];

  Object.entries(partSerialChecksApiData?.[partNumber]).forEach(([serialNo, value]) => {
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

 const handleSave = async () => {
  if(disableSave) return;
   try {
     const hasChange = Object.values(cartCounter || {}).some(
       item => item?.isChange === true
      );
      
      if (Object.values(cartCounter || {}).length < 1 || !hasChange) {
        return;
      }
      
      const wareHouseCode = useLoginDetailsStore.getState()?.[Strings.WAREHOUSECODE];
      const userId = useLoginDetailsStore.getState()?.[Strings.USERINTERFACENUMBER];
      const referenceType = String(notesTagsTypes.work_order);
      
      const apiCommonData = {
        schrowid: 0,
        // serialnumbers: [],
        whscode: wareHouseCode,
        reference_type: referenceType,
        userid: userId,
        wono: String(route?.params?.sono),
        // interface_number:"",
        interface_number: route?.params?.interfacenumber
        ? String(route?.params?.interfacenumber)
        : "",
        line_item_id: 0,
      };
      // ✅ Build array
      const payload = Object.entries(cartCounter)
      .filter(([_, item]) => item?.isChange)
      .map(([part_number, item]) => ({
        itemno: part_number,
        description: item.description,
        ...handleSerialPartdata(part_number, item),
        ...apiCommonData,
      }));
    
    
    // ✅ Single API call with array
    if (payload.length > 0) {
      setLoading(true);
      const response = await addPartToCartApi(payload);
      if(response?.count > 0){
        handleCartNavigation();
      }
    }

  } catch (err) {
    console.error(err);
  } finally {
    setLoading(false);
  }
};

  const handleDiscard = () => {
    setMessageModalVisible(false);
    handleBulkDataCartCounter({ type: 'RESET_CART' });
    navigation.goBack();
  };



  const handleCartNavigation = () => {
     navigation.goBack();
    handleBulkDataCartCounter({ type: 'RESET_CART' });
  }

  const closeMessageModal = () => {
    handleCancel()
    handleBulkDataCartCounter({ type: 'RESET_CART' });
    navigation.goBack();
  };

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
  return (
    <>
    <View style={styles.header}>
      <Pressable
        onPress={handleBackPress}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        style={({ pressed }) => [
          styles.padding8,
          pressed && styles.pressedOpacity
        ]}
      >
 

        <ArrowIcon
          width={28}
          height={28}
        />
      </Pressable>
      <Text style={[styles.headerTitle, { fontSize: titleSize }]}>
        {headerTitle}
      </Text>

      <View style={styles.rightsideView}>
        {headerTitle === 'Parts Catalog' ? <Pressable style={styles.padding8} onPress={handleBarcodeScan}>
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
            <Pressable style={styles.padding8} onPress={handleBackPress}>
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
            <Pressable onPress={handleSave}>
            <View style={styles.padding8}>
                 {loading ? <ActivityIndicator size="small" color={Colors.blue7} /> : <SaveIcon width={iconSizeValue} height={iconSizeValue}/>}
            </View>
            </Pressable>

          
        </View>
          {/* {messageModalVisible && <ShowMessageModal
          handleMessageModal={closeMessageModal}
          messageModalVisible={messageModalVisible}
          showMessage={Strings.LEAVETHESCREEN}
          multipleActions={true}
          primaryResponseButton={"Yes"}
          secondaryResponseButton={"Cancel"}
          closeModal={handleCancel}
        />} */}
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
            />
          }
      </View> 
      
    </View>

    
    {headerTitle === 'Parts Catalog' && (
      <BarcodeScanner
        visible={barcodeScannerVisible}
        onClose={handleCloseScanner}
        onBarcodeScanned={handleBarcodeScanned}
      />
    )}
    </>
  )
}

export default DynamicScreenHeader

const styles = StyleSheet.create({
  header: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
  },
  headerTitle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: 0.5
  },
 rightsideView: {
  flexDirection: FlexProps.DIRECTIONROW,
  justifyContent: JustifyContentProps.SPACEBETWEEN,
 },
cartBadge: {
  position: 'absolute',
  top: -9,      
  right: -8,
  backgroundColor:Colors.red,
  borderRadius: 8,
  maxWidth: 50,
  height: 16,
  justifyContent: JustifyContentProps.CONTENTCENTER,
  alignItems: alignProps.ITEMSCENTER,
  paddingHorizontal: 3,
},
cartBadgeText: {
  color: Colors.white,
  fontSize: 10,
  fontWeight: 'bold',
  textAlign: 'center',
},
padding8: {
    padding: 5,
    marginRight:5
},
badgeStyle:{
    position: "absolute",
    zIndex: 1,
    backgroundColor: Colors.red,
  },
  counterText: { 
color: Colors.white, 
 fontFamily: FontsFamily.SOFIAPROMEDIUM
 },
  pressedOpacity: {
    opacity: 0.5,
  },
})