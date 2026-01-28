import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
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
import PartsList from '../Parts/PartsList';
import SaveIcon from '../../assets/Images/save.svg';

const Registry = ({ navigation, route }) => {
  const { cartCounter, partSerialChecksApiData,handleBulkDataCartCounter,setPartSerialChecksApiData } = useTabData()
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
      isChange: false,
      costMethod: item.cost_method || '',
    };
    return acc;
  }, {});
  // Dispatch a single action to update the reducer
  handleBulkDataCartCounter({type:"BULK_DATA", data:bulkCart})
};


  const getPartsinCartList = async (isLoad) => {
    setLoading(isLoad);
    const wareHouseCode = await getUserFromStorageAsync(Strings.WAREHOUSECODE);     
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



  const totalPartsCount = Object.values(cartCounter || {}).reduce(
    (acc, curr) => acc + curr?.count,
    0
  );

  
  



  const closeMessageModal = () => {
    setMessageModalVisible(false);
    setShowMessage('');
  };

 const handleSave = async () => {

  try {
    setSaveLoading(true)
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
        description: item.description,
        ...handleSerialPartdata(part_number, item),
        ...apiCommonData,
      }));
    // ✅ Single API call with array
    if (payload.length > 0) {
     await addPartToCartApi(payload);
     await getPartsinCartList(false);
    }

  } catch (err) {
    console.error(err);
  } finally {
    setSaveLoading(false);
  }
};

const handleSerialPartdata = (partNumber, item) => {
  if(item.costMethod === "4") {
    const checked_serialnumbers = [];
  const unchecked_serialnumbers = [];
  let countOfSerials = 0

  Object.entries(partSerialChecksApiData?.[partNumber]).forEach(([serialNo, value]) => {
    const entry = { SerialNo: serialNo, matched: Boolean(value) };
    if (value) {
      countOfSerials += 1;
      checked_serialnumbers.push(entry);
    } else {
      countOfSerials = item.count
      unchecked_serialnumbers.push(entry);
    }
  });
   setPartSerialChecksApiData(prev => {
    const updatedState = { ...prev };
    delete updatedState[partNumber];
    return updatedState;
  });
  return  {serialnumbers:[{ checked_serialnumbers, unchecked_serialnumbers }], qtyshipped: countOfSerials};
  }
  else {
    return { serialnumbers: [], qtyshipped: item.count }
  }
}


      const onRefresh = async () => {
  setIsRefresh(true);
  try {
    await getPartsinCartList(false);
  } finally {
    setIsRefresh(false);
  }
};
console.log('headerTitle',cartCounter, partSerialChecksApiData);
  return (
    <View style={styles.container} pointerEvents={saveLoading ? 'none' : 'auto'}>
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
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Pressable
            onPress={toggleAddCartModal}>
            <PartsIcon width={26} height={26} />
          </Pressable>
          <Pressable
            onPress={handleSave}>
            {saveLoading ? <ActivityIndicator size="small" color={Colors.blue7} /> : <SaveIcon width={26} height={26} />}
          </Pressable>
        </View>
      </Pressable>
         
        <PartsList
        data={productData}
        setFilteredData={setProductData}
        screenName={"Registry"}
        onRefresh={onRefresh}
        isRefresh={isRefresh}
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