import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableWithoutFeedback,
  Image,
  ActivityIndicator,
  Platform,
  ScrollView,
  Keyboard,
  Pressable,
  Alert,
} from 'react-native';
import {theme} from '../../../../theme';
import {
  attachDeleteProp,
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import CreateWoUiStyles from './CreateWoUiStyles';
import { useFontSize } from '../../../../components/FontSizeContext';
import Strings from '../../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CustomerContactAsyn,
} from '../../../../services/CustomerService';
import { WorkOrderUseContext } from './CreateWorkOrderContext/WorkOrderContext';
import ImagePicker from 'react-native-image-crop-picker';
import { launchImageLibrary } from 'react-native-image-picker';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import { DbContactSave, getContactByContactId } from '../../../../sqlDatabase/LocalDbComponents/DbContactSave';
import {
  parsePhoneNumberFromString,
  isValidPhoneNumber,
} from 'libphonenumber-js';
import AttachPickerContactModal from '../modals/AttachPickerContactModal';
import CameraModal from '../../../workflow/CameraModal';
import { useContactAvatar } from '../../../../Hooks/useContactAvatar';
import { removeContactAvatar, saveContactAvatar } from '../../../../services/ContactAvatarService';
import {
  APIMETHODS,
  getCountryCodeFromName,
  notesTagsTypes,
  ORIGINALCONTACTMASTERFIELDS,
  PREFERENCES,
  referenceType,
  Varaitions,
  tableName,
} from '../../../../utils/constants';
import { getSponsorCountry } from '../../../../services/LocalStorage';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { getDynamicPreferences } from '../../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import Avatar from '../../../../components/atoms/Avatar';
// import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';

