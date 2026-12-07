import React, {useCallback, useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  InteractionManager,
  Platform,
  useWindowDimensions,
  KeyboardAvoidingView,
  Alert,
  Pressable,
  Keyboard
} from 'react-native';
import {theme} from '../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import EquipmentInfoStyles from '../../equipment/info/EquipmentInfoStyles';
import EquipmentUiStyles from '../../equipment/EquipmentUiStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import {
  getCountryCodeFromName,
  ORIGINALCUSTOMERMASTERFIELDS,
  PREFERENCES,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import CreateWoUiStyles from '../../workorder/workorder/createWo/CreateWoUiStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import db from '../../../sqlDatabase/SqliteMainDb';
import WorkflowSaveLoader from '../../workflow/WorkFlowModals/WorkflowSaveLoader';
import {customerEditFunAsync, updateCustomerPrimaryContact} from '../../../services/CustomerService';
import {getContactList} from '../../../services/CreateWoService';
import CreateContactModal from '../../workorder/workorder/createWo/CreateContactModal';
import BrowseDropdownTemp from '../../../utils/BrowseDropdownTemp';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {isAtleastOneRequiredAdditionalField} from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import {getSponsorCountry} from '../../../services/LocalStorage';
import Strings from '../../../utils/Strings';

import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {getDynamicPreferences} from '../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

import ArrowIcon from '../../../assets/Images/arrow.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import ListIcon from '../../../assets/Images/list.svg';
import PersonsIcon from '../../../assets/Images/Persons.svg';
import AddFieldsIcon from '../../../assets/Images/addFields.svg';
import { disableBackButton, enableBackButton } from '../../../utils/BackButtonHandler';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import parsePhoneNumberFromString from 'libphonenumber-js';
import { toNationalDisplay } from '../../../utils/phoneFormat';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { customer_test_ids } from '../../../utils/AutomationTestId';
import AddIcon from '../../../assets/Images/plus.svg'
import { SubNavigation } from '../../../navigation/SubNavigation';
import { updateCustomerContactId } from '../../../sqlDatabase/LocalDbComponents/DbContactSave';
import { MathTruncHandler } from '../../../components/MathTruncHandler';

import ContactDeleteModal from '../../workorderdetails/modals/ContactDeleteModal';
import ContactCard from '../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import CreateWoSaveDiscardModal from '../../workorder/workorder/modals/CreateWoSaveDiscardModal';
import { openMapsWithPriority } from '../../../components/molecules/MapUtil';
import MapModal from '../../../components/molecules/MapModal';
import CustomSearchDropdown from '../../../components/CustomSearchDropdown';
import { getCitiesByStateId, getStatesByCountry, loadAllDropdownData } from '../../equipment/components/EquipDropDownAPI';
import WorkOrderErrorModal from '../../workorder/workorder/modals/WorkOrderErrorModal';
import { localdbAllCities, localdbAllStates } from '../../../sqlDatabase/LocalDbComponents/DbAllCountriesStatesCities';
import { UseAppContext } from '../../AppContextLogin/LoginAppContext';
import CustomTextInputField from '../../../components/CustomTextInputField';
import { useAuthStore, useLoginDetailsStore } from '../../../store/globalStore';
import { getRolePermission } from '../../../utils/rolePermissions';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../../components/organisms/walkthrough/walkthroughRegistry';
import { CUSTOMER_EDIT_TOUR_ID, CUSTOMER_EDIT_WALKTHROUGH_STEPS } from './CustomerEditWalkthrough';

