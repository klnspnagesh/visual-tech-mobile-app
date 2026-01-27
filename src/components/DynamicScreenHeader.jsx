import { Dimensions, StyleSheet, Text,View,Pressable, Alert} from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { alignProps, FlexProps, FontsFamily, increaseIconSize, JustifyContentProps } from '../utils/Values'
import Colors from '../utils/Colors'
import ArrowIcon from '../assets/Images/arrow.svg';
import ShareIcon from '../assets/Images/share.svg';
import BarCodeIcon from '../assets/Images/Qr_code.svg';
import CartIcon from '../assets/Images/Cart.svg';
import SaveIcon from '../assets/Images/save.svg';
import { useFontSize } from './FontSizeContext';
import { useTabData } from '../navigation/CreateTopTabContext/TabDataContext';
import {  Badge } from 'react-native-paper';
import { addPartToCartApi } from '../services/PartsService';
import { getUserFromStorageAsync } from '../services/LocalStorage';
import Strings from '../utils/Strings';
import { notesTagsTypes } from '../utils/constants';
import { useRoute } from '@react-navigation/native';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import BarcodeScannerModal from '../screens/Parts/modal/BarcodeScannerModal';

const { width } = Dimensions.get('window');

const DynamicScreenHeader = ({ navigation, headerTitle, onBarcodeScanned }) => {
  const route = useRoute()
  const { iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const isSmallScreen = width < 375;
  const titleSize = isSmallScreen ? 18 : 20;

  const { cartCounter, partSerialChecksApiData, setPartSerialChecksApiData} = useTabData();
  const [loading, setLoading] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [messageModalActions, setmessageModalActions] = useState({});
  const [barcodeScannerVisible, setBarcodeScannerVisible] = React.useState(false);
  




   const handleBackPress = () => {
    navigation.goBack();
  };


  const totalPartsCount = Object.values(cartCounter || {}).reduce(
  (acc, curr) => acc + curr?.count,
  0
);

const saveTimerRef = useRef(null);
// useEffect(() => {
//   const cartValues = Object.values(cartCounter || {});
//   const hasChange = cartValues.some(item => item?.isChange);

//   if (!hasChange) return;

//   // 🔁 reset debounce
//   if (saveTimerRef.current) {
//     clearTimeout(saveTimerRef.current);
//   }

//   saveTimerRef.current = setTimeout(() => {
//     setLoading(true)
//     handleSave();
//   }, 1000);

//   return () => {
//     if (saveTimerRef.current) {
//       clearTimeout(saveTimerRef.current);
//     }
//   };
// }, [cartCounter]);

const buildSerialNumberApiData = (partNumber) => {
 const checked_serialnumbers = [];
  const unchecked_serialnumbers = [];

  Object.entries(partSerialChecksApiData[partNumber]).forEach(([serialNo, value]) => {
    const entry = { SerialNo: serialNo, matched: Boolean(value) };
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
  return  checked_serialnumbers.length >0 || checked_serialnumbers.length >0 ? [{ checked_serialnumbers, unchecked_serialnumbers }] : [];
}

 const handleSave = async () => {

  try {
    const hasChange = Object.values(cartCounter || {}).some(
      item => item?.isChange === true
    );

    if (Object.values(cartCounter || {}).length < 1 || !hasChange) {
      return;
    }

    const wareHouseCode = await getUserFromStorageAsync(Strings.WAREHOUSECODE);
    const userId = await getUserFromStorageAsync(Strings.USERINTERFACENUMBER);
    const referenceType = String(notesTagsTypes.work_order);

    const apiCommonData = {
      schrowid: 0,
      // serialnumbers: [],
      whscode: wareHouseCode,
      reference_type: referenceType,
      userid: userId,
      wono: String(route?.params?.sono),
      interface_number: route?.params?.interfacenumber
        ? String(route?.params?.interfacenumber)
        : "",
    };
    // ✅ Build array
    const payload = Object.entries(cartCounter)
      .filter(([_, item]) => item?.isChange)
      .map(([part_number, item]) => ({
        itemno: part_number,
        qtyshipped: item.count,
        description: item.description,
        serialnumbers: buildSerialNumberApiData(part_number),
        ...apiCommonData,
      }));
console.log("Payload for Add Part to Cart API:", payload);
    // ✅ Single API call with array
    if (payload.length > 0) {
     const mainApi = await addPartToCartApi(payload);
     handleCartNavigation();
    }

  } catch (err) {
    console.error(err);
  } finally {
    setLoading(false);
  }
};


  const handleCartNavigation = () => {
     navigation.goBack();
  }

  const closeMessageModal = () => {
    setMessageModalVisible(false);
    setShowMessage('');
    setmessageModalActions({});
    navigation.goBack();
  };

  const handleCancel = () =>{
    setMessageModalVisible(false);
    setShowMessage('');
    setmessageModalActions({});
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
          <ShareIcon
            width={iconSizeValue}
            height={iconSizeValue}
          />
        </Pressable>}
        <View style={{ flexDirection: 'row' }}>



            <Pressable style={styles.padding8} onPress={handleCartNavigation}>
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
                 <SaveIcon width={iconSizeValue} height={iconSizeValue}/>
            </View>
            </Pressable>

          
        </View>
          <ShowMessageModal
          handleMessageModal={closeMessageModal}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={messageModalActions?.multipleActions}
          primaryResponseButton={messageModalActions.primaryResponseButton}
          secondaryResponseButton={messageModalActions.secondaryResponseButton}
          closeModal={handleCancel}
        />
      </View> 
      
    </View>

    
    {headerTitle === 'Parts Catalog' && (
      <BarcodeScannerModal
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