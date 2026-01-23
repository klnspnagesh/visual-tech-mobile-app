import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Animated,
  Easing,
  SectionList,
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
const mockData = [
  {
    "part_number": "007413F",
    "description": "LEFT HAND BLOWER ASSEMBLY 992-2342 KIT",
    "unit_price": 0,
    "net_price": null,
    "estimated_price": null,
    "extended_price": null,
    "data": [
      { "serialNo": "SN-10001", "isChecked": true },
      { "serialNo": "SN-10002", "isChecked": false },
      { "serialNo": "SN-10003", "isChecked": false },
      { "serialNo": "SN-10004", "isChecked": true },
      { "serialNo": "SN-10005", "isChecked": false },
      { "serialNo": "SN-10006", "isChecked": false }
    ],
    "cost": null,
    "cost_method": "4",
    "quantity_on_hand": 2,
    "line_item_count": 0,
    "manufacturer_code": "RAYPAK",
    "manufacturer_description": "BOILERS",
    "interface_number": null,
    "line_item_id": null
  },

  {
    "part_number": "008512X",
    "description": "CONDENSER FAN MOTOR",
    "unit_price": 120.5,
    "net_price": 110.2,
    "estimated_price": null,
    "extended_price": null,
    "data": [
      { "serialNo": "SN-20001", "isChecked": false },
      { "serialNo": "SN-20002", "isChecked": true },
      { "serialNo": "SN-20003", "isChecked": false },
      { "serialNo": "SN-20004", "isChecked": true }
    ],
    "cost": null,
    "cost_method": "2",
    "quantity_on_hand": 5,
    "line_item_count": 0,
    "manufacturer_code": "DAIKIN",
    "manufacturer_description": "DAIKIN GLOBAL AC",
    "interface_number": null,
    "line_item_id": null
  },

  {
    "part_number": "009722F",
    "description": "IGNITION CONTROL MODULE",
    "unit_price": 89.99,
    "net_price": 79.99,
    "estimated_price": null,
    "extended_price": null,
    "data": [
      { "serialNo": "SN-30001", "isChecked": false },
      { "serialNo": "SN-30002", "isChecked": false },
      { "serialNo": "SN-30003", "isChecked": true },
      { "serialNo": "SN-30004", "isChecked": false },
      { "serialNo": "SN-30005", "isChecked": true },
      { "serialNo": "SN-30006", "isChecked": false }
    ],
    "cost": null,
    "cost_method": "2",
    "quantity_on_hand": 3,
    "line_item_count": 0,
    "manufacturer_code": "RAYPAK",
    "manufacturer_description": "BOILERS",
    "interface_number": null,
    "line_item_id": null
  },

  {
    "part_number": "010223M",
    "description": "WATER PUMP ASSEMBLY",
    "unit_price": 258.75,
    "net_price": 240.0,
    "estimated_price": null,
    "extended_price": null,
    "data": [
      { "serialNo": "SN-40001", "isChecked": false },
      { "serialNo": "SN-40002", "isChecked": true },
      { "serialNo": "SN-40003", "isChecked": false }
    ],
    "cost": null,
    "cost_method": "2",
    "quantity_on_hand": 6,
    "line_item_count": 0,
    "manufacturer_code": "TACO",
    "manufacturer_description": "TACO PUMPS",
    "interface_number": null,
    "line_item_id": null
  },

  {
    "part_number": "011845X",
    "description": "HEAT EXCHANGER COIL KIT",
    "unit_price": 410.0,
    "net_price": 398.0,
    "estimated_price": null,
    "extended_price": null,
    "data": [
      { "serialNo": "SN-50001", "isChecked": true },
      { "serialNo": "SN-50002", "isChecked": false },
      { "serialNo": "SN-50003", "isChecked": false },
      { "serialNo": "SN-50004", "isChecked": true }
    ],
    "cost": null,
    "cost_method": "4",
    "quantity_on_hand": 1,
    "line_item_count": 0,
    "manufacturer_code": "YORK",
    "manufacturer_description": "YORK",
    "interface_number": null,
    "line_item_id": null
  }
]

const PartsScreen = ({ navigation, route }) => {
  const { cartCounter, setCartCounter, handleBulkDataCartCounter } =
    useTabData();
  const [filteredData, setFilteredData] = useState([]);
  const [Loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterModal, setfilterModal] = useState(false);
  const [partDelLoader, setPartDelLoader] = useState(false);
  const [partslogo, setPartslogo] = useState('');

  const calledSet = useRef(new Set());
  const rotateAnim = useRef(new Animated.Value(0)).current;



  // ROTATION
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

  // PREPOPULATE CART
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

  //-------------------------
  // MAIN PARTS API
  //-------------------------
  const getPartsList = useCallback(async (searchText = '') => {
        // setLoading(false);
    // return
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
console.log(res,'resresasdasresres')

  // const cleaned = res.filter(item => Array.isArray(item?.data));
      const filteredArray = res?.filter(
        (item) =>
          item.manufacturer_code?.trim() !== '' &&
          item.manufacturer_description?.trim() !== '',
      );

      handleCartResponse(filteredArray);
    } catch (error) {
      console.log('Error:', error);
    } finally {
      setLoading(false);
      stopRotation();
    }
  }, []);

  //-------------------------
  // DO NOT MODIFY THIS
  //-------------------------
  const handleCartResponse = (res) => {
    if (res?.length > 0) {
      setFilteredData(res);
      calledSet.current = new Set();
      prepopulateCart(res);
    } else {
      setFilteredData([]);
      handleBulkDataCartCounter({ type: 'RESET_CART' });
    }
  };

  //-------------------------
  // SEARCH TRIGGER
  //-------------------------
  useEffect(() => {
    const handler = setTimeout(() => {
      getPartsList(search);
    }, 1000);
    return () => clearTimeout(handler);
  }, [search]);

  const searchFilterFunction = (text) => setSearch(text);

  //-------------------------
  // CART ACTIONS
  //-------------------------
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

  // BARCODE
  const handleBarcodeValue = (barcode) => setSearch(barcode);

  const handleBarcodeScanned = async (barcode) => {
    getPartsList(barcode);
    handleBarcodeValue(barcode);
  };

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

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
        // ItemSeparatorComponent={()=><View style={{height:2}}/>}
          // SectionSeparatorComponent={() => <View style={{ height: 15 }} />}
          // stickySectionHeadersEnabled
        renderSectionHeader={({section:item})=>{
          return (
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
          )
        }}
        renderItem={({item,section, index})=> {
          if(section.cost_method === "4"){
          return (
            <View style={{
              borderColor: "#ccc",
              borderLeftWidth: 1.5,
              borderRightWidth: 1.5,
              borderBottomWidth: index === section?.data?.length - 1 ? 1.5 : 0,
              borderBottomEndRadius: index === section?.data?.length - 1 ? 8 : 0,
              borderBottomStartRadius: index === section?.data?.length - 1 ? 8 : 0,
              borderTopWidth: 0,  // connects smoothly to header
              paddingHorizontal: 16,
              marginHorizontal: 10,
            }}>
              <SerialCatalogCard
                item={item}
                isLastItem={index === section?.data?.length -1}
                // barcode={code}
                // onSerialSelect={handleSerialSelected}
              />
            </View>
          )
        }}}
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
