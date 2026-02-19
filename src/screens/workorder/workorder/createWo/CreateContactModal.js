import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableWithoutFeedback,
  Image,
  TextInput,
  FlatList,
  ActivityIndicator,
  Platform,
  ScrollView,
  Dimensions,
  Keyboard,
  Pressable,
  StatusBar,
} from 'react-native';
import React, {useEffect, useRef, useState} from 'react';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  LettersSpacing,
  alignProps,
  attachDeleteProp,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import CreateWoUiStyles from './CreateWoUiStyles';
import {useFontSize } from '../../../../components/FontSizeContext';
import CustomButton from '../../../../components/atoms/CustomButton';
import Strings from '../../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  CustomerContactAsyn,
  getContactId,
  updateWoPrimaryContact,
} from '../../../../services/CustomerService';
import { WorkOrderUseContext } from './CreateWorkOrderContext/WorkOrderContext';
import ImagePicker from 'react-native-image-crop-picker';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import { DbContactSave, updateWorkOrderContactId } from '../../../../sqlDatabase/LocalDbComponents/DbContactSave';
import {
  parsePhoneNumberFromString,
  isValidPhoneNumber,
} from 'libphonenumber-js';
import AttachPickerContactModal from '../modals/AttachPickerContactModal';
import CameraModal from '../../../workflow/CameraModal';
import { storeLocalDeviceAttachments } from '../../../../services/LocalDeviceStorage';
import {
  compressContactImagefun,
  compressImagefun,
  originalImageCompressFun,
} from '../../../../components/organisms/CompressFunction';
import {
  APIMETHODS,
  getCountryCodeFromName,
  DocumentPickerTabs,
  notesTagsTypes,
  ORIGINALCONTACTMASTERFIELDS,
  PREFERENCES,
  referenceType,
  Varaitions,
  WINDOWHEIGHT,
} from '../../../../utils/constants';
import {getSponsorCountry, getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';
import {getImageUri} from '../workOrderUtils/WorkOrderUtils';
import {getDynamicPreferences} from '../../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import {fetchSponsorCountryDetails} from '../../../../sqlDatabase/LocalDbComponents/DbSponsor';
import UserAvatar from 'react-native-user-avatar';
import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';


const CancelIcon = require('../../../../assets/Images/AddMain.png');
const SaveIcon = require('../../../../assets/Images/saveLarge.png');
import CloseSVGIcon from '../../../../assets/Images/CloseMain.svg';
import SaveSVGIcon from '../../../../assets/Images/save.svg';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { generateUuiduuidv4 } from '../../../../services/Uuid';
import { addTransactionInUUID, UpdateTransactionIdInUUID, UpdateTransactionInUUID } from '../../../../services/uuidOperations';
import { getTransactionIdFun, insertTransactionFun, UpdateTransactionFun } from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import Environment from '../../../../config/Environment';
import debounce from 'lodash.debounce';
import { getCustDeatils } from '../../../../sqlDatabase/LocalDbComponents/DbCustomer';
import AttachmentDeleteModal from '../../modals/wolistimagemodal/AttachmentDeleteModal';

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
  woNo
}) => {

  const { fontSize, iconSize } = useFontSize();
  const [loading, setLoading] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [description, setdescription] = useState('');
  const [phNum, setPhNum] = useState('');
  const [email, setEmail] = useState('');
  const [contentHeight, setContentHeight] = useState(0);
  const screenHeight = Dimensions.get('window').height;
  const [dataPhoto, setDataPhoto] = useState([{ id: 1, text: 'Image 1' }]);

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
  const [thumbnail, setThumbnail] = React.useState(false);
  const [cameraLoading, setcameraLoading] = React.useState(false);
  const [contactDeleteModal, setContactDeleteModal] = React.useState(false);
  const { handleMediaModal, mediaStatus } = WorkOrderUseContext();
  const [modalReady, setModalReady] = useState(false);
  const phoneInputRef = useRef(null);

  const closeModalAndNavigateBack = () => {
    Keyboard.dismiss();
    handleModalContact();
  };
  let orientation = HandleModeChange();
  const handleFirstName = text => {
    // if(text.endsWith (" ")) return;
    setFirstName(text);
    if (text) {
      setvalidationErrors(prev => ({
        ...prev,
        FirstNamErr: false,
      }));
    }
  };

  const handleLastName = text => {
    // if(text.endsWith (" ")) return;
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

// Inside component:
  const formatPhone = React.useCallback( 
  debounce(async (text) => {
    const rawNumber = text.replace(/[^\d+]/g, '');
    try {
      const sponsorCountry = await getSponsorCountry()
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

  const handleValidation = () => {
    const phoneRegex = /^(\d{3}-\d{3}-\d{4}|\d{10})$/;
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    let isValid = true;
    let phoneError = false;
    let emailError = false;

    // First Name
    const firstNameErr =
      firstName?.trim() === '' &&
      handleMatchedMasterFieldValidation('first_name');
    if (firstNameErr) isValid = false;

    // Last Name
    const lastNameErr =
      lastName?.trim() === '' && handleMatchedMasterFieldValidation('last_name');
    if (lastNameErr) isValid = false;

    // Description
    const descriptionErr =
      description?.trim() === '' && handleMatchedMasterFieldValidation('note');
    if (descriptionErr) isValid = false;

    // Phone & Email Validation
    const rawPhNumber = phNum.replace(/[^\d+]/g, '');
    const isPhoneFilled = !!rawPhNumber?.trim();
    const isEmailFilled = !!email?.trim();
    // const isPhoneValid = phoneRegex.test(rawPhNumber.trim());
    const isEmailValid = emailRegex.test(email.trim());

    if (!isPhoneFilled) {
      phoneError = handleMatchedMasterFieldValidation('telephone');
      if (phoneError) isValid = false;
    } 
    // else if (!isPhoneValid) {
    //   phoneError = true;
    //   isValid = false;
    // }

    if (!isEmailFilled) {
      emailError = handleMatchedMasterFieldValidation('email');
      if (emailError) isValid = false;
    } else if (!isEmailValid) {
      emailError = true;
      isValid = false;
    }

    // Set all validation errors at once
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
      setThumbnail(editData?.picture ?? '');
      const rawPhone = editData.telephone ?? '';
      setPhNum(rawPhone); 
      // ✅ Format the phone number after setting
      if (rawPhone) {
         formatPhone(rawPhone);
      }
    } else {
      setFirstName('');
      setLastName('');
      setPhNum('');
      setEmail('');
      setdescription('');
      setThumbnail('');
    }
  }, [editData]);


  const stripBase64Prefix = (value = "") => {
    return value.replace(/^data:.*;base64,/, "");
  };

  const handleSaveData = async () => {
    Keyboard.dismiss();
  try {
    const validate = handleValidation();
    if (!validate) return;
      const uuidNo = await generateUuiduuidv4();
    const rawTelephone = phNum.replace(/[^\d]/g, '');
    const custDetails = await getCustDeatils(editData?.customer_id ? editData.customer_id : cidNo);
    let custdata = {
      device_local_db_id: 0,
      device_id: referenceType.device_id,
      action: APIMETHODS.POST,
      uuid: uuidNo,
      reference_type: notesTagsTypes.contact,
      customer_id: editData?.customer_id ? editData.customer_id : `${cidNo}`,
      contact_id: editData?.contact_id ? editData.contact_id : 0,
      first_name: `${firstName}`,
      last_name: `${lastName}`,
      telephone: `${rawTelephone}`,
      email: `${email}`,
      note: `${description}`,
      telephone_2: '',
      picture: thumbnail ? thumbnail : null,
      work_order_id: 0,
      customer_interface_number: String(custDetails?.interface_number),
    };
    
    const network = await InternetConnectionCheck();
    const Type = custdata.contact_id === 0 ? 'Add' : 'Edit';

    setLoading(true);
    let responseData;
    try {
      // Step 1: Insert into UUID tracking
      await addTransactionInUUID(custdata, uuidNo);

      const requestUrl = `${Environment.ninePackUrl}/customer/contact/add`;
      await insertTransactionFun(
        'contact',
        Type,
        0,
        network,
        uuidNo,
        requestUrl,
        custdata,
        network
      );
      const transId = await getTransactionIdFun(uuidNo);
      await UpdateTransactionIdInUUID(
        transId[0].transaction_id, uuidNo);

      if (network) {
              try {
        responseData = await CustomerContactAsyn(custdata);
        if (responseData?.success) {
          custdata.contact_id = responseData?.data?.contact_id;
         custdata.name = responseData?.data?.name;

          await UpdateTransactionFun(
             true,
              responseData?.data?.contact_id
              ? Number(responseData?.data?.contact_id)
              : 0,
            uuidNo,
            responseData?.data ? JSON.stringify(responseData?.data) : null
         );

       await UpdateTransactionInUUID(       responseData?.data,
            transId[0].transaction_id,
            uuidNo
        );
        } else {
          throw new Error('Failed to save contact on the server.');
        }
        } catch (apiError) {
          console.error('❌ API Error:', apiError);
        }
      } else {
        // Offline handling
        try {
          const getmaxContactId = await getContactId();
        custdata.contact_id =
 custdata.contact_id || getmaxContactId?.data || 0;
          responseData = {
            success: true,
            data: custdata
          }
        } catch (offlineError) {
          console.error('⚠️ Offline ID Fetch Error:', offlineError);
        }
      }

      // Step 5: Save to local DB
      try {
        await DbContactSave(
          {
            ...custdata,
            picture: custdata?.picture ? stripBase64Prefix(custdata?.picture) : null
          },
          custdata.contact_id,
          Type);
        if(woNo && handlenewPrimaryContact){
        await updateWoPrimaryContact(woNo,custdata.contact_id);
        await updateWorkOrderContactId(woNo, custdata.contact_id);
        }
      } catch (dbError) {
        console.error('💾 Local DB Save Error:', dbError);
      }

      // Step 6: Update UI
      setNewContact({
        ...custdata,
        telephone: phNum, // keep formatted number for UI
      });
      resetFields();
      if (handlenewPrimaryContact) {
        handlenewPrimaryContact(responseData);
        navigation.goBack();
      } else {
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
    ImagePicker.openPicker({
      multiple: false,
      mediaType: 'photo',
    })
      .then(images => { })
      .catch(error => { });
  };
const setContactInfoHandler = async ()=>{
    const sponsorCountry = await getSponsorCountry()
    setCountryCode(sponsorCountry?.callingCode || '1');
    if (editContactModal === true) {
      const data = {
        name: editData?.name,
        first_name: null,
        last_name: null,
      };

      if (data?.name) {
        const parts = data.name.trim().split(" ");
        data.first_name = parts.shift();
        data.last_name = parts.join(" ") || "";
      }
      setFirstName(data?.first_name ?? '');
      setLastName(data?.last_name ?? '');
      // setFirstName(editData?.first_name);
      // setLastName(editData?.last_name);
      const rawPhone = editData.telephone ?? '';
      setPhNum(rawPhone); 
      // ✅ Format the phone number after setting
      if (rawPhone) {
         formatPhone(rawPhone);
      }
      setEmail(editData?.email ?? '');
      setdescription(editData?.note ?? '');
      setThumbnail(editData?.picture ?? '');
    }
}
  useEffect(() => {
  setContactInfoHandler()
  }, [
    editContactModal,
    editData?.first_name,
    editData?.last_name,
    editData?.telephone,
    editData?.email,
    editData?.note,
  ]);


    const getAvatarInitials = (item) => {
    return item?.name?.trim()
      ? item.name
      : `${item?.first_name ?? ''} ${item?.last_name ?? ''}`.trim();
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
    setThumbnail('');
  };

  const handleimgChange = async img => {
    setThumbnail(img?.thumbnail);
    setSelectedDocPickerModalVisible(false);
  };

  const PostAttachmentMedia = async (data, type) => {
    const conpanyId = await getUserFromStorageAsync('companyId');
    if (!data?.uri) {
      return;
    }

    const fileName = data?.uri ? data?.uri.split('/').pop() : '';
    const mimeType = data.uri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
    const imageObj = {
      base64: data.base64,
      fileType: type === DocumentPickerTabs.IMAGE ? mimeType : 'video/mp4',
      fileName: fileName,
    };

    const inpObj = {
      file_type: imageObj.fileType,
      filename: imageObj.fileName,
      content: imageObj.base64,
      created_date: `${new Date()}`
    };

    const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
      'original_' + inpObj.filename,
      inpObj.content,
    );
    const localfileattachmentscompressed = await storeLocalDeviceAttachments(
      inpObj.filename,
      data.base64Compressed,
    );
    let attachmentData = {
      ...inpObj,
      thumbnail: `data:${inpObj.file_type};base64,${data.base64Compressed}`,
      'thumbnail-name': inpObj.filename,
      attachment_name: inpObj.filename,
      file_path: localfileattachmentscompressed,
      original_file_path: localfileattachmentsoriginal,
    };
    setThumbnail(attachmentData?.thumbnail);
    setcameraModalVisible(false);
    setcameraLoading(false);
  };

  const takePicture = async photo => {
    if (photo) {
      try {
        const uri = photo.path;
        const base64Compressed =
          Platform.OS === 'android'
            ? await compressImagefun(uri)
            : await compressContactImagefun(uri);
        const base64Original = await originalImageCompressFun(uri);
        const reqBody = {
          ...photo,
          base64: base64Original?.base64_original,
          base64Compressed: base64Compressed?.base64,
          uri: photo.path,
        };

        const res = await PostAttachmentMedia(
          reqBody,
          DocumentPickerTabs.IMAGE,
        );
        setcameraModalVisible(false);
        setSelectedDocPickerModalVisible(false);
      } catch (error) {}
    }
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
            it =>
              it?.master_field === ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME,
          ).default_value,
        );
        setLastName(
          originalFields?.find(
            it =>
              it?.master_field === ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME,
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
    return showHideFields?.some(
      item =>
        item?.master_field === fieldName &&
        editContactModal === true && (!item?.edit && item?.view)
    );
  }
  const isFirstNameFieldVisible = isFieldVisible(
    ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME,
  );
  const isLastNameFieldVisible = isFieldVisible(
    ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME,
  );
  const isTelephoneFieldVisible = isFieldVisible(
    ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE,
  );
  const isEmailFieldVisible = isFieldVisible(
    ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL,
  );
  const isNoteFieldVisible = isFieldVisible(
    ORIGINALCONTACTMASTERFIELDS.CONTACTNOTE,
  );

  const getFieldLabel = (fieldName, defaultLabel) => {
    return handleMatchedMasterField(fieldName)?.name || defaultLabel;
  };
  const getFieldReq = (fieldName, defaultLabel) => {
    return handlerequiredField(fieldName, true)?.required || defaultLabel;
  };
  const firstInputRef = React.useRef(null);
  React.useEffect(() => {
    if (handleModal && !handleDisabledField(ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME)) {
      setTimeout(() => {
        firstInputRef.current?.focus();
      }, 300);
    }
  }, [handleModal]);

  const iconSizeValue = increaseIconSize(22, iconSize);



// First Name: letters + optional single space
const handleFirstNameChange = text => {
  const filteredText = text
    .replace(/[^A-Za-z ]/g, '')
    .replace(/^\s+/, '')
    .replace(/^([A-Za-z]+) (\w*).*$/, '$1 $2');
  handleFirstName(filteredText);
};



const handleLastNameChange = text => {
  const filteredText = text
    .replace(/[^A-Za-z ]/g, '')
    .replace(/^\s+/, '')
    .replace(/^([A-Za-z]+) (\w*).*$/, '$1 $2');
  handleLastName(filteredText);
};
  const handleProfileDelete = () => {
    setThumbnail('');
    setContactDeleteModal(false);
  };

  const handleContactDeleteModal = () => {
    if (thumbnail) setContactDeleteModal(true);
  };

  const closeContactDeleteModal = () => {
    setContactDeleteModal(false);
  }

  return (
    <View>
      <Modal
        animationType="fade"
        transparent
        visible={handleModal}
        supportedOrientations={['portrait', 'landscape']}
      >
        <View style={styles.overlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{
              flex: 1,
              width: '100%',
              justifyContent: 'center',
              alignItems: 'center',
            }}



          >

            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
              <View style={styles.centerWrapper}
                  onLayout={() => setModalReady(true)}>
              {modalReady && (
                <View style={styles.modalContainer(orientation,modalReady)}>

                  {/* ================= HEADER ================= */}
                  <View style={styles.headerView}>
                    <Text style={styles.headerText(fontSize)}>
                      {editContactModal ? 'Edit Contact' : 'Create Contact'}
                    </Text>

                    <Pressable
                      onPress={() => {
                        closeModalAndNavigateBack();
                        resetFields();
                      }}
                    >
                      <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                    </Pressable>
                  </View>

                {/* ================= AVATAR ================= */}
                <View style={styles.avatarContainer}>
                  <Pressable
                    onPress={handleAttachModal}
                    onLongPress={handleContactDeleteModal}
                    >
                    {thumbnail && thumbnail !== 'null' ? (
                      <Image
                        source={{ uri: getImageUri(thumbnail) }}
                        style={styles.avatar}
                      />
                    ) : editContactModal ? (
                      <UserAvatar
                        size={70}
                        name={getAvatarInitials(editData)}
                        bgColor="#dddddd"
                        textColor="black"
                      />
                    ) : (
                      <Image
                        source={require('../../../../assets/Images/user_circle_outline_main.png')}
                        style={styles.avatar}
                      />
                    )}

                    <View
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        backgroundColor: 'white',
                        borderRadius: 12,
                        padding: 2,
                        elevation: 5,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.2,
                        shadowRadius: 3,
                      }}>
                      <Icon
                        name={
                          thumbnail && thumbnail.includes('base64')
                            ? 'pencil'
                            : 'camera'
                        }
                        size={18}
                        color={'black'}
                      />
                    </View>
                  </Pressable>
                </View>

                  {/* ================= FORM ================= */}
                <KeyboardAwareScrollView
                    enableOnAndroid
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                      paddingBottom: 10,
                    }}
                  >

                    <View style={{ marginTop: 5 }}>

                      {/* ================= FIRST NAME ================= */}
                      {isFirstNameFieldVisible && (
                        <View>
                          <Text
                            style={
                              validationErrors.FirstNamErr
                                ? CreateWoUiStyles.headingTextred(fontSize)
                                : CreateWoUiStyles.headingTextCc(fontSize)
                            }
                          >
                            {validationErrors.FirstNamErr
                              ? 'Please Enter First Name'
                              : getFieldLabel(
                                ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME,
                                'First Name',
                              )}

                            {getFieldReq(
                              ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME,
                              false,
                            ) ? (
                              <Text style={{ color: 'red' }}> *</Text>
                            ) : null}
                          </Text>
                          <View
                            style={[
                              CreateWoUiStyles.CcnameInputView(
                                validationErrors.FirstNamErr,
                              ),
                              styles.fieldDisable(
                                handleDisabledField(
                                  ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME,
                                ),
                              ),
                            ]}
                            pointerEvents={
                              handleDisabledField(
                                ORIGINALCONTACTMASTERFIELDS.CONTACTFIRSTNAME,
                              )
                                ? 'none'
                                : 'auto'
}
                        >
                        <TextInput
                          style={[
                            CreateWoUiStyles.custEquipNbrInput(fontSize),
                            {paddingTop: 8},
                          ]}
                          maxLength={49}
                          placeholder={Strings.MEDIA_FIRST_NAME}
                          onChangeText={handleFirstNameChange}
                          value={firstName}
                          ref={firstInputRef}
                        />
                      </View>
                    </View>
                  )}

                  {/* ================= LAST NAME ================= */}
                  {isLastNameFieldVisible && (
                    <View>
                      <Text
                        style={
                          validationErrors.LastNamErr
                            ? CreateWoUiStyles.headingTextred(fontSize)
                            : CreateWoUiStyles.headingTextCc(fontSize)
                        }
>
                        {validationErrors.LastNamErr
                          ? 'Please Enter Last Name'
                          : getFieldLabel(
                            ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME,
                            'Last Name',
                          )}

                        {getFieldReq(
                          ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME,
                          false,
                        ) ? (
                          <View style={{ flexDirection: 'row' }}>
                            <Text style={{ color: 'red' }}> *</Text>
                          </View>
                        ) : (
                          ''
                        )}
                      </Text>

                      <View
                        style={[CreateWoUiStyles.CcnameInputView(
                          validationErrors.LastNamErr,
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME))
                        ]}
                        pointerEvents={handleDisabledField(ORIGINALCONTACTMASTERFIELDS.CONTACTLASTNAME) ? 'none' : 'auto'}
                        >
                        <TextInput
                          style={[
                            CreateWoUiStyles.custEquipNbrInput(fontSize),
                            {paddingTop: 8},
                          ]}
                          // multiline={true}
                          placeholder={Strings.MEDIA_LAST_NAME}
                            onChangeText={handleLastNameChange} 
                          value={lastName}
                          maxLength={49}
                        />
                      </View>
                    </View>
                  )}

                  {/* Phone */}
                  {isTelephoneFieldVisible && (
                    <View style={{ marginTop: 5 }}>
                      <Text style={CreateWoUiStyles.headingTextCc(fontSize)}>
                        {validationErrors.PhoneErr ? (
                          <Text
                            style={CreateWoUiStyles.headingTextred(fontSize)}>
                            Please Enter Valid Phone Number
                          </Text>
                        ) : (
                          getFieldLabel(
                            ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE,
                            'Phone Number',
                          )
                        )}

                        {getFieldReq(
                          ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE,
                          false,
                        ) ? (
                          <View style={{ flexDirection: 'row' }}>
                            <Text style={{ color: 'red' }}> *</Text>
                          </View>
                        ) : (
                          ''
                        )}
                      </Text>
                      <View
                        style={[CreateWoUiStyles.CcnameInputView(
                          validationErrors.PhoneErr,
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE))
                        ]}
                        pointerEvents={handleDisabledField(ORIGINALCONTACTMASTERFIELDS.CONTACTPHONE) ? 'none' : 'auto'}
                        >
                        <View style={CreateWoUiStyles.textinputIcon}>
                          <Text style={{ fontSize: 16, alignSelf: 'center' }}>
                            {`+${countryCode}`}{' '}
                          </Text>
                          <TextInput
                            ref={phoneInputRef}
                            style={[
                              CreateWoUiStyles.custEquipNbrInput(fontSize),
                              {paddingTop: 8},
                            ]}
                            placeholder={Strings.MEDIA_PHONE_NUMBER}
                            keyboardType="numeric"
                            value={phNum}
                            maxLength={14} 
                            onChangeText={text => {
                              setPhNum(text); // Update state immediately
                              formatPhone(text); // Format & validate live
                            }}
                            returnKeyType='done'
                          />
                        </View>
                      </View>
                    </View>
                  )}

                  {/* Email */}
                  {isEmailFieldVisible && (
                    <View style={{ marginTop: 5 }}>
                      <Text style={CreateWoUiStyles.headingTextCc(fontSize)}>
                        {validationErrors.EmailErr ? (
                          <Text
                            style={CreateWoUiStyles.headingTextred(fontSize)}>
                            Please Enter Valid Email Address
                          </Text>
                        ) : (
                          getFieldLabel(
                            ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL,
                            'Email Address',
                          )
                        )}

                        {getFieldReq(
                          ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL,
                          false,
                        ) ? (
                          <View style={{ flexDirection: 'row' }}>
                            <Text style={{ color: 'red' }}> *</Text>
                          </View>
                        ) : (
                          ''
                        )}
                      </Text>
                      <View
                        style={[CreateWoUiStyles.CcnameInputView(
                          validationErrors.EmailErr,
                        ),
                        styles.fieldDisable(handleDisabledField(ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL))
                        ]}
                        pointerEvents={handleDisabledField(ORIGINALCONTACTMASTERFIELDS.CONTACTEMAIL) ? 'none' : 'auto'}
                        >
                        <TextInput
                          style={[
                            CreateWoUiStyles.custEquipNbrInput(fontSize),
                            {paddingTop: 8},
                          ]}
                          // multiline={true}
                          placeholder={Strings.MEDIA_EMAIL}
                          onChangeText={handleEmail}
                          value={email}
                        />
                      </View>
                    </View>
                  )}

                  {/* Description */}
                  {isNoteFieldVisible && (
                    <View style={{ marginTop: 5 }}>
                      <Text style={CreateWoUiStyles.headingTextCc(fontSize)}>
                        {validationErrors.descriptionErr ? (
                          <Text
                            style={CreateWoUiStyles.headingTextred(fontSize)}>
                            Please Enter Description
                          </Text>
                        ) : (
                          getFieldLabel(
                            ORIGINALCONTACTMASTERFIELDS.CONTACTNOTE,
                            'Description',
                          )
                        )}

                            {getFieldReq(
                              ORIGINALCONTACTMASTERFIELDS.CONTACTNOTE,
                              false,
                            ) ? (
                              <Text style={{ color: 'red' }}> *</Text>
                            ) : null}
                          </Text>

                          <View
                            style={[
                              CreateWoUiStyles.CcnameInputView(
                                validationErrors.descriptionErr,
                              ),
                              styles.fieldDisable(
                                handleDisabledField(
                                  ORIGINALCONTACTMASTERFIELDS.CONTACTNOTE,
                                ),
                              ),
                            ]}
                            pointerEvents={
                              handleDisabledField(
                                ORIGINALCONTACTMASTERFIELDS.CONTACTNOTE,
                              )
                                ? 'none'
                                : 'auto'
                            }
                          >
                            <TextInput
                              style={[
                                CreateWoUiStyles.custEquipNbrInput(fontSize),
                                { paddingTop: 8 },
                              ]}
                              placeholder={Strings.MEDIA_DESCRIPTION}
                              onChangeText={handledescription}
                              value={description}
                              multiline
                            />
                          </View>
                        </View>
                      )}

                    </View>


                  </KeyboardAwareScrollView>

                  {/* ================= FOOTER ================= */}
                  <View style={styles.footerView}>
                    <Pressable
                      style={[
                        styles.button,
                        loading && { opacity: 0.5 },
                      ]}
                      disabled={loading}
                      onPress={() => {
                        closeModalAndNavigateBack();
                        resetFields();
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={styles.buttonText(fontSize)}>
                          {Strings.CANCEL}
                        </Text>
                        <CloseSVGIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </View>
                    </Pressable>

                    <Pressable
                      style={styles.button}
                      onPress={handleSaveData}
                      disabled={loading}
                    >
                      {loading ? (
                        <ActivityIndicator size="small" color={Colors.blue7} />
                      ) : (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Text style={styles.buttonText(fontSize)}>
                            {Strings.SAVE}
                          </Text>
                          <SaveSVGIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </View>
                      )}
                    </Pressable>
                  </View>

                </View>
  )}
              </View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
             {selectedDocPickerModalVisible && (
          <AttachPickerContactModal
            handleAttachPickerModal={() =>
              setSelectedDocPickerModalVisible(false)
            }
            handleAttachPickerCloseModal={selectedDocPickerModalVisible}
            handleimg={handleimgChange}
            handleNextPageNavigation={handleTakeaPhoto}
          />
        )}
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
          />
        )}
        {contactDeleteModal && (<AttachmentDeleteModal
          AttachmentCloseModal={closeContactDeleteModal}
          deleteModal={contactDeleteModal}
          attachmentItem={thumbnail}
          attachType={attachDeleteProp.contactProfile}
          contactProfileDelete={handleProfileDelete}
        />)}
        </View>
      </Modal>
      {mediaStatus && (
        <Modal
          animationType="fade"
          transparent
          supportedOrientations={['portrait', 'landscape']}
          visible={mediaStatus}
        >
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              handleMediaModal();
            }}
            style={styles.overlay}
          >
            <View style={styles.centerWrapper}>
              <View style={styles.mediaModalContainer}>

                {/* ================= HEADER ================= */}
                <View style={styles.headerView}>
                  <Text style={styles.headerText(fontSize)}>
                    Media Upload
                  </Text>
                </View>


                <View style={styles.mediaMainView}>
                  <View style={styles.mediaListView}>
                    <Pressable
                      style={styles.mediaImageView}
                      onPress={handleCameraOpen}
                    >
                      <Text>Camera</Text>
                    </Pressable>

                    <Pressable
                      style={styles.mediaImageView}
                      onPress={handleGalary}
                    >
                      <Text>Image</Text>
                    </Pressable>

                    <View style={{ height: 200, width: '100%' }}>
                      <FlatList
                        data={dataPhoto}
                        renderItem={renderItem}
                        keyExtractor={item => item?.id?.toString()}
                        numColumns={3}
                        contentContainerStyle={styles.container}
                      />
                    </View>
                  </View>

                  <View style={styles.footerViewMedia}>

                    <Pressable
                      style={styles.button}
                      onPress={closeModalAndNavigateBack}
                    >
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
                      style={styles.button}
                      onPress={handleSaveData}
                    >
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
          </Pressable>
        </Modal>
      )}
    </View>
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
},
  /* ================= MODAL CONTAINER ================= */
  modalContainer: (orientation,modalReady) => ({
  backgroundColor: Colors.white,
  width:
    orientation === Varaitions.LANDSCAPE
      ? '60%'
      : '100%',
  alignSelf: 'center',    
  borderRadius: 15,
  paddingVertical: 18,
  paddingHorizontal: 10,
  maxHeight: '92%',
  elevation: 12,
    opacity: modalReady ? 1 : 0,  
}),

  /* ================= HEADER ================= */
  headerView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  headerText: (fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: '#050709',
  }),

  /* ================= AVATAR ================= */
