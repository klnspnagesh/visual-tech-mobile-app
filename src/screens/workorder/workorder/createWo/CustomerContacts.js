import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import CreateWoUiStyles from './CreateWoUiStyles';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import Search from '../../search/Search';
import {useFontSize} from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import Colors from '../../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import CreateContactModal from './CreateContactModal';
import {getContactList} from '../../../../services/CreateWoService';
import {convertToBase64} from '../workOrderUtils/WorkOrderUtils';

const CONTACT_USER = require('../../../../assets/Images/UserCircle.png');
const CALL_USER = require('../../../../assets/Images/Callimg.png');
const CHAT_DETAILS = require('../../../../assets/Images/Chatbubbleimg.png');
const EMAIL_ICON = require('../../../../assets/Images/Backimg.png');
const ADD_MAIN = require('../../../../assets/Images/Addimg.png');

const CustomerContacts = ({route, navigation, CustomerContacts}) => {
  const contextData = WorkOrderUseContext();
  const {fontSize, iconSize} = useFontSize();
  const [data, setData] = useState(contextData?.data);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredData, setFilteredData] = useState([]);
  const [createContactModal, setCreateContactModal] = useState(false);
  const [customerAllContactsList, setcustomerAllContactsList] = useState([]);
  useEffect(() => {
    let sortedData = [];

    if (searchQuery.trim() === '') {
      // If search query is empty, sort all customerAllContactsList
      sortedData = [...customerAllContactsList].sort((a, b) =>
        a?.name?.toLowerCase().localeCompare(b?.name?.toLowerCase()),
      );
    } else {
      // If search query is not empty, filter and then sort the filtered data
      const filtered = customerAllContactsList.filter(
        item =>
          item?.name &&
          item?.name?.toLowerCase().includes(searchQuery.toLowerCase()),
      );
      sortedData = [...filtered].sort((a, b) =>
        a?.name?.toLowerCase().localeCompare(b?.name?.toLowerCase()),
      );
    }

    setFilteredData(sortedData);
  }, [searchQuery, customerAllContactsList]);

  const getCustomerContactsList = React.useCallback(async () => {
    try {
      const res = await getContactList(route?.params?.customerIdforContact);

      const reverse = res.reverse();
      setcustomerAllContactsList(reverse);
    } catch (error) {}
  }, [route?.params?.customerIdforContact]);

  React.useEffect(() => {
    getCustomerContactsList();
  }, [getCustomerContactsList, createContactModal]);

  const setNewContact = item => {
    setcustomerAllContactsList(contactList => [item, ...contactList]);
  };

  const handleContactPress = selectedItem => {
    route?.params?.getContactFromStorage(selectedItem);
    navigation.goBack();
  };

  const renderItem = ({item}) => {
    const processedPicture = item?.picture
      ? item.picture.includes('base64')
        ? item.picture // If already base64, use as is
        : convertToBase64(item.picture)
      : CONTACT_USER;

    return (
      <TouchableOpacity
        onPress={() => !route.params.custinfoParam && handleContactPress(item)}
        disabled={!!route.params.custinfoParam}
        style={{
          justifyContent: JustifyContentProps.CONTENTCENTER,
          alignItems: alignProps.ITEMSCENTER,
        }}>
        <View
          style={{
            flex: 1,
            padding: 3,
            borderWidth: 1,
            borderColor: 'black',
            borderRadius: 4,
            marginTop: 7,
            width: '98%',
          }}>
          <View style={{flexDirection: 'row'}}>
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                justifyContent: 'space-between',
              }}>
              <View style={{flexDirection: 'row'}}>
                <View>
                  {item?.picture ? (
                    <Image
                      source={{
                        uri: processedPicture, // Fallback image
                      }}
                      style={styles.contactUserPic(iconSize)}
                    />
                  ) : (
                    <Image
                      source={CONTACT_USER}
                      style={styles.contactUser(iconSize)}
                    />
                  )}
                </View>
                <View style={{marginLeft: 3}}>
                  <Text style={CreateWoUiStyles.contactMainText(fontSize)}>
                    {item?.name
                      ? item?.name
                      : `${item.first_name} ${item.last_name}`}
                  </Text>
                  {item?.telephone && (
                    <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                      {item.telephone}
                    </Text>
                  )}
                  {item?.email && (
                    <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                      {item.email}
                    </Text>
                  )}
                </View>
              </View>
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
              }}>
              <Image
                source={CALL_USER}
                style={styles.callUserImage(iconSize)}
              />
              <Image
                source={CHAT_DETAILS}
                style={styles.chatDetailsImage(iconSize)}
              />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={{flex: 1}}>
      <View style={styles.secondView}>
        <TouchableOpacity
          style={styles.iconView}
          onPress={() => {
            navigation.goBack();
          }}>
          <Image source={EMAIL_ICON} style={styles.backIcon(iconSize)} />
        </TouchableOpacity>

        <View style={styles.addcust}>
          <Text style={styles.addcustText(fontSize)}>Contact List</Text>
        </View>

        <TouchableOpacity
          style={styles.iconView}
          onPress={() => {
            setCreateContactModal(!createContactModal);
          }}>
          <Image source={ADD_MAIN} style={styles.addBtn(iconSize)} />
        </TouchableOpacity>
      </View>

      <View style={styles.blueLine} />
      <View>
        <Search
          onChangeText={setSearchQuery}
          placeholder={Strings.SEARCHCUSTOMER}
          placeholderTextColor={Colors.black}
          width={'98%'}
          height={SearchDimensions.HEIGHT}
          inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
          borderBottomWidth={4}
          borderWidth={1}
          borderBottomColor={Colors.gray4}
          borderColor={Colors.gray4}
          isIconVisible={true}
          iconColor={Colors.iconColor}
        />
      </View>

      <FlatList
        style={{marginTop: 15}}
        data={filteredData}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        ListEmptyComponent={() => (
          <View
            style={{
              flex: 1, // To occupy the full space
              justifyContent: 'center', // Centers vertically
              alignItems: 'center', // Centers horizontally}}>
            }}>
            <Text style={{textAlign: 'center'}}>No Contacts found</Text>
          </View>
        )}
      />

      <CreateContactModal
        handleModalContact={() => setCreateContactModal(false)}
        handleModal={createContactModal}
        cidNo={route?.params?.customerIdforContact}
        setNewContact={setNewContact}
      />
      <View style={{marginTop: 10}}></View>
    </SafeAreaView>
  );
};

