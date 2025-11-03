import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  getAllCustomersList,
  getCustomerContactsOnlineAsync,
  getCustomerPrimaryContactbyId,
  getTagsNotesRecentViewsByReferenceId,
} from '../../../services/CustomerService';
import Strings from '../../../utils/Strings';
import Search from '../../workorder/search/Search';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import { saveUserInLocalStorageAsync } from '../../../services/LocalStorage';
import { WINDOWWIDTH } from '../../../utils/constants';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import {
  getAllExistedCustomers,
  insertOneCustomerOnSelect,
} from '../../../sqlDatabase/LocalDbComponents/DbAllCustomers';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import { getCustOriginalEquip } from '../../../services/AuthService';
import db from '../../../sqlDatabase/SqliteMainDb';
import { MathTruncHandler } from '../../../components/MathTruncHandler';

import ArrowIcon from '../../../assets/Images/arrow.svg';
import UserAvatar from 'react-native-user-avatar';

const AllCustomers = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [customerList, setCustomerList] = React.useState([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filteredCustomerList, setFilteredCustomerList] = React.useState([]);
  const [custSearchLoad, setCustSearchLoad] = React.useState(false);

  const getCustomersList = React.useCallback(async () => {
    setLoading(true);
    try {
      if (route?.params?.IsConnected) {
        const res = await getAllCustomersList();
        setCustomerList(res?.data);
        setFilteredCustomerList(res?.data);
      } else {
        const response = await getAllExistedCustomers();
        setCustomerList(response);
        setFilteredCustomerList(response);
      }
    } catch (error) {}
    setLoading(false);
  }, []);

  React.useEffect(() => {
    getCustomersList();
  }, [getCustomersList]);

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
      setFilteredCustomerList(customerList);
      setCustSearchLoad(false);
    }
  };

  const getCustomerOnSearch = async(value) => {
    setCustSearchLoad(true);
    const res = await getAllCustomersList(value);
    setFilteredCustomerList(res?.data);
    setCustSearchLoad(false);
  }

  const goBackFun = () => {
    navigation.goBack();
  };

  const handleCustomerPress = React.useCallback(
    async item => {
      setLoading(true);
      const exists = await customerExistorNot(item);
      await insertOneCustomerOnSelect(item);
      if (exists) {
        try {
          await customerCommonDataDownload(item);
          const response = await getCustomerContactsOnlineAsync(
            Number(item.customer_id),
          );
          const insert_body = {
            objects: response?.data,
            tableName: 'contact',
          };
          await insertOrReplaceBulkObjects(insert_body);

          const customerData = [
            {
              Customer: {
                id: Number(item.customer_id),
              },
            },
          ];
          const custData = await getCustOriginalEquip(customerData);
          await insertOrReplaceBulkObjects(custData);

          const tagNoteMemoryData =
            await getTagsNotesRecentViewsByReferenceId(
              MathTruncHandler(item.customer_id),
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
          item.customer_id,
        );
        const primaryContactData = primaryById[0].contact_id || [];
        const contactToSave = primaryContactData || null;
        await Promise.all([
          saveUserInLocalStorageAsync(item?.customer_id, 'CUST_ID'),
          saveUserInLocalStorageAsync(contactToSave, 'CONTACT_ID'),
        ]);

        route?.params?.getUserFromStorage(item);
        navigation.goBack();
      } catch (error) {
        Alert.alert('An error occurred while processing your request.');
      } finally {
        setLoading(false);
      }
    },
    [route.params, navigation],
  );

  const avatariconSizeValue = increaseIconSize(28, iconSize);

  const renderCustomer = ({ item }) => (
    <View style={styles.main}>
      <TouchableOpacity
        onPress={() => handleCustomerPress(item)}
        delayPressIn={0}
        delayPressOut={0}>
        <View style={styles.second}>
          <View style={styles.imageText}>
            <View style={styles.avatarMainView}>
              <View style={styles.avatarView}>
                <UserAvatar
                  size={avatariconSizeValue}
                  name={item?.name}
                  bgColor={Colors.tochableColor}
                  textColor={Colors.black}
                />
              </View>
            </View>
            <Text style={styles.nameText(fontSize)}>{item?.name}</Text>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeView} pointerEvents={custSearchLoad ? 'none' : 'auto'}>
      <View style={styles.secondView}>
        <TouchableOpacity onPress={goBackFun}>
          <View style={styles.iconView}>
            <ArrowIcon width={avatariconSizeValue} height={avatariconSizeValue} />
          </View>
        </TouchableOpacity>
        <View style={styles.addcust}>
          <Text style={styles.addcustText(fontSize)}>Add Customer</Text>
        </View>
      </View>

      <View style={styles.blueLine} />

      <View style={styles.searchView}>
        <Search
          onChangeText={handleSearchChange}
          placeholder={Strings.SEARCHCUSTOMER}
          placeholderTextColor={Colors.detailsSearch}
          width={'83%'}
          height={SearchDimensions.HEIGHT}
          inputStyle={{
            fontFamily: FontsFamily.SOFIAPROMEDIUM,
            fontSize: 15,
            height: 42,
            marginTop: 2,
          }}
          borderBottomWidth={3}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
          borderWidth={1}
          backgroundColor={Colors.white}
          borderColor={Colors.gray4}
          iconColor={Colors.iconColor}
        />

        <TouchableOpacity onPress={()=>getCustomerOnSearch(searchTerm)} disabled={custSearchLoad} testID='saveCust'>
          {!custSearchLoad ? (
            <View style={styles.searchButton}>
              <Text style={styles.searchButtonText}>Search</Text>
            </View>
          ) : (
            <View style={styles.searchButton}>
              <ActivityIndicator size="small" color={Colors.white} />
            </View>
          )}
        </TouchableOpacity>
 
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
          keyExtractor={item => String(item.customer_id || item.field_id)}
          renderItem={renderCustomer}
          showsVerticalScrollIndicator={true}
          initialNumToRender={20}
        />
      )}
    </SafeAreaView>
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
  avatarMainView: {
    height: 40,
    width: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  avatarView: {
    flexDirection: FlexProps.DIRECTIONROW,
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
  main: {
    flex: 1,
    paddingHorizontal: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  second: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  imageText: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  nameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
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
    paddingHorizontal: 8
  }
});