const CustomerEditScreen = ({route, navigation}) => {
  const canViewNameField = getRolePermission('customers.details.fields.name.view');
  const canEditNameField = getRolePermission('customers.details.fields.name.edit');
  const canViewTelephoneField = getRolePermission('customers.details.fields.telephone.view');
  const canEditTelephoneField = getRolePermission('customers.details.fields.telephone.edit');
  const canViewEmailField = getRolePermission('customers.details.fields.email.view');
  const canEditEmailField = getRolePermission('customers.details.fields.email.edit');
  const canViewAddressField = getRolePermission('customers.details.fields.address.view');
  const canEditAddressField = getRolePermission('customers.details.fields.address.edit');
  const {custNo} = route?.params;
  const {fontSize} = useFontSize();
  const customerPreferences = useAuthStore.getState().preferences.customer;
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
  const [contactDeleteModal, setContactDeleteModal] = useState(false);
  const [dataChanged, setdataChanged] = useState(false);
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [mapLocation, setMapLocation] = useState(null);

  // ✅ Dropdown Data
  const [countryArry, setCountryArry] = useState([]);
  const [CountryTypeObj, setCountryTypeObj] = useState({});
  const [stateArry, setStateArry] = useState([]);
  const [StateTypeObj, setStateTypeObj] = useState({});
  const [cityArry, setCityArry] = useState([]);
  const [CityTypeObj, setCityTypeObj] = useState({});

     const [dropdownScrollDisable, setDropdownScrollDisable] = useState(false);
  const [errorModal, setErrorModal] = useState(false);
    const [modalErrors, setModalErrors] = useState([]);
    const [dynamicFieldErrors, setDynamicFieldErrors] = useState({});

  const scrollRef = useRef(null);
  // Page tour: header buttons and form sections, plus the scroll view so the
  // tour can bring a section into view.
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(CUSTOMER_EDIT_TOUR_ID, scrollRef, tourScrollYRef);
  const backTourRef = useWalkthroughTarget(CUSTOMER_EDIT_TOUR_ID, 'back');
  const saveTourRef = useWalkthroughTarget(CUSTOMER_EDIT_TOUR_ID, 'save');
  const infoTourRef = useWalkthroughTarget(CUSTOMER_EDIT_TOUR_ID, 'info');
  const addressTourRef = useWalkthroughTarget(CUSTOMER_EDIT_TOUR_ID, 'address');
  const contactsTourRef = useWalkthroughTarget(CUSTOMER_EDIT_TOUR_ID, 'contacts');
  const additionalTourRef = useWalkthroughTarget(CUSTOMER_EDIT_TOUR_ID, 'additional');
  const handleTourScroll = useCallback(e => {
    tourScrollYRef.current = e.nativeEvent.contentOffset.y;
  }, []);
  const dropdownRefs = {
    additionalField: useRef(new Map()),
      country:useRef(null),
      state:useRef(null),
      city:useRef(null),
      zipCode:useRef(null),
  };

  // ✅ Store full lists for filtering
  const allStatesRef = useRef([]);
  const allCitiesRef = useRef([]);

  let orientation = HandleModeChange();

  const iconSizeValue = 22;
  const {handleAddFieldDateModal, addfieldsDatePickerStatus} = ContextData;

  // --- ✅ CASCADING HANDLERS WITH IN-MEMORY FILTERING ---
  const handleCountrySelect = async (item) => {
    setCountryTypeObj(item);
    setCustomerData(prev => ({
      ...prev,
      country: item?.country_name,
      state: '',
      city: '',
      zip_code: '',
    }));
    setValidationErrors(prev => ({
      ...prev,
      country: false,
      state: false,
      city: false,
      zip_code: false,
    }));
    setStateTypeObj(null);
    setCityTypeObj(null);
    setdataChanged(true);

    // ✅ Filter states by country_id from full list
    // const filteredStates = allStatesRef.current.filter(s => s.country_id === item?.country_id);

    try {
        let stateList = await getStatesByCountry(item?.country_id);

        if (!stateList || stateList.length === 0) {
          await localdbAllStates(countryId);
    
          stateList = await getStatesByCountry(item?.country_id);
        }
    
        setStateArry(stateList);
    
      } catch (e) {
        console.error('Error loading states', e);
      }
    setStateArry(filteredStates);
    setCityArry([]); // Clear cities
  };

  const handleStateSelect = async (item) => {
    setStateTypeObj(item);
    setCustomerData(prev => ({
      ...prev,
      state: item?.state_name,
      city: '',
      zip_code: '',
    }));
    setValidationErrors(prev => ({
      ...prev,
      state: false,
      city: false,
      zip_code: false,
    }));
    setCityTypeObj(null);
    setdataChanged(true);

    // ✅ Filter cities by state_id from full list
    // const filteredCities = allCitiesRef.current.filter(c => c.state_id === item?.state_id);
    // setCityArry(filteredCities);
  try {
    let cityList = await getCitiesByStateId(item?.state_id);

        if (!cityList || cityList?.length === 0) {
      await localdbAllCities(item?.state_id);

      cityList = await getCitiesByStateId(item?.state_id);
    }

    setCityArry(cityList);
  } catch (err) {
    console.error('Error fetching cities:', err);
  }

  };

  const handleCitySelect = (item) => {
    setCityTypeObj(item);
    setCustomerData(prev => ({
      ...prev,
      city: item?.city_name,
      zip_code: item?.zip_code || '',
    }));
    setValidationErrors(prev => ({
      ...prev,
      city: false,
      zip_code: false,
    }));
    setdataChanged(true);
  };

  // --- Other handlers (unchanged) ---
  const onChangeTextHandler = (text, item) => {
  let formattedText = text.replace(/^\s+/, '');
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

  const updatedFields = custAdditionalFields.map(field =>
    field.field_id === selectedAddFieldDate?.field_id
      ? { ...field, value: formattedDate }
      : field
  );

  const updatedField = updatedFields.find(f => f.field_id === selectedAddFieldDate?.field_id);

  setcustAdditionalFields(updatedFields);

  if (updatedField?.name) {
    setValidationErrors(prev => ({
      ...prev,
      [updatedField.name]: false,
    }));

    setModalErrors(prev =>
      prev.filter(k => k !== updatedField.name)
    );
  }

  handleAddFieldDateModal();
  setdataChanged(true);
};

  const getSelectedFieldDate = () => {
    const rawValue = custAdditionalFields?.find(f => f.field_id === selectedAddFieldDate?.field_id)?.value;
    if (rawValue) {
      const [month, day, year] = rawValue.split('/').map(Number);
      const parsedDate = new Date(year, month - 1, day);

      return isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    }

    return new Date();
  };

  const showDatePicker = (index, field_id, _item) => {
    setSelectedAddFieldDate({index, field_id});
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

const renderItemFun = ({ item, index }) => {
  const isDate =
    item?.additional === true &&
    item?.control_type === 'Date';

  const isBrowseAdditional =
    item?.additional === true &&
    item?.control_type === 'Browse';

  const isDisabled = handleDisabledAdditionalField(item);

  const hasError = validationErrors[item?.name];

  const isDropdownActive =
    item?.name === activeDropdownId;

  const placeholderMap = {
    Numeric: 'Enter Numeric Value',
    integer: 'Enter Numbers',
    Character: 'Enter Text',
    Date: 'Select Date',
  };

  const keyboardMap = {
    Numeric: 'numeric',
    integer: 'phone-pad',
  };

  const placeholder =
    placeholderMap[item?.control_type] || 'Enter Value';

  const keyboardType =
    keyboardMap[item?.control_type] || 'default';

  const multiline =
    item?.control_type !== 'Numeric';

  const renderBrowse = () => (
      <BrowseDropdownTemp
        ref={el => {
          if (el) {
            dropdownRefs.additionalField.current.set(
              item?.field_id,
              el,
            );
          }
        }}
        browseData={item}
        validationError={hasError}
        onChangeTextUpdate={onChangeTextHandler}
        activeDropdownId={activeDropdownId}
        setActiveDropdownId={setActiveDropdownId}
        openAbove={openAboveMap[item?.name]}
        onDropDownActive={bool => {
          setDropdownZIndex(Boolean(bool));
          handleBgColorForDropDown(bool);
          handleAdditDropdownOpen(
            bool,
            dropdownRefs.additionalField.current.get(
              item?.field_id,
            ),
          );
        }}
        heightHandlerValues={heightHandlerValues}
        isDisabled={isDisabled}
        setdataChanged={setdataChanged}
      />
  );

  const renderTextInput = () => (
    <CustomTextInputField
      placeholder={placeholder}
      value={item?.value}
      editable={!Boolean(activeDropdownId)}
      label={item?.name}
      renameLabel={false}
      required={
        item?.additional === true &&
        item?.required === true
      }
      errorBorder={hasError}
      onChangeText={text =>
        onChangeTextHandler(text, item)
      }
      multiline={multiline}
      keyboardType={keyboardType}
      isDisabled={isDisabled}
      maxLength={item?.characterlength ? Number(item.characterlength) : 100}
      testID={customer_test_ids.customer_edit_additional_text_field(item?.field_id)}
    />
  );

  const renderDate = () => (
    <Pressable
      testID={customer_test_ids.customer_edit_additional_date_field(item?.field_id)}
      accessible={true}
      accessibilityLabel={customer_test_ids.customer_edit_additional_date_field(item?.field_id)}
      onPress={() => {
        showDatePicker(index, item.field_id, item);
        Keyboard.dismiss();
      }}
      disabled={Boolean(activeDropdownId)}
    >
      <CustomTextInputField
        testID={customer_test_ids.customer_edit_additional_date_input(item?.field_id)}
        placeholder="Select Date"
        value={
          item?.value
            ? formatViewDate(item?.value)
            : ''
        }
        editable={false}
        label={item?.name}
        renameLabel={false}
        required={
          item?.additional === true &&
          item?.required === true
        }
        errorBorder={hasError}
        rightIconRequire
        LogoComponent={dateIcon}
        isDisabled={isDisabled}
      />
    </Pressable>
  );

  return (
    <View
      style={[
        styles.addItemViewStyle,
        Platform.OS === 'ios' && {
          zIndex: isDropdownActive ? 999 : 0,
        },
      ]}
      pointerEvents={isDisabled ? 'none' : 'auto'}
    >
      {isDate
        ? renderDate()
        : isBrowseAdditional
        ? renderBrowse()
        : item?.additional &&
          Number(item?.browse) <= 0
        ? renderTextInput()
        : null}
    </View>
  );
};

  const getCustomerDetailsById = React.useCallback(async () => {
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const query = 'SELECT * FROM customer WHERE customer_id = ? AND sponsor_id=?';
    db.transaction(tx => {
      tx.executeSql(
        query,
        [custNo, loggedInSponsor],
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
    const newValidationErrors = { ...validationErrors };

    const requiredFields = [
      { key: 'name', master: ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME },
      { key: 'telephone', master: ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE },
      { key: 'email', master: ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL },
      { key: 'address', master: ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS },
      { key: 'city', master: ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY },
      { key: 'state', master: ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE },
      { key: 'country', master: ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCOUNTRY },
      { key: 'zip_code', master: ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE },
    ];

    requiredFields.forEach(({ key, master }) => {
      if (!customerData[key] && handleMatchedMasterFieldValidation(master)) {
        newValidationErrors[key] = true;
        isValid = false;
      }
    });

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
        const create_contact = useLoginDetailsStore.getState()?.create_contact;

        setCreateCnctenable(create_contact);

        const res = await getContactList(custNo);
        const updatedContacts = await fetchFormattedPhone(res);
        const primaryContact = updatedContacts?.find(contact => contact?.contact_id == customerData?.contact_id);
        setCustPrimaryContact(primaryContact || {});
        const data = await loadAllDropdownData();
            const allCountries = data?.allCountries || [];
    const allStates = data?.allStates || [];
    const allCities = data?.allCities || [];
        setCountryArry(allCountries);
        setStateArry([]); // initially empty
        setCityArry([]);  // initially empty

        // ✅ Store full lists for filtering
        allStatesRef.current = allStates;
        allCitiesRef.current = allCities;

        // Resolve dropdown objects if editing
        if (Object.keys(customerData).length > 0) {
          const matchedCountry = allCountries.find(
            c => c.country_name?.toLowerCase() === (customerData.country || '').toLowerCase()
          );
          setCountryTypeObj(matchedCountry || {});

          // ✅ Filter states for this country
          const filteredStates = allStates.filter(s => s.country_id === matchedCountry?.country_id);
          setStateArry(filteredStates);

          const matchedState = filteredStates.find(
            s => s.state_name?.toLowerCase() === (customerData.state || '').toLowerCase()
          );
          setStateTypeObj(matchedState || {});

          // ✅ Filter cities for this state
          const filteredCities = allCities.filter(c => c.state_id === matchedState?.state_id);
          setCityArry(filteredCities);

          const matchedCity = filteredCities.find(
            ct => ct.city_name?.toLowerCase() === (customerData.city || '').toLowerCase()
          );
          setCityTypeObj(matchedCity || {});
        }
      } catch (error) {
        console.error('Error in main effect:', error);
      }
    };
    getContactData();
  }, [custNo,customerData]);

const fetchFormattedPhone = async (contactList) => {
  if (!Array.isArray(contactList)) return contactList;

  try {
    // Resolved once, not per contact.
    const sponsorCountry = await getSponsorCountry();
    const region = getCountryCodeFromName(sponsorCountry?.country);

    return contactList.map(item => {
      const telephone = item?.telephone;
      // A missing/blank number is normal, and parsePhoneNumberFromString
      // throws a TypeError on anything that isn't a string.
      if (typeof telephone !== 'string' || !telephone.trim()) return item;

      const parsedNumber = parsePhoneNumberFromString(telephone, region);
      return parsedNumber?.isValid()
        ? { ...item, telephone: toNationalDisplay(parsedNumber) }
        : item;
    });
  } catch (error) {
    console.error('Error formatting contact phone numbers:', error);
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
      setDropdownScrollDisable(false)
      setOpenAboveMap(prev => ({...prev, [label]: false}));
      return;
    }

    ref?.measureInWindow?.((x, y, width, height) => {
      // const screenHeight = Dimensions.get('window').height;
      const spaceAbove = y;
      const spaceBelow = DimensionsHeight - (y + height); // space below input
      const shouldOpenAbove = spaceAbove > spaceBelow;
      setHeightHandlerValues({spaceAbove, spaceBelow});
      setOpenAboveMap(prev => ({...prev, [label]: false}));
      setDropdownScrollDisable(true)
      // shouldOpenAbove ? null : scrollToTargetForAddlitonalDropdown(ref);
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
      const originalFields = [];
      const additionalFields = [];

      for (const pref of customerPreferences) {
        if (pref?.additional) {
          additionalFields.push(pref);
        } else {
          originalFields.push(pref);
        }
      }

      setShowHideFields(originalFields);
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
  const isCustomerNameFieldVisible = canViewNameField && isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME,
  );
  const isPhoneNumFieldVisible = canViewTelephoneField && isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE,
  );
  const isEmailFieldVisible = canViewEmailField && isFieldVisible(
    ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL,
  );
  const isAddressFieldVisible = canViewAddressField && isFieldVisible(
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

  const getFieldCharLength = (fieldName, defaultLength) => {
    const field = showHideFields?.find(item => item?.master_field === fieldName);
    return field?.characterlength ? Number(field.characterlength) : defaultLength;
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
    setValidationErrors(prev => ({ ...prev, [field]: false }));
  setCustomerData(prev => ({ ...prev, [field]: formattedText }));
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

  const scrollToTarget = ref => {
    if (!ref?.current || !scrollRef?.current) return;
    InteractionManager.runAfterInteractions(() => {
      ref.current.measureLayout(
        scrollRef.current,
        (x, y) => {
          const offset = Platform.OS === 'ios' ? 60 : 50;
          scrollRef.current.scrollTo({ y: y - offset, animated: true });
        },
        err => console.warn('measureLayout error', err),
      );
    });
    setDropdownScrollDisable(true);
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

      setOpenAboveMap(prev => ({ ...prev, [label]: false }));

      // Now scroll to input
      false ? setDropdownScrollDisable(true) : scrollToTarget(ref);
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

  const zIndexHandler = id => (activeDropdownId === id ? 999 : 0);

  const handleMaps = async () => {
    const location = await openMapsWithPriority({
      workOrderData: customerData,
    });
    if (location) {
      setMapLocation(location);
      setMapModalVisible(true);
    }
  };

  const handleMapSave = ({ city, state, zip, address, country }) => {
    setCustomerData(prev => ({
      ...prev,
      city: city || '',
      state: state || '',
      zip_code: zip || '',
      address: address || '',
      country: country || '',
    }));
    const matchedCountry = country
      ? countryArry?.find(c => c.country_name?.toLowerCase() === country.toLowerCase())
      : null;
    setCountryTypeObj(matchedCountry || {});
    setStateTypeObj({});
    setCityTypeObj({});
    setValidationErrors(prev => ({
      ...prev,
      city: false,
      state: false,
      zip_code: false,
      address: false,
      country: false,
    }));
    setdataChanged(true);
    setMapModalVisible(false);
  };

  const locationIcon = () => {
    return (
      <Pressable
        testID={customer_test_ids.customer_edit_location_icon}
        accessible={true}
        accessibilityLabel={customer_test_ids.customer_edit_location_icon}
        onPress={handleMaps}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
        <Icon
          name={'location-outline'}
          size={theme.iconSize.px18}
          color={'black'}
        />
      </Pressable>
    );
  };

  const dateIcon = () => {
    return (
        <Icon
          name={'calendar'}
          size={theme.iconSize.px15}
          color={'gray'}
        />
    )
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: bgColorHandle ? 'rgba(0,0,0,.2)' : '#fff',
      }}>
         <View style={[CreateWoUiStyles.custEditmainView, styles.headerRowGrow]}>
        <Pressable
          ref={backTourRef}
          testID={customer_test_ids.customer_edit_back_button}
          accessible={true}
          accessibilityLabel={customer_test_ids.customer_edit_back_button}
          disabled={Boolean(activeDropdownId) || spinnerSave}
          onPress={handleBackNavigation}
          style={{opacity: spinnerSave ? 0.1 : 1 }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: 30,
            }}>
            <ArrowIcon width={theme.iconSize.px25} height={theme.iconSize.px25} style={{color: 'black'}} />
          </View>
        </Pressable>

        <View style={CreateWoUiStyles.woNumViewcust}>
          <View style={{flexShrink: 1}}>
            <Text
              style={CreateWoUiStyles.woTextcust(fontSize)}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}>
              {editCustName}
            </Text>
          </View>
        </View>

        <View ref={saveTourRef} collapsable={false} style={CreateWoUiStyles.savebtncust}>
          {!spinnerSave ? (
            <Pressable
              testID={customer_test_ids.customer_save_button}
              accessible={true}
              accessibilityLabel={customer_test_ids.customer_save_button}
              onPress={onSaveEditFun}
              hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}
              disabled={Boolean(activeDropdownId)}>
              <SaveIcon width={theme.iconSize.px25} height={theme.iconSize.px25} style={{color: 'black'}} />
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
        scrollEnabled={!dropdownScrollDisable}
        nestedScrollEnabled={!dropdownScrollDisable}
        onScroll={handleTourScroll}
        ref={scrollRef} >
        {/* <KeyboardAwareScrollView style={{flex:1}} behavior={Platform.OS ==='ios' ? "padding" :'height'} keyboardVerticalOffset={0}
        //  scrollEnabled={!dropdownScrollDisable}
         > */}
     
     
        <View style={{flex: 1,paddingHorizontal:8}}>
          <Pressable
            testID={customer_test_ids.customer_edit_info_toggle}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_edit_info_toggle}
            onPress={() => setInfoViewExpanded(!InfoViewExpanded)}
            disabled={Boolean(activeDropdownId)}>
            <View style={styles.addViewStyle}>
              <ListIcon width={theme.iconSize.px25} height={theme.iconSize.px25} style={{color: 'black'}} />
              <Text style={styles.addTextStyles(fontSize)}>Info</Text>
            </View>
          </Pressable>
          {InfoViewExpanded === true && (
            <View
              ref={infoTourRef}
              collapsable={false}
              style={[
                {width: '100%'},
                Platform.OS === 'ios' && {zIndex: dropdownZIndex ? 0 : 999},
              ]}>
              {isCustomerNameFieldVisible && (                
                        <CustomTextInputField  
                          testID={customer_test_ids.customer_edit_name_input}
                          placeholder={'Please enter customer name'}
                          placeholderTextColor={Colors.black}
                          editable={customerData?.name !== 'COD' && !activeDropdownId}
                          value={customerData?.name}
                          onChangeText={customerData?.name === 'COD' ? 'COD' : (text) => handleInputChange(text, 'name')}
                          returnKeyType="done"
                          label='Customer Name'
                            required={isFieldRequired(
                  ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME,
                )}
                errorBorder={validationErrors.name}
                preferancesVisibilty={isCustomerNameFieldVisible}
                isDisabled={customerData?.name === 'COD' || !canEditNameField || handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME)}
                maxLength={getFieldCharLength(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERNAME, 100)}/>
              )}

              <View>
                {isPhoneNumFieldVisible && (
                  
                   <CustomTextInputField 
                          testID={customer_test_ids.customer_edit_phone_input}
                          placeholder={'Please enter phone number'}
                            placeholderTextColor={Colors.black}
                            keyboardType="phone-pad"
                            value={customerData?.telephone}
                            editable={!Boolean(activeDropdownId)}
                            onChangeText={(text) =>
                                handleInputChange(text, 'telephone')
                            }
                            returnKeyType='done'
                          renameLabel={false}
                          label={handleMatchedMasterField(
                          ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE,
                        )?.name || 'Phone Number'}
                         required={isFieldRequired(
                  ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE,
                )}
                errorBorder={validationErrors.telephone}
                preferancesVisibilty={isPhoneNumFieldVisible}
                isDisabled={!canEditTelephoneField || handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE)}
                maxLength={getFieldCharLength(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERTELEPHONE, 14)}/>
                )}
              </View>

                {/* Email */}
                {isEmailFieldVisible && (
                  <CustomTextInputField  
                          testID={customer_test_ids.customer_edit_email_input}
                          placeholder={'Please enter email'}
                            placeholderTextColor={Colors.black}
                            // keyboardType="phone-pad"
                            value={customerData?.email}
                            editable={!Boolean(activeDropdownId)}
                            onChangeText={text => handleInputChange(text, 'email')}
                            // returnKeyType='done'
                          renameLabel={false}
                          label={handleMatchedMasterField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL)?.name ||
                       'Email'}  leftIconRequire={true}
                          LogoComponent={PersonsIcon}
                          required={isFieldRequired(
                  ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL,
                )}
                errorBorder={validationErrors.email}
                preferancesVisibilty={isEmailFieldVisible}
                isDisabled={!canEditEmailField || handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL)}
                maxLength={getFieldCharLength(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMEREMAIL, 100)}/>
                )}

                {/* Address */}
                {isAddressFieldVisible && (
                  <Pressable
                    // Only a tour step when tapping it opens the map.
                    ref={canEditAddressField ? addressTourRef : undefined}
                    testID={customer_test_ids.customer_edit_address_field}
                    accessible={true}
                    accessibilityLabel={customer_test_ids.customer_edit_address_field}
                    onPress={handleMaps}
                    disabled={Boolean(activeDropdownId) || !canEditAddressField}
                  >
                   <CustomTextInputField
                          testID={customer_test_ids.customer_edit_address_input}
                          placeholder={'Please enter address'}
                          placeholderTextColor={Colors.black}
                          editable={false}
                          value={customerData?.address || ''}
                          onChangeText={text => handleInputChange(text, 'address')}
                          renameLabel={false}
                          label={handleMatchedMasterField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS)?.name ||
                         'Address'}
                          rightIconRequire={true}
                          LogoComponent={locationIcon}
                          required={isFieldRequired(
                  ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS,
                )}
                errorBorder={validationErrors.address}
                preferancesVisibilty={isAddressFieldVisible}
                isDisabled={!canEditAddressField || handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERADDRESS)}
                onPress={handleMaps}
                />
                </Pressable>
                )}

               
                {/* City */}
                {isCustCityFieldVisible && (
                    <CustomSearchDropdown
                      isLabelRequired={true}
                      ref={dropdownRefs.city}
                      data={cityArry}
                      dropDownLabel={
                        handleMatchedMasterField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY)?.name ||
                        'City'
                      }
                      dropdownIdLabel={'city_name'}
                      dropdownNameLabel={'city_name'}
                      isHighlight={validationErrors.city}
                      isRequired={isFieldRequired(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY)}
                      value={CityTypeObj?.city_name || customerData?.city}
                      placeholder={'Search for cities to display'}
                      activeDropdownId={activeDropdownId}
                      setActiveDropdownId={setActiveDropdownId}
                      openAbove={openAboveMap['City']}
                      onDropDownActive={label => {
                        handleBgColorForDropDown(label);
                        if (!label) setDropdownScrollDisable(false);
                        handleDropdownOpen(label, dropdownRefs.city);
                      }}
                      onItemSelect={handleCitySelect}
                      pointerEvents={Boolean(activeDropdownId)}
                      dropdownMargin={5}
                      isDisabled={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERCITY)}
                    />
                )}

                {/* State */}
                {isCustStateFieldVisible && (
                  <CustomSearchDropdown
                    isLabelRequired={true}
                    ref={dropdownRefs.state}
                    data={stateArry}
                    dropDownLabel={
                      handleMatchedMasterField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE)?.name ||
                      'State'
                    }
                    dropdownIdLabel={'state_name'}
                    dropdownNameLabel={'state_name'}
                    isHighlight={validationErrors.state}
                    isRequired={isFieldRequired(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE)}
                    value={StateTypeObj?.state_name || customerData?.state}
                    placeholder={'Search for states to display'}
                    activeDropdownId={activeDropdownId}
                    setActiveDropdownId={setActiveDropdownId}
                    openAbove={openAboveMap['State']}
                    onDropDownActive={label => {
                      handleBgColorForDropDown(label);
                      if (!label) setDropdownScrollDisable(false);
                      handleDropdownOpen(label, dropdownRefs.state);
                    }}
                    onItemSelect={handleStateSelect}
                    pointerEvents={Boolean(activeDropdownId)}
                    dropdownMargin={5}
                    isDisabled={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERSTATE)}
                  />
                )}

                {/* Zip */}
                {isCustZipCodeFieldVisible && (
                    <CustomSearchDropdown
                      isLabelRequired={true}
                      ref={dropdownRefs.zipCode}
                      data={cityArry}
                      dropDownLabel={
                        handleMatchedMasterField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE)?.name ||
                        'Zip'
                      }
                      dropdownIdLabel={'zip_code'}
                      dropdownNameLabel={'zip_code'}
                      isHighlight={validationErrors.zip_code}
                      isRequired={isFieldRequired(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE)}
                      value={(CityTypeObj?.zip_code || customerData?.zip_code)?.toString()}
                      placeholder={'Search for zip to display'}
                      activeDropdownId={activeDropdownId}
                      setActiveDropdownId={setActiveDropdownId}
                      openAbove={openAboveMap['Zip']}
                      onDropDownActive={label => {
                        handleBgColorForDropDown(label);
                        if (!label) setDropdownScrollDisable(false);
                        handleDropdownOpen(label, dropdownRefs.zipCode);
                      }}
                      onItemSelect={handleCitySelect}
                      pointerEvents={Boolean(activeDropdownId)}
                      dropdownMargin={5}
                      isDisabled={handleDisabledField(ORIGINALCUSTOMERMASTERFIELDS.CUSTOMERZIPCODE)}
                    />
                )}
              </View>
          )}

          {isContactFieldVisible && (
            <>
                <View ref={contactsTourRef} collapsable={false} style={styles.contactView}>
                  <Pressable
                    testID={customer_test_ids.customer_edit_contacts_toggle}
                    accessible={true}
                    accessibilityLabel={customer_test_ids.customer_edit_contacts_toggle}
                    disabled={Boolean(activeDropdownId)}
                    onPress={contactSectionToggle}
                  >
                    <View style={CreateWoUiStyles.contactSymb}>
                      <PersonsIcon width={theme.iconSize.px25} height={theme.iconSize.px25} style={{ color: 'black' }} />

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
                      testID={customer_test_ids.customer_edit_add_contact}
                      accessible={true}
                      accessibilityLabel={customer_test_ids.customer_edit_add_contact}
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
                  <View >
                  <ContactCard
                    item={custPrimaryContact}
                    size={{
                      avatar: 30,
                      icon: 22,
                    }}
                    onPressEdit={handleContactEdit}
                    onLongPressDelete={openContactDeleteModal}
                    navigation={navigation}
                    disabled={false}
                  />
                  </View>
                  ) : (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                      <Text style={{ fontSize: theme.fontSize.base, fontWeight: 'bold', color: 'black' }}>
                        No primary contact available
                      </Text>
                    </View>
                  ))
                  }
                
            </>
          )}

          {filteredAdditionalFields?.length > 0 && (<Pressable
            ref={additionalTourRef}
            testID={customer_test_ids.customer_edit_additional_fields_toggle}
            accessible={true}
            accessibilityLabel={customer_test_ids.customer_edit_additional_fields_toggle}
            disabled={Boolean(activeDropdownId)}
            onPress={() => setAddFieldsViewExpand(!addfieldsViewExpand)}>
            <View style={styles.addViewStyle}>
              <AddFieldsIcon width={theme.iconSize.px25} height={theme.iconSize.px25} style={{color: 'black'}} />

              <Text style={styles.addTextStyles(fontSize)}>
                Additional Fields:
              </Text>
              {isAtleastOneRequiredAdditionalField(filteredAdditionalFields) && (
                <View style={styles.MarginProp}>
                <Text style={styles.StarMandate}> *</Text>
              </View>
              )}
            </View>
          </Pressable>)}
