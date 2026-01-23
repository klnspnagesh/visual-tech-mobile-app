import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { alignProps, FlexProps, FontsFamily, increaseIconSize, JustifyContentProps, RegistryCategories } from '../../utils/Values';
import PartsCatalogCard from '../Parts/PartsCatalogCard';
import CartIcon from '../../assets/Images/Cart.svg';
import { useFontSize } from '../../components/FontSizeContext';
import { SubNavigation } from '../../navigation/SubNavigation';
import AddCartItemModal from '../../Models/AddCartModal';
import Colors from '../../utils/Colors';
import { EventRegister } from 'react-native-event-listeners';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {addPartToCartApi, deletePartApi, getRegistryDataAync } from '../../services/PartsService';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import {useIsFocused } from '@react-navigation/native';
import { notesTagsTypes, PARTSSCREEN } from '../../utils/constants';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import PartsIcon from '../../assets/Images/parts_Outline.svg';

const Registry = ({ navigation, route }) => {
  const { cartCounter, setCartCounter,handleBulkDataCartCounter } = useTabData()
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
   const [partslogo, setPartslogo] = useState('');
   const [isRefresh, setIsRefresh] = useState(false)
  const showRegistryCollapseHandle = () => {
    const shouldExpandAll = !(CartViewExpanded && ProposalViewExpanded);
    setCartViewExpanded(shouldExpandAll);
    setProposalViewExpanded(shouldExpandAll);
  };

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_ALL_REGISTRY',
      _newStatus => {
        showRegistryCollapseHandle();
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showRegistryCollapseHandle]);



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
    setAddCartModal(false)
    SubNavigation({
      to: selectedType,
      params: route?.params,
      navigation: navigation,
    });
  }

  const toggleAddCartModal = () => {
    // setAddCartModal(prev => !prev);
     SubNavigation({
      to: PARTSSCREEN,
      params: route?.params,
      navigation: navigation,
    });
  };

