import { Dimensions, StyleSheet, Text,View,Alert, Pressable, ActivityIndicator} from 'react-native'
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
import { Badge } from 'react-native-paper';
import { addPartToCartApi } from '../services/PartsService';
import { getUserFromStorageAsync } from '../services/LocalStorage';
import Strings from '../utils/Strings';
import { notesTagsTypes } from '../utils/constants';
import { useRoute } from '@react-navigation/native';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';

const { width } = Dimensions.get('window');

const DynamicScreenHeader = ({ navigation, headerTitle,onBackPress }) => {
  const route = useRoute()
  const { iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const isSmallScreen = width < 375;
  const titleSize = isSmallScreen ? 18 : 20;

  const { cartCounter} = useTabData()
  const [loading, setLoading] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [messageModalActions, setmessageModalActions] = useState({});
  




   const handleBackPress = () => {
    // Alert.alert("Sdsdffdf", JSON.stringify(loading))
    // return
    if(loading) {
      setShowMessage("Please wait");
      setMessageModalVisible(true);
      setmessageModalActions({
       primaryResponseButton :'Yes',
       secondaryResponseButton :'Cancel',
       multipleActions: false,
      })

    } else {
     setShowMessage(Strings.LEAVETHESCREEN);
     setMessageModalVisible(true);
     setmessageModalActions({
      primaryResponseButton :'Yes',
      secondaryResponseButton :'Cancel',
      multipleActions: true,
     })
    }
  };


  const totalPartsCount = Object.values(cartCounter || {}).reduce(
  (acc, curr) => acc + curr?.count,
  0
);

const saveTimerRef = useRef(null);

useEffect(() => {
  const cartValues = Object.values(cartCounter || {});
  const hasChange = cartValues.some(item => item?.isChange);

  if (!hasChange) return;

  // 🔁 reset debounce
  if (saveTimerRef.current) {
    clearTimeout(saveTimerRef.current);
  }

  saveTimerRef.current = setTimeout(() => {
    
    setLoading(true)
    handleSave();
    console.log(cartValues, "PARTS LOG__++")
  }, 1000); // debounce delay

  return () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
  };
}, [cartCounter]);


 const handleSave = async () => {
  const hasChange = Object.values(cartCounter).some(item => item?.isChange === true);
    if(Object.values(cartCounter || {}).length < 1 || !hasChange) {
      return
    }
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
    //  setShowMessage(Strings.SAVEDSUCCESSFULLY);
    //  setMessageModalVisible(true);
    //  setmessageModalActions({
    //   primaryResponseButton :'OK',
    //   secondaryResponseButton :null,
    //   multipleActions: false,
    //  })

    
    } catch (err) {
      Alert.alert("Error", "Failed to save parts to cart.");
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

  return (
    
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
        {headerTitle === 'Parts Catalog' ? <Pressable style={styles.padding8}>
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





          {/* <Pressable style={styles.padding8} onPress={handleSave} disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color={Colors.blue7} />
              ) : (
                <SaveIcon width={iconSizeValue} height={iconSizeValue} />
              )}
            </Pressable> */}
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
  top: -9,      
  right: -8,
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
  padding:8,
},
badgeStyle:{
    position: "absolute",
    zIndex: 1,
    backgroundColor: "red",
  },
  counterText:{color: Colors.white, fontFamily: FontsFamily.SOFIAPROMEDIUM },
  pressedOpacity: {
    opacity: 0.5,
  },
})