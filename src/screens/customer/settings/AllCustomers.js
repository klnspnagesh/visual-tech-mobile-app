import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  FlatList,
  Pressable,
  Platform,
} from 'react-native';
import {theme, useThemeColors} from '../../../theme';
import {
  FlexProps,
  alignProps,
  JustifyContentProps,
  SearchDimensions,
} from '../../../utils/Values';
import {
  customerCommonDataDownload,
  customerInsertInLocalServer,
  getAllCustomersSearch,
  getCustomerContactsOnlineAsync,
  getCustomerPrimaryContactbyId,
  getTagsNotesRecentViewsByReferenceId,
} from '../../../services/CustomerService';
import Strings from '../../../utils/Strings';
import { useRenamedText } from '../../../Hooks/usePageNames';
import Search from '../../workorder/search/Search';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import {saveUserInLocalStorageAsync } from '../../../services/LocalStorage';
import {CustomerSearchOptions, Varaitions, WINDOWWIDTH} from '../../../utils/constants';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import {
  getAllExistedCustomers,
  insertOneCustomerOnSelect,
} from '../../../sqlDatabase/LocalDbComponents/DbAllCustomers';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import { getCustOriginalEquip } from '../../../services/AuthService';
import db from '../../../sqlDatabase/SqliteMainDb';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import {ActivityIndicator} from 'react-native-paper';
import Avatar from '../../../components/atoms/Avatar';
import ArrowIcon from '../../../assets/Images/arrow.svg';

import CreateWoUiStyles from '../../workorder/workorder/createWo/CreateWoUiStyles';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { work_order_test_ids, customer_test_ids } from '../../../utils/AutomationTestId';
import useIsConnected from '../../../components/atoms/useIsConnected';
import Icon from 'react-native-vector-icons/Ionicons';
import SearchOptionsModal from './SearchOptionsModal';
import CustomerCreation from './CustomerCreation';
import { isTablet } from 'react-native-device-info';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { scale } from '../../../utils/Responsive';
import SaveSVGIcon from '../../../assets/Images/AddIcon.svg';
import EmptyListView from '../../../components/molecules/EmptyListView';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../../components/organisms/walkthrough/walkthroughRegistry';
import { ALL_CUSTOMERS_TOUR_ID, ALL_CUSTOMERS_WALKTHROUGH_STEPS } from './AllCustomersWalkthrough';

const AllCustomers = ({ route, navigation }) => {
  const { fontSize } = useFontSize();
  const themeColors = useThemeColors();
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const [loading, setLoading] = useState(false);
  const [customerList, setCustomerList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredCustomerList, setFilteredCustomerList] = useState([]);
  const [custSearchLoad, setCustSearchLoad] = useState(false);
const PAGE_SIZE = 30;
  const isConnected = useIsConnected();
const [pageNo, setPageNo] = useState(1);
const [totalCount, setTotalCount] = useState(0);
const [hasMore, setHasMore] = useState(true);
const [loadingMore, setLoadingMore] = useState(false);
const [menuVisible, setMenuVisible] = useState(false);
const [createCustomerVisible, setCreateCustomerVisible] = useState(false);
const [searchType, setSearchType] = useState('search');
const [onCustomerPress, setOnCustomerPress] = useState(false);
const [hasSearched, setHasSearched] = useState(false);
  const orientation = HandleModeChange();
  const [defaultCustomer, setDefaultCustomer] = useState(null);
    const closeIconSize = 22;

  // Page tour targets; 'customer' is the first row of the list.
  const backTourRef = useWalkthroughTarget(ALL_CUSTOMERS_TOUR_ID, 'back');
  const searchTourRef = useWalkthroughTarget(ALL_CUSTOMERS_TOUR_ID, 'search');
  const newTourRef = useWalkthroughTarget(ALL_CUSTOMERS_TOUR_ID, 'new');
  const customerTourRef = useWalkthroughTarget(ALL_CUSTOMERS_TOUR_ID, 'customer');

  const searchDebounceRef = React.useRef(null);
const DEBOUNCE_DELAY = 1200; // ms

const getDefaultCustomer = () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  db.transaction(tx => {
    tx.executeSql(
      `SELECT * FROM customer WHERE interface_number = '*' AND sponsor_id = ? AND name ='COD'`,
      [sponsor_id],
      (_tx, results) => {
        if (results.rows.length > 0) {
          const defaultcustomerData = results.rows.item(0);
          setDefaultCustomer(defaultcustomerData);
        }
      },
      (_tx, error) => {
        console.error('Default customer query error:', error);
      },
    );
  });
};
 const getCustomersList = async () => {
  setLoading(true);
   try {
     const allExistedCustomers = await getAllExistedCustomers();
     const removeDefault = allExistedCustomers?.filter((customer)=> customer?.interface_number !== '*')
     setCustomerList(removeDefault);
     setFilteredCustomerList(removeDefault);
   } catch (e) {
     console.error('Initial customer load error:', e);
   } finally {
     setLoading(false);
   }
}

