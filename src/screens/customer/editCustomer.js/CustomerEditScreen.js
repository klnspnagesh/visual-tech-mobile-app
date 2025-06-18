import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  InteractionManager,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  useWindowDimensions,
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
  PREFERENCES,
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
import {
  getcustomerWoAdditionalFieldsAync,
  getContactList,
} from '../../../services/CreateWoService';
import CreateContactModal from '../../workorder/workorder/createWo/CreateContactModal';
import BrowseDropdown from '../../../utils/BrowseDropdown';
import BrowseDropdownTemp from '../../../utils/BrowseDropdownTemp';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {
  convertToBase64,
  getImageUri,
} from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import Strings from '../../../utils/Strings';

import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {getDynamicPreferences} from '../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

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
  const [showHideFields, setShowHideFields] = React.useState([]);
  const [validationErrors, setValidationErrors] = React.useState({
    name: false,
    telephone: false,
    email: false,
    address: false,
  });

  const [selectedAddFieldDate, setSelectedAddFieldDate] = React.useState({});
  const ContextData = WorkOrderUseContext();
  const [custAdditionalFields, setcustAdditionalFields] = React.useState([]);
  const [editContactModal, setEditContactModal] = useState(false);
  const [editData, setEditData] = useState();
  const [customerAllContactsList, setcustomerAllContactsList] = useState([]);
  const [bgColorHandle, setBgColorHandle] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const DimensionsHeight = useWindowDimensions().height;
  const [openAboveMap, setOpenAboveMap] = useState(false);
  const [dropdownZIndex, setDropdownZIndex] = useState(false);
  const [heightHandlerValues, setHeightHandlerValues] = useState({});
  const scrollRef = useRef(null);
  const dropdownRefs = {
    additionalField: useRef(new Map()),
  };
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

  const {handleAddFieldDateModal, addfieldsDatePickerStatus} = ContextData;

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

  const handleAddDateConfirm = date => {
    const formattedDate = new Intl.DateTimeFormat('en-US').format(date);
    const updatedFields = custAdditionalFields?.map((field, i) => {
      return i === selectedAddFieldDate?.index
        ? {...field, value: formattedDate}
        : field;
    });

    setcustAdditionalFields(updatedFields);
    handleAddFieldDateModal();
  };

  const getSelectedFieldDate = () => {
    const rawValue = custAdditionalFields?.[selectedAddFieldDate?.index]?.value;
    if (rawValue) {
      const [month, day, year] = rawValue.split('/').map(Number);
      const parsedDate = new Date(year, month - 1, day);

      return isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    }

    return new Date();
  };

  const showDatePicker = (index, field_id, _item) => {
    setSelectedAddFieldDate({index: index, field_id: field_id});

    handleAddFieldDateModal();
  };
  const renderItemFun = ({item, index}) => {
    return (
      <View
        style={[
          styles.addItemViewStyle,
          Platform.OS === 'ios' && {
            zIndex: item?.name === activeDropdownId ? 999 : 0,
          },
        ]}>
        {item?.additional === true && item?.edit === true &&(
          <Text style={styles.addItemTextStyle(fontSize)}>
            {item?.name}
            {':'}
            {item?.additional === true && item?.required === true && (
              <Text style={EquipmentUiStyles.requiredStyles(fontSize)}> *</Text>
            )}
          </Text>
        )}

        {item?.additional === true && item?.edit === true && item?.control_type === 'date' ? (
          <TouchableOpacity
            onPress={() => showDatePicker(index, item.field_id, item)}>
            <View
              style={{
                flexDirection: 'row',
                // justifyContent: 'center',
                paddingHorizontal: 8,
                borderColor: Colors.TXTINPT,
                borderRadius: 8,
                alignItems: 'center',
                height: 36,
                borderWidth: 1,
                width:
                  orientation === Varaitions.LANDSCAPE
                    ? (WINDOWHEIGHT * 56) / 100
                    : (WINDOWWIDTH * 62) / 100,
              }}>
              <Icon name="calendar" size={18} color="gray" />
              <Text
                style={{
                  marginRight: 8,
                  color: Colors.black,
                }}>
                {' '}
                {/* Add margin for spacing */}
                {item?.value ? item.value : 'Select Date'}
              </Text>

              {/* Adjust icon size and color */}
            </View>
          </TouchableOpacity>
        ) : item?.additional === true && item?.edit === true && Number(item?.browse) > 0 ? (
          <View
            style={{
              width:
                orientation === Varaitions.LANDSCAPE
                  ? (WINDOWHEIGHT * 56) / 100
                  : (WINDOWWIDTH * 62) / 100,
            }}>
            {/* <BrowseDropdown
              browseData={item}
              validationError={validationErrors[item.name]}
              handleDropdownChange={handleBrowseDropdown}
              onChangeTextUpdate={onChangeTextHandler}
            /> */}
            <BrowseDropdownTemp
              ref={el => {
                if (el)
                  dropdownRefs.additionalField.current.set(item?.field_id, el);
              }}
              browseData={item}
              validationError={validationErrors[item.name]}
              onChangeTextUpdate={onChangeTextHandler}
              activeDropdownId={activeDropdownId}
              setActiveDropdownId={setActiveDropdownId}
              openAbove={openAboveMap[item?.name]}
              onDropDownActive={bool => {
                setDropdownZIndex(bool);
                handleBgColorForDropDown(bool);
                handleAdditDropdownOpen(
                  bool,
                  dropdownRefs.additionalField.current.get(item?.field_id),
                );
              }}
              heightHandlerValues={heightHandlerValues}
            />
          </View>
        ) : (
          <>
            {item?.additional && item?.edit === true &&
              item?.control_type !== 'date' &&
              Number(item?.browse) <= 0 && (
                <TextInput
                  style={styles.custAddInputStyle(
                    validationErrors[item.name],
                    item,
                    fontSize,
                  )}
                  multiline={true}
                  placeholder={
                    item?.control_type === 'Character' 
                    ? 'Enter Text'
                    : 'Enter Numeric Value'}
                  keyboardType={
                    item?.control_type === 'Character' 
                    ? 'default'
                    : 'number-pad'
                  }
                  editable={!Boolean(activeDropdownId)}
                  placeholderTextColor={Colors.black}
                  value={item?.value}
                  onChangeText={text => onChangeTextHandler(text, item)}
                />
              )}
          </>
        )}

        {/* {item?.active === true && item?.browsecheck === true ? (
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
        )} */}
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

  const getCustomerDetailsById = React.useCallback(async () => {
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    const query =
      'SELECT * FROM customer WHERE customer_id = ? AND sponsor_id=?';
    const custNumber = custNo; // Replace 'your_custNo_value' with the actual value

    db.transaction(tx => {
      tx.executeSql(
        query,
        [custNumber, loggedInSponsor],
        (_tx, results) => {
          const len = results.rows.length;
          if (len > 0) {
            // Handle the results
            const rows = [];
            for (let i = 0; i < len; i++) {
              rows.push(results.rows.item(i));
            }
            console.log(rows[0], 'teasdasd>>>>>>>>>');
            setCustomerData(rows[0]);
            setEditCustName(rows[0]?.name);
            // getAdditionalFieldsFun(rows[0]);
          } else {
            // No rows found
            setCustomerData([]);
          }
        },
        error => {},
      );
    });
  }, [custNo]);

  const onSaveEditFun = async () => {
    let isValid = true;

    const newValidationErrors = {...validationErrors};

    // Validate customer data
    if (!customerData.name && handleMatchedMasterFieldValidation('name')) {
      newValidationErrors.name = true;
      isValid = false;
    }
    if (
      !customerData.telephone &&
      handleMatchedMasterFieldValidation('telephone')
    ) {
      newValidationErrors.telephone = true;
      isValid = false;
    }
    if (!customerData.email && handleMatchedMasterFieldValidation('email')) {
      newValidationErrors.email = true;
      isValid = false;
    }
    if (
      !customerData.address &&
      handleMatchedMasterFieldValidation('address')
    ) {
      newValidationErrors.address = true;
      isValid = false;
    }

    custAdditionalFields.forEach(field => {
      if (field?.edit && field?.required && !field.value) {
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

  const handleBgColorForDropDown = isTrue => {
    setBgColorHandle(isTrue);
  };

  const scrollToOriginal = () => {
    scrollRef.current?.scrollTo({y: 0, animated: true});
  };

  const scrollToTargetForAddlitonalDropdown = viewRef => {
    if (!viewRef || !scrollRef?.current) return;

    InteractionManager.runAfterInteractions(() => {
      viewRef.measureLayout(
        scrollRef.current,
        (x, y) => {
          scrollRef.current.scrollTo({y, animated: true});
        },
        err => console.warn('measureLayout error', err),
      );
    });
  };

  const handleAdditDropdownOpen = (label, ref) => {
    if (!label || !ref) {
      // scrollToOriginal();
      setOpenAboveMap(prev => ({...prev, [label]: false}));
      return;
    }

    ref?.measureInWindow?.((x, y, width, height) => {
      // const screenHeight = Dimensions.get('window').height;
      const spaceAbove = y;
      const spaceBelow = DimensionsHeight - (y + height); // space below input
      const shouldOpenAbove = spaceAbove > spaceBelow;
      setHeightHandlerValues({spaceAbove, spaceBelow});
      setOpenAboveMap(prev => ({...prev, [label]: shouldOpenAbove}));

      // Now scroll to input
      shouldOpenAbove ? null : scrollToTargetForAddlitonalDropdown(ref);
    });
  };

  const addressValueHandler = (address, country) => {
    if (address && country) {
      return `${address}, ${country}`;
    } else if (address) {
      return address;
    } else if (country) {
      return country;
    } else {
      return '';
    }
  };

  const fetchAndSetPreferences = async type => {
    try {
      console.log(type, 'getData>>>>>>>>>');
      const response = await getDynamicPreferences(PREFERENCES.Customer);
      const raw = response?.[0]?.customer_preferences;
      if (!raw) {
        console.warn('No preferences found for equipment.');
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        console.error('Failed to parse contact_preferences JSON:', err);
        return;
      }
      console.log(parsed, 'akhdajs>>>>>>>>');
      const originalFields = parsed.filter(item => !item?.additional);
      console.log(originalFields, 'originalFieldscustomer>>>>>>>');
      setShowHideFields(originalFields);
      const additionalFields = parsed.filter(item => item?.additional);
      console.log(additionalFields, 'additionalFields>>>>>');
      // setcustAdditionalFields(additionalFields);

      console.log(customerData, 'asdasd>>>>>>>>>>>');
      if (Object.keys(customerData)) {
        const mappedFields = additionalFields
          ?.map(item => {
            const key = item?.master_field;
            const value = customerData?.[key] ?? '';
            return {...item, value};
          });
        console.log(mappedFields, 'mappedfields>>>>>>>');
        setcustAdditionalFields(mappedFields);
      } else {
        setcustAdditionalFields(additionalFields);
      }
      // }
    } catch (err) {
      console.error('Error while fetching preferences:', err);
    }
  };

  React.useEffect(() => {
    fetchAndSetPreferences('Edit');
  }, [customerData]);

  const handleMatchedMasterField = fieldName => {
    return showHideFields?.find(item => item?.master_field === fieldName);
  };

  const handleMatchedMasterFieldValidation = fieldName => {
    const item = showHideFields?.find(item => item?.master_field === fieldName);
    return item?.edit && item?.required;
  };

  const isFieldVisible = fieldName =>
    showHideFields?.some(
      item => item?.master_field === fieldName && item?.edit,
    );

  const isCustomerNameFieldVisible = isFieldVisible('name');
  const isPhoneNumFieldVisible = isFieldVisible('telephone');
  const isEmailFieldVisible = isFieldVisible('email');
  const isAddressFieldVisible = isFieldVisible('address');
  const isContactFieldVisible = isFieldVisible('contact_id');

  const isFieldRequired = fieldName => {
    return (
      showHideFields?.find(item => item?.master_field === fieldName)
        ?.required || false
    );
  };

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: bgColorHandle ? 'rgba(0,0,0,.2)' : '#fff',
      }}>
      <View style={CreateWoUiStyles.custEditmainView}>
        <TouchableOpacity
          disabled={Boolean(activeDropdownId)}
          onPress={() => {
            navigation.goBack();
          }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: (WINDOWWIDTH * 8) / 100,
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

        <View style={CreateWoUiStyles.woNumViewcust}>
          <View>
            <Text
              style={CreateWoUiStyles.woTextcust(fontSize)}
              numberOfLines={1}>
              {editCustName}
            </Text>
          </View>
        </View>

        <View style={CreateWoUiStyles.savebtncust}>
          {!spinnerSave ? (
            <TouchableOpacity
              onPress={onSaveEditFun}
              disabled={Boolean(activeDropdownId)}>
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

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{flexGrow: 1}}
        ref={scrollRef}>
        <View style={{flex: 1}}>
          <TouchableOpacity
            onPress={() => setInfoViewExpanded(!InfoViewExpanded)}
            disabled={Boolean(activeDropdownId)}>
            <View style={styles.addViewStyle}>
              <Image
                source={require('../../../assets/Images/Desk_alt_fill.png')}
                style={styles.addImageStyle(iconSize)}
              />
              <Text style={styles.addTextStyles(fontSize)}>Info</Text>
            </View>
          </TouchableOpacity>
          {InfoViewExpanded === true && (
            <View
              style={[
                {width: '100%'},
                Platform.OS === 'ios' && {zIndex: dropdownZIndex ? 0 : 999},
              ]}>
              {console.log(showHideFields, 'adas>>>>>')}
              {isCustomerNameFieldVisible && (
                <View style={{width: '100%'}}>
                  <View style={EquipmentUiStyles.EquipcustView(orientation)}>
                    <View>
                      <Text
                        style={EquipmentUiStyles.headingcustText(
                          fontSize,
                          orientation,
                        )}>
                        {handleMatchedMasterField('name')?.name ||
                          'Customer Name'}

                        {isFieldRequired('name') && (
                          <Text
                            style={EquipmentUiStyles.requiredStyles(fontSize)}>
                            {' '}
                            *
                          </Text>
                        )}
                      </Text>
                    </View>

                    <View
                      style={styles.custnameInputView(validationErrors.name)}>
                      <View style={EquipmentUiStyles.textinputIcon}>
                        <TextInput
                          style={EquipmentUiStyles.eqptIdViewCustomer(fontSize)}
                          placeholder={'Please enter customer name'}
                          placeholderTextColor={Colors.black}
                          editable={!Boolean(activeDropdownId)}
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
              )}

              <View>
                {console.log(showHideFields, 'showHideFields???????>>>>>>')}
                {isPhoneNumFieldVisible && (
                  <View style={EquipmentUiStyles.EquipcustView(orientation)}>
                    <View>
                      <Text
                        style={EquipmentUiStyles.headingcustText(
                          fontSize,
                          orientation,
                        )}>
                        {handleMatchedMasterField('telephone')?.name ||
                          'Phone Number'}

                        {isFieldRequired('telephone') && (
                          <Text
                            style={EquipmentUiStyles.requiredStyles(fontSize)}>
                            {' '}
                            *
                          </Text>
                        )}
                      </Text>
                    </View>
                    <TouchableOpacity disabled={Boolean(activeDropdownId)}>
                      <View
                        style={styles.custnameInputView(
                          validationErrors.telephone,
                        )}>
                        <View style={EquipmentUiStyles.textinputIcon}>
                          <TextInput
                            style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                            placeholder={'Please enter phone number'}
                            placeholderTextColor={Colors.black}
                            keyboardType="number-pad"
                            value={customerData?.telephone}
                            editable={!Boolean(activeDropdownId)}
                            onChangeText={text => {
                              validationErrors.telephone = false;
                              setCustomerData({
                                ...customerData,
                                telephone: text,
                              });
                            }}
                          />
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {isEmailFieldVisible && (
                <View>
                  <View style={EquipmentUiStyles.EquipcustView(orientation)}>
                    <View>
                      <Text
                        style={EquipmentUiStyles.headingcustText(
                          fontSize,
                          orientation,
                        )}>
                        {handleMatchedMasterField('email')?.name || 'Email'}

                        {isFieldRequired('email') && (
                          <Text
                            style={EquipmentUiStyles.requiredStyles(fontSize)}>
                            {' '}
                            *
                          </Text>
                        )}
                      </Text>
                    </View>
                    <View
                      style={styles.custnameInputView(validationErrors.email)}>
                      <View style={EquipmentUiStyles.textinputIcon}>
                        <TextInput
                          style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                          placeholder={'Please enter email'}
                          placeholderTextColor={Colors.black}
                          value={customerData?.email}
                          editable={!Boolean(activeDropdownId)}
                          onChangeText={text => {
                            validationErrors.email = false;
                            setCustomerData({...customerData, email: text});
                          }}
                        />
                      </View>
                    </View>
                  </View>
                </View>
              )}

              <View>
                {isAddressFieldVisible && (
                  <View style={EquipmentUiStyles.EquipcustView(orientation)}>
                    <View>
                      <Text
                        style={EquipmentUiStyles.headingcustText(
                          fontSize,
                          orientation,
                        )}>
                        {handleMatchedMasterField('address')?.name || 'Address'}
                        {isFieldRequired('address') && (
                          <Text
                            style={EquipmentUiStyles.requiredStyles(fontSize)}>
                            {' '}
                            *
                          </Text>
                        )}
                      </Text>
                    </View>

                    <View
                      style={styles.custnameInputView(
                        validationErrors.address,
                      )}>
                      <View style={EquipmentUiStyles.textinputIcon}>
                        <TextInput
                          style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                          placeholder={'Please enter address'}
                          placeholderTextColor={Colors.black}
                          editable={!Boolean(activeDropdownId)}
                          value={addressValueHandler(
                            customerData?.address,
                            customerData?.country,
                          )}
                          onChangeText={text => {
                            validationErrors.address = false;
                            setCustomerData({...customerData, address: text});
                          }}
                        />
                      </View>
                    </View>
                  </View>
                )}
              </View>
            </View>
          )}

          {isContactFieldVisible && (
            <>
              <View style={styles.addViewStyle}>
                <TouchableOpacity
                  disabled={Boolean(activeDropdownId)}
                  onPress={() =>
                    setContactsViewExpanded(!ContactsViewExpanded)
                  }>
                  <View style={CreateWoUiStyles.contactSymb}>
                    <Image
                      source={CONTACT_ICON}
                      style={styles.addImageStyle(iconSize)}
                    />

                    <Text style={styles.addTextStyles(fontSize)}>
                      Contacts:
                    </Text>
                    <View style={styles.MarginProp}>
                      {isFieldRequired('contact_id') && (
                        <Text style={styles.StarMandate}> *</Text>
                      )}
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
                                  disabled={Boolean(activeDropdownId)}
                                  onPress={() => {
                                    setEditContactModal(!editContactModal);
                                    handleEditDetails(data);
                                  }}>
                                  {data?.picture ? (
                                    <Image
                                      source={{
                                        uri: getImageUri(data?.picture),
                                      }}
                                      style={WoDetailsStyles.contactUserPic(
                                        iconSize,
                                      )}
                                    />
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
                                  {data?.telephone && (
                                    <Text
                                      style={CreateWoUiStyles.headingPhoneText(
                                        fontSize,
                                      )}>
                                      {data?.telephone}
                                    </Text>
                                  )}
                                  {data?.email && (
                                    <Text
                                      numberOfLines={1}
                                      style={CreateWoUiStyles.headingEmailText(
                                        fontSize,
                                      )}>
                                      {data?.email}
                                    </Text>
                                  )}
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
            </>
          )}

          <TouchableOpacity
            disabled={Boolean(activeDropdownId)}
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
          {/* {addfieldsViewExpand === true && (
            <FlatList
              data={custAdditionalFields?.sort(
                (a, b) => a.field_id - b.field_id,
              )}
              keyExtractor={item => item?.field_id}
              renderItem={renderItemFun}
              keyboardShouldPersistTaps={'handled'}
            />
          )} */}
          {addfieldsViewExpand === true &&
            custAdditionalFields
              ?.sort((a, b) => a.field_id - b.field_id)
              .map((item, index) => renderItemFun({item: item, index: index}))}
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

      <DateTimePickerModal
        isVisible={addfieldsDatePickerStatus}
        mode={Strings.DATEE}
        onConfirm={handleAddDateConfirm}
        onCancel={() => handleAddFieldDateModal()}
        date={getSelectedFieldDate()}
        onReset={() => {
          const formattedDate = '';
          const updatedFields = custAdditionalFields?.map((field, i) => {
            return i === selectedAddFieldDate?.index
              ? {...field, value: formattedDate}
              : field;
          });

          setcustAdditionalFields(updatedFields);
          handleAddFieldDateModal();
        }} // Your reset function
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
    width: '96%',
    // padding: 5,

    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
  },
  contactsView: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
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
    paddingHorizontal: 5,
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
    width: '62%',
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
  custAddInputStyle: (emptyRequiredFields, field, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.black,
    width: '62%',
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
    width: '96%',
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
