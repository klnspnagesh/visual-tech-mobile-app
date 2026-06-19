import React, { useCallback, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Animated,
  Easing,
  Switch,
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
import usePartsStore from '../../store/PartsStore';
import PartsList from './PartsList';
import PartsSearch from './PartsSearch';

const PartsScreen = ({ navigation, route }) => {
  const { partsViewMode, setPartsViewMode } = usePartsStore();
  const [filteredData, setFilteredData] = useState([]);
  const [Loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterModal, setfilterModal] = useState(false);
  const [disableSave, setDisableSave] = useState(false);
  const [warehouseChecked, setWarehouseChecked] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchAreaBottom, setSearchAreaBottom] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState('');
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
  const getPartsList = async (searchText = '', pageNo = 1, warehouseList = false) => {
    if (!searchText || searchText.trim().length === 0) return;

    const PartsObj = {
      itemNo: searchText,
      wono: route?.params?.sono,
      reference_id: route?.params?.sono,
      reference_type: notesTagsTypes.work_order,
      warehouseList,
    };

    try {
      pageNo === 1 ? setLoading(true) : setLoadingMore(true);
      if (pageNo === 1) startRotation();

      const res = await getPartsDataAync(PartsObj, pageNo, 20);
      console.log(res,'askjdaskjhd')

      const filteredArray = (res ?? []).filter(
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


  const handleWarehouseToggle = useCallback(async () => {
    const newChecked = !warehouseChecked;
    setWarehouseChecked(newChecked);
    if (!search || search.trim().length === 0) {
      setSearchError('Please enter a search value');
      return;
    }
    setSearchError('');
    setPage(1);
    setHasMore(true);
    await getPartsList(search, 1, newChecked);
  }, [warehouseChecked, search]);

const searchFilterFunction = useCallback((text) => {
  setSearch(text);
  setSearchError('');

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

      await getPartsList(text, 1, warehouseChecked);

      setIsSearching(false);
      setHasSearched(true);
    }, 1000);

  }, [warehouseChecked]);

  const handleBarcodeScanned = useCallback(async (barcode) => {
    setPage(1);
    setHasMore(true);
    getPartsList(barcode, 1, warehouseChecked);
    setSearch(barcode);
  }, [warehouseChecked]);

  // ✅ load more
  const loadMore = useCallback(() => {
    if (Loading || loadingMore || !hasMore) return;

    const nextPage = page + 1;
    setPage(nextPage);
    getPartsList(search, nextPage, warehouseChecked);
  }, [Loading, loadingMore, hasMore, page, search, warehouseChecked]);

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
      <View
        style={styles.searchWrapper}
        onLayout={e => {
          const { y, height } = e.nativeEvent.layout;
          setSearchAreaBottom(y + height - 8);
        }}
      >
        <View style={styles.searchView}>
          <PartsSearch
            onChangeText={searchFilterFunction}
            value={search}
            viewMode={viewMode}
            setViewMode={setViewMode}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
          />
        </View>
      </View>

      {searchError ? (
        <Text style={styles.searchErrorText}>{searchError}</Text>
      ) : null}

      {searchFocused && (
        <View style={[styles.warehouseDropdown, { top: searchAreaBottom }]}>
          <Icon name="business-outline" size={18} color={Colors.gray10} />
          <Text style={styles.checkboxLabel}>Warehouse</Text>
          <Switch
            value={warehouseChecked}
            onValueChange={handleWarehouseToggle}
            trackColor={{ false: '#ccc', true: Colors.blue7 }}
            thumbColor={Colors.white}
          />
        </View>
      )}

      <View style={styles.listWrapper}>
        <PartsList
        data={filteredData}
        setFilteredData={setFilteredData}
        screenName={"Parts"}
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
  searchWrapper: {},
  searchView: {
    marginTop: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: 10,
  },
  warehouseDropdown: {
    position: 'absolute',
    right: 14,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    gap: 6,
    backgroundColor: Colors.white,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 10,
    zIndex: 999,
  },
  searchErrorText: {
    color: Colors.red,
    fontSize: 12,
    paddingHorizontal: 10,
    marginTop: -2,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    textAlign: 'center',
  },
  checkboxLabel: {
    fontSize: 14,
    color: Colors.gray10,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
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