<View style={{flex:1}}>
          {addfieldsViewExpand === true &&
            filteredAdditionalFields
              ?.sort((a, b) => a.field_id - b.field_id)
              .map((item, index) => renderItemFun({item, index}))}
              </View>
          {/* <View style={{marginBottom:20}} /> */}
        </View>
      {/* </ScrollView> */}

      {mapModalVisible && (
        <MapModal
          visible={mapModalVisible}
          location={mapLocation}
          onMapSave={handleMapSave}
          onClose={() => setMapModalVisible(false)}
        />
      )}

      {editContactModal && <CreateContactModal
        handleModalContact={() => {
          setEditContactModal(false);
        }}
        handleModal={editContactModal}
        cidNo={custNo}
        setNewContact={setNewContact}
        editContactModal={editContactModal}
        editData={editData}
        isCustomerFlow={true}
      />}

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
      </KeyboardAwareScrollView>
      <Walkthrough
        tourId={CUSTOMER_EDIT_TOUR_ID}
        steps={CUSTOMER_EDIT_WALKTHROUGH_STEPS}
        ready={customerData?.customer_id != null}
      />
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
  // custEditmainView's fixed height (shared style) would clip the title at large text
  headerRowGrow: {height: undefined, minHeight: 37},
  headerBottomLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  },

  addViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 8,
    // width: '%',
    alignItems: 'center',
    justifyContent: JustifyContentProps.FLEXSTART,
    // marginLeft: 2,
    // paddingHorizontal: 5,
  },
  addTextStyles: fontSize => ({
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
    flexShrink: 1,
  }),

  addItemViewStyle: {
    flex:1,
    // backgroundColor:'red'
    // flexDirection: FlexProps.DIRECTIONROW,
    // width: '100%',
    // alignItems: alignProps.ITEMSCENTER,
    // marginTop: 6,
  },
  addItemTextStyle: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    letterSpacing: 0.14,
    color: Colors.details,
    marginLeft: 4,
    width: '35%',
    paddingHorizontal: 10,
  }),

  custAddInputStyle: (emptyRequiredFields, field, fontSize) => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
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
    paddingHorizontal: theme.fontSize.md,
    paddingLeft: 5,
    height: 37,
    width: orientation === Varaitions.LANDSCAPE ? '98%' : '98%',
    borderWidth: 1,
    borderColor: highlightedFields ? Colors.requiredRed : Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  }),
  MarginProp: {
     marginRight: 5
     },
  StarMandate: { color: 'red', marginTop: 3 },
  fieldDisable: value => ({ backgroundColor: value ? Colors.gray5 : ''}),
  contactView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 4,
    width: '98%',
    // marginLeft: 2,
    // paddingHorizontal: 5,
  },
  singleIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateInputBox: (hasError, orientation) => ({
  flexDirection: 'row',
  paddingHorizontal: 8,
  borderRadius: 8,
  alignItems: 'center',
  height: 36,
  borderWidth: 1,

  width:
    orientation === Varaitions.LANDSCAPE
      ? (WINDOWHEIGHT * 56) / 100
      : (WINDOWWIDTH * 62) / 100,

  borderColor: hasError ? Colors.requiredRed : Colors.TXTINPT,
}),

});