export default CustomerContacts;

const styles = StyleSheet.create({
  chatDetailsImage: iconSize => ({
    height: increaseIconSize(IconSizes.SEMILARGE, iconSize),
    width: increaseIconSize(IconSizes.SEMILARGE, iconSize),
    marginRight: 4,
  }),
  callUserImage: iconSize => ({
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    marginRight: 10,
    marginTop: 3,
  }),
  contactUser: iconSize => ({
    height: increaseIconSize(IconSizes.LITTLELARGE, iconSize),
    width: increaseIconSize(IconSizes.LITTLELARGE, iconSize),
  }),
  contactUserPic: iconSize => ({
    height: increaseIconSize(IconSizes.LITTLELARGE, iconSize),
    width: increaseIconSize(IconSizes.LITTLELARGE, iconSize),
    borderRadius: 20,
  }),
  secondView: {
    display: 'flex',
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingVertical: 4,
    paddingHorizontal: 5,
  },
  iconView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },

  addcust: {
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
  borderLine: {borderWidth: 0.7, borderColor: Colors.black},
  noResultsContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  blueLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 2,
  },
  backIcon: iconSize => ({
    height: increaseIconSize(IconSizes.LARGE, iconSize),
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    marginTop: 3,
  }),
  addBtn: iconSize => ({
    height: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    width: increaseIconSize(IconSizes.SEMISMALL, iconSize),
    marginTop: 3,
    marginRight: 5,
  }),
});
