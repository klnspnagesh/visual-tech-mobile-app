import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Animated,
  Easing,
  SectionList,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Search from '../workorder/search/Search';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {
  alignProps,
  FlexProps,
  FontsFamily,
  JustifyContentProps,
  SearchDimensions,
} from '../../utils/Values';
import PartsCatalogCard from './PartsCatalogCard';
import DynamicScreenHeader from '../../components/DynamicScreenHeader';
import {
  deletePartApi,
  getPartsDataAync,
  getSerialPartsDataAync,
} from '../../services/PartsService';
import PartsFilterModal from '../../Models/PartsFilterModal';
import { notesTagsTypes } from '../../utils/constants';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import SerialCatalogCard from './SerialCatalogCard';

const PartsScreen = ({ navigation, route }) => {
  const { cartCounter, setCartCounter, handleBulkDataCartCounter, setPartSerialChecksApiData, partSerialChecksApiData } =
    useTabData();
  const [filteredData, setFilteredData] = useState([]);
  const [Loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterModal, setfilterModal] = useState(false);
  const [partDelLoader, setPartDelLoader] = useState(false);
  const [partslogo, setPartslogo] = useState('');
  const [code, setCode] = useState("");
  const [serialChecked, setSerialChecked] = useState({});

  const calledSet = useRef(new Set());
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const debounceRef = useRef(null);

  const startRotation = () => {
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
  };

  const stopRotation = () => {
    rotateAnim.stopAnimation();
    rotateAnim.setValue(0);
  };




  const prepopulateCart = (apiData) => {
    const bulkCart = apiData.reduce((acc, item) => {
      acc[item.part_number] = {
        count: item.line_item_count || 0,
        description: item.description || '',
        isChange: false,
      };
      return acc;
    }, {});
    handleBulkDataCartCounter({ type: 'BULK_DATA', data: bulkCart });
  };

  const getPartsList = useCallback(async (searchText = '') => {
    const wareHouseCode = await getUserFromStorageAsync(Strings.WAREHOUSECODE);
    const partLogo = await getUserFromStorageAsync('companyLogo');
    setPartslogo(partLogo);

    const PartsObj = {
      itemNo: searchText,
      whsCode: wareHouseCode,
      wono: route?.params?.sono,
      reference_id: route?.params?.sono,
      reference_type: notesTagsTypes.work_order,
    };

    try {
      setLoading(true);
      startRotation();

      const res = await getPartsDataAync(PartsObj);


      const filteredArray = res?.filter(
        (item) =>
          item.manufacturer_code?.trim() !== '' &&
          item.manufacturer_description?.trim() !== '',
      );

      handleCartResponse(filteredArray);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
      stopRotation();
    }
  }, []);

  // -----------------------------
  // ✅ UPDATED FUNCTION WITH FIX
  // -----------------------------
  const handleCartResponse = (res) => {
    if (res?.length > 0) {

      // ⭐ FIX: Handle null data safely
      const cleaned = res.map(item => ({
        ...item,
        data: Array.isArray(item.data) ? item.data : []  
      }));

      setFilteredData(cleaned);
      calledSet.current = new Set();
      prepopulateCart(cleaned);

    } else {
      setFilteredData([]);
      handleBulkDataCartCounter({ type: 'RESET_CART' });
    }
  };


const searchFilterFunction = useCallback((text) => {
  setSearch(text);

  if (debounceRef.current) {
    clearTimeout(debounceRef.current);
  }

  debounceRef.current = setTimeout(() => {
    getPartsList(text);
  }, 1000);
}, []);

  const handleIncrement = (item) =>
    setCartCounter({ part_number: item.part_number, operation: 'INC', isChange: true });

  const handleDecrement = (item) =>
    cartCounter[item.part_number]?.count === 1
      ? handleDelete(item)
      : setCartCounter({ part_number: item.part_number, operation: 'DEC', isChange: true });

  const handleDelete = async (item) => {
    const delObj = {
      wono: route?.params.sono,
      itemNo: item.part_number,
      reference_id: route?.params.sono,
      reference_type: notesTagsTypes.work_order,
    };

    const deleteApiObj = await deletePartApi(delObj);
    if (deleteApiObj) {
      setCartCounter({ part_number: item.part_number, operation: 'REMOVE' });
    }
  };

  const handleAddPress = (item) =>
    setCartCounter({
      part_number: item.part_number,
      operation: 'ADD',
      description: item.description,
      isChange: true,
    });

  const handleManualChange = (item, inputValue) => {
    if (inputValue === '' || inputValue === '0') {
      return setCartCounter({
        part_number: item.part_number,
        operation: 'INPUT',
        quantity: 0,
        isChange: true,
      });
    }

    const num = parseInt(inputValue, 10);
    if (!isNaN(num) && num > 0) {
      setCartCounter({
        part_number: item.part_number,
        operation: 'INPUT',
        quantity: num,
        isChange: true,
      });
    }
  };

  const handleBarcodeValue = (barcode) => {
  setSearch(barcode);
  setCode(barcode);   // ← sets barcode for SerialCatalogCard
};

  const handleBarcodeScanned = async (barcode) => {
    getPartsList(barcode);
    handleBarcodeValue(barcode);
  };

const updateSerialChange = (prevState, partNumber, serialNo, itemChecked) => {
  const partData = prevState?.[partNumber] || {};
  const prevValue = partData?.[serialNo]; // previous stored change

  // If serial already stored and user clicks → remove (revert)
  if (prevValue !== undefined) {
    const updatedPart = { ...partData };
    delete updatedPart[serialNo];

    // Remove partNumber if empty
    if (Object.keys(updatedPart).length === 0) {
      const updatedState = { ...prevState };
      delete updatedState[partNumber];
      return updatedState;
    }

    return {
      ...prevState,
      [partNumber]: updatedPart,
    };
  }

  // Add serial with its new value (opposite of initial item.checked)
  return {
    ...prevState,
    [partNumber]: {
      ...partData,
      [serialNo]: !itemChecked,
    },
  };
};


const serialCheck = (item, partNumber) => {
  setPartSerialChecksApiData(prev => {
    
    
    return updateSerialChange(prev, partNumber, item.serialNo, item.matched);
  });

}

const cartHandler = (item, partNumber) => {
 const isChecked = partSerialChecksApiData?.[partNumber]?.[item.serialNo] || item.matched;
  // console.log(isChecked,'isCheckedisCheckedisChecked')
  setCartCounter({
    part_number: partNumber,
    operation: isChecked ? "DEC" : "INC",
    isChange: true,
  });
}

const handleSerialCheck = async (item, partNumber) => {
  // await cartHandler(item, partNumber)
await serialCheck(item, partNumber)
 
};




  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  console.log(partSerialChecksApiData, cartCounter,'codevalue')
  return (
    <View style={styles.container}>
      <DynamicScreenHeader
        navigation={navigation}
        headerTitle={'Parts Catalog'}
        onBarcodeScanned={handleBarcodeScanned}
      />
      <View style={styles.searchView}>
        <Search
          onChangeText={searchFilterFunction}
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
            <Icon name="settings-sharp" size={55} color={Colors.blue7} />
          </Animated.View>
          <Text style={styles.loaderText}>Loading Parts...</Text>
        </View>
      ) : (
        <SectionList
          sections={filteredData}
          renderSectionHeader={({ section: item }) => (
            <PartsCatalogCard
              product={item}
              handleAddPress={handleAddPress}
              handleDecrement={handleDecrement}
              handleDelete={handleDelete}
              handleIncrement={handleIncrement}
              handleManualChange={handleManualChange}
              value={cartCounter[item.part_number]?.['count'] || 0}
              partDelLoader={partDelLoader}
              setPartDelLoader={setPartDelLoader}
              partslogo={partslogo}
            />
          )}
          renderItem={({ item, section, index }) => {
            if (section.cost_method === '4') {
              return (
                <View
                  style={{
                    borderColor: '#ccc',
                    borderLeftWidth: 1.5,
                    borderRightWidth: 1.5,
                    borderBottomWidth:
                      index === section?.data?.length - 1 ? 1.5 : 0,
                    borderBottomEndRadius:
                      index === section?.data?.length - 1 ? 8 : 0,
                    borderBottomStartRadius:
                      index === section?.data?.length - 1 ? 8 : 0,
                    borderTopWidth: 0,
                    paddingHorizontal: 16,
                    marginHorizontal: 10,
                  }}>
                  <SerialCatalogCard
                    item={item}
                    isLastItem={index === section?.data?.length - 1}
                    checked={partSerialChecksApiData?.[section?.part_number]?.[item?.serialNo] || item.matched || false}
                    onPress={() => handleSerialCheck(item, section?.part_number)}
                  />
                </View>
              );
            }
          }}
          stickySectionHeadersEnabled={false}
          keyExtractor={(item, index) => item + index}
          contentContainerStyle={styles.contantStyle}
          ListEmptyComponent={() => (
            <Text style={styles.emptyText}>No Parts Found</Text>
          )}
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
  container: { flex: 1, backgroundColor: '#fff' },
  loaderContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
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
  searchView: {
    marginTop: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: 7,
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
});
