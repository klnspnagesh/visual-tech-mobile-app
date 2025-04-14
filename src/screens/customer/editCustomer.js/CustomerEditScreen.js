import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
} from 'react-native';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import EquipmentInfoStyles from '../../equipment/info/EquipmentInfoStyles';
import EquipmentUiStyles from '../../equipment/EquipmentUiStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import {
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  equipementUI_keys,
} from '../../../utils/constants';
import CreateWoUiStyles from '../../workorder/workorder/createWo/CreateWoUiStyles';
import {WoDetailsStyles} from '../info/CustInfoStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import db from '../../../sqlDatabase/SqliteMainDb';
import WorkflowSaveLoader from '../../workflow/WorkFlowModals/WorkflowSaveLoader';
import {SafeAreaView} from 'react-native-safe-area-context';
import {customerEditFunAsync} from '../../../services/CustomerService';
import {getcustomerWoAdditionalFieldsAync} from '../../../services/CreateWoService';
import {getContactList} from '../../../services/CreateWoService';
import CreateContactModal from '../../workorder/workorder/createWo/CreateContactModal';
import BrowseDropdown from '../../../utils/BrowseDropdown';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {convertToBase64} from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';

const CustomerEditScreen = ({route, navigation}) => {
  const {custNo} = route?.params;
  const {fontSize, iconSize} = useFontSize();
  const [InfoViewExpanded, setInfoViewExpanded] = React.useState(true);
  const [ContactsViewExpanded, setContactsViewExpanded] = React.useState(true);
  const [addfieldsViewExpand, setAddFieldsViewExpand] = React.useState(true);
  const [addtionalFields, setAdditionalFields] = React.useState([]);
  const [customerData, setCustomerData] = React.useState({});
  const [editCustName, setEditCustName] = React.useState('');
  const [spinnerSave, setSpinnerSave] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState({
    name: false,
    telephone: false,
    email: false,
    address: false,
  });
  const [custAdditionalFields, setcustAdditionalFields] = React.useState([]);
  const [editContactModal, setEditContactModal] = useState(false);
  const [editData, setEditData] = useState();
  const [customerAllContactsList, setcustomerAllContactsList] = useState([]);
  let orientation = HandleModeChange();
  const CONTACT_ICON = require('../../../assets/Images/contacts.png');
  const BACK_ICON = require('../../../assets/Images/backArroweimg.png');

  const funExpand = item => {
    switch (item) {
      case 'Additional Fields':
        setAdditionalFields(!addtionalFields);
        break;

      default:
        break;
    }
  };

  const handleBrowseDropdown = value => {};

  const onChangeTextHandler = (text, item) => {
    setcustAdditionalFields(prevValues => {
      const updatedFields = prevValues.map(field => {
        if (field.field_id === item?.field_id) {
          return {
            ...field,
            value: text,
          };
        }
        return field;
      });
      setValidationErrors(prevValidationErrors => ({
        ...prevValidationErrors,
        [item.name]: false,
      }));
      return updatedFields;
    });
  };

  const renderItemFun = ({item, index}) => {
    return (
      <View style={styles.addItemViewStyle}>
        <Text style={styles.addItemTextStyle(fontSize)}>
          {item?.packcolumn}
          {':'}
          {item?.required && (
            <Text style={EquipmentUiStyles.requiredStyles(fontSize)}> *</Text>
          )}
        </Text>
        {item?.active === true && item?.browsecheck === true ? (
          <View
            style={{
              width:
                orientation === Varaitions.LANDSCAPE
                  ? (WINDOWHEIGHT * 55) / 100
                  : (WINDOWWIDTH * 60) / 100,
            }}>
            <BrowseDropdown
              browseData={item}
              validationError={validationErrors[item.name]}
              handleDropdownChange={handleBrowseDropdown}
              onChangeTextUpdate={onChangeTextHandler}
            />
          </View>
        ) : (
          <TextInput
            style={styles.addInputStyle(
              validationErrors[item.name],
              item,
              fontSize,
            )}
            placeholder={'Enter Text'}
            value={item?.value}
            onChangeText={text => onChangeTextHandler(text, item)}
          />
        )}
      </View>
    );
  };

  const getAdditionalFieldsFun = React.useCallback(async customerObj => {
    const res = await getcustomerWoAdditionalFieldsAync();
    if (Object.keys(customerObj)?.length === 0) {
      try {
        const filteredRes = res.filter(item => item.name.length > 0);
        setcustAdditionalFields(filteredRes);
      } catch (error) {}
    } else {
      res.forEach(field => {
        const fieldNumber = field.field_id;
        const key = `extra_field_${fieldNumber}`;
        if (key in customerObj) {
          field.value = customerObj[key] || '';
        }
      });
    }
    const filteredRes = res.filter(item => item.name.length > 0);
    setcustAdditionalFields(filteredRes);
  }, []);

  const getCustomerDetailsById = React.useCallback(() => {
    const query = 'SELECT * FROM customer WHERE customer_id = ?';
    const custNumber = custNo; // Replace 'your_custNo_value' with the actual value

    db.transaction(tx => {
      tx.executeSql(
        query,
        [custNumber],
        (_tx, results) => {
          const len = results.rows.length;
          if (len > 0) {
            // Handle the results
            const rows = [];
            for (let i = 0; i < len; i++) {
              rows.push(results.rows.item(i));
            }

            setCustomerData(rows[0]);
            setEditCustName(rows[0]?.name);
            getAdditionalFieldsFun(rows[0]);
          } else {
            // No rows found
            setCustomerData([]);
          }
        },
        error => {},
      );
    });
  }, [custNo, getAdditionalFieldsFun]);

  const onSaveEditFun = async () => {
    let isValid = true;

    const newValidationErrors = {...validationErrors};

    // Validate customer data
    if (!customerData.name) {
      newValidationErrors.name = true;
      isValid = false;
    }
    if (!customerData.telephone) {
      newValidationErrors.telephone = true;
      isValid = false;
    }
    if (!customerData.email) {
      newValidationErrors.email = true;
      isValid = false;
    }
    if (!customerData.address) {
      newValidationErrors.address = true;
      isValid = false;
    }

    custAdditionalFields.forEach(field => {
      if (field?.required && !field.value) {
        newValidationErrors[field.name] = true;
        isValid = false;
      }
    });

    setValidationErrors(newValidationErrors);

    if (isValid) {
      setSpinnerSave(true);
      const custRes = await customerEditFunAsync(
        customerData,
        custAdditionalFields,
      );
      if (custRes.success) {
        navigation.goBack();
        setSpinnerSave(false);
      }
    }
  };

  React.useEffect(() => {
    getCustomerDetailsById();
  }, [getCustomerDetailsById]);

  useEffect(() => {
    const getContactData = async () => {
      try {
        const res = await getContactList(custNo);
        setcustomerAllContactsList(res);
      } catch (error) {}
    };
    getContactData();
  }, [custNo]);

  const setNewContact = item => {
    setcustomerAllContactsList(contactList => [item, ...contactList]);
  };

  const handleEditDetails = data => {
    setEditData(data);
  };

  return (
    <SafeAreaView>
      <View style={CreateWoUiStyles.custEditmainView}>
        <TouchableOpacity
          onPress={() => {
            navigation.goBack();
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Image
              source={BACK_ICON}
              size={10}
              style={{
                justifyContent: 'center',
                alignItems: 'center',
                height: 25,
                width: 25,
              }}
            />
          </View>
        </TouchableOpacity>

        <View style={CreateWoUiStyles.woNumView}>
          <TouchableOpacity>
            <Text style={CreateWoUiStyles.woText(fontSize)} numberOfLines={1}>
              {editCustName}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={CreateWoUiStyles.savebtn}>
          {!spinnerSave ? (
            <TouchableOpacity onPress={onSaveEditFun} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
              <Icon
                name={'save'}
                size={increaseIconSize(IconSizes.SEMILARGE, iconSize)}
                color={'black'}
              />
            </TouchableOpacity>
          ) : (
            <WorkflowSaveLoader />
          )}
        </View>
      </View>

      <View style={styles.headerBottomLine} />
      <ScrollView automaticallyAdjustKeyboardInsets={true}>
        <View>
          <TouchableOpacity
            onPress={() => setInfoViewExpanded(!InfoViewExpanded)}>
            <View style={styles.addViewStyle}>
              <Image
                source={require('../../../assets/Images/Desk_alt_fill.png')}
                style={styles.addImageStyle(iconSize)}
              />
              <Text style={styles.addTextStyles(fontSize)}>Info</Text>
            </View>
          </TouchableOpacity>
          {InfoViewExpanded === true && (
            <View style={{width: '100%'}}>
              <View style={{width: '100%'}}>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {'Customer Name'}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>

                  <View style={styles.custnameInputView(validationErrors.name)}>
                    <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={EquipmentUiStyles.eqptIdView(fontSize)}
                        placeholder={'Please enter customer name'}
                        value={customerData?.name}
                        onChangeText={text => {
                          validationErrors.name = false;
                          setCustomerData({...customerData, name: text});
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {'Phone Number'}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>
                  <TouchableOpacity>
                    <View
                      style={styles.custnameInputView(
                        validationErrors.telephone,
                      )}>
                      <View style={EquipmentUiStyles.textinputIcon}>
                        <TextInput
                          style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                          placeholder={'Please enter phone number'}
                          keyboardType="number-pad"
                          value={customerData?.telephone}
                          onChangeText={text => {
                            validationErrors.telephone = false;
                            setCustomerData({...customerData, telephone: text});
                          }}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {'Email'}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>
                  <View
                    style={styles.custnameInputView(validationErrors.email)}>
                    <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                        placeholder={'Please enter email'}
                        value={customerData?.email}
                        onChangeText={text => {
                          validationErrors.email = false;
                          setCustomerData({...customerData, email: text});
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>

              <View>
                <View style={EquipmentUiStyles.EquipView}>
                  <View>
                    <Text style={EquipmentUiStyles.headingText(fontSize)}>
                      {'Address'}:
                      <Text style={EquipmentUiStyles.requiredStyles(fontSize)}>
                        {' '}
                        *
                      </Text>
                    </Text>
                  </View>
                  <View
                    style={styles.custnameInputView(validationErrors.address)}>
                    <View style={EquipmentUiStyles.textinputIcon}>
                      <TextInput
                        style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                        placeholder={'Please enter address'}
                        value={customerData?.address}
                        onChangeText={text => {
                          validationErrors.address = false;
                          setCustomerData({...customerData, address: text});
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>
            </View>
          )}

          <View style={styles.addViewStyle}>
            <TouchableOpacity
              onPress={() => setContactsViewExpanded(!ContactsViewExpanded)}>
              <View style={CreateWoUiStyles.contactSymb}>
                <Image
                  source={CONTACT_ICON}
                  style={styles.addImageStyle(iconSize)}
                />

                <Text style={styles.addTextStyles(fontSize)}>Contacts:</Text>
                <View style={styles.MarginProp}>
                  <Text style={styles.StarMandate}> *</Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>

          {ContactsViewExpanded === true &&
            customerAllContactsList.slice(0, 1).map((data, index) => {
              return (
                <View>
                  <View style={styles.contactsView}>
                    <View style={styles.contactsCard}>
                      <View>
                        <View style={styles.cardInnerView}>
                          <View style={styles.cardFlexRow}>
                            <TouchableOpacity
                              style={styles.UserIconView}
                              onPress={() => {
                                setEditContactModal(!editContactModal);
                                handleEditDetails(data);
                              }}>
                              {data?.picture ? (
                                data?.picture.includes('base64') ? (
                                  <Image
                                    source={{
                                      uri: data?.picture,
                                    }}
                                    style={WoDetailsStyles.contactUserPic(
                                      iconSize,
                                    )}
                                  />
                                ) : (
                                  <Image
                                    source={{
                                      uri: convertToBase64(data?.picture),
                                    }}
                                    style={WoDetailsStyles.contactUserPic(
                                      iconSize,
                                    )}
                                  />
                                )
                              ) : (
                                <Image
                                  source={require('../../../assets/Images/ChatUser.png')}
                                  style={WoDetailsStyles.contactImgView}
                                />
                              )}
                            </TouchableOpacity>
                            <View style={styles.textsView}>
                              <Text
                                style={CreateWoUiStyles.headingTextNAME(
                                  fontSize,
                                )}>
                                {data?.name}
                              </Text>
                              <Text
                                style={CreateWoUiStyles.headingPhoneText(
                                  fontSize,
                                )}>
                                {data?.telephone}
                              </Text>
                              <Text
                                numberOfLines={1}
                                style={CreateWoUiStyles.headingEmailText(
                                  fontSize,
                                )}>
                                {data?.email}
                              </Text>
                            </View>
                          </View>
                          <View
                            style={{
                              justifyContent: 'center',
                              alignItems: 'center',
                              flexDirection: 'row',
                            }}>
                            <Image
                              resizeMode="contain"
                              source={require('../../../assets/Images/Callimg.png')}
                              style={styles.callimageStyle(iconSize)}
                            />
                            <Image
                              resizeMode="contain"
                              source={require('../../../assets/Images/Chatbubbleimg.png')}
                              style={styles.chatbubbleImageStyle(iconSize)}
                            />
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>
              );
            })}

          <TouchableOpacity
            onPress={() => setAddFieldsViewExpand(!addfieldsViewExpand)}>
            <View style={styles.addViewStyle}>
              <Image
                source={require('../../../assets/Images/Left_Icon.png')}
                style={styles.addImageStyle(iconSize)}
              />
              <Text style={styles.addTextStyles(fontSize)}>
                Additional Fields:
              </Text>
              <View style={styles.MarginProp}>
                <Text style={styles.StarMandate}> *</Text>
              </View>
            </View>
          </TouchableOpacity>
          {addfieldsViewExpand === true && (
            <FlatList
              data={custAdditionalFields?.sort(
                (a, b) => a.field_id - b.field_id,
              )}
              keyExtractor={item => item?.field_id}
              renderItem={renderItemFun}
            />
          )}
          <View style={EquipmentInfoStyles.buttonSubView} />
        </View>
      </ScrollView>

      <CreateContactModal
        handleModalContact={() => {
          setEditContactModal(false);
        }}
        handleModal={editContactModal}
        cidNo={custNo}
        setNewContact={setNewContact}
        editContactModal={editContactModal}
        editData={editData}
      />
    </SafeAreaView>
  );
};

export default CustomerEditScreen;

const styles = StyleSheet.create({
  textsView: {marginLeft: 5},
  UserIconView: {marginTop: 3},
  cardFlexRow: {flexDirection: 'row'},
  cardInnerView: {flexDirection: 'row', justifyContent: 'space-between'},
  contactsCard: {
    paddingHorizontal: 5,
    width: '98%',
    padding: 5,

    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
  },
  contactsView: {justifyContent: 'center', alignItems: 'center'},
  headerBottomLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  },
  iconStyle: {
    width: 30,
    height: 30,
    marginRight: 1,
  },
  addViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 8,
    width: '45%',
    alignItems: 'center',
    justifyContent: JustifyContentProps.FLEXSTART,
    marginLeft: 2,
    paddingHorizontal: 4,
  },
  addTextStyles: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
  }),
  addImageStyle: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    resizeMode: 'contain',
  }),
  addItemViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '100%',
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 6,
  },
  addItemTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    marginLeft: 4,
    width: '35%',
    paddingHorizontal: 10,
  }),
  addInputStyle: (emptyRequiredFields, field, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    width: '60%',
    height: 36,
    borderRadius: 8,
    paddingLeft: 10,
    paddingVertical: 0,
    borderWidth: 1,
    borderColor:
      field?.required && emptyRequiredFields
        ? Colors.requiredRed
        : Colors.TXTINPT,
  }),
  dropdown: (highlightedFields, field) => ({
    width: '100%',
    height: 40,
    justifyContent: JustifyContentProps.FLEXSTART,
    borderRadius: 7,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 5,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
  }),
  custnameInputView: highlightedFields => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 36,
    width: '99%',
    borderWidth: 1,
    borderColor: highlightedFields ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),
  MarginProp: {
    marginRight: 5,
  },
  StarMandate: {
    color: 'red',
    marginTop: 3,
  },
  chatbubbleImageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    tintColor: 'black',
  }),
  callimageStyle: iconSize => ({
    height: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    width: increaseIconSize(IconSizes.VERYSMALL, iconSize),
    tintColor: 'black',
    marginTop: 2,
    marginRight: 10,
  }),
});
