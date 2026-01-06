import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Image,
  InteractionManager,
  Platform,
  useWindowDimensions,
  KeyboardAvoidingView,
  Alert,
  Pressable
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
  createworkorderUI_keys,
  getCountryCodeFromName,
  ORIGINALCUSTOMERMASTERFIELDS,
  ORIGINALWOMASTERFIELDS,
  PREFERENCES,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import CreateWoUiStyles from '../../workorder/workorder/createWo/CreateWoUiStyles';
import {WoDetailsStyles} from '../info/CustInfoStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import db from '../../../sqlDatabase/SqliteMainDb';
import WorkflowSaveLoader from '../../workflow/WorkFlowModals/WorkflowSaveLoader';
import {customerEditFunAsync, updateCustomerPrimaryContact} from '../../../services/CustomerService';
import {getContactList} from '../../../services/CreateWoService';
import CreateContactModal from '../../workorder/workorder/createWo/CreateContactModal';
import BrowseDropdownTemp from '../../../utils/BrowseDropdownTemp';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {getImageUri} from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import {getSponsorCountry, getUserFromStorageAsync} from '../../../services/LocalStorage';
import Strings from '../../../utils/Strings';

import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {getDynamicPreferences} from '../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

import ArrowIcon from '../../../assets/Images/arrow.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import ListIcon from '../../../assets/Images/list.svg';
import PersonsIcon from '../../../assets/Images/Persons.svg';
import UserCircleIcon from '../../../assets/Images/UserCircle.svg';
import AddFieldsIcon from '../../../assets/Images/addFields.svg';
import { disableBackButton, enableBackButton } from '../../../utils/BackButtonHandler';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { CustomerTestIds } from '../../../utils/AutomationTestId';
import AddIcon from '../../../assets/Images/plus.svg'
import { SubNavigation } from '../../../navigation/SubNavigation';
import { updateCustomerContactId } from '../../../sqlDatabase/LocalDbComponents/DbContactSave';
import { MathTruncHandler } from '../../../components/MathTruncHandler';

import ContactDeleteModal from '../../workorderdetails/modals/ContactDeleteModal';
import ContactCard from '../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import CreateWoSaveDiscardModal from '../../workorder/workorder/modals/CreateWoSaveDiscardModal';
import CustomSearchDropdown from '../../../components/CustomSearchDropdown';
import { loadAllDropdownData } from '../../equipment/components/EquipDropDownAPI';
import WorkOrderErrorModal from '../../workorder/workorder/modals/WorkOrderErrorModal';

