import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  FlatList,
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
  getCustomerContactsOnlineAsync,
  getCustomerPrimaryContactbyId,
  getCustomersOnlineAsync,
  getTagsNotesRecentViewsByReferenceId,
} from '../../../services/CustomerService';
import Strings from '../../../utils/Strings';
import Search from '../../workorder/search/Search';
import { WoDetailsStyles } from '../../workorderdetails/WoDetailsStyles';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import { saveUserInLocalStorageAsync } from '../../../services/LocalStorage';
import { WINDOWHEIGHT, WINDOWWIDTH } from '../../../utils/constants';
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

  const getCustomersList = React.useCallback(async () => {
    setLoading(true);
    try {
      if (route?.params?.IsConnected) {
        const res = await getCustomersOnlineAsync();
        setCustomerList(res?.data[0]?.objects);
        setFilteredCustomerList(res?.data[0]?.objects);
      } else {
        const response = await getAllExistedCustomers();
        setCustomerList(response);
        setFilteredCustomerList(response);
      }
    } catch (error) { }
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

            if (exists) {
              resolve(false);
            } else {
              resolve(true);
            }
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
    const filteredAndSorted = customerList
      .filter(item => item?.name?.toLowerCase().includes(text.toLowerCase()))
      .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

    setFilteredCustomerList(filteredAndSorted);
  };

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

          const tagNoteMemoryData = await getTagsNotesRecentViewsByReferenceId(MathTruncHandler(item.customer_id));
          const tagData = {
            objects: tagNoteMemoryData?.tags,
            tableName: Strings.TAG,
          }
          const notesData = {
            objects: tagNoteMemoryData?.notes,
            tableName: Strings.NOTE,
          }
          const memoryBoardData = {
            objects: tagNoteMemoryData?.recent_views,
            tableName: 'recent_view',
          }
          tagNoteMemoryData?.tags?.length > 0 && await insertOrReplaceBulkObjects(tagData);
          tagNoteMemoryData?.notes?.length > 0 && await insertOrReplaceBulkObjects(notesData);
          tagNoteMemoryData?.recent_views?.length > 0 && await insertOrReplaceBulkObjects(memoryBoardData);
        } catch (err) {
        }
      }

      try {
        const primaryById = await getCustomerPrimaryContactbyId(
          item.customer_id,
        );
        const primaryContactData = primaryById[0].contact_id || [];
        const contactIdToMatch = primaryContactData ? primaryContactData : null;
        const contactsArray = primaryContactData ? primaryContactData : null;
        let contactToSave = null;
        contactToSave = contactsArray;
        await Promise.all([
          saveUserInLocalStorageAsync(item?.customer_id, 'CUST_ID'),
          saveUserInLocalStorageAsync(contactToSave, 'CONTACT_ID'),
        ]);

        route.params.getUserFromStorage(item);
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

  return (
    <SafeAreaView style={styles.safeView}>
      <View>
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

        <View style={WoDetailsStyles.searchTop}>
          <Search
            onChangeText={handleSearchChange}
            placeholder={Strings.SEARCHCUSTOMER}
            placeholderTextColor={Colors.detailsSearch}
            width={'98%'}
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
        </View>

        <ScrollView style={styles.mTop}>
          {loading && (
            <View>
              <WorkOrderSkeleton />
            </View>
          )}
          {!loading && filteredCustomerList?.length === 0 && (
            <View style={styles.noResultsContainer}>
              <Text style={styles.noResultsText(fontSize)}>
                No results found
              </Text>
            </View>
          )}
          {/* {!loading &&
            filteredCustomerList
              ?.sort((a, b) => a?.name?.localeCompare(b?.name))
              ?.map(item => (
                <View key={item?.field_id} style={styles.main}>
                  <TouchableOpacity
                    onPress={() => handleCustomerPress(item)}
                    delayPressIn={0}
                    delayPressOut={0}>
                    <View style={styles.second}>
                      <View style={styles.imageText}>
                        <View>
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
                        </View>
                        <Text style={styles.nameText(fontSize)}>
                          {item?.name}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              ))} */}
          {!loading && (
            <FlatList
              data={filteredCustomerList?.sort((a, b) => a?.name?.localeCompare(b?.name))}
              keyExtractor={item => item?.field_id?.toString()}
              renderItem={({ item }) => (
                <View style={styles.main}>
                  <TouchableOpacity
                    onPress={() => handleCustomerPress(item)}
                    delayPressIn={0}
                    delayPressOut={0}>
                    <View style={styles.second}>
                      <View style={styles.imageText}>
                        <View>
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
                        </View>
                        <Text style={styles.nameText(fontSize)}>{item?.name}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              )}
            />
          )}
          <View style={styles.bottomSpace}></View>
        </ScrollView>
      </View>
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
  avatarMainView:{ height: 40, width: 40, justifyContent:JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER },
  avatarView:{ flexDirection: FlexProps.DIRECTIONROW, alignItems: alignProps.ITEMSCENTER },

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
  bottomSpace: { marginBottom: 100 },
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
  },
  blueLine: {
    width: WINDOWHEIGHT,
    height: 2,
    backgroundColor: Colors.blue7,
  },
  mTop: { marginTop: 10 },
  noResultsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.black,
    marginTop: 10,
  }),
});
