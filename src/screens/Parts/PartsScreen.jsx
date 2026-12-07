import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Animated,
  Easing,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {
  alignProps,
  FlexProps,
  JustifyContentProps,
  SearchDimensions,
} from '../../utils/Values';
import { parts_test_ids } from '../../utils/AutomationTestId';
import DynamicScreenHeader from '../../components/DynamicScreenHeader';
import { getPartsDataAync } from '../../services/PartsService';
import { searchLocalParts } from '../../utils/partSearch';
import PartsFilterModal from '../../Models/PartsFilterModal';
import { notesTagsTypes } from '../../utils/constants';
import usePartsStore from '../../store/PartsStore';
import PartsList from './PartsList';
import PartsSearch from './PartsSearch';
import { getOne } from '../workflow/WorkFlowUtils/viewFormUtils';
import { MathTruncStringHandler } from '../../components/MathTruncHandler';
import { getRolePermission } from '../../utils/rolePermissions';
import { switchCatalog } from '../catalogs/catalogTypes';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import { getPartsByWarehouse, getAllWarehousesParts, applyPendingReservations } from '../../sqlDatabase/LocalDbComponents/DbParts';
import { getPendingReservationsByWarehouse } from '../../sqlDatabase/LocalDbComponents/DbRegistryCart';
import { useLoginDetailsStore } from '../../store/globalStore';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { PARTS_TOUR_ID, PARTS_WALKTHROUGH_STEPS } from './PartsWalkthrough';
import { renameText } from '../../Hooks/usePageNames';
import { refreshRolePermissions } from '../../services/permissionRefresh';

const TRACK_WIDTH = 48;
const TRACK_HEIGHT = 28;
const THUMB_SIZE = 22;
const THUMB_MARGIN = 3;

const ToggleSwitch = ({ value, onValueChange, testID }) => {
  const translateX = useRef(new Animated.Value(value ? TRACK_WIDTH - THUMB_SIZE - THUMB_MARGIN : THUMB_MARGIN)).current;
  const colorAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: value ? TRACK_WIDTH - THUMB_SIZE - THUMB_MARGIN : THUMB_MARGIN,
        useNativeDriver: true,
        bounciness: 4,
      }),
      Animated.timing(colorAnim, {
        toValue: value ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  }, [value]);

  const trackColor = colorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#D1D1D6', Colors.blue7],
  });

  return (
    <Pressable
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      onPress={() => onValueChange?.(!value)}
      hitSlop={8}
    >
      <Animated.View style={[toggleStyles.track, { backgroundColor: trackColor }]}>
        <Animated.View style={[toggleStyles.thumb, { transform: [{ translateX }] }]} />
      </Animated.View>
    </Pressable>
  );
};

const toggleStyles = StyleSheet.create({
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
});

