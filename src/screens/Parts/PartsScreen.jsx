import React, { useCallback, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Animated,
  Easing,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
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
import PartsSearch from './PartsSearch';

const PartsScreen = ({ navigation, route }) => {
  const { handleBulkDataCartCounter, cartCounter, partSerialChecksApiData, partsViewMode, setPartsViewMode } = useTabData();
  const [filteredData, setFilteredData] = useState([]);
  const [Loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterModal, setfilterModal] = useState(false);
  const [disableSave, setDisableSave] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
const [hasSearched, setHasSearched] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false); 
  const viewMode = partsViewMode;
  const setViewMode = setPartsViewMode;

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
      }
      return acc;
    }, {});
    // handleBulkDataCartCounter({ type: 'BULK_DATA', data: bulkCart });
  };

  // ✅ updated with pagination
  const getPartsList = async (searchText = '', pageNo = 1) => {
    if (!searchText || searchText.trim().length === 0) return;

    const PartsObj = {
      itemNo: searchText,
      wono: route?.params?.sono,
      reference_id: route?.params?.sono,
      reference_type: notesTagsTypes.work_order,
    };

    try {
      pageNo === 1 ? setLoading(true) : setLoadingMore(true);
      if (pageNo === 1) startRotation();

      const res = await getPartsDataAync(PartsObj, pageNo, 20);

      const filteredArray = res?.filter(
        (item) =>
          item.manufacturer_code?.trim() !== '' &&
          item.manufacturer_description?.trim() !== '',
      );

      // ✅ check if more data exists
      if (filteredArray.length < 20) {
        setHasMore(false);
      }

      setFilteredData((prev) =>
        pageNo === 1 ? filteredArray : [...prev, ...filteredArray],
      );

      if (pageNo === 1) {
        prepopulateCart(filteredArray);
      }

    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      stopRotation();
    }
  };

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
      // ✅ reset pagination
      setPage(1);
      setHasMore(true);

      await getPartsList(text, 1);

      setIsSearching(false);
      setHasSearched(true);
    }, 1000);

  }, []);

  const handleBarcodeScanned = useCallback(async (barcode) => {
    setPage(1);
    setHasMore(true);
    getPartsList(barcode, 1);
    setSearch(barcode);
  }, []);

  // ✅ load more
  const loadMore = useCallback(() => {
    if (Loading || loadingMore || !hasMore) return;

    const nextPage = page + 1;
    setPage(nextPage);
    getPartsList(search, nextPage);
  }, [Loading, loadingMore, hasMore, page, search]);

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
        {/*  Pass viewMode and setViewMode down to PartsSearch */}
        <PartsSearch
          onChangeText={searchFilterFunction}
          value={search}
          viewMode={viewMode}
          setViewMode={setViewMode}
        />
      </View>

      <View style={styles.listWrapper}>
        <PartsList
        data={filteredData}
        setFilteredData={setFilteredData}
        screenName={"screenName"}
        setDisableSave={setDisableSave}
        isSearching={isSearching}
  hasSearched={hasSearched}
          loadMore={loadMore}        
          loadingMore={loadingMore} 
            viewMode={viewMode}
        />
        {Loading && (
          <View style={[StyleSheet.absoluteFillObject, styles.loaderContainer]}>
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Icon name="settings-sharp" size={55} color={Colors.blue7} />
            </Animated.View>
            <Text style={styles.loaderText}>Loading Parts...</Text>
          </View>
        )}
      </View>

      {filterModal && (
        <PartsFilterModal
          visible={filterModal}
          onClose={() => setfilterModal(false)}
        />
      )}
    </View>
  );
};

export default PartsScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  listWrapper: {
    flex: 1,
  },
  loaderContainer: {
    backgroundColor: '#fff',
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
    paddingHorizontal: 10,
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