avatarContainer: {
  width: '100%',       // 👈 ADD THIS
  alignItems: 'center',
  justifyContent: 'center',
  marginVertical: 15,
},

  avatar: {
    height: 75,
    width: 75,
    borderRadius: 40,
  },

  avatarEditIconWrapper: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 3,
    elevation: 4,

    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },

  /* ================= FORM SECTION ================= */
  formContainer: {
    marginTop: 5,
  },

  inputWrapper: (hasError) => ({
    borderWidth: 1,
    borderColor: hasError ? 'red' : Colors.gray4,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
    backgroundColor: Colors.white,
  }),

  inputField: (fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    paddingVertical: 6,
  }),

  fieldDisable: (disabled) => ({
    backgroundColor: disabled ? Colors.gray5 : Colors.white,
  }),

  labelText: (fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
  }),

  labelErrorText: (fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: 'red',
  }),

  requiredStar: {
    color: 'red',
  },

  /* ================= PHONE FIELD ================= */
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  countryCodeText: {
    fontSize: 15,
    marginRight: 6,
    color: Colors.black,
  },

  /* ================= FOOTER ================= */
  footerView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },

  button: {
    width: '48%',
    height: 42,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray4,
    backgroundColor: Colors.white,
  },

  buttonPrimary: {
    backgroundColor: Colors.blue7,
    borderColor: Colors.blue7,
  },

  buttonText: (fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
  }),

  buttonTextPrimary: (fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: '#fff',
  }),

  /* ================= MEDIA MODAL ================= */
  mediamodalView: {
    backgroundColor: Colors.white,
    width: 350,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    elevation: 8,
  },

  mediaMainView: {
    marginTop: 10,
  },

  mediaListView: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: 8,
  },

  mediaImageView: {
    height: 100,
    width: 100,
    backgroundColor: Colors.gray5,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },

  footerViewMedia: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    // marginTop: 12,
  },

  /* ================= FLATLIST ITEM ================= */
  container: {
    justifyContent: 'center',
    alignItems: 'center',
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
    height: 100,
    width: 100,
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


});