const PartsScreen = ({ navigation, route }) => {
  const canViewPartsList = getRolePermission('parts.list.view');
  const { partsViewMode, setPartsViewMode } = usePartsStore();
  const [filteredData, setFilteredData] = useState([]);
  const [Loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterModal, setfilterModal] = useState(false);
  // Last saved filter values, restored when the filter modal reopens
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [disableSave, setDisableSave] = useState(false);
  const [warehouseChecked, setWarehouseChecked] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  // Pull to refresh reloads the permissions, so a Parts Card layout (or any
  // permission / page name) saved on web shows without a re-login.
  const [isRefresh, setIsRefresh] = useState(false);
  const onRefresh = useCallback(async () => {
    setIsRefresh(true);
    try {
      await refreshRolePermissions();
    } finally {
      setIsRefresh(false);
    }
  }, []);
  const viewMode = partsViewMode;
  const setViewMode = setPartsViewMode;

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const debounceRef = useRef(null);
  const searchIdRef = useRef(0);
  // Page tour: the header (scan, cart, save) and the search row. The view
  // toggle and filter steps register in PartsSearch.
  const headerTourRef = useWalkthroughTarget(PARTS_TOUR_ID, 'header');
  const searchTourRef = useWalkthroughTarget(PARTS_TOUR_ID, 'search');
  // Optional "Search by" chip ('' = All). Kept in a ref too, so getPartsList always reads the current one.
  const [searchBy, setSearchBy] = useState('');
  const searchByRef = useRef('');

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

  useEffect(() => {
    if (!canViewPartsList) {
      navigation.goBack();
    }
    InternetConnectionCheck().then((network) => setIsOffline(!network));
  }, [canViewPartsList]);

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
  const getPartsList = async (searchText = '', pageNo = 1, warehouseList = false, WarehouseCode = undefined, inHandCount = true) => {
    const requestId = searchIdRef.current;

    try {
      pageNo === 1 ? setLoading(true) : setLoadingMore(true);
      if (pageNo === 1) startRotation();

      const network = await InternetConnectionCheck();
      setIsOffline(!network);

      if (!network) {
        const offlineWhs = WarehouseCode || useLoginDetailsStore.getState()[Strings.WAREHOUSECODE];
        let localRows = await getPartsByWarehouse(offlineWhs);
        let reservations = await getPendingReservationsByWarehouse(offlineWhs);

        // Own warehouse is empty locally — fall back to parts synced for every
        // warehouse rather than showing nothing.
        if (localRows.length === 0) {
          localRows = await getAllWarehousesParts();
          reservations = {};
        }

        const reservedRows = applyPendingReservations(localRows, reservations);
        const mapped = reservedRows.map((row) => ({ ...row, WhsCode: row.whs_code }));

        // Same rules as the server: part number, description, mfg code / description (or the chosen
        // "Search by" field), exact first, then starts with, then contains.
        const searched = searchLocalParts(mapped, searchText, searchByRef.current);

        // A part with no mfg code is still a part: it used to be dropped here, which hid every
        // Service Fusion / Vision part that has none.
        const whsCodes = WarehouseCode ? WarehouseCode.split(',').map((c) => c.trim()) : null;
        const filteredArray = searched.filter(
          (item) => whsCodes == null || whsCodes.includes(item.WhsCode),
        );

        if (requestId !== searchIdRef.current) return;

        setHasMore(false);
        setFilteredData((prev) =>
          pageNo === 1 ? filteredArray : [...prev, ...filteredArray],
        );
        if (pageNo === 1) {
          prepopulateCart(filteredArray);
        }
        return;
      }

      const customerObj = await getOne('SELECT * FROM customer WHERE customer_id = ?', [
        MathTruncStringHandler(route?.params?.custNo),
      ]);

      // No warehouse picked and the technician has none of their own: search all of their warehouses
      // rather than an empty warehouse code (which finds nothing).
      const ownWhs = String(useLoginDetailsStore.getState()[Strings.WAREHOUSECODE] ?? '').trim();
      const PartsObj = {
        itemNo: searchText,
        wono: route?.params?.sono,
        reference_id: route?.params?.sono,
        customer_interface_number: customerObj?.interface_number,
        reference_type: notesTagsTypes.work_order,
        warehouseList: warehouseList || (!WarehouseCode && !ownWhs),
        pageNo,
        pageSize: 500,
        ...(WarehouseCode !== undefined && { WarehouseCode }),
        inHandCount,
        searchBy: searchByRef.current,
      };
      const res = await getPartsDataAync(PartsObj);
      // Discard results from a stale request (newer search was started)
      if (requestId !== searchIdRef.current) return;

      const rawRes = res ?? [];

      // Parts with no mfg code are kept (see the offline branch above).
      const whsCodes = WarehouseCode ? WarehouseCode.split(',').map(c => c.trim()) : null;
      const filteredArray = rawRes.filter(
        (item) => whsCodes == null || whsCodes.includes(item.WhsCode),
      );

      // check against raw API count, not filtered — filtering can reduce < 20 even when more pages exist
      if (rawRes.length < 500) {
        setHasMore(false);
      }

      setFilteredData((prev) =>
        pageNo === 1 ? filteredArray : [...prev, ...filteredArray],
      );

      if (pageNo === 1) {
        prepopulateCart(filteredArray);
      }

    } catch (error) {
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
    searchIdRef.current += 1;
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
      searchIdRef.current += 1;
      const currentId = searchIdRef.current;

      // ✅ reset pagination
      setPage(1);
      setHasMore(true);

      await getPartsList(text, 1, warehouseChecked);

      // Only update flags if no newer search has started
      if (currentId === searchIdRef.current) {
        setIsSearching(false);
        setHasSearched(true);
      }
    }, 1000);

  }, [warehouseChecked]);

  const handleBarcodeScanned = useCallback(async (barcode) => {
    setPage(1);
    setHasMore(true);
    searchIdRef.current += 1;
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

  // A "Search by" chip: optional. Re-runs the current search for the chosen field (nothing to do without one).
  const handleSearchByChange = useCallback((value) => {
    const next = value || '';
    if (next === searchByRef.current) return;
    searchByRef.current = next;
    setSearchBy(next);
    if (!search || search.trim().length === 0) return;
    setPage(1);
    setHasMore(true);
    searchIdRef.current += 1;
    getPartsList(search, 1, warehouseChecked);
  }, [search, warehouseChecked]);

  const handleFilterApply = ({
    partNumber,
    warehouseList,
    WarehouseCode,
    inHandCount = true,
    selectedWarehouses,
    selectedStock,
  }) => {
    setfilterModal(false);
    setAppliedFilters({ partNumber, selectedWarehouses, selectedStock });
    const searchText = partNumber?.trim() || search;
    if (searchText !== search) setSearch(searchText);
    setPage(1);
    setHasMore(true);
    setHasSearched(false);
    searchIdRef.current += 1;
    getPartsList(searchText, 1, warehouseList, WarehouseCode, inHandCount);
  };

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (!canViewPartsList) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View ref={headerTourRef} collapsable={false}>
        <DynamicScreenHeader
          navigation={navigation}
          headerTitle={'Parts Catalog'}
          onBarcodeScanned={handleBarcodeScanned}
          disableSave={disableSave}
          warehouseChecked={warehouseChecked}
          onWarehouseToggle={() => setWarehouseChecked(prev => !prev)}
          filteredData={filteredData}
        />
      </View>
      <View style={styles.searchWrapper}>
        <View ref={searchTourRef} collapsable={false} style={styles.searchView}>
          <PartsSearch
            onChangeText={searchFilterFunction}
            value={search}
            viewMode={viewMode}
            setViewMode={setViewMode}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            onFilterPress={() => setfilterModal(true)}
            isOffline={isOffline}
            searchBy={searchBy}
            onSearchByChange={handleSearchByChange}
            walkthroughTourId={PARTS_TOUR_ID}
          />
        </View>
      </View>

      {searchError ? (
        <Text style={styles.searchErrorText}>{searchError}</Text>
      ) : null}

      {/* {searchFocused && (
        <View style={styles.warehouseRow}>
          <View style={styles.warehouseBox}>
            <Icon name="business-outline" size={theme.iconSize.px18} color={Colors.black} />
            <Text style={styles.checkboxLabel}>Warehouse</Text>
            <ToggleSwitch
              value={warehouseChecked}
              onValueChange={handleWarehouseToggle}
              testID={parts_test_ids.parts_warehouse_toggle}
            />
          </View>
        </View>
      )} */}

      <View style={styles.listWrapper}>
        <PartsList
        data={filteredData}
        setFilteredData={setFilteredData}
        screenName={"Parts"}
        isRefresh={isRefresh}
        onRefresh={onRefresh}
        setDisableSave={setDisableSave}
        isSearching={isSearching}
  hasSearched={hasSearched}
          loadMore={loadMore}
          loadingMore={loadingMore}
            viewMode={viewMode}
            isOffline={isOffline}
        />
        {Loading && (
          <View style={[StyleSheet.absoluteFillObject, styles.loaderContainer]}>
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Icon name="settings-sharp" size={theme.iconSize.px55} color={Colors.blue7} />
            </Animated.View>
            <Text style={styles.loaderText}>{renameText('Loading Parts...')}</Text>
          </View>
        )}
      </View>

      {filterModal && !isOffline && (
        <PartsFilterModal
          visible={filterModal}
          onClose={() => setfilterModal(false)}
          onApply={handleFilterApply}
          initialFilters={appliedFilters}
          // Picking for another screen (e.g. a proposal): allow switching catalogs.
          onCatalogSelect={
            route?.params?.returnTo
              ? type => {
                  setfilterModal(false);
                  switchCatalog(navigation, type, route?.params);
                }
              : undefined
          }
        />
      )}
      <Walkthrough tourId={PARTS_TOUR_ID} steps={PARTS_WALKTHROUGH_STEPS} />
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
    fontSize: theme.fontSize.base,
    color: Colors.gray10,
    fontFamily: theme.fontFamily.medium,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: theme.fontSize.base,
    color: Colors.gray1,
    fontFamily: theme.fontFamily.medium,
  },
  searchWrapper: {},
  searchView: {
    marginTop: 6,
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: 10,
  },
  warehouseRow: {
    alignItems: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  warehouseBox: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: Colors.white,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  searchErrorText: {
    color: Colors.red,
    fontSize: theme.fontSize.xs,
    paddingHorizontal: 10,
    marginTop: -2,
    fontFamily: theme.fontFamily.medium,
    textAlign: 'center',
  },
  checkboxLabel: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  },
  contantStyle: {
    marginTop: 10,
    width: '98%',
    alignSelf: alignProps.SELFCENTER,
    paddingBottom: 20,
  },
  containerStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    height: 42,
    marginTop: 2,
  },
});
