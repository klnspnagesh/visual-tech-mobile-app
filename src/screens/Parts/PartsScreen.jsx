import React, { useCallback, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Animated,
  Easing,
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
import DynamicScreenHeader from '../../components/DynamicScreenHeader';
import { getPartsDataAync } from '../../services/PartsService';
import PartsFilterModal from '../../Models/PartsFilterModal';
import { notesTagsTypes } from '../../utils/constants';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import PartsList from './PartsList';

const PartsScreen = ({ navigation, route }) => {
  const { handleBulkDataCartCounter, cartCounter, partSerialChecksApiData } = useTabData();
  const [filteredData, setFilteredData] = useState([]);
  const [Loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterModal, setfilterModal] = useState(false);
  const [disableSave, setDisableSave] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
const [hasSearched, setHasSearched] = useState(false);
  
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
      if(item?.line_item_count > 0) {
      acc[item.part_number] = {
        // count: item.line_item_count || 0,
        count: 0,
        description: item.description || '',
        isChange: false,
        costMethod: item.cost_method || '',
      };
      return acc;
    }
    }, {});
    // handleBulkDataCartCounter({ type: 'BULK_DATA', data: bulkCart });
  };

  const getPartsList = async (searchText = '') => {
    
    if(searchText && searchText?.trim()?.length > 0){
    const PartsObj = {
      itemNo: searchText,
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
  }
  }

  const handleCartResponse = (res) => {
    if (res?.length > 0) {
      
      setFilteredData(res);
      prepopulateCart(res);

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

  // ✅ RESET when cleared
  if (!text || text.trim().length === 0) {
    setFilteredData([]);
    setHasSearched(false);
    setIsSearching(false);
    return;
  }

  // ✅ typing started
  setIsSearching(true);

  debounceRef.current = setTimeout(async () => {
    await getPartsList(text);

    // ✅ search completed
    setIsSearching(false);
    setHasSearched(true);

  }, 1000);

}, []);


  const handleBarcodeScanned = async (barcode) => {
    getPartsList(barcode);
    setSearch(barcode);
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
        disableSave={disableSave}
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
        <PartsList
        data={filteredData}
        setFilteredData={setFilteredData}
        screenName={"screenName"}
        setDisableSave={setDisableSave}
        isSearching={isSearching}
  hasSearched={hasSearched}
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