const CustomerEditScreen = ({route, navigation}) => {
  const {custNo} = route?.params;
  const {fontSize, iconSize} = useFontSize();
  const [InfoViewExpanded, setInfoViewExpanded] = React.useState(true);
  const [ContactsViewExpanded, setContactsViewExpanded] = React.useState(true);
  const [addfieldsViewExpand, setAddFieldsViewExpand] = React.useState(true);
  const [customerData, setCustomerData] = React.useState({});
  const [editCustName, setEditCustName] = React.useState('');
  const [spinnerSave, setSpinnerSave] = React.useState(false);
  const [showHideFields, setShowHideFields] = React.useState([]);
  const [validationErrors, setValidationErrors] = React.useState({
    name: false,
    telephone: false,
    email: false,
    address: false,
    country:false,
    state:false,
    city:false,
    zip_code:false
  });
   

  const [selectedAddFieldDate, setSelectedAddFieldDate] = React.useState({});
  const ContextData = WorkOrderUseContext();
  const [custAdditionalFields, setcustAdditionalFields] = React.useState([]);
  const [editContactModal, setEditContactModal] = useState(false);
  const [editData, setEditData] = useState();
  const [custPrimaryContact, setCustPrimaryContact] = useState({});
  const [bgColorHandle, setBgColorHandle] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const DimensionsHeight = useWindowDimensions().height;
  const [openAboveMap, setOpenAboveMap] = useState(false);
  const [dropdownZIndex, setDropdownZIndex] = useState(false);
  const [heightHandlerValues, setHeightHandlerValues] = useState({});
  const [createCnctenable, setCreateCnctenable] = useState(false);
  const [communicationEnable, setCommunicationenable] = useState(false);
  const [contactDeleteModal, setContactDeleteModal] = useState(false);
  const [dataChanged, setdataChanged] = useState(false);
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const [countryArry, setCountryArry] =  useState([]);
  const [CountryTypeObj, setCountryTypeObj] = useState({});
    const [dropdownScrollDisable, setDropdownScrollDisable] = useState(false);
  const [errorModal, setErrorModal] = useState(false);
    const [modalErrors, setModalErrors] = useState([]);
    const [dynamicFieldErrors, setDynamicFieldErrors] = React.useState({});
  const scrollRef = useRef(null);
  const dropdownRefs = {
    additionalField: useRef(new Map()),
      country:useRef(null),
      state:useRef(null),
      city:useRef(null),
      zipCode:useRef(null),
  };
  let orientation = HandleModeChange();
    const {saveFlagForTabRender} = useTabData();

  const iconSizeValue = increaseIconSize(22, iconSize);
  const {handleAddFieldDateModal, addfieldsDatePickerStatus} = ContextData;


    const getCountryName = (field_setup, resType) => {
    const typeObj = resType?.find(
      item => item?.country_name === field_setup,
    );
    typeObj === undefined
      ? setCountryTypeObj({})
      : setCountryTypeObj(typeObj);
    return typeObj?.country_name;
  };

   const resolveCountry = (field_setup) => {
      return getCountryName(field_setup, countryArry);
    };


const onChangeTextHandler = (text, item) => {

  let formattedText = text.replace(/^\s+/, "");
  
  formattedText = formattedText.replace(/\s{2,}$/, ' ');

  setcustAdditionalFields(prevValues => {
    const updatedFields = prevValues.map(field => {
      if (field.field_id === item?.field_id) {
        return {
          ...field,
          value: formattedText,
        };
      }
      return field;
    });

    setValidationErrors(prevValidationErrors => ({
      ...prevValidationErrors,
      [item.name]: false,
    }));
    setdataChanged(true);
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
    handleAddFieldDateModal();
    setcustAdditionalFields(updatedFields);
    setdataChanged(true);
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

  const formatViewDate = dateStr => {
    if (!dateStr) return 'Select Date';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${month}/${day}/${year}`;
    }
    return dateStr;
  };

  const renderItemFun = ({item, index}) => {
    return (
      <View
        style={[
          styles.addItemViewStyle,
          Platform.OS === 'ios' && {
            zIndex: item?.name === activeDropdownId ? 999 : 0,
          },
        ]}
        pointerEvents={handleDisabledAdditionalField(item) ? 'none' : 'auto'}
        >
          <Text style={styles.addItemTextStyle(fontSize)}>
            {item?.name}
            {':'}
            {item?.additional === true && item?.required === true && (
              <Text style={EquipmentUiStyles.requiredStyles(fontSize)}> *</Text>
            )}
          </Text>
        {item?.additional === true &&
        item?.control_type === 'Date' ? (
          <Pressable
            onPress={() => showDatePicker(index, item.field_id, item)}>
            <View
              style={[{
                flexDirection: 'row',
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
              },
              styles.fieldDisable(handleDisabledAdditionalField(item))
              ]}>
              <Icon name="calendar" size={18} color="gray" />
              <Text
                style={{
                  marginRight: 8,
                  color: Colors.black,
                }}>
                {' '}
                {item?.value ? formatViewDate(item?.value) : 'Select Date'}
              </Text>
            </View>
          </Pressable>
        ) : item?.additional === true &&
          item?.control_type === 'Browse' ? (
          <View
            style={{
              width: "62%",
             }}>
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
                setDropdownZIndex(Boolean(bool));
                handleBgColorForDropDown(bool);
                handleAdditDropdownOpen(
                  bool,
                  dropdownRefs.additionalField.current.get(item?.field_id),
                );
              }}
              heightHandlerValues={heightHandlerValues}
              isDisabled={handleDisabledAdditionalField(item)}
              setdataChanged={setdataChanged}
            />
          </View>
        ) : (
          <>
            {item?.additional &&
              item?.control_type !== 'Date' &&
              Number(item?.browse) <= 0 && (
                <TextInput
                  style={[
                    styles.custAddInputStyle(
                      validationErrors[item.name],
                      item,
                      fontSize,
                    ),
                    // {paddingTop: 8},
                    styles.fieldDisable(handleDisabledAdditionalField(item))
                  ]}
                  multiline={true}
                  placeholder={
                    item?.control_type === 'Character'
                      ? 'Enter Text'
                      : 'Enter Numeric Value'
                  }
                  keyboardType={
                    item?.control_type === 'Character'
                      ? 'default'
                      : 'number-pad'
                  }
                  editable={!Boolean(activeDropdownId)}
                  placeholderTextColor={Colors.black}
                  value={item?.value}
                  onChangeText={text => onChangeTextHandler(text, item)}
                  returnKeyType='done'
                />
              )}
          </>
        )}
      </View>
    );
  };

  const getCustomerDetailsById = React.useCallback(async () => {
    const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
    const query =
      'SELECT * FROM customer WHERE customer_id = ? AND sponsor_id=?';
    const custNumber = custNo;

    db.transaction(tx => {
      tx.executeSql(
        query,
        [custNumber, loggedInSponsor],
        (_tx, results) => {
          const len = results.rows.length;
          if (len > 0) {
            const rows = [];
            for (let i = 0; i < len; i++) {
              rows.push(results.rows.item(i));
            }

            setCustomerData(rows[0]);
            setEditCustName(rows[0]?.name);
          } else {
            setCustomerData([]);
          }
        },
        error => {},
      );
    });
  }, [custNo]);

  const onSaveEditFun = async () => {
    let isValid = true;
        disableBackButton()

    const newValidationErrors = {...validationErrors};

    if (
      !customerData.name &&
      handleMatchedMasterFieldValidation(
        ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME,
      )
    ) {
      newValidationErrors.name = true;
      isValid = false;
    }
    if (
      !customerData.telephone &&
      handleMatchedMasterFieldValidation(
        ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE,
      )
    ) {
      newValidationErrors.telephone = true;
      isValid = false;
    }
    if (
      !customerData.email &&
      handleMatchedMasterFieldValidation(
        ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL,
      )
    ) {
      newValidationErrors.email = true;
      isValid = false;
    }
    if (
      !customerData.address &&
      handleMatchedMasterFieldValidation(
        ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS,
      )
    ) {
      newValidationErrors.address = true;
      isValid = false;
    }
    if (
      !customerData.city &&
      handleMatchedMasterFieldValidation(
        ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY,
      )
    ) {
      newValidationErrors.city = true;
      isValid = false;
    }
    if (
      !customerData.state &&
      handleMatchedMasterFieldValidation(
        ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE,
      )
    ) {
      newValidationErrors.state = true;
      isValid = false;
    }
    if (
      !customerData.country &&
      handleMatchedMasterFieldValidation(
        ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCOUNTRY,
      )
    ) {
      newValidationErrors.country = true;
      isValid = false;
    }
       if (
      !customerData.zip_code &&
      handleMatchedMasterFieldValidation(
        ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE,
      )
    ) {
      newValidationErrors.zip_code = true;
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
  try {
    setSpinnerSave(true);
    const custRes = await customerEditFunAsync(
      customerData,
      custAdditionalFields,
    );
    const inputObj = {
      customer_id: customerData.customer_id,
      contact_id: customerData.contact_id,
    }
    await updateCustomerPrimaryContact(inputObj);
    await updateCustomerContactId(
      MathTruncHandler(customerData.customer_id),
      MathTruncHandler(customerData.contact_id),
    );

    if (custRes.success) {
      navigation.goBack();
      enableBackButton();
      saveFlagForTabRender(true);
    } else {
      return;
    }
  } catch (error) {
    console.error(error);
    Alert.alert('Error', 'An unexpected error occurred.');
  } finally {
    // ✅ always stop spinner, whether success or error
    setSpinnerSave(false);
  }
 } else {
   const errorKeys = Object.entries(newValidationErrors)
     .filter(([_, value]) => value === true)
     .map(([key]) => key);
   setModalErrors(errorKeys);
   setErrorModal(true);
 }

  };

  useEffect(() => {
    getCustomerDetailsById();
  }, [getCustomerDetailsById]);

  useEffect(() => {
    const getContactData = async () => {
      try {
        const create_contact = await getUserFromStorageAsync('create_contact');

        setCreateCnctenable(create_contact);
        const communication_enable = await getUserFromStorageAsync(
          'communication_enable',
        );
        setCommunicationenable(communication_enable);
        const res = await getContactList(custNo);
        const updatedContacts = await fetchFormattedPhone(res);
        const primaryContact = updatedContacts?.find(contact => contact?.contact_id == customerData?.contact_id);
        setCustPrimaryContact(primaryContact || {});
        const data = await loadAllDropdownData();
            const allCountries = data?.allCountries || [];
            console.log(allCountries,'allCountries');
    const allStates = data?.allStates || [];
    const allCities = data?.allCities || [];
        setCountryArry(allCountries);
    // setStateArry(allStates);
    // setCityArry(allCities)
      } catch (error) {}
    };
    getContactData();
  }, [custNo,customerData]);

const fetchFormattedPhone = async (contactList) => {
  try {
    const sponsorCountry = await getSponsorCountry();

    const updatedContacts = await Promise.all(
      contactList.map(async (item) => {
        if (!item?.telephone) return item;

        const parsedNumber = parsePhoneNumberFromString(
          item?.telephone,
          getCountryCodeFromName(sponsorCountry?.country) || 'US'
        );
        const formattedPhone =
          parsedNumber && isValidPhoneNumber(parsedNumber.number)
            ? parsedNumber.formatNational()
            : item?.telephone;
        return {
          ...item,
          telephone: formattedPhone,
        };
      })
    );

    return updatedContacts;
  } catch {
    return contactList; // Return the original contact list in case of an error
  }
};

  const setNewContact = item => {
    setCustPrimaryContact(item || {});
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
      viewRef?.measureLayout(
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

      const originalFields = parsed.filter(item => !item?.additional);

      setShowHideFields(originalFields);
      const additionalFields = parsed.filter(item => item?.additional);
      // setcustAdditionalFields(additionalFields);

      if (Object.keys(customerData)) {
        const mappedFields = additionalFields?.map(item => {
          const key = item?.master_field;
          const value = customerData?.[key] ?? '';
          return {...item, value};
        });

        setcustAdditionalFields(mappedFields);
      } else {
        setcustAdditionalFields(additionalFields);
      }
      // }
    } catch (err) {
      console.error('Error while fetching preferences:', err);
    }
  };

  useEffect(() => {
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
      item => item?.master_field === fieldName && (item?.edit || item?.view),
    );

  const handleDisabledField = fieldName => {
   return showHideFields?.some(
      item => item?.master_field === fieldName && (!item?.edit && item?.view)
    );
  }
  const isCustomerNameFieldVisible = isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME,
  );
  const isPhoneNumFieldVisible = isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE,
  );
  const isEmailFieldVisible = isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL,
  );
  const isAddressFieldVisible = isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS,
  );
  const isContactFieldVisible = isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCONTACT,
  );
    const isCustCountryFieldVisible = isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCOUNTRY,
  );
    const isCustStateFieldVisible = isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE,
  );
  const isCustCityFieldVisible = isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY,
  );
    const isCustZipCodeFieldVisible = isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE,
  );


   


  const isFieldRequired = fieldName => {
    return (
      showHideFields?.find(item => item?.master_field === fieldName)
        ?.required || false
    );
  };

  const filteredAdditionalFields = custAdditionalFields?.filter((field)=>(
    field?.additional === true && (field?.edit === true || field?.view === true)
  ));

  const handleDisabledAdditionalField = item => {
    return (!item?.edit && item?.view);
  }



  const handleInputChange = (text,field) => {
  // const formattedText = text.startsWith(' ') ? text.trimStart() : text;

  let formattedText = text.replace(/^\s+/, '');
  
  formattedText = formattedText.replace(/\s{2,}$/, ' ');


  validationErrors[field] = false;
  setCustomerData(prev => ({
    ...prev,
    [field]: formattedText,
  }));
  setdataChanged(true);
};

  const handleCustomerContacts = () => {
    SubNavigation({
      to: 'CustomerContacts',
      navigation: navigation,
      customerIdforContact: custNo,
      params: {
        handleCustPrimaryContact,
        customerIdforContact: custNo,
      },
    });
  };

  const handleCustPrimaryContact = (item) => {
    setCustPrimaryContact(item || {});
    setCustomerData({...customerData, contact_id: item?.contact_id});
    setdataChanged(true);
  }

  const deletePrimaryContact = () => {
    setCustPrimaryContact({});
    setCustomerData({ ...customerData, contact_id: null });
    closeContactDeleteModal();
    setdataChanged(true);
  }

  const openContactDeleteModal = () => {
    setContactDeleteModal(true);
  }

  const closeContactDeleteModal = () => {
    setContactDeleteModal(false);
  }

  const contactSectionToggle = () => {
   setContactsViewExpanded(!ContactsViewExpanded);
  };

  const handleContactEdit = () => {
    setEditContactModal(!editContactModal);
    handleEditDetails(custPrimaryContact);
  }

  const handleBackNavigation = () => {
    if (dataChanged) {
      setDiscardModalVisible(true);
    } else if (!spinnerSave) {
      navigation.goBack();
    }
  };

  const handleDiscardButton = () => {
    closeDiscardModal();
    navigation.goBack();
  };

  const closeDiscardModal = () => {
    setDiscardModalVisible(false);
  };




  const handleDropdownOpen = (label, ref) => {
    if (!label || !ref?.current) {
      scrollToOriginal();
      setOpenAboveMap(prev => ({ ...prev, [label]: false }));
      return;
    }

    ref.current.measureInWindow?.((x, y, width, height) => {
      // const screenHeight = Dimensions.get('window').height;
      const spaceBelow = DimensionsHeight - (y + height); // space below input
      const shouldOpenAbove = spaceBelow < 10; // threshold

      setOpenAboveMap(prev => ({ ...prev, [label]: shouldOpenAbove }));

      // Now scroll to input
      shouldOpenAbove ? setDropdownScrollDisable(true) : scrollToTarget(ref);
    });
  };

  const HandleCloseErrorModal = () => {
    setErrorModal(false);
    setModalErrors([]);
    setDynamicFieldErrors({});
  };

  const handleErrorPress = () => {
    setErrorModal(false);
    setModalErrors([]);
    setDynamicFieldErrors({});
  };

  return (
    
    <View
      style={{
        flex: 1,
        backgroundColor: bgColorHandle ? 'rgba(0,0,0,.2)' : '#fff',
      }}>
        <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS ==='ios' ? "padding" :'height'} keyboardVerticalOffset={0}
         scrollEnabled={!dropdownScrollDisable}>
      <View style={CreateWoUiStyles.custEditmainView}>
        <Pressable
          testID={CustomerTestIds.custEditBackButton}
          disabled={Boolean(activeDropdownId) || spinnerSave}
          onPress={handleBackNavigation}
          style={{opacity: spinnerSave ? 0.1 : 1 }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: 30,
            }}>
            <ArrowIcon width={25} height={25} style={{color: 'black'}} />
          </View>
        </Pressable>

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
            <Pressable
              onPress={onSaveEditFun}
              hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}
              disabled={Boolean(activeDropdownId)}>
              <SaveIcon width={25} height={25} style={{color: 'black'}} />
            </Pressable>
          ) : (
            <WorkflowSaveLoader />
          )}
        </View>
      </View>

      <View style={styles.headerBottomLine} />
      <KeyboardAwareScrollView 
      
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{flexGrow: 1}}
        automaticallyAdjustKeyboardInsets={true}
        scrollEnabled={!dropdownZIndex}
        ref={scrollRef}>
        <View style={{flex: 1}}>
          <Pressable
            onPress={() => setInfoViewExpanded(!InfoViewExpanded)}
            disabled={Boolean(activeDropdownId)}>
            <View style={styles.addViewStyle}>
              <ListIcon width={25} height={25} style={{color: 'black'}} />
              <Text style={styles.addTextStyles(fontSize)}>Info</Text>
            </View>
          </Pressable>
          {InfoViewExpanded === true && (
            <View
              style={[
                {width: '100%'},
                Platform.OS === 'ios' && {zIndex: dropdownZIndex ? 0 : 999},
              ]}>
              {isCustomerNameFieldVisible && (
                <View style={{width: '100%'}}>
                  <View >
                    <View>
                      <Text
                        style={EquipmentUiStyles.headingcustText(
                          fontSize,
                          orientation,
                        )}>
                        {handleMatchedMasterField(
                          ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME,
                        )?.name || 'Customer Name'}

                        {isFieldRequired(
                          ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME,
                        ) && (
                          <Text
                            style={EquipmentUiStyles.requiredStyles(fontSize)}>
                            {' '}
                            *
                          </Text>
                        )}
                      </Text>
                    </View>

                    <View
                      style={[ 
                        styles.custnameInputView(validationErrors.name, orientation),
                        styles.fieldDisable(handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME))
                      ]}
                      pointerEvents={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME) ? 'none' : 'auto'}
                      >
                      <View style={EquipmentUiStyles.textinputIcon}>
                        <TextInput
                          style={EquipmentUiStyles.eqptIdViewCustomer(fontSize)}
                          placeholder={'Please enter customer name'}
                          placeholderTextColor={Colors.black}
                          editable={!Boolean(activeDropdownId)}
                          value={customerData?.name}
                            onChangeText={(text) =>
                              handleInputChange(text, 'name')
                            }
                          returnKeyType="done"
                        />
                      </View>
                    </View>
                  </View>
                </View>
              )}

              <View>
                {isPhoneNumFieldVisible && (
                  <View >
                    <View>
                      <Text
                        style={EquipmentUiStyles.headingcustText(
                          fontSize,
                          orientation,
                        )}>
                        {handleMatchedMasterField(
                          ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE,
                        )?.name || 'Phone Number'}

                        {isFieldRequired(
                          ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE,
                        ) && (
                          <Text
                            style={EquipmentUiStyles.requiredStyles(fontSize)}>
                            {' '}
                            *
                          </Text>
                        )}
                      </Text>
                    </View>
                    <Pressable disabled={Boolean(activeDropdownId) || handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE)}>
                      <View
                        style={[styles.custnameInputView(
                          validationErrors.telephone,orientation
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE))
                        ]}
                        pointerEvents={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE) ? 'none' : 'auto'}
                        >
                        <View style={EquipmentUiStyles.textinputIcon}>
                          <TextInput
                            style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                            placeholder={'Please enter phone number'}
                            placeholderTextColor={Colors.black}
                            keyboardType="number-pad"
                            value={customerData?.telephone}
                            editable={!Boolean(activeDropdownId)}
                            onChangeText={(text) =>
                                handleInputChange(text, 'telephone')
                            }
                            returnKeyType='done'
                          />
                        </View>
                      </View>
                    </Pressable>
                  </View>
                )}
              </View>

              {isEmailFieldVisible && (
                <View>
                  <View >
                    <View>
                      <Text
                        style={EquipmentUiStyles.headingcustText(
                          fontSize,
                          orientation,
                        )}>
                        {handleMatchedMasterField(
                          ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL,
                        )?.name || 'Email'}

                        {isFieldRequired(
                          ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL,
                        ) && (
                          <Text
                            style={EquipmentUiStyles.requiredStyles(fontSize)}>
                            {' '}
                            *
                          </Text>
                        )}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.custnameInputView(validationErrors.email,orientation),
                        styles.fieldDisable(handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL))
                      ]}
                      pointerEvents={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL) ? 'none' : 'auto'}
                      >
                      <View style={EquipmentUiStyles.textinputIcon}>
                        <TextInput
                          style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                          placeholder={'Please enter email'}
                          placeholderTextColor={Colors.black}
                          value={customerData?.email}
                          editable={!Boolean(activeDropdownId)}
                          onChangeText={(text) =>
                              handleInputChange(text,'email')
                            }
                        />
                      </View>
                    </View>
                  </View>
                </View>
              )}

              <View>
                {isAddressFieldVisible && (
                  <View >
                    <View>
                      <Text
                        style={EquipmentUiStyles.headingcustText(
                          fontSize,
                          orientation,
                        )}>
                          {handleMatchedMasterField(
                            ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS,
                          )?.
                            address || 'Address'}
                        {isFieldRequired(
                          ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS,
                        ) && (
                          <Text
                            style={EquipmentUiStyles.requiredStyles(fontSize)}>
                            {' '}
                            *
                          </Text>
                        )}
                      </Text>
                    </View>

                    <View
                      style={[styles.custnameInputView(
                        validationErrors.address,orientation
                      ),
                      styles.fieldDisable(handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS))
                      ]}
                      pointerEvents={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS) ? 'none' : 'auto'}
                      >
                      <View style={EquipmentUiStyles.textinputIcon}>
                        <TextInput
                          style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                          placeholder={'Please enter address'}
                          placeholderTextColor={Colors.black}
                          editable={!Boolean(activeDropdownId)}
                          value={addressValueHandler(
                            customerData?.address,
                          )}
                            onChangeText={(text) =>
                              handleInputChange(text,'address')
                            }
                        />
                      </View>
                    </View>
                  </View>
                )}
              </View>
                <View>
                  {isCustCityFieldVisible && (
                    <View >
                      <View>
                        <Text
                          style={EquipmentUiStyles.headingcustText(
                            fontSize,
                            orientation,
                          )}>
                          {handleMatchedMasterField(
                            ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY,
                          )?.city || 'City'}
                          {isFieldRequired(
                            ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY,
                          ) && (
                              <Text
                                style={EquipmentUiStyles.requiredStyles(fontSize)}>
                                {' '}
                                *
                              </Text>
                            )}
                        </Text>
                      </View>

                      <View
                        style={[styles.custnameInputView(
                          validationErrors.city, orientation
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY))
                        ]}
                        pointerEvents={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY) ? 'none' : 'auto'}
                        >
                        <View style={EquipmentUiStyles.textinputIcon}>
                          <TextInput
                            style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                            placeholder={'Please enter city'}
                            placeholderTextColor={Colors.black}
                            editable={!Boolean(activeDropdownId)}
                            value={customerData?.city || ''} // ensure non-null value
                            onChangeText={(text) =>
                              handleInputChange(text,'city')
                            }
                          />
                        </View>
                      </View>
                    </View>
                  )}
                </View>


                <View>
                  {isCustStateFieldVisible && (
                    <View >
                      <View>
                        <Text
                          style={EquipmentUiStyles.headingcustText(
                            fontSize,
                            orientation,
                          )}>
                          {handleMatchedMasterField(
                            ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE,
                          )?.state || 'State'}
                          {isFieldRequired(
                            ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE,
                          ) && (
                              <Text
                                style={EquipmentUiStyles.requiredStyles(fontSize)}>
                                {' '}
                                *
                              </Text>
                            )}
                        </Text>
                      </View>

                      <View
                        style={[styles.custnameInputView(
                          validationErrors.state, orientation
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE))
                        ]}
                        pointerEvents={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE) ? 'none' : 'auto'}
                        >
                        <View style={EquipmentUiStyles.textinputIcon}>
                          <TextInput
                            style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                            placeholder={'Please enter state'}
                            placeholderTextColor={Colors.black}
                            editable={!Boolean(activeDropdownId)}
                            value={customerData?.state || ''} // ensure non-null value
                             onChangeText={(text) =>
                              handleInputChange(text,'state')
                            }
                          />
                        </View>
                      </View>
                    </View>
                  )}
                </View>

                <View>
                  {isCustCountryFieldVisible && (
                    <View >
                      <View>
                        <Text
                          style={EquipmentUiStyles.headingcustText(
                            fontSize,
                            orientation,
                          )}>
                          {handleMatchedMasterField(
                            ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCOUNTRY,
                          )?.country || 'Country'}
                          {isFieldRequired(
                            ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCOUNTRY,
                          ) && (
                              <Text
                                style={EquipmentUiStyles.requiredStyles(fontSize)}>
                                {' '}
                                *
                              </Text>
                            )}
                        </Text>
                      </View>

                      <View
                        style={[styles.custnameInputView(
                          validationErrors.country, orientation
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCOUNTRY))
                        ]}
                        pointerEvents={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCOUNTRY) ? 'none' : 'auto'}
                        >
                        <View style={EquipmentUiStyles.textinputIcon}>
                          <TextInput
                            style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                            placeholder={'Please enter country'}
                            placeholderTextColor={Colors.black}
                            editable={!Boolean(activeDropdownId)}
                            value={customerData?.country || ''} // ensure non-null value
                            onChangeText={(text) =>
                              handleInputChange(text,'country')
                            }

                          />
                        </View>
                      </View>
                    </View>
                  )}
                </View>

                         {isCustCountryFieldVisible && (
                         
                                      <CustomSearchDropdown
                                        isLabelRequired={true}
                                        ref={dropdownRefs.country}
                                        data={countryArry}
                                        dropDownLabel={handleDisabledField(
                                          'country_name',
                                          createworkorderUI_keys.Country,
                                        )}
                                        // dropDownDescription={'country_name'}
                                        dropdownIdLabel={'country_name'}
                                        dropdownNameLabel={
                                          'country_name'
                                        }
                                        isHighlight={validationErrors.type_Err}
                                        isRequired={isFieldRequired(
                                          ORIGINALWOMASTERFIELDS.CUSTOMERCOUNTRY,
                                        )}
                                        value={
                                          CountryTypeObj?.[
                                          'country_name'
                                          ]
                                        }
                                        placeholder={
                                          createworkorderUI_keys.Country
                                        }
                                        activeDropdownId={activeDropdownId}
                                        setActiveDropdownId={setActiveDropdownId}
                                        openAbove={
                                          openAboveMap[
                                          createworkorderUI_keys.Country
                                          ]
                                        } // Pass it in
                                        onDropDownActive={label => {
                                          handleBgColorForDropDown(label);
                                          if (!label) {
                                            setDropdownScrollDisable(Boolean(label));
                                          }
                                          handleDropdownOpen(
                                            label,
                                            dropdownRefs.country,
                                          );
                                        }}
                                        onItemSelect={handleCountrySelect}
                                        pointerEvents={Boolean(activeDropdownId)}
                                        dropdownMargin={8}
                                        isDisabled={handleDisabledField('country_name')}
                                      />
                             
                                  )}
                



                   <View>
                  {isCustZipCodeFieldVisible && (
                    <View >
                      <View>
                        <Text
                          style={EquipmentUiStyles.headingcustText(
                            fontSize,
                            orientation,
                          )}>
                          {handleMatchedMasterField(
                            ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE,
                          )?.zip_code || 'Zip'}
                          {isFieldRequired(
                            ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE,
                          ) && (
                              <Text
                                style={EquipmentUiStyles.requiredStyles(fontSize)}>
                                {' '}
                                *
                              </Text>
                            )}
                        </Text>
                      </View>

                      <View
                        style={[styles.custnameInputView(
                          validationErrors.zip_code, orientation
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE))
                        ]}
                        pointerEvents={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE) ? 'none' : 'auto'}
                        >
                        <View style={EquipmentUiStyles.textinputIcon}>
                          <TextInput
                            style={[EquipmentUiStyles.eqptIdView(fontSize)]}
                            placeholder={'Please enter zip'}
                            placeholderTextColor={Colors.black}
                            editable={!Boolean(activeDropdownId)}
                            value={customerData?.zip_code || ''} // ensure non-null value
                              onChangeText={(text) =>
                              handleInputChange(text,'zip_code')
                            }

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
                <View style={styles.contactView}>
                  <Pressable
                    disabled={Boolean(activeDropdownId)}
                    onPress={contactSectionToggle}
                  >
                    <View style={CreateWoUiStyles.contactSymb}>
                      <PersonsIcon width={25} height={25} style={{ color: 'black' }} />

                      <Text style={styles.addTextStyles(fontSize)}>Contacts:</Text>

                      <View style={styles.MarginProp}>
                        {isFieldRequired(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCONTACT) && (
                          <Text style={styles.StarMandate}>*</Text>
                        )}
                      </View>
                    </View>
                  </Pressable>
                  {createCnctenable && (
                    <Pressable
                      onPress={handleCustomerContacts}
                    >
                      <View style={styles.singleIcon}>
                        <AddIcon width={iconSizeValue} height={iconSizeValue} />
                      </View>
                    </Pressable>
                  )}

                </View>


                {ContactsViewExpanded &&
                  (custPrimaryContact && Object.keys(custPrimaryContact).length > 0 ? (
                  <View style={{paddingHorizontal: 5}}>
                  <ContactCard
                    item={custPrimaryContact}
                    size={{
                      avatar: 30,
                      icon: 22,
                    }}
                    communicationEnable={communicationEnable}
                    onPressEdit={handleContactEdit}
                    onLongPressDelete={openContactDeleteModal}
                    navigation={navigation}
                    disabled={false}
                  />
                  </View>
                  ) : (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: 'black' }}>
                        No primary contact available
                      </Text>
                    </View>
                  ))
                  }
                
            </>
          )}

          {filteredAdditionalFields?.length > 0 && (<Pressable
            disabled={Boolean(activeDropdownId)}
            onPress={() => setAddFieldsViewExpand(!addfieldsViewExpand)}>
            <View style={styles.addViewStyle}>
              <AddFieldsIcon width={25} height={25} style={{color: 'black'}} />

              <Text style={styles.addTextStyles(fontSize)}>
                Additional Fields:
              </Text>
              <View style={styles.MarginProp}>
                <Text style={styles.StarMandate}> *</Text>
              </View>
            </View>
          </Pressable>)}

          {addfieldsViewExpand === true &&
            filteredAdditionalFields
              ?.sort((a, b) => a.field_id - b.field_id)
              .map((item, index) => renderItemFun({item: item, index: index}))}
          <View style={EquipmentInfoStyles.buttonSubView} />
        </View>
      {/* </ScrollView> */}
      </KeyboardAwareScrollView>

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
        modalPropsIOS={styles.modalPropsIosStyle}
         backdropStyleIOS={styles.iosBackdropstyle}
                                         pickerStyleIOS={styles.pickerIosStyle}
                   pickerContainerStyleIOS={styles.pickerContainerIosStyle(orientation)}
                  pickerComponentStyleIOS={styles.pickerComponentIosStyle(orientation)}
        onConfirm={handleAddDateConfirm}
        onCancel={() => handleAddFieldDateModal()}
        date={getSelectedFieldDate()}
        display="inline"
        // onReset={() => {
        //   const formattedDate = '';
        //   const updatedFields = custAdditionalFields?.map((field, i) => {
        //     return i === selectedAddFieldDate?.index
        //       ? {...field, value: formattedDate}
        //       : field;
        //   });

        //   setcustAdditionalFields(updatedFields);
        //   handleAddFieldDateModal();
        // }} // Your reset function
        clearTextIOS="Reset" // Optionally customize the button text
      />
      {contactDeleteModal && (<ContactDeleteModal
        isDeleteModal={contactDeleteModal}
        closeModal={closeContactDeleteModal}
        handleDeleteItem={deletePrimaryContact}
        deleteText={'Are you sure you want to remove the contact?'}
        deleteButtonText={Strings.REMOVE}
        deleteProgressButtonText={Strings.REMOVE1}
      />)}
      {discardModalVisible && (
        <CreateWoSaveDiscardModal
          isVisible={discardModalVisible}
          onClose={closeDiscardModal}
          route={route}
          navigation={navigation}
          handleDiscardButton={handleDiscardButton}
        />
      )}
      {errorModal && (
          <WorkOrderErrorModal
            errorModal={errorModal}
            HandleCloseErrorModal={HandleCloseErrorModal}
            modalErrors={modalErrors}
            onErrorPress={handleErrorPress}
          />
        )}
    </KeyboardAvoidingView>
    </View>
  );
};

export default CustomerEditScreen;

const styles = StyleSheet.create({
  modalPropsIosStyle: {supportedOrientations: ['portrait',
     'landscape'] ,  },
  pickerComponentIosStyle:(orientation)=> ({height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',  }),
  pickerContainerIosStyle: (orientation)=> ({flexDirection:
                      orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
                         justifyContent: 'center',marginTop:Platform.OS === 'ios' && orientation === Varaitions.LANDSCAPE  &&'10%'}),
  pickerIosStyle: {alignSelf: 'center',
                         alignItems: 'center',
                         justifyContent: 'center',  },
  iosBackdropstyle: {width:'auto',  },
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

  custnameInputView: (highlightedFields, orientation) => ({
    marginTop: 4,
    paddingHorizontal: FontsValues.SMALLSEMI,
    paddingLeft: 5,
    height: 37,
    width: orientation === Varaitions.LANDSCAPE ? '98%' : '96%',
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
    // marginBottom: 2,
  }),
  fieldDisable: (value) => ({
    backgroundColor: value ? Colors.gray5 : '',
  }),
  contactView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 4,
    width: '98%',
    marginLeft: 2,
    paddingHorizontal: 5,
  },
});
