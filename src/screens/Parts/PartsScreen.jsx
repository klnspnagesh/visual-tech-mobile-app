import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Animated,
  Easing,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Search from '../workorder/search/Search';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import { alignProps, FlexProps, FontsFamily, JustifyContentProps, SearchDimensions } from '../../utils/Values';
import PartsCatalogCard from './PartsCatalogCard';
import DynamicScreenHeader from '../../components/DynamicScreenHeader';
import { deletePartApi, getPartsDataAync } from '../../services/PartsService';
import PartsFilterModal from '../../Models/PartsFilterModal';
import { notesTagsTypes } from '../../utils/constants';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';

const PartsScreen = ({ navigation, route }) => {
  const {cartCounter, setCartCounter, handleBulkDataCartCounter} = useTabData()
  const [filteredData, setFilteredData] = useState([]);
  const [Loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterModal, setfilterModal] = useState(false);
  const [partDelLoader, setPartDelLoader] = useState(false);
  const [partslogo, setPartslogo] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const startRotation = () => {
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  };

  const stopRotation = () => {
    rotateAnim.stopAnimation();
    rotateAnim.setValue(0);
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
  handleBulkDataCartCounter({type:"BULK_DATA",data:bulkCart})
};

  const getPartsList = useCallback(async (searchText='') => {
      const wareHouseCode = await getUserFromStorageAsync(Strings.WAREHOUSECODE);
        const partLogo = await getUserFromStorageAsync('companyLogo')
           setPartslogo(partLogo);
    const PartsObj ={
      itemNo: searchText,
      whsCode:wareHouseCode,
      wono :route?.params?.sono,
      reference_id :route?.params?.sono,
      reference_type:notesTagsTypes.work_order
    }
    try {
      setLoading(true);
      startRotation();
      const res = await getPartsDataAync(PartsObj);
      const filteredArray = res.filter(item =>
  item.manufacturer_code?.trim() !== '' &&
  item.manufacturer_description?.trim() !== ''
);
      await handleCartResponse(filteredArray)
    } catch (error) {
    } finally {
      setLoading(false);
      stopRotation();
    }
  }, []);

  const handleCartResponse =(res) =>{
 if(res?.length > 0) {
        setFilteredData(res);
        prepopulateCart(res);
      } else {
        setFilteredData([]);
        handleBulkDataCartCounter({type:"RESET_CART"})
      }
  }


  useEffect(() => {
    
    const handler = setTimeout(() => {
      getPartsList(search);
    }, 1000);
 
    return () => {
      clearTimeout(handler);
    };
  }, [search]);

  // Simple search text update without API call
 const searchFilterFunction = (text) => {
  setSearch(text);

  if (text.trim().length === 0) {
    setHasSearched(false);
    setFilteredData([]);
    return;
  }

  setHasSearched(true);

  const filtered = filteredData.filter(item =>
    item.part_name?.toLowerCase().includes(text.toLowerCase()) ||
    item.part_number?.toLowerCase().includes(text.toLowerCase())
  );

  setFilteredData(filtered);
};


  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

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
        setCartCounter({part_number: item?.part_number, operation: "REMOVE", })
      }
 
},[cartCounter]);

  const handleAddPress = useCallback((item) => {
      setCartCounter({part_number: item?.part_number, operation: "ADD", description:item?.description,isChange:true })
},[cartCounter]);

  // 🔹 Manual input handler
  const handleManualChange = useCallback((item, inputValue) => {
   
    // If cleared or zero → collapse back
    if (inputValue === '' || inputValue === '0') {
       setCartCounter({part_number: item?.part_number, operation: "INPUT", quantity:0,isChange:true })
      return;
    }

    const num = Number.parseInt(inputValue, 10);
    if (!Number.isNaN(num) && num > 0) {
       setCartCounter({part_number: item?.part_number, operation: "INPUT", quantity:num,isChange:true })
    }
  },[cartCounter]);




    const handleBarcodeValue = (barcode) => {
    setSearch(barcode);
}
  const handleBarcodeScanned = useCallback(async(barcode) => {
      getPartsList(barcode);
     handleBarcodeValue(barcode);
  }, []);

  return (
    <View style={styles.container}>
      <DynamicScreenHeader navigation={navigation} headerTitle={'Parts Catalog'}
  onBarcodeScanned={handleBarcodeScanned}
  
  />
      <View style={styles.searchView}>
        <Search
          onChangeText={text => searchFilterFunction(text)}
          value={search}
          placeholder={Strings.CatalogSearch}
          borderWidth={1}
          borderColor={Colors.gray4}
          elevation={5}
          width={'100%'}
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.white}
          inputStyle={styles.containerStyle}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
        />
      </View>

      {Loading ? (
        <View style={styles.loaderContainer}>
          <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <Icon name="settings-sharp" size={55}  color={Colors.blue7}/>
          </Animated.View>
          <Text style={styles.loaderText}>Loading Parts...</Text>
        </View>
      ) : (
        <FlatList
          data={hasSearched ? filteredData : []}
          keyExtractor={(item, index) =>
            item?.id?.toString() || index.toString()
          }
          keyboardShouldPersistTaps={"always"}
          automaticallyAdjustKeyboardInsets={true}
          renderItem={({ item }) => (
            <PartsCatalogCard
              product={item}
              handleAddPress={handleAddPress}
              handleDecrement={handleDecrement}
              handleDelete={handleDelete}
              handleIncrement={handleIncrement}
              handleManualChange={handleManualChange}
              value={cartCounter[item.part_number]?.["count"] || 0}
               partDelLoader={partDelLoader}
              setPartDelLoader={setPartDelLoader}
               partslogo = {partslogo}
            />
          )}
          contentContainerStyle={styles.contantStyle}
          showsVerticalScrollIndicator={false}
         ListEmptyComponent={
  hasSearched ? (
    <Text style={styles.emptyText}>{Strings.NO_PARTS}</Text>
  ) : (
    <Text style={styles.emptyText}>{Strings.TYPE_PART_TO_SEARCH}</Text>
  )
}

        />
      )}
      
      {filterModal && (
        <PartsFilterModal
          filterModal={filterModal}
          setfilterModal={setfilterModal}
        />
      )}
    </View>
  );
};

export default PartsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loaderContainer: {
    flex: 1,
    justifyContent:JustifyContentProps.CONTENTCENTER,
    alignItems:alignProps.ITEMSCENTER,
  },
  loaderText: {
    marginTop: 12,
    fontSize: 16,
    color: Colors.gray10,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    color: Colors.gray1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  searchView:{
     marginTop: 6,
     flexDirection:FlexProps.DIRECTIONROW, 
     paddingHorizontal: 7 
  },
  filterView:{ 
    height: 42, 
    width: '10%',
    flex: 1, 
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems:alignProps.SELFCENTER
  }, 
  contantStyle: {
    marginTop: 10,
    width: '98%',
    alignSelf: alignProps.SELFCENTER,
    paddingBottom: 20,
  },
  containerStyle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 15,
    height: 42,
    marginTop: 2,
  },
  searchIcon:{justifyContent:'center',alignItems:'center'},
  barcodeContainer: {
    padding: 12,
    backgroundColor: Colors.blue7,
    marginHorizontal: 10,
    borderRadius: 8,
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  barcodeLabel: {
    color: Colors.white,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 14,
    marginBottom: 4,
  },
  barcodeValue: {
    color: Colors.white,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: 16,
  },
});