const CancelIcon = require('../../../../assets/Images/AddMain.png');
const SaveIcon = require('../../../../assets/Images/saveLarge.png');
import CloseSVGIcon from '../../../../assets/Images/CloseMain.svg';
import SaveSVGIcon from '../../../../assets/Images/save.svg';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { generateUuiduuidv4 } from '../../../../services/Uuid';
import { addTransactionInUUID, UpdateTransactionIdInUUID, UpdateTransactionInUUID } from '../../../../services/uuidOperations';
import { insertTransactionFromObject, priorityValc } from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import Environment from '../../../../config/Environment';
import debounce from 'lodash.debounce';
import { getCustDeatils } from '../../../../sqlDatabase/LocalDbComponents/DbCustomer';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import AttachmentDeleteModal from '../../modals/wolistimagemodal/AttachmentDeleteModal';
import CustomTextInputField from '../../../../components/CustomTextInputField';
import ContactInputField from './ContactInputField';
import DynamicButton from '../../../../components/DynamicButton';
import KeyboardDoneOverlay, { hideKeyboardDone, showKeyboardDone } from '../../../../components/KeyboardDoneOverlay';
import { useLoginDetailsStore } from '../../../../store/globalStore';
 
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { MathTruncStringHandler } from '../../../../components/MathTruncHandler';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const CreateContactModal = ({
  handleModalContact,
  handleModal,
  cidNo,
  setNewContact,
  contactObj,
  editContactModal,
  editData,
  navigation,
  handlenewPrimaryContact,
  setPrimaryContact,
  woNo,
  isCustomerFlow,
}) => {

  const { fontSize } = useFontSize();
  const canEditContactEmail = isCustomerFlow
    ? getRolePermission('customers.details.fields.email.edit')
    : getRolePermission('workOrders.details.fields.email_id.edit');
  const canEditContactTelephone = isCustomerFlow
    ? getRolePermission('customers.details.fields.telephone.edit')
    : getRolePermission('workOrders.details.fields.telephone.edit');
  const upsertContactById = useWorkOrderListStore(state => state.upsertContactById);
  const [loading, setLoading] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [description, setdescription] = useState('');
  const [phNum, setPhNum] = useState('');
  const [email, setEmail] = useState('');

  const fieldRefs = useRef({});

  const [showHideFields, setShowHideFields] = useState([]);
  const [validationErrors, setvalidationErrors] = useState({
    FirstNamErr: false,
    LastNamErr: false,
    PhoneErr: false,
    EmailErr: false,
    descriptionErr: false,
  });
  const [countryCode, setCountryCode] = useState(1);
  const [country, setCountry] = useState('US');
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [pendingAvatar, setPendingAvatar] = React.useState(null);
  const [avatarRemoved, setAvatarRemoved] = React.useState(false);
  const existingAvatar = useContactAvatar(editContactModal ? editData?.contact_id : null);
  const avatarDisplayUri = pendingAvatar?.uri ?? (avatarRemoved ? null : existingAvatar?.uri ?? null);
  const [cameraLoading, setcameraLoading] = React.useState(false);
  const [contactDeleteModal, setContactDeleteModal] = React.useState(false);
  const { handleMediaModal, mediaStatus } = WorkOrderUseContext();
  const [modalReady, setModalReady] = useState(false);
  const scrollRef = useRef(null)

  const closeModalAndNavigateBack = () => {
    Keyboard.dismiss();
    handleModalContact();
  };

  let orientation = HandleModeChange();

  const handleFirstName = text => {
    setFirstName(text);
    if (text) {
      setvalidationErrors(prev => ({
        ...prev,
        FirstNamErr: false,
      }));
    }
  };

  const handleLastName = text => {
    setLastName(text);
    if (text) {
      setvalidationErrors(prev => ({
        ...prev,
        LastNamErr: false,
      }));
    }
  };

  const handledescription = text => {
    setdescription(text);
    if (text) {
      setvalidationErrors(prev => ({
        ...prev,
        descriptionErr: false,
      }));
    }
  };

  const formatPhone = React.useCallback(
    debounce(async (text) => {
      const rawNumber = text.replace(/[^\d+]/g, '');
      try {
        const sponsorCountry = await getSponsorCountry();
        const parsedNumber = parsePhoneNumberFromString(
          rawNumber,
          getCountryCodeFromName(sponsorCountry?.country) || country
        );
        if (parsedNumber && isValidPhoneNumber(parsedNumber.number)) {
          setPhNum(parsedNumber.formatNational());
          setvalidationErrors(prev => ({ ...prev, PhoneErr: false }));
        } else {
          setPhNum(rawNumber);
          setvalidationErrors(prev => ({ ...prev, PhoneErr: true }));
        }
      } catch (error) {
        console.error('Error formatting phone number:>>>>>>', error);
        setPhNum(rawNumber);
      }
    }, 150),
    []
  );

  const handleEmail = (text) => {
    const sanitizedText = text.replace(/\s/g, '');
    const allowedText = sanitizedText.replace(/[^a-zA-Z0-9@._-]/g, '');
    setEmail(allowedText);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setvalidationErrors((prev) => ({
      ...prev,
      EmailErr: !emailRegex.test(allowedText),
    }));
  };

  const handleValidation = async () => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    let isValid = true;
    let phoneError = false;
    let emailError = false;

    const firstNameErr =
      firstName?.trim() === '' &&
      handleMatchedMasterFieldValidation('first_name');
    if (firstNameErr) isValid = false;

    const lastNameErr =
      lastName?.trim() === '' && handleMatchedMasterFieldValidation('last_name');
    if (lastNameErr) isValid = false;

    const descriptionErr =
      description?.trim() === '' && handleMatchedMasterFieldValidation('note');
    if (descriptionErr) isValid = false;

    const rawPhNumber = phNum.replace(/[^\d+]/g, '');
    const isPhoneFilled = !!rawPhNumber?.trim();
    const isEmailFilled = !!email?.trim();
    const isEmailValid = emailRegex.test(email.trim());

    if (!isPhoneFilled) {
      phoneError = handleMatchedMasterFieldValidation('telephone');
      if (phoneError) isValid = false;
    } else if (isPhoneFieldEditable()) {
      // Only block on a bad number when the user can actually correct it —
      // otherwise a contact saved elsewhere with a bad number could never be
      // edited from a read-only phone field.
      const sponsorCountry = await getSponsorCountry();
      const region = getCountryCodeFromName(sponsorCountry?.country);
      if (!isValidPhoneNumber(rawPhNumber, region)) {
        phoneError = true;
        isValid = false;
      }
    }

    if (!isEmailFilled) {
      emailError = handleMatchedMasterFieldValidation('email');
      if (emailError) isValid = false;
    } else if (!isEmailValid) {
      emailError = true;
      isValid = false;
    }

    setvalidationErrors(prev => ({
      ...prev,
      FirstNamErr: firstNameErr,
      LastNamErr: lastNameErr,
      descriptionErr: descriptionErr,
      PhoneErr: phoneError,
      EmailErr: emailError,
    }));

    return isValid;
  };

  useEffect(() => {
    if (editData !== undefined && Object?.keys(editData).length > 0) {
      setFirstName(editData.first_name ?? '');
      setLastName(editData.last_name ?? '');
      setEmail(editData.email ?? '');
      setdescription(editData.note ?? '');
      setPendingAvatar(null);
      setAvatarRemoved(false);
      const rawPhone = editData.telephone ?? '';
      setPhNum(rawPhone);
      if (rawPhone) {
        formatPhone(rawPhone);
      }
    } else {
      setFirstName('');
      setLastName('');
      setPhNum('');
      setEmail('');
      setdescription('');
      setPendingAvatar(null);
      setAvatarRemoved(false);
    }
  }, [editData]);

  const handleSaveData = async () => {
    Keyboard.dismiss();
    try {
      const validate = await handleValidation();
      if (!validate) return;
      let existed_uuid = ''
      if(editData?.contact_id){
        existed_uuid = await getContactByContactId(editData?.contact_id);
      }
      const uuidNo = await generateUuiduuidv4();
      const rawTelephone = phNum.replace(/[^\d]/g, '');
      const custDetails = await getCustDeatils(editData?.customer_id ? editData.customer_id : cidNo);
      const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
      // let custdata = {
      //   device_local_db_id: 0,
      //   device_id: referenceType.device_id,
      //   action: APIMETHODS.POST,
      //   uuid: editData?.contact_id ? existed_uuid : uuidNo,
      //   reference_type: notesTagsTypes.contact,
      //   customer_id: editData?.customer_id ? editData.customer_id : `${cidNo}`,
      //   contact_id: editData?.contact_id ? editData.contact_id : 0,
      //   first_name: `${firstName}`,
      //   last_name: `${lastName}`,
      //   telephone: `${rawTelephone}`,
      //   email: `${email}`,
      //   note: `${description}`,
      //   telephone_2: '',
      //   picture: thumbnail ? thumbnail : null,
      //   work_order_id: 0,
      //   customer_interface_number: String(custDetails?.interface_number),
      // };

      let custdata = {
        device_local_db_id: 0,
        device_id: "0",
        action: "create",
        uuid: editData?.contact_id ? existed_uuid : uuidNo,
        reference_type: notesTagsTypes.contact,
        data: {
          contact_id: editData?.contact_id ? MathTruncStringHandler(editData.contact_id) : 0,
          customer_id: editData?.customer_id ? editData.customer_id : Number(cidNo),
          sponsor_id: loggedInSponsor,
          work_order_id: 0,
          first_name: `${firstName}`,
          last_name: `${lastName}`,
          telephone: `${rawTelephone}`,
          telephone_2: '',
          email: `${email}`,
          note: `${description}`,
          picture: '',
          customer_interface_number: String(custDetails?.interface_number),
        },
      };

      // return
      const network = await InternetConnectionCheck();
      const actionType = custdata.data.contact_id === 0 ? 'Add' : 'Edit';

      setLoading(true);
      let responseData;
      try {

        // const requestUrl = `${Environment.ninePackUrl}/customer/contact/add`;

        const requestUrl = `${Environment.middleWareUrl}/CommonIntegrations/Contact`;
        const transaction_object = {
          table_name: tableName?.contact,
          transaction_type: actionType,
          server_sync: false,
          client_id: editData?.contact_id ? existed_uuid : uuidNo,
          request_uri: requestUrl,
          transaction_data: JSON.stringify(custdata),
          priority: priorityValc(actionType),
        }

        if (network) {
          try {
            responseData = await CustomerContactAsyn(custdata);
            if (responseData?.success) {
              custdata.data.contact_id = responseData?.data?.contact_id;
              custdata.data.name = responseData?.data?.name;
              await insertTransactionFromObject(
                {
                  ...transaction_object,
                  server_transaction_id: responseData?.mobileTranslog?.transaction_id,
                  server_sync: true,
                  server_id: responseData?.data?.contact_id,
                  interface_number: responseData?.data?.interface_number,
                },
                null
              );
            } else {
              await insertTransactionFromObject(transaction_object, null);
              throw new Error('Failed to save contact on the server.');
            }
          } catch (apiError) {
            console.error('❌ API Error:', apiError);
          }
        } else {
          try {
            insertTransactionFromObject(transaction_object, null);
            custdata.data.contact_id =
              custdata.data.contact_id || transaction_object?.client_id || 0;
            responseData = {
              success: true,
              data: {...custdata.data, uuid: custdata?.uuid},
            };
          } catch (offlineError) {
            console.error('⚠️ Offline ID Fetch Error:', offlineError);
          }
        }

        try {
          await DbContactSave(
            {
              ...custdata.data,
              picture: '',
              uuid: custdata?.uuid
            },
            custdata.data.contact_id,
            actionType
          );
          if (setPrimaryContact) {
            setPrimaryContact(responseData?.data);
          }
        } catch (dbError) {
          console.error('💾 Local DB Save Error:', dbError);
        }

        const resolvedName = `${firstName} ${lastName}`.trim();
        const avatarContactId = custdata.data.contact_id;
        if (responseData?.success && avatarContactId) {
          if (pendingAvatar?.uri) {
            saveContactAvatar(avatarContactId, pendingAvatar.uri, {
              fileType: pendingAvatar.file_type,
              displayName: resolvedName,
            }).catch(avatarError => {
              console.error('Contact avatar upload failed:', avatarError);
              Alert.alert('Warning', 'Contact was saved, but the photo could not be uploaded.');
            });
          } else if (avatarRemoved) {
            removeContactAvatar(avatarContactId).catch(avatarError => {
              console.error('Contact avatar remove failed:', avatarError);
            });
          }
        }
        setNewContact({ ...custdata.data, telephone: phNum, uuid: custdata?.uuid });
        upsertContactById({ ...custdata.data, telephone: phNum, name: resolvedName, uuid: custdata?.uuid }, null);
        resetFields();
        if (!setPrimaryContact) {
          closeModalAndNavigateBack();
        }
      } catch (innerError) {
        console.error('🚨 Transaction or DB Error:', innerError);
      } finally {
        setLoading(false);
      }
    } catch (outerError) {
      console.error('❗ Unexpected Error in handleSaveData:', outerError);
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => {
    return (
      <Pressable style={styles.item}>
        <Text>{item.text}</Text>
      </Pressable>
    );
  };

  const handleCameraOpen = () => {
    ImagePicker.openCamera({
      width: 300,
      height: 400,
      cropping: true,
    })
      .then(res => { })
      .catch();
  };

  const handleGalary = () => {
    launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 1,
    });
  };

  const setContactInfoHandler = async () => {
    const sponsorCountry = await getSponsorCountry();
    setCountryCode(sponsorCountry?.callingCode || '1');
    if (editContactModal === true) {
      setFirstName(editData?.first_name ?? '');
      setLastName(editData?.last_name ?? '');
      const rawPhone = editData.telephone ?? '';
      setPhNum(rawPhone);
      if (rawPhone) {
        formatPhone(rawPhone);
      }
      setEmail(editData?.email ?? '');
      setdescription(editData?.note ?? '');
    }
  };

  useEffect(() => {
    setContactInfoHandler();
  }, [
    editContactModal,
    editData?.first_name,
    editData?.last_name,
    editData?.telephone,
    editData?.email,
    editData?.note,
  ]);

      const getAvatarInitials = (item) => {
    let name = item?.name?.trim();
    if (!name) {
      name = `${item?.first_name ?? ''} ${item?.last_name ?? ''}`.trim();
    }
    if (!name) return '';
    const parts = name.split(/\s+/);
    const initials =
      parts.length > 1
        ? `${parts[0][0]}${parts[1][0]}`
        : parts[0].substring(0, 2);
    return initials.toUpperCase();
  };

  const resetFields = () => {
    setFirstName('');
    setLastName('');
    setPhNum('');
    setEmail('');
    setdescription('');
    setvalidationErrors({
      FirstNamErr: false,
      LastNamErr: false,
      PhoneErr: false,
      EmailErr: false,
      descriptionErr: false,
    });
    setPendingAvatar(null);
    setAvatarRemoved(false);
  };

  const handleimgChange = async img => {
    if (img?.file_path) {
      setPendingAvatar({ uri: img.file_path, file_type: img.file_type || 'image/jpeg' });
      setAvatarRemoved(false);
    }
    setSelectedDocPickerModalVisible(false);
  };

  const takePicture = async photo => {
    const captured = Array.isArray(photo) ? photo[0] : photo;
    if (captured?.path) {
      const uri = captured.path.startsWith('file://') ? captured.path : `file://${captured.path}`;
      setPendingAvatar({ uri, file_type: 'image/jpeg' });
      setAvatarRemoved(false);
    }
    setcameraLoading(false);
    setcameraModalVisible(false);
    setSelectedDocPickerModalVisible(false);
  };

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };

  const handleAttachModal = () => {
    Keyboard.dismiss();
    setSelectedDocPickerModalVisible(true);
  };

  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
    setSelectedDocPickerModalVisible(false);
  };

  const fetchAndSetPreferences = async type => {
    try {
      const response = await getDynamicPreferences(PREFERENCES.Contact);
      const raw = response?.[0]?.contact_preferences;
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
      if (!editContactModal) {
        setFirstName(
          originalFields?.find(
            it => it?.master_field === ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME,
          ).default_value,
        );
        setLastName(
          originalFields?.find(
            it => it?.master_field === ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME,
          ).default_value,
        );
        setPhNum(
          originalFields?.find(
            it => it?.master_field === ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE,
          ).default_value,
        );
        setEmail(
          originalFields?.find(
            it => it?.master_field === ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL,
          ).default_value,
        );
        setdescription(
          originalFields?.find(
            it => it?.master_field === ORIGINALCONTACTMASTERFIELDS.CONTACTNOTE,
          ).default_value,
        );
      }
    } catch (err) {
      console.error('Error while fetching preferences:', err);
    }
  };

  React.useEffect(() => {
    if (editContactModal === true ? 'Edit' : 'Add') {
      fetchAndSetPreferences(editContactModal);
    }
  }, [editContactModal]);

  const handleMatchedMasterField = fieldName => {
    return showHideFields?.find(item => item?.master_field === fieldName);
  };

  const handlerequiredField = (fieldName, required) => {
    return showHideFields?.find(
      item => item?.master_field === fieldName && item?.required === required,
    );
  };

  const handleMatchedMasterFieldValidation = fieldName => {
    const item = showHideFields?.find(item => item?.master_field === fieldName);
    return (
      ((editContactModal === true && item?.edit) ||
        (editContactModal === false && item?.create)) &&
      item?.required
    );
  };

  const isFieldVisible = fieldName =>
    showHideFields?.some(
      item =>
        item?.master_field === fieldName &&
        ((editContactModal === true && (item?.edit || item?.view)) ||
          (editContactModal === false && item?.create)),
    );

  const handleDisabledField = fieldName => {
    const disabledByPreferences = showHideFields?.some(
      item =>
        item?.master_field === fieldName &&
        editContactModal === true &&
        !item?.edit &&
        item?.view
    );
    const disabledByRole =
      fieldName === ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL ? !canEditContactEmail :
      fieldName === ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE ? !canEditContactTelephone :
      false;
    return disabledByPreferences || disabledByRole;
  };

  const isFirstNameFieldVisible = isFieldVisible(ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME);
  const isLastNameFieldVisible = isFieldVisible(ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME);
  const isTelephoneFieldVisible = isFieldVisible(ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE);
  const isPhoneFieldEditable = () =>
    isTelephoneFieldVisible &&
    !handleDisabledField(ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE);
  const isEmailFieldVisible = isFieldVisible(ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL);
  const isNoteFieldVisible = isFieldVisible(ORIGINALCONTACTMASTERFIELDS.CONTACTNOTE);

  const getFieldLabel = (fieldName, defaultLabel) => {
    return handleMatchedMasterField(fieldName)?.name || defaultLabel;
  };

  const getFieldReq = (fieldName, defaultLabel) => {
    return handlerequiredField(fieldName, true)?.required || defaultLabel;
  };

  const getFieldMaxLength = (fieldName, defaultValue) => {
    const field = showHideFields?.find(item => item?.master_field === fieldName);
    return field?.characterlength ? Number(field.characterlength) : defaultValue;
  };

  const firstInputRef = React.useRef(null);
  React.useEffect(() => {
    if (handleModal && !handleDisabledField(ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME)) {
      setTimeout(() => {
        firstInputRef.current?.focus();
      }, 300);
    }
  }, [handleModal]);

  const iconSizeValue = 22;

  const normalizeSpaces = text => text.replace(/\s{2,}/g, ' ');

  const handleFirstNameChange = text => {
    const filteredText = normalizeSpaces(
      text.replace(/[^A-Za-z ]/g, '').replace(/^\s+/, '')
    );
    handleFirstName(filteredText);
  };

  const handleLastNameChange = text => {
    const filteredText = normalizeSpaces(
      text.replace(/[^A-Za-z ]/g, '').replace(/^\s+/, '')
    );
    handleLastName(filteredText);
  };

  const handleProfileDelete = () => {
    setPendingAvatar(null);
    setAvatarRemoved(true);
    setContactDeleteModal(false);
  };

  const handleContactDeleteModal = () => {
    if (avatarDisplayUri) setContactDeleteModal(true);
  };

  const closeContactDeleteModal = () => {
    setContactDeleteModal(false);
  };

  const renderContactHeader = () => {
    return (
      <>
      <ModalHeader
        title={editContactModal ? "Edit Contact" : "Create Contact"}
        onClose={() => {
          closeModalAndNavigateBack();
          resetFields();
        }}
        closeTestID={work_order_test_ids.contact_modal_close}
        inset={{top: 18, horizontal: 10}}
        radius={15}
      />
      {/* <View style={styles.headerView}> */}
      {/*   <Text style={styles.headerText(fontSize)}> */}
      {/*     {editContactModal ? "Edit Contact" : "Create Contact"} */}
      {/*   </Text> */}

      {/*   <Pressable */}
      {/*     testID={work_order_test_ids.contact_modal_close} */}
      {/*     accessible={true} */}
      {/*     accessibilityLabel={work_order_test_ids.contact_modal_close} */}
      {/*     onPress={() => { */}
      {/*       closeModalAndNavigateBack(); */}
      {/*       resetFields(); */}
      {/*     }} */}
      {/*   > */}
      {/*     <CloseIcon width={iconSizeValue} height={iconSizeValue} /> */}
      {/*   </Pressable> */}
      {/* </View> */}
      </>
    );
  };

  const renderContactFooter = () => {
    const handleCancel = () => {
      closeModalAndNavigateBack();
      resetFields();
    };

    return (
      <View style={styles.footerView}>
        <DynamicButton
          testID={work_order_test_ids.contact_modal_footer_cancel}
          title={Strings.CANCEL}
          Icon={CloseSVGIcon}
          btnSizeValue={iconSizeValue}
          onPress={handleCancel}
           disabled={loading}
        />
        <DynamicButton
          testID={work_order_test_ids.contact_modal_footer_save}
          title={Strings.SAVE}
          Icon={SaveSVGIcon}
          btnSizeValue={iconSizeValue}
          onPress={handleSaveData}
          loading={loading}
          disabled={loading}
        />
      </View>
    );
  };

  const renderContactAvatar = () => {
    const hasAvatar = !!avatarDisplayUri;

    let avatarView;

    if (hasAvatar) {
      avatarView = (
        <Image source={{ uri: avatarDisplayUri }} style={styles.avatar} />
      );
    } else if (editContactModal) {
      avatarView = (
        <Avatar.Text
          size={70}
          label={getAvatarInitials(editData)}
          style={{ backgroundColor: '#dddddd' }}
          labelStyle={{ color: 'black' }}
        />
      );
    } else {
      avatarView = (
        <Image
          source={require("../../../../assets/Images/user_circle_outline_main.png")}
          style={styles.avatar}
        />
      );
    }
    return (
      <View style={styles.avatarContainer}>
        <Pressable
          testID={work_order_test_ids.contact_modal_avatar}
          accessible={true}
          accessibilityLabel={work_order_test_ids.contact_modal_avatar}
          onPress={handleAttachModal}
          onLongPress={handleContactDeleteModal}
          style={styles.avatarPressable}
        >
          {avatarView}

          <View style={styles.avatarIconContainer}>
            <Icon
              name={hasAvatar ? "pencil" : "camera"}
              size={theme.iconSize.px18}
              color="black"
            />
          </View>
        </Pressable>
      </View>
    );
  };

  const renderMediaUploadModal = () => {
    return (
      <View style={styles.centerWrapper}>
        <View style={styles.mediaModalContainer}>

          {/* <View style={styles.headerView}> */}
          <ModalHeader
            title="Media Upload"
            inset={16}
            radius={14}
          />
          {/* <View style={[styles.headerView, styles.mediaHeaderView]}> */}
          {/*   <Text style={styles.headerText(fontSize)}>Media Upload</Text> */}
          {/* </View> */}

          <View style={styles.mediaMainView}>
            <View style={styles.mediaListView}>

              <Pressable
                testID={work_order_test_ids.contact_media_camera}
                accessible={true}
                accessibilityLabel={work_order_test_ids.contact_media_camera}
                style={styles.mediaImageView}
                onPress={handleCameraOpen}>
                <Text>Camera</Text>
              </Pressable>

              <Pressable
                testID={work_order_test_ids.contact_media_gallery}
                accessible={true}
                accessibilityLabel={work_order_test_ids.contact_media_gallery}
                style={styles.mediaImageView}
                onPress={handleGalary}>
                <Text>Image</Text>
              </Pressable>

            </View>

            <View style={styles.footerViewMedia}>

              <Pressable
                testID={work_order_test_ids.contact_media_cancel}
                accessible={true}
                accessibilityLabel={work_order_test_ids.contact_media_cancel}
                style={styles.button}
                onPress={closeModalAndNavigateBack}>
                <Image
                  source={CancelIcon}
                  style={styles.iconStyle}
                  resizeMode="contain"
                />
                <Text style={styles.buttonText(fontSize)}>
                  {Strings.CANCEL}
                </Text>
              </Pressable>

              <Pressable
                testID={work_order_test_ids.contact_media_save}
                accessible={true}
                accessibilityLabel={work_order_test_ids.contact_media_save}
                style={styles.button}
                onPress={handleSaveData}>
                <Image
                  source={SaveIcon}
                  style={styles.iconSaveStyle}
                  resizeMode="contain"
                />
                <Text style={styles.buttonText(fontSize)}>
                  {Strings.SAVE_AND_UPLOAD}
                </Text>
              </Pressable>

            </View>
          </View>

        </View>
      </View>
    );
  };

  const ScrollComponent = Platform.OS === 'ios' ? ScrollView : KeyboardAwareScrollView;

  return (
    <>
      <Modal
        animationType="fade"
        transparent
        visible={handleModal}
        supportedOrientations={['portrait', 'landscape']}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <View style={styles.overlay}>

              <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View style={StyleSheet.absoluteFillObject} />
              </TouchableWithoutFeedback>

              <View style={styles.centerWrapper} onLayout={() => setModalReady(true)}>
                {modalReady && (
                  <View style={styles.modalContainer(orientation, modalReady)}>

                    {renderContactHeader()}

                    <ScrollComponent
                      style={{ flexShrink: 1 }}
                      contentContainerStyle={{ paddingBottom: 40 }}
                      {...(Platform.OS === 'ios'
                        ? { keyboardShouldPersistTaps: 'handled' }
                        : {
                          enableOnAndroid: true,
                          keyboardShouldPersistTaps: 'handled',
                        })}
                        ref={scrollRef}
                    >

                      {renderContactAvatar()}

                      {/* =======================Fields============= */}

                      {isFirstNameFieldVisible &&
                        <ContactInputField
                          fieldName={ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME}
                          placeholder={Strings.MEDIA_FIRST_NAME}
                          value={firstName}
                          validationError={validationErrors.FirstNamErr}
                          errorText="Please Enter First Name"
                          defaultLabel="First Name"
                          fontSize={fontSize}
                          fieldRefs={fieldRefs}
                          getFieldLabel={getFieldLabel}
                          getFieldReq={getFieldReq}
                          handleDisabledField={handleDisabledField}
                          isFieldVisible={isFieldVisible}
                          onChangeText={handleFirstNameChange}
                          maxLength={getFieldMaxLength(ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME, 50)}
                        />
                      }

                      {isLastNameFieldVisible &&
                        <ContactInputField
                          fieldName={ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME}
                          placeholder={Strings.MEDIA_LAST_NAME}
                          value={lastName}
                          validationError={validationErrors.LastNamErr}
                          errorText="Please Enter Last Name"
                          defaultLabel="Last Name"
                          fontSize={fontSize}
                          fieldRefs={fieldRefs}
                          getFieldLabel={getFieldLabel}
                          getFieldReq={getFieldReq}
                          handleDisabledField={handleDisabledField}
                          isFieldVisible={isFieldVisible}
                          onChangeText={handleLastNameChange}
                          maxLength={getFieldMaxLength(ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME, 50)}
                        />
                      }

                      {isTelephoneFieldVisible && (
                        <CustomTextInputField
                          onLayout={(event) => {
                            fieldRefs.current[
                              getFieldLabel(ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE, 'Phone Number')
                            ] = event.nativeEvent.layout;
                          }}
                          testID={work_order_test_ids.contact_modal_phone_input}
                          placeholder={Strings.MEDIA_PHONE_NUMBER}
                          value={phNum}
                          label={
                            validationErrors.PhoneErr ? (
                              <Text style={CreateWoUiStyles.headingTextred(fontSize)}>
                                Please Enter Valid Phone Number
                              </Text>
                            ) : (
                              getFieldLabel(
                                ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE,
                                'Phone Number'
                              )
                            )
                          }
                          required={
                            getFieldReq(
                              ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE,
                              false
                            ) ? (
                              <Text style={{ color: 'red' }}> *</Text>
                            ) : null
                          }
                          maxLength={getFieldMaxLength(ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE, 14)}
                          errorBorder={validationErrors.PhoneErr}
                          onChangeText={(text) => {
                            setPhNum(text);
                            formatPhone(text);
                          }}
                          onFocus={() => {
                              if (Platform.OS === 'ios') showKeyboardDone();
                          }}
                          onBlur={() => {
                              if (Platform.OS === 'ios') hideKeyboardDone();
                          }}
                          keyboardType="numeric"
                          leftPrefix={`+${countryCode}`}
                          disabled={handleDisabledField(
                            ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE
                          )}
                        />
                      )}

                      {isEmailFieldVisible &&
                        <ContactInputField
                          fieldName={ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL}
                          placeholder={Strings.MEDIA_EMAIL}
                          value={email}
                          validationError={validationErrors.EmailErr}
                          errorText="Please Enter Valid Email Address"
                          defaultLabel="Email Address"
                          fontSize={fontSize}
                          fieldRefs={fieldRefs}
                          getFieldLabel={getFieldLabel}
                          getFieldReq={getFieldReq}
                          handleDisabledField={handleDisabledField}
                          isFieldVisible={isFieldVisible}
                          onChangeText={handleEmail}
                          maxLength={getFieldMaxLength(ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL, 100)}
                            onFocus={()=>{
                            setTimeout(()=>{
                              scrollRef.current?.scrollToEnd({ animated: true });
                            },500)
                          }}
                        />
                      }

                      {isNoteFieldVisible &&
                        <ContactInputField
                          fieldName={ORIGINALCONTACTMASTERFIELDS.CONTACTNOTE}
                          placeholder={Strings.MEDIA_DESCRIPTION}
                          value={description}
                          validationError={validationErrors.descriptionErr}
                          errorText="Please Enter Description"
                          defaultLabel="Description"
                          fontSize={fontSize}
                          fieldRefs={fieldRefs}
                          getFieldLabel={getFieldLabel}
                          getFieldReq={getFieldReq}
                          handleDisabledField={handleDisabledField}
                          isFieldVisible={isFieldVisible}
                          onChangeText={handledescription}
                          counter={true}
                          maxLength={getFieldMaxLength(ORIGINALCONTACTMASTERFIELDS.CONTACTNOTE, 1000)}
                          onFocus={()=>{
                            setTimeout(()=>{
                              scrollRef.current?.scrollToEnd({ animated: true });
                            },500)
                          }}
                        />
                      }

                      {renderContactFooter()}

                    </ScrollComponent>
                  </View>
                )}
              </View>
            </View>
          </KeyboardAvoidingView>
          <KeyboardDoneOverlay/>
        </SafeAreaView>

        {/* ================= ATTACH PICKER MODAL ================= */}
        {selectedDocPickerModalVisible && (
          <AttachPickerContactModal
            handleAttachPickerModal={() => setSelectedDocPickerModalVisible(false)}
            handleAttachPickerCloseModal={selectedDocPickerModalVisible}
            handleimg={handleimgChange}
            handleNextPageNavigation={handleTakeaPhoto}
          />
        )}

        {/* ================= CAMERA MODAL ================= */}
        {cameraModalVisible && (
          <CameraModal
            handleCameraModal={() => setcameraModalVisible(false)}
            handleCameraCloseModal={cameraModalVisible}
            takePicture={takePicture}
            switchCameraFun={switchCameraFun}
            cameraFlip={cameraSwitch}
            setcameraSwitch={setcameraSwitch}
            loading={cameraLoading}
            setloading={setcameraLoading}
            singleCapture={true}
          />
        )}

        {/* ================= CONTACT DELETE MODAL ================= */}
        {contactDeleteModal && (
          <AttachmentDeleteModal
            AttachmentCloseModal={closeContactDeleteModal}
            deleteModal={contactDeleteModal}
            attachmentItem={avatarDisplayUri}
            attachType={attachDeleteProp.contactProfile}
            contactProfileDelete={handleProfileDelete}
          />
        )}

      </Modal>

      {/* ================= MEDIA MODAL ================= */}
      {mediaStatus && (
        <Modal
          animationType="fade"
          transparent
          supportedOrientations={['portrait', 'landscape']}
          visible={mediaStatus}
        >
          <Pressable
            testID={work_order_test_ids.contact_media_backdrop}
            accessible={true}
            accessibilityLabel={work_order_test_ids.contact_media_backdrop}
            onPress={() => {
              Keyboard.dismiss();
              handleMediaModal();
            }}
            style={styles.overlay}
          >
            {renderMediaUploadModal()}
          </Pressable>
        </Modal>
      )}
    </>
  );
};

