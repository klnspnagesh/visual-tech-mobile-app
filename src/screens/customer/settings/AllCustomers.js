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
import {
  increaseFontSize,
  FontsFamily,
  FontsValues,
  FlexProps,
  alignProps,
  JustifyContentProps,
  SearchDimensions,
  increaseIconSize,
} from '../../../utils/Values';
import {
  customerCommonDataDownload,
  customerInsertInLocalServer,
  getAllCustomersCount,
  getAllCustomersList,
  getAllCustomersSearch,
  getCustomerContactsOnlineAsync,
  getCustomerPrimaryContactbyId,
  getTagsNotesRecentViewsByReferenceId,
} from '../../../services/CustomerService';
import Strings from '../../../utils/Strings';
import Search from '../../workorder/search/Search';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import { getUserFromStorageAsync, saveUserInLocalStorageAsync } from '../../../services/LocalStorage';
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
import {ActivityIndicator, Avatar} from 'react-native-paper';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import CreateWoUiStyles from '../../workorder/workorder/createWo/CreateWoUiStyles';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { WorkOrderTestIds } from '../../../utils/AutomationTestId';
import useIsConnected from '../../../components/atoms/useIsConnected';
import Icon from 'react-native-vector-icons/Ionicons';
import SearchOptionsModal from './SearchOptionsModal';


const AllCustomers = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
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
const [searchType, setSearchType] = useState('name');
const [onCustomerPress, setOnCustomerPress] = useState(false);
  const orientation = HandleModeChange();

 const getCustomersList = async () => {
  setLoading(true);

  try {
    if(isConnected){
    const res = await getAllCustomersSearch('', searchType, 1, PAGE_SIZE);
    setCustomerList(res?.data || []);
    setFilteredCustomerList(res?.data || []);
      setLoading(false);
    const count = await getAllCustomersCount();
    setTotalCount(count);

    const totalPages = Math.ceil(count / PAGE_SIZE);
    setHasMore(totalPages > 1);


    setPageNo(2); // next page
  }else{
    const response = await getAllExistedCustomers();
     setCustomerList(response);
     setFilteredCustomerList(response);
  }
  } catch (e) {
    console.error('Initial customer load error:', e);
  } finally {
    setLoading(false);
  }
}

