import { Dimensions, StyleSheet, Text, TouchableOpacity, View,Alert, Pressable, ActivityIndicator} from 'react-native'
import React from 'react'
import { alignProps, FlexProps, FontsFamily, increaseIconSize, JustifyContentProps } from '../utils/Values'
import Colors from '../utils/Colors'
import ArrowIcon from '../assets/Images/arrow.svg';
import ShareIcon from '../assets/Images/share.svg';
import BarCodeIcon from '../assets/Images/Qr_code.svg';
import CartIcon from '../assets/Images/Cart.svg';
import SaveIcon from '../assets/Images/save.svg';
import { useFontSize } from './FontSizeContext';
import { useTabData } from '../navigation/CreateTopTabContext/TabDataContext';
import { Badge } from 'react-native-paper';
import { addPartToCartApi } from '../services/PartsService';
import { getUserFromStorageAsync } from '../services/LocalStorage';
import Strings from '../utils/Strings';
import { notesTagsTypes } from '../utils/constants';
import { useRoute } from '@react-navigation/native';
import BarcodeScannerModal from '../screens/Parts/modal/BarcodeScannerModal';

const { width } = Dimensions.get('window');

const DynamicScreenHeader = ({ navigation, headerTitle,onBackPress, onBarcodeScanned }) => {
  const route = useRoute()
  console.log(route,"Fsdfgdfgfdgsdfgfsdgf")
  const { iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const isSmallScreen = width < 375;
  const titleSize = isSmallScreen ? 18 : 20;

     const { cartCounter} = useTabData()
      const [loading, setLoading] = React.useState(false);
      const [barcodeScannerVisible, setBarcodeScannerVisible] = React.useState(false);
  




   const handleBackPress = () => {
    Alert.alert(
      'Go Back?',
      'Are you sure you want to leave this screen?',
      [
        {
          text: 'Cancel',
          style: 'cancel', // Doesn't navigate
        },
        {
          text: 'Yes',
          onPress: () => {
            if (onBackPress) {
             navigation.goBack();
            } else {
              navigation.goBack(); // Default go back
            }
          },
        },
      ],
      { cancelable: true }
    );
  };


  const totalPartsCount = Object.values(cartCounter || {}).reduce(
  (acc, curr) => acc + curr?.count,
  0
);



 const handleSave = async () => {
  const hasChange = Object.values(cartCounter).some(item => item?.isChange === true);
    if(Object.values(cartCounter || {}).length < 1 || !hasChange) {
      return
    }

    setLoading(true); // show activity indicator
    try {
      const wareHouseCode = await getUserFromStorageAsync(Strings.WAREHOUSECODE);
      const userId = await getUserFromStorageAsync(Strings.USERINTERFACENUMBER);
      const referenceType = String(notesTagsTypes.work_order);

      const apiCommonData = {
        schrowid: 0,
        serialnumbers: "0",
        whscode: wareHouseCode,
        reference_type: referenceType,
        userid: userId,
        wono: route?.params.sono,
        interface_number: route.params?.interfacenumber ? route.params?.interfacenumber : ""
      };

      // Call API in parallel
      await Promise.all(
          Object.entries(cartCounter).map(([part_number, item]) => {

            if(item?.isChange) {             
              addPartToCartApi({
                itemno:part_number,
                qtyshipped: item.count,
                description: item.description,
                ...apiCommonData,
              })
            }
          }
          )
        );


      // Clear state after success
      Alert.alert("Success", "Parts saved to cart successfully!",
         [
        {
          text: 'Cancel',
          onPress: () => console.log('Cancel Pressed'),
          style: 'cancel',
        },
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ],
      );
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to save parts to cart.");
    } finally {
      setLoading(false); // hide activity indicator
    }
  };

  const handleCartNavigation = () => {
     navigation.goBack();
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
      <TouchableOpacity onPress={handleBackPress} style={styles.padding8}>
        <ArrowIcon
          width={28}
          height={28}
        />
      </TouchableOpacity>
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
              <CartIcon width={iconSizeValue} height={iconSizeValue} />
            </Pressable>





          <Pressable style={styles.padding8} onPress={handleSave} disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color={Colors.blue7} />
              ) : (
                <SaveIcon width={iconSizeValue} height={iconSizeValue} />
              )}
            </Pressable>
        </View>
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
  flexDirection: 'row',
  justifyContent: 'space-between',
 },
cartBadge: {
  position: 'absolute',
  top: -9,       // Slightly above the icon
  right: -8,     // Slightly to the right
  backgroundColor: 'red',
  borderRadius: 8,
  maxWidth: 50,
  height: 16,
  justifyContent: 'center',
  alignItems: 'center',
  paddingHorizontal: 3,
},
cartBadgeText: {
  color: 'white',
  fontSize: 10,
  fontWeight: 'bold',
  textAlign: 'center',
},
padding8:{
  padding:8
},
badgeStyle:{
    position: "absolute",
    zIndex: 1,
    backgroundColor: "red",
  },
  counterText:{color: Colors.white, fontFamily: FontsFamily.SOFIAPROMEDIUM },
  // headerBottomBorder:{height:2, width:"100%",  backgroundColor: Colors.blue7,}

})