const prepopulateCart = (apiData) => {
  // Create an object with the required shape
  const bulkCart = apiData.reduce((acc, item) => {
    acc[item.part_number] = {
      count: item.line_item_count || 0,
      description: item.description || "",
      // optional: other fields if needed
      isChange: false
    };
    return acc;
  }, {});
  // Dispatch a single action to update the reducer
  handleBulkDataCartCounter({type:"BULK_DATA", data:bulkCart})
};


  const getPartsinCartList = async (isLoad) => {
    setLoading(isLoad);
    const wareHouseCode = await getUserFromStorageAsync(Strings.WAREHOUSECODE);
      const partLogo = await getUserFromStorageAsync('companyLogo')
     setPartslogo(partLogo);
    const PartsObj = {
      whsCode: wareHouseCode,
      wono: route?.params?.sono,
      reference_id: route?.params?.sono,
      reference_type: '100',
    };

    try {
      const res = await getRegistryDataAync(PartsObj);
      console.log(res,'resresres')
      await handleCartResponse(res)
    } catch (error) {
    }
    finally {
      setLoading(false);
    }
  };

  const handleCartResponse = (response) => {
   if(response?.length > 0) {
        setProductData(response);
        prepopulateCart(response)
      } else {
        setProductData([]);
        handleBulkDataCartCounter({type:"RESET_CART"})
      }
  }


  useEffect(() => {
    if (isFocused) {
      getPartsinCartList(true)
    }
  }, [isFocused])



  const saveTimerRef = useRef(null);
  
  useEffect(() => {
    if(isFocused){
    const cartValues = Object.values(cartCounter || {});
    const hasChange = cartValues.some(item => item?.isChange);
  
    if (!hasChange) return;
  
    // 🔁 reset debounce
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
  
    saveTimerRef.current = setTimeout(() => {
      handleSave();
    }, 1000);
  
  }
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [cartCounter]);

  const totalPartsCount = Object.values(cartCounter || {}).reduce(
    (acc, curr) => acc + curr?.count,
    0
  );

  // 🔹 Increment
  const handleIncrement = useCallback((item) => {
    setCartCounter({part_number: item?.part_number, operation: "INC", isChange:true })
  },[cartCounter]);
  
  // 🔹 Decrement
  const handleDecrement = useCallback((item) => {
    if(cartCounter[item?.part_number]?.["count"] === 1) {
      handleDelete(item)
    } else {
      setCartCounter({part_number: item?.part_number, operation: "DEC", isChange:true })
    }
  },[cartCounter]);
  
  
  const handleDelete = useCallback(async(item) => {
    const delObj = {
      wono: route?.params.sono,
      itemNo:item?.part_number,
          reference_id: route?.params.sono,
          reference_type:notesTagsTypes.work_order,
        }
  
  
        const deleteApiObj = await deletePartApi(delObj)
        if(Boolean(deleteApiObj)){
          setCartCounter({part_number: item?.part_number, operation: "REMOVE",})
          getPartsinCartList(false)
        }
  },[cartCounter]);
  
    const handleAddPress = useCallback((item) => {
        setCartCounter({part_number: item?.part_number, operation: "ADD", description:item?.description, isChange:true })
  },[cartCounter]);
  
    // 🔹 Manual input handler
    const handleManualChange = useCallback((item, inputValue) => {
      // If cleared or zero → collapse back
      if (inputValue === '' || inputValue === '0') {
         setCartCounter({part_number: item?.part_number, operation: "INPUT", quantity:0 })
        return;
      }
  
      const num = Number.parseInt(inputValue, 10);
      if (!Number.isNaN(num) && num > 0) {
         setCartCounter({part_number: item?.part_number, operation: "INPUT", quantity:num, isChange:true })
      }
    },[cartCounter]);



  const closeMessageModal = () => {
    setMessageModalVisible(false);
    setShowMessage('');
  };

     const handleSave = async () => {
  if (Object.values(cartCounter || {}).length < 1) {
    return;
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
      wono: String(route?.params.sono),
      interface_number: route.params?.interfacenumber
        ? String(route.params?.interfacenumber)
        : "",
    };

    // 🔹 Build array instead of calling API in loop
    const itemsArray = Object.entries(cartCounter)
      .filter(([_, item]) => item?.isChange)
      .map(([part_number, item]) => ({
        itemno: part_number,
        qtyshipped: item.count,
        description: item.description,
        ...apiCommonData,
      }));

    if (itemsArray.length > 0) {
      await addPartToCartApi(itemsArray); // ✅ send array
    }

  } catch (err) {
    console.error(err);
  } finally {
    // getPartsinCartList(false)
  }
};


      const onRefresh = async () => {
  setIsRefresh(true);
  try {
    await getPartsinCartList(false);
  } finally {
    setIsRefresh(false);
  }
};

  return (
    <View style={styles.container}>
      <Pressable style={styles.header}
        onPress={() => funExpand(RegistryCategories.CART)}>
        <View style={styles.headerLeft}>
          <Pressable style={styles.addButton}>
            <CartIcon
              width={iconSizeValue}
              height={iconSizeValue}
            />
          </Pressable>
          <Text style={styles.headerTitle}>
            Cart {totalPartsCount > 0 && `(${totalPartsCount})`}
          </Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {/* {productData?.length > 0 && 
          <Pressable 
          onPress={handleSave}
            >
            <Icon name="save" size={22} color={Colors.black} style={{marginTop:3,marginRight:5}} />
          </Pressable>
          } */}
          <Pressable
            onPress={toggleAddCartModal}>
            <PartsIcon width={26} height={26} />
          </Pressable>
        </View>
      </Pressable>
          <FlatList
            data={productData}
            keyboardShouldPersistTaps={"always"}
            automaticallyAdjustKeyboardInsets={true}
            renderItem={({ item }) => <PartsCatalogCard product={item} 
            handleAddPress={handleAddPress}
              handleDecrement={handleDecrement}
              handleDelete={handleDelete}
              handleIncrement={handleIncrement}
              handleManualChange={handleManualChange}
              value={cartCounter?.[item.part_number]?.["count"] || 0}
              screenName ="Registry"
              partslogo = {partslogo}
            />}
            keyExtractor={({ part_number }) => part_number}
            ListFooterComponent={() => <View style={{ marginBottom: 36 }} />}
            // style={{flex:}}
            refreshControl={<RefreshControl refreshing={isRefresh} onRefresh={onRefresh}/>}
            // refreshing
            contentContainerStyle={{flexGrow:1}}
            ListEmptyComponent={()=>{
              return loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={Colors.blue7} />
          </View>
        ) : (
          <View style={styles.emptyCartContainer}>
            <Text style={styles.emptyCartText}>No cart items</Text>
          </View>
        )
              
            }}
          />
      
      {addCartModal && (
        <AddCartItemModal
          addCartModal={addCartModal}
          setAddCartModal={setAddCartModal}
          handleNavigation={handleNavigation}
        />
      )}

        <ShowMessageModal
          handleMessageModal={closeMessageModal}
          messageModalVisible={messageModalVisible}
          showMessage={showMessage}
          multipleActions={false}
          primaryResponseButton={Strings.BTNPOSITIVE}
        />

    </View>
  );
};

export default Registry;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: Colors.INWHITE,
  },
  header: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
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
  emptyCartText:{ fontSize: 16, color: '#666' },
  emptyCartContainer:{ flex:1,justifyContent:JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER }
});