useEffect(() => {
    getCustomersList();
  }, []);

  const customerExistorNot = async item => {
    if (!item || !item.customer_id) {
      console.warn('Invalid customer or customer_id');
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
    const textLength = text?.trim()?.length;
    const valid = textLength < searchTerm?.trim()?.length
    setSearchTerm(text);
    if(textLength === 0 && valid){
      setCustSearchLoad(true);
      setHasMore(true);
      setFilteredCustomerList(customerList);
      setCustSearchLoad(false);
    }
  };

const getCustomerOnSearch = async value => {
  if (!value || !value.trim()) return;

  setCustSearchLoad(true);
  setPageNo(1);

  const isOnlyNumbers = /^[0-9]+$/.test(value);
  const hasAlpha = /[a-zA-Z]/.test(value);

  let combinedData = [];
  let effectiveSearchType = 'name'; // default for pagination

  try {
    /* ===============================
       🔢 ONLY NUMBERS → PHONE
       =============================== */
    if (isOnlyNumbers) {
      effectiveSearchType = 'phone';

      const res = await getAllCustomersSearch(
        value,
        'phone',
        1,
        PAGE_SIZE
      );

      combinedData = res?.data || [];
      // setHasMore(res?.count >= PAGE_SIZE);
      setHasMore(false)
    }

    /* ===============================
       🔤 ALPHA / ALPHANUMERIC → NAME + ADDRESS
       =============================== */
    else if (hasAlpha) {
      // pagination will continue using NAME
      effectiveSearchType = 'name';

      const [nameRes, addressRes] = await Promise.all([
        getAllCustomersSearch(value, 'name', 1, PAGE_SIZE),
        getAllCustomersSearch(value, 'address', 1, PAGE_SIZE),
      ]);

      const nameData = nameRes?.data || [];
      const addressData = addressRes?.data || [];

      // merge + de-duplicate
      combinedData =[...nameData, ...addressData];

      // setHasMore(
      //   nameData.length === PAGE_SIZE ||
      //   addressData.length === PAGE_SIZE
      // );
      setHasMore(false)
    }

    // 🔑 store for pagination
    setSearchType(effectiveSearchType);
    setFilteredCustomerList(combinedData);
  } catch (e) {
    console.error('Search error:', e);
  } finally {
    setCustSearchLoad(false);
  }
};




const loadMoreCustomers = async () => {
  if (loadingMore) return;

  setLoadingMore(true);

  try {
    const res = await getAllCustomersSearch(
      searchTerm,
      searchType,
      pageNo,
      PAGE_SIZE,
    );

    const newData = res?.data || [];


    setFilteredCustomerList(prev => [...prev, ...newData]);
    // setCustomerList(prev => [...prev, ...newData]);

   const totalPages = Math.ceil(totalCount / PAGE_SIZE);
    const nextPage = pageNo + 1;

    setHasMore(nextPage <= totalPages && newData.length === PAGE_SIZE);
    setPageNo(nextPage);
  } catch (e) {
    console.error('Pagination error:', e);
  } finally {
    setLoadingMore(false);
  }
}


  const goBackFun = () => {
    navigation.goBack();
  };

  const handleCustomerPress = useCallback(
    async item => {
      // setLoading(true);
      setOnCustomerPress(true);
      const custResponse = await customerInsertInLocalServer(item);
      const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
      const updated_customer = {
        ...item,
        customer_id: custResponse?.customer_id,
        interface_number: custResponse?.interface_number,
        contact_id: custResponse?.contact_id,
        sponsor_id: loggedInSponsor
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

      try {
        const primaryById = await getCustomerPrimaryContactbyId(
          updated_customer.customer_id,
        );
        const primaryContactData = primaryById[0].contact_id || [];
        const contactToSave = primaryContactData || null;
        await Promise.all([
          saveUserInLocalStorageAsync(updated_customer?.customer_id, 'CUST_ID'),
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

  const avatariconSizeValue = increaseIconSize(30, iconSize);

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


  const renderCustomer = ({ item }) => (
    <View style={styles.main}>
      <Pressable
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
                  <View>
                    <View style={styles.mainView}>
                      <View style={styles.mainView2}>
                        <Avatar.Text
                          size={avatariconSizeValue}
                          label={getNameInitials(item?.name)}
                          style={styles.avatar}
                          labelStyle={{
                            color: Colors.black,
                          }}
                        />
                      </View>
                    </View>
                  </View>
                </Pressable>

                <View style={{ marginLeft: 3, marginTop: 5 }}>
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

  const openSearchModal = () => {
   setMenuVisible(true);
  };
  
  const closeSearchModal = () => {
   setMenuVisible(false);
  };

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

  return (
    <View style={styles.safeView} pointerEvents={(custSearchLoad || onCustomerPress) ? 'none' : 'auto'}>
      <View style={styles.secondView}>
        <Pressable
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
          <Text style={styles.addcustText(fontSize)}>Add Customer</Text>
        </View>
        <View style={styles.preogressIndicator}>
          {onCustomerPress &&
            <ActivityIndicator size="small" color={Colors.blue7} />
          }
        </View>
      </View>

      <View style={styles.blueLine} />

      <View style={styles.searchView}>
        <Search
          onChangeText={handleSearchChange}
          placeholder={getSearchPlaceholder()}
          width={'74%'}
          height={SearchDimensions.HEIGHT}
          inputStyle={styles.searchInputStyle}
          borderBottomWidth={3}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
          borderWidth={1}
          backgroundColor={Colors.white}
          borderColor={Colors.gray4}
          iconColor={Colors.iconColor}
          automationTestId={WorkOrderTestIds.allCustSearchInput}
        />

        <View style={{ justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 }}>
          <Pressable onPress={openSearchModal}>
            <Icon name="options-outline" size={26} color={Colors.black} />
          </Pressable>
        </View>

        <Pressable testID={WorkOrderTestIds.allCustSearchButton} onPress={()=>getCustomerOnSearch(searchTerm)} disabled={custSearchLoad}>
          {!custSearchLoad ? (
            <View style={styles.searchButton}>
              <Text style={styles.searchButtonText}>Search</Text>
            </View>
          ) : (
            <View style={styles.searchButton}>
              <ActivityIndicator size="small" color={Colors.white} />
            </View>
          )}
        </Pressable>
 
      </View>

      {loading ? (
        <WorkOrderSkeleton />
      ) : filteredCustomerList?.length === 0 ? (
        <View style={styles.noResultsContainer}>
          <Text style={styles.noResultsText(fontSize)}>No results found</Text>
        </View>
      ) : (
        <FlatList
          data={filteredCustomerList.sort((a, b) =>
            a?.name?.localeCompare(b?.name),
          )}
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
  loadingMore && (
    <ActivityIndicator style={{ marginVertical: 10 }} />
  ) 
}
/>
)}
      <SearchOptionsModal
        modalVisible={menuVisible}
        closeModal={closeSearchModal}
        onSelectingOption={(key) => {
          setSearchType(key);
        }}
        searchOptions={CustomerSearchOptions}
        selectedOption={searchType}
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
  },
  addcust: {
    flex: 1,
    marginTop: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  addcustText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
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
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    paddingHorizontal: 10,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
    width: (WINDOWWIDTH * 80) / 100,
  }),
  noResultsContainer: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 20,
  },
  blueLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
  },
  noResultsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.black,
    marginTop: 10,
  }),
  searchButton: {
    padding: 8,
    backgroundColor: Colors.blue7,
    borderRadius: 8,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 5,
    minWidth: '15%',
  },
  searchButtonText: {
    textAlign: 'center',
    color: Colors.white
  },
  searchView: {
    marginTop: 4,
    flexDirection: 'row',
    width:'95%',
    justifyContent:'space-between',
    alignSelf:'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: Colors.tochableColor ,// customize color
    height:30,width:30
  },
  nameText: {
    fontWeight: '600',
    color: '#222',
    marginLeft: 5,
    flexShrink: 1,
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
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 15,
    height: 42,
    marginTop: 2,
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
  }
});