useEffect(() => {
  getDefaultCustomer();
  if(!isConnected){
    getCustomersList();
  }
  }, []);

  const customerExistorNot = async item => {
    if (!item || !item.customer_id) {
      return;
    }
    return new Promise(resolve => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM customer`,
          [],
          (_tx, results) => {
            const customers = [];
            for (let i = 0; i < results.rows.length; i++) {
              customers.push(results.rows.item(i));
            }
            const exists = customers.some(
              c => String(c.customer_id) === String(item.customer_id),
            );
            resolve(!exists);
          },
          (_tx, error) => {
            console.error('SQL error during customer existence check:', error);
            resolve(true);
          },
        );
      });
    });
  };

const handleSearchChange = text => {
  setSearchTerm(text);
   setHasSearched(true);
  // clear previous debounce timer
  if (searchDebounceRef.current) {
    clearTimeout(searchDebounceRef.current);
  }
 
  if (!text || !text.trim() || text.trim().length < 3) {
    setCustSearchLoad(true);
    setHasMore(true);
    if (isConnected) {
      setFilteredCustomerList([]);
    } else {
      setFilteredCustomerList(customerList);
    }
    setCustSearchLoad(false);
    return;
  }
 
  if (!isConnected) {
    const search = text?.toLowerCase();
    const filteredCustomers = customerList?.filter(item =>
      item?.name?.toLowerCase()?.includes(search) ||
      item?.address?.toLowerCase()?.includes(search) ||
      item?.telephone?.includes(search)
    );
    setFilteredCustomerList(filteredCustomers);
    return;
  }
 
  searchDebounceRef.current = setTimeout(() => {
    getCustomerOnSearch(text);
  }, DEBOUNCE_DELAY);
};
 
const getCustomerOnSearch = async (value, isManual = false) => {
  const trimmedValue = value?.trim();
 
  if (!trimmedValue || !isConnected) return;
  if (!isManual && trimmedValue.length < 3) return;
 
  setCustSearchLoad(true);
  setPageNo(1);
 
  try {
    const res = await getAllCustomersSearch(trimmedValue, 1, PAGE_SIZE);
    setFilteredCustomerList(res?.data || []);
    setTotalCount(res?.count || 0);
    setHasMore(res?.data?.length === PAGE_SIZE);
  } catch (error) {
    console.error('Search API error:', error);
  } finally {
    setCustSearchLoad(false);
  }
};

const loadMoreCustomers = async () => {

  if (loadingMore || !hasMore || filteredCustomerList.length >= totalCount || !isConnected) return;

  setLoadingMore(true);

  try {
    const nextPage = pageNo + 1;

    const res = await getAllCustomersSearch(
      searchTerm,
      nextPage,
      PAGE_SIZE
    );

    const newData = res?.data || [];

    setFilteredCustomerList(prev => {
  const ids = new Set(prev.map(i => i.id));
  const unique = newData.filter(i => !ids.has(i.id));
  return [...prev, ...unique];
});
    setPageNo(nextPage);

    setHasMore(newData.length === PAGE_SIZE);
  } catch (e) {
    console.error('Pagination error:', e);
  } finally {
    setLoadingMore(false);
  }
};

  const goBackFun = () => {
    navigation.goBack();
  };

  const handleCustomerPress = useCallback(
  async (item, type = '') => {
    if (!item) return;
    if (type === 'default') {
      try {
        await Promise.all([
          saveUserInLocalStorageAsync(item?.customer_id, 'CUST_ID'),
          saveUserInLocalStorageAsync(null, 'CONTACT_ID'),
        ]);

        route?.params?.getUserFromStorage(item);

        navigation.goBack();
      } catch (error) {
        console.error('Default customer error:', error);
      }

      return;
    }

    setOnCustomerPress(true);
    let updated_customer;
    try {
      if(isConnected){
      const custResponse = await customerInsertInLocalServer(item);
      const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
      updated_customer = {
        ...item,
        customer_id: custResponse?.customer_id,
        interface_number: custResponse?.interface_number,
        contact_id: custResponse?.contact_id,
        sponsor_id: loggedInSponsor
      }
    }else{
      updated_customer = item;
      }
      const exists = await customerExistorNot(updated_customer);
      await insertOneCustomerOnSelect(updated_customer);
      if (exists) {
        try {

          await customerCommonDataDownload(updated_customer);
          const contactResponse = await getCustomerContactsOnlineAsync(
            Number(updated_customer.customer_id),
          );
          const contact_insert_body = {
            objects: contactResponse?.data,
            tableName: 'contact',
          };
          await insertOrReplaceBulkObjects(contact_insert_body);
          const customerData = [
            {
              Customer: {
                id: Number(updated_customer.customer_id),
              },
            },
          ];
          const custEquipments = await getCustOriginalEquip(customerData);
          await insertOrReplaceBulkObjects(custEquipments);

          const tagNoteMemoryData =
            await getTagsNotesRecentViewsByReferenceId(
              MathTruncHandler(updated_customer.customer_id),
            );
          const tagData = {
            objects: tagNoteMemoryData?.tags,
            tableName: Strings.TAG,
          };
          const notesData = {
            objects: tagNoteMemoryData?.notes,
            tableName: Strings.NOTE,
          };
          const memoryBoardData = {
            objects: tagNoteMemoryData?.recent_views,
            tableName: 'recent_view',
          };
          tagNoteMemoryData?.tags?.length > 0 &&
            (await insertOrReplaceBulkObjects(tagData));
          tagNoteMemoryData?.notes?.length > 0 &&
            (await insertOrReplaceBulkObjects(notesData));
          tagNoteMemoryData?.recent_views?.length > 0 &&
            (await insertOrReplaceBulkObjects(memoryBoardData));
        } catch (err) {}
      }

      const primaryById = await getCustomerPrimaryContactbyId(
        updated_customer.customer_id,
      );

      const contactToSave = primaryById?.[0]?.contact_id || null;

      await Promise.all([
        saveUserInLocalStorageAsync(
          updated_customer?.customer_id,
          'CUST_ID',
        ),
        saveUserInLocalStorageAsync(contactToSave, 'CONTACT_ID'),
      ]);

        route?.params?.getUserFromStorage(updated_customer);
        navigation.goBack();
      } catch (error) {
        Alert.alert('An error occurred while processing your request.');
      } finally {
        // setLoading(false);
        setOnCustomerPress(false);
      }
    },
    [route.params, navigation],
  );

  const avatariconSizeValue = 30;

  const getNameInitials = (name) => {
  if (!name) return '';
  const nameArray = name.trim().toUpperCase().split(/\s+/);
  if (nameArray.length > 1) {
    // Take first letter of first two words
    return `${nameArray[0][0]}${nameArray[1][0]}`;
  } else {
    // Take first two letters of single word
    return nameArray[0].substring(0, 2);
  }
};

  const renderCustomer = ({ item, index }) => (
    <View ref={index === 0 ? customerTourRef : undefined} collapsable={false} style={styles.main}>
      <Pressable
        testID={customer_test_ids.customer_list_item(item?.customer_id)}
        accessible={true}
        accessibilityLabel={customer_test_ids.customer_list_item(item?.customer_id)}
        activeOpacity={0.6}
        onPress={() => handleCustomerPress(item)}
        delayPressIn={0}
        delayPressOut={0} style={{ width: '95%',}}>

        <View
          style={styles.avatarView}>
          <View style={styles.avatarSubView}>
            <View style={styles.avatarNameView}>
              <View style={{ flexDirection: 'row' }}>
                <Pressable>
                
                    <View style={styles.mainView}>
                      <View style={styles.mainView2}>
                        <Avatar.Text
                          size={25}
                          label={getNameInitials(item?.name)}
                          style={styles.avatar}
                          labelStyle={{
                            color: Colors.black,
                          }}
                        />
                      </View>
                    </View>
                
                </Pressable>

                <View style={styles.custCardTextView(orientation)}>
                  {item?.name &&
                    <Text style={CreateWoUiStyles.contactMainText(fontSize)}>
                      {item?.name}
                    </Text>
                  }

                  {item?.telephone &&
                    <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                      {item?.telephone}
                    </Text>
                  }

                  {item?.email &&
                    <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                      {item?.email}
                    </Text>
                  }
             
                  <View style={styles.addressCity(orientation)}>
                    {(item?.address || item?.state || item?.city || item?.zip_code || item?.country) ? (
                      <Text
                        style={[
                          CreateWoUiStyles.contactSubText(fontSize),
                          { flexShrink: 1, flexWrap: 'wrap', width: orientation === Varaitions.LANDSCAPE ? '100%' : '90%' },
                        ]}
                        numberOfLines={0} // allow wrapping
                      >
                        {[
                          item?.address,
                          item?.state,
                          item?.city,
                          item?.zip_code,
                          item?.country,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Pressable>
    </View>
  );

  // const openSearchModal = () => {
  //  setMenuVisible(true);
  // };
  
  // const closeSearchModal = () => {
  //  setMenuVisible(false);
  // };

  const getSearchPlaceholder = () => {
    switch (searchType) {
      case 'address':
        return 'Type address';
      case 'name':
        return 'Type name';
      case 'phone':
        return 'Type phone';
      case 'email':
        return 'Type email';
      case 'custId':
        return 'Type customer id';
      default:
        return 'Search customer';
    }
  };

  const handleSearchSubmit = () => {
  if (searchTerm?.length < 3) {
    getCustomerOnSearch(searchTerm, true);
  }
};

  return (
    <View style={styles.safeView} pointerEvents={(custSearchLoad || onCustomerPress) ? 'none' : 'auto'}>
      <View style={styles.secondView}>
        <Pressable
          ref={backTourRef}
          testID={customer_test_ids.all_customers_back}
          accessible={true}
          accessibilityLabel={customer_test_ids.all_customers_back}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          onPress={goBackFun}
          style={({ pressed }) => [
            {
              opacity: pressed ? 0.5 : 1, // 👈 opacity effect
            },
          ]}
        >
          <View style={styles.iconView}>
            <ArrowIcon width={avatariconSizeValue} height={avatariconSizeValue} />
          </View>
        </Pressable>
        <View style={styles.addcust}>
          <Text
            style={styles.addcustText(fontSize)}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            {rt('Add Customer')}
          </Text>
        </View>
        {/* <View style={styles.preogressIndicator} /> */}
        <Pressable
          ref={newTourRef}
          testID={customer_test_ids.all_customers_add}
          accessible={true}
          accessibilityLabel={customer_test_ids.all_customers_add}
          onPress={() => setCreateCustomerVisible(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.plusIconWrapper}
        >
          {onCustomerPress ? (
            <ActivityIndicator size="small" color={Colors.blue7} />
          ) : (
            <SaveSVGIcon width={closeIconSize} height={closeIconSize} />
          )}
        </Pressable>
      </View>

      <View style={styles.blueLine} />

   <View style={styles.searchView}>
  {/* Search input - should EXPAND */}
  <View ref={searchTourRef} collapsable={false} style={styles.searchInputWrapper}>
    <Search
      onChangeText={handleSearchChange}
      placeholder={getSearchPlaceholder()}
      width={'100%'}
      height={SearchDimensions.HEIGHT}
      inputStyle={styles.searchInputStyle}
      borderBottomWidth={3}
      borderBottomColor={Colors.shadowColor}
      isIconVisible={true}
      borderWidth={1}
      backgroundColor={Colors.white}
      borderColor={Colors.gray4}
      iconColor={themeColors.bodyText}
      automationTestId={work_order_test_ids.all_customer_search_input}
      onSubmitEditing = {handleSearchSubmit}
    />
  </View>

 
</View>

      {custSearchLoad ? (
        <WorkOrderSkeleton />
      ) : filteredCustomerList?.length === 0 ? (
        <EmptyListView
          message={hasSearched ? Strings.NO_CUSTOMERS_FOUND : Strings.ENTER_TO_BROWSE}
        />
      ) : (
        <FlatList
          data={filteredCustomerList}
          keyExtractor={(_,i) => i.toString()}
          renderItem={renderCustomer}
          showsVerticalScrollIndicator={true}
          initialNumToRender={30}
          onEndReached={() => {
  if (hasMore ) {
    if(isConnected){
    loadMoreCustomers();
    }
  }
}}
onEndReachedThreshold={0.7}
ListFooterComponent={
  loadingMore ? (
    <ActivityIndicator style={{ marginVertical: 10 }} color={Colors.blue7} />
  ) : (
    <View style={{ marginBottom: 20 }} />
  )
}
/>
)}
 {/* <SearchOptionsModal
        modalVisible={menuVisible}
        closeModal={closeSearchModal}
        onSelectingOption={(key) => {
          setSearchType(key);
        }}
        searchOptions={CustomerSearchOptions}
        selectedOption={searchType}
      /> */}
      <CustomerCreation
        visible={createCustomerVisible}
        onClose={() => setCreateCustomerVisible(false)}
        onSave={async (data) => {
          setCreateCustomerVisible(false);
          const customerObj = {
            ...(defaultCustomer || {}),
            customer_id: defaultCustomer?.customer_id,
            name: data?.customerName,
            email: data?.email,
            telephone: data?.telephone,
            address: data?.address,
            city: data?.city,
            state: data?.state,
            zip_code: data?.zip_code,
            country: data?.country,
            latitude: data?.latitude,
            longitude: data?.longitude,
          };
          await Promise.all([
            saveUserInLocalStorageAsync(defaultCustomer?.customer_id, 'CUST_ID'),
            saveUserInLocalStorageAsync(null, 'CONTACT_ID'),
          ]);
          route?.params?.getUserFromStorage(customerObj);
          navigation.goBack();
        }}
      />
      <Walkthrough
        tourId={ALL_CUSTOMERS_TOUR_ID}
        steps={ALL_CUSTOMERS_WALKTHROUGH_STEPS}
        ready={!loading && !custSearchLoad}
      />
    </View>
  );
};

export default AllCustomers;

const styles = StyleSheet.create({
  safeView: { flex: 1, backgroundColor: Colors.white },
  secondView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingVertical: 4,
    paddingHorizontal: 5,
  },
  iconView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    padding: 5,
  },
  addcust: {
    flex: 1,
    marginTop: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    marginHorizontal: 6,
    paddingVertical: 4,
  },
  addcustText: fontSize => ({
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  }),
  mainView:{ height: 40, width: 40, justifyContent: 'center', alignItems: 'center' },
  main: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems:'center',
    justifyContent:'center'
  },
  nameText: fontSize => ({
    fontSize: theme.fontSize.sm,
    paddingHorizontal: 10,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
    width: (WINDOWWIDTH * 80) / 100,
  }),
  blueLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
  },
searchButton: {
  paddingHorizontal: 14,
  backgroundColor: Colors.blue7,
  borderRadius: 8,
  height: 40,
  justifyContent: 'center',
  alignItems: 'center',
},
  searchButtonText: {
    textAlign: 'center',
    color: Colors.white
  },
searchView: {
  flexDirection: 'row',
  alignItems: 'center',
  width: '95%',
  // paddingHorizontal: 8,
  marginTop:5,
  alignSelf:'center'
},
searchInputWrapper: {
  flex: 1,              
  // marginRight: 6,
},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: Colors.tochableColor ,
    height:30,width:30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',  

  },
  avatarView: {
    flex: 1,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 4,
    marginTop: 7,
    overflow:'hidden'
  },
  avatarSubView: { flexDirection: 'row', paddingHorizontal: 3 },
  avatarNameView: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
searchInputStyle: {
  fontFamily: theme.fontFamily.medium,
  fontSize: theme.fontSize.md,
  height: 42,
},
  mainView2:{ flexDirection: 'row', alignItems: 'center' },
  addressCity:(orientation)=>({
    width: orientation === Varaitions.LANDSCAPE ? '100%' : '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  }),
  preogressIndicator: {
    width: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrapper: {
  paddingHorizontal: 6,
  justifyContent: 'center',
  alignItems: 'center',
},

searchBtnWrapper: {
  marginLeft: 6,
},
defaultCustomerView: {
borderWidth:1.5,
marginTop:scale(4),
flexDirection:'row',
borderColor:Colors.blue7,
padding:scale(2),
//  paddingTop: scale(20),
borderRadius:8,
width:'95%',
overflow:'hidden',
},
ribbon: {
  position: 'absolute',
  top: 0,
  right: 0,
  backgroundColor: Colors.blue7,
  paddingHorizontal: 8,
  height: 20,
  justifyContent: 'center',
  borderBottomLeftRadius: 4,
},
ribbonBody: {
  justifyContent: 'center',
  alignItems: 'center',
},
ribbonText: {
  color: Colors.white,
  fontSize: theme.fontSize.px13,
  fontFamily: theme.fontFamily.medium,
  letterSpacing: 1,
  paddingRight: 4,
},
custCardTextView:(orientation)=>({
marginTop: 5,width: !isTablet() ? orientation === Varaitions.LANDSCAPE? '94%': '89%': '95%',
}),
leftSection: {
  flexDirection: 'row',
  alignItems: 'center',
  flex: 1,
},
plusIconWrapper: {
  justifyContent: 'center',
  alignItems: 'center',
  borderRadius: 8,
  padding: 5,
},

});
 