export default CreateContactModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },

  centerWrapper: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },

  modalContainer: (orientation, modalReady) => ({
    backgroundColor: Colors.white,
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '100%',
    alignSelf: 'center',
    borderRadius: 15,
    paddingVertical: 18,
    paddingHorizontal: 10,
    maxHeight: '92%',
    elevation: 12,
    opacity: modalReady ? 1 : 0,
    flexShrink: 1,
    flexDirection: 'column',
  }),

  headerView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the modalContainer padding so the red bar runs edge to edge.
    marginTop: -18,
    marginHorizontal: -10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
  },

  // Media Upload card uses padding: 16 / borderRadius: 14, so override the offsets.
  mediaHeaderView: {
    marginTop: -16,
    marginHorizontal: -16,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },

  headerText: (fontSize) => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.lg,
    color: '#050709',
    // color: Colors.modalHeaderText,
    flexShrink: 1,
  }),

  avatarContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 15, // ✅ restored from old code
  },

  avatar: {
    height: 75,
    width: 75,
    borderRadius: 40,
  },

  footerView: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
    justifyContent: 'space-between',
    marginTop: 14,
  },

  button: {
    width: '48%',
    minHeight: 42,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray4,
    backgroundColor: Colors.white,
  },

  buttonText: (fontSize) => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
  }),

  mediaMainView: {
    marginTop: 10,
  },

  mediaListView: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },

  mediaImageView: {
    minHeight: 100,
    minWidth: 100,
    backgroundColor: Colors.gray5,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },

  footerViewMedia: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },

  item: {
    width: 100,
    height: 100,
    backgroundColor: Colors.gray5,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 5,
    borderRadius: 8,
  },

  mediaModalContainer: {
    backgroundColor: Colors.white,
    width: '90%',
    maxWidth: 500,
    borderRadius: 14,
    padding: 16,
    maxHeight: '85%',
    elevation: 10,
  },

  iconStyle: {
    tintColor: Colors.black,
    transform: [{ rotate: '45deg' }],
    height: 18,
    width: 18,
    marginRight: 6,
  },

  iconSaveStyle: {
    tintColor: Colors.black,
    width: 18,
    height: 18,
    marginRight: 6,
  },
  avatarPressable: {
    position: "relative",
  },

  avatarIconContainer: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "white",
    borderRadius: 12,
    padding: 2,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
});