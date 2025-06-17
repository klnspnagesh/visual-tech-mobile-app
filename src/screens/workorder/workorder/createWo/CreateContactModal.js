import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  TextInput,
  FlatList,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import React, {useEffect, useState} from 'react';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  LettersSpacing,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import CreateWoUiStyles from './CreateWoUiStyles';
import {useFontSize} from '../../../../components/FontSizeContext';
import CustomButton from '../../../../components/atoms/CustomButton';
import Strings from '../../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  CustomerContactAsyn,
  getContactId,
} from '../../../../services/CustomerService';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import ImagePicker from 'react-native-image-crop-picker';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import {DbContactSave} from '../../../../sqlDatabase/LocalDbComponents/DbContactSave';
import {
  parsePhoneNumberFromString,
  isValidPhoneNumber,
  getCountryCallingCode,
} from 'libphonenumber-js';
import db from '../../../../sqlDatabase/SqliteMainDb';
import AttachPickerContactModal from '../modals/AttachPickerContactModal';
import CameraModal from '../../../workflow/CameraModal';
import {storeLocalDeviceAttachments} from '../../../../services/LocalDeviceStorage';
import {
  compressContactImagefun,
  compressImagefun,
  originalImageCompressFun,
} from '../../../../components/organisms/CompressFunction';
import {
  DocumentPickerTabs,
  PREFERENCES,
  Varaitions,
  WINDOWHEIGHT,
} from '../../../../utils/constants';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {convertToBase64, getImageUri} from '../workOrderUtils/WorkOrderUtils';
import {getDynamicPreferences} from '../../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

const CancelIcon = require('../../../../assets/Images/AddMain.png');
const SaveIcon = require('../../../../assets/Images/saveLarge.png');

const CreateContactModal = ({
  handleModalContact,
  handleModal,
  cidNo,
  setNewContact,
  contactObj,
  editContactModal,
  editData,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [description, setdescription] = useState('');
  const [phNum, setPhNum] = useState('');
  const [email, setEmail] = useState('');
  const [custContacts, setcustContacts] = useState('');
  const [dataPhoto, setDataPhoto] = useState([{id: 1, text: 'Image 1'}]);
  const [rowEffected, setRowEffected] = useState(false);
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
  const [formattedNumber, setFormattedNumber] = useState('');
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [thumbnail, setThumbnail] = React.useState(false);
  const [cameraLoading, setcameraLoading] = React.useState(false);
  const {handleMediaModal, mediaStatus} = WorkOrderUseContext();

  const closeModalAndNavigateBack = () => {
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

  const countryNameToCodeMap = {
    Canada: 'CA',
    India: 'IN',
    USA: 'US',
    UK: 'GB',
    Australia: 'AU',
    Brazil: 'BR',
    China: 'CN',
    France: 'FR',
    Germany: 'DE',
    Italy: 'IT',
    Japan: 'JP',
    Mexico: 'MX',
    Russia: 'RU',
    'South Africa': 'ZA',
    Spain: 'ES',
    'United Arab Emirates': 'AE',
  };

  const handlePhNum = text => {
    const rawNumber = text.replace(/[^\d+]/g, ''); // Strip non-numeric characters, except '+' for the country code.

    try {
      const parsedNumber = parsePhoneNumberFromString(
        rawNumber,
        countryNameToCodeMap[country],
      ); // Default country as 'US' (can be dynamic)

      const isValid = isValidPhoneNumber(parsedNumber.number);
      if (parsedNumber && isValid) {
        let formatted = parsedNumber.formatInternational(); // Format the phone number to international format

        // Split the formatted number by the first space into country code and local number
        const [countryCode, ...localNumberParts] = formatted.split(' ');

        // Join the local number parts back into a single string (e.g., "170 12 34567585")
        let localNumber = localNumberParts.join(' ');

        // Replace spaces with hyphens in the local number part only
        localNumber = localNumber.replace(/\s+/g, '-'); // Replace spaces with hyphens

        // Combine the country code with the formatted local number
        // let formattedNumber = `${localNumber}`;
        setFormattedNumber(localNumber); // If invalid, just set the raw number
      } else {
        setFormattedNumber(rawNumber); // If invalid, just set the raw number
      }
    } catch (e) {
      setFormattedNumber(rawNumber); // If error occurs, just set the raw number
    }

    setPhNum(text);
    if (text) {
      setvalidationErrors(prev => ({
        ...prev,
        PhoneErr: false,
      }));
    }
  };

  const handleEmail = text => {
    setEmail(text);
    if (text) {
      setvalidationErrors(prev => ({
        ...prev,
        EmailErr: false,
      }));
    }
  };

  const handleValidation = () => {
    const phoneRegex = /^(\d{3}-\d{3}-\d{4}|\d{10})$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    let isValid = true;
    let phoneError = false;
    let emailError = false;

    // Validate First Name
    if (
      firstName.trim() === '' &&
      handleMatchedMasterFieldValidation('first_name')
    ) {
      setvalidationErrors(prev => ({
        ...prev,
        FirstNamErr: true,
      }));
      isValid = false;
    } else {
      setvalidationErrors(prev => ({
        ...prev,
        FirstNamErr: false,
      }));
    }

    // Validate Last Name
    if (
      lastName.trim() === '' &&
      handleMatchedMasterFieldValidation('last_name')
    ) {
      setvalidationErrors(prev => ({
        ...prev,
        LastNamErr: true,
      }));
      isValid = false;
    } else {
      setvalidationErrors(prev => ({
        ...prev,
        LastNamErr: false,
      }));
    }

    if (
      description.trim() === '' &&
      handleMatchedMasterFieldValidation('note')
    ) {
      setvalidationErrors(prev => ({
        ...prev,
        descriptionErr: true,
      }));
      isValid = false;
    } else {
      setvalidationErrors(prev => ({
        ...prev,
        descriptionErr: false,
      }));
    }

    const isPhoneValid = phoneRegex.test(phNum.trim());
    const isEmailValid = emailRegex.test(email.trim());

    // Check if both fields are empty
    console.log(handleMatchedMasterFieldValidation('telephone'), 'telephone');
    if (!phNum.trim() && !email.trim()) {
      phoneError = handleMatchedMasterFieldValidation('telephone')
        ? true
        : false;
      emailError = handleMatchedMasterFieldValidation('email') ? true : false;
      isValid = false;
    } else {
      // Validate phone number if it's not empty
      if (phNum.trim() && !isPhoneValid) {
        phoneError = true;
        isValid = false;
      }

      // Validate email if it's not empty
      if (email.trim() && !isEmailValid) {
        emailError = true;
        isValid = false;
      }
    }

    setvalidationErrors(prev => ({
      ...prev,
      PhoneErr: phoneError,
      EmailErr: emailError,
    }));

    return isValid;
  };

  const handleReset = () => {
    setvalidationErrors({
      FirstNamErr: false,
      LastNamErr: false,
      PhoneErr: false,
      EmailErr: false,
    });

    setEmail('');
    setFirstName('');
    setPhNum('');
    setLastName('');
  };

  useEffect(() => {
    if (editData !== undefined && Object?.keys(editData).length > 0) {
      setFirstName(editData.first_name ?? '');
      setLastName(editData.last_name ?? '');
      setPhNum(editData.telephone ?? '');
      setEmail(editData.email ?? '');
      setdescription(editData.note ?? '');
      setFormattedNumber(editData.telephone ?? '');
      setThumbnail(editData?.picture ?? '');
    } else {
      setFirstName('');
      setLastName('');
      setPhNum('');
      setEmail('');
      setdescription('');
      setFormattedNumber('');
      setThumbnail('');
    }
  }, [editData]);

  const handleSaveData = async () => {
    let validate = handleValidation();
    if (!validate) return;

    let custdata = {
      customer_id: editData?.customer_id ? editData.customer_id : `${cidNo}`,
      contact_id: editData?.contact_id ? editData.contact_id : 0,
      first_name: `${firstName}`,
      last_name: `${lastName}`,
      address: '',
      address_2: '',
      city: '',
      state: '',
      zip_code: '',
      telephone: `${formattedNumber}`,
      email: `${email}`,
      note: `${description}`,
      telephone_2: '',
      country: '',
      picture: `${thumbnail}`,
      contacts_additional_fields: {},
    };

    const network = await InternetConnectionCheck();
    let Type = custdata.contact_id === 0 ? 'Add' : 'Edit';

    try {
      setLoading(true); // Show loading spinner

      if (network) {
        const responseData = await CustomerContactAsyn(custdata);

        if (responseData?.success) {
          custdata.contact_id = responseData?.data?.contact_id; // Update with server-provided ID
          custdata.name = responseData?.data?.name;
        } else {
          throw new Error('Failed to save contact on the server.');
        }
      } else {
        const getmaxContactId = await getContactId();
        custdata.contact_id = custdata.contact_id || getmaxContactId?.data; // Use max contact ID for offline case
      }

      // Save data to local database
      const resContactSave = await DbContactSave(
        custdata,
        custdata.contact_id,
        Type,
      );

      setNewContact(custdata);
      resetFields();

      closeModalAndNavigateBack();
    } catch (error) {
    } finally {
      setLoading(false); // Hide loading spinner
    }
  };

  const renderItem = ({item}) => {
    return (
      <TouchableOpacity style={styles.item}>
        <Text>{item.text}</Text>
      </TouchableOpacity>
    );
  };

  const handleCameraOpen = () => {
    ImagePicker.openCamera({
      width: 300,
      height: 400,
      cropping: true,
    })
      .then(res => {})
      .catch();
  };

  const handleGalary = () => {
    ImagePicker.openPicker({
      multiple: false,
      mediaType: 'photo',
    })
      .then(images => {})
      .catch(error => {});
  };

  useEffect(() => {
    if (editContactModal === true) {
      setFirstName(editData?.first_name);
      setLastName(editData?.last_name);
      setPhNum(editData?.telephone);
      setEmail(editData?.email);
      setdescription(editData?.note);
      setFormattedNumber(editData?.telephone);
      setThumbnail(editData?.picture);
    }
  }, [
    editContactModal,
    editData?.first_name,
    editData?.last_name,
    editData?.telephone,
    editData?.email,
    editData?.note,
  ]);

  useEffect(() => {
    getSpecificUserDetails();
  }, []);

  const getSpecificUserDetails = () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM sponsor where sponsor_id =?',
        [1],
        (_, results) => {
          if (results.rows.length > 0) {
            let techDetails = [];
            for (let i = 0; i < results.rows.length; i++) {
              techDetails.push(results.rows.item(i));
            }
            const userCountry = techDetails[0].country; // Full country name like 'Canada', 'India', etc.
            setCountry(userCountry);
            // Get the ISO country code from the mapping
            const countryCode = countryNameToCodeMap[userCountry];
            if (countryCode) {
              const callingCode = getCountryCallingCode(countryCode); // Retrieve calling code dynamically
              setCountryCode(callingCode);
            } else {
            }
          }
        },
        (_, error) => {},
      );
    });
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
    setFormattedNumber('');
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
      // thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
      attachment_name: inpObj.filename,
      file_path: localfileattachmentscompressed,
      original_file_path: localfileattachmentsoriginal,
    };

    setThumbnail(attachmentData.thumbnail);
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
      } catch (error) {}
    }
  };

  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };

  const handleAttachModal = () => {
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };
  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };

  const fetchAndSetPreferences = async type => {
    try {
      console.log(type, 'getData>>>>>>>>>');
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
      console.log(originalFields, 'originalFields>>>>>>>');
      setShowHideFields(originalFields);
      if (!editContactModal) {
        setFirstName(
          originalFields?.find(it => it?.master_field === 'first_name')
            .default_value,
        );
        setLastName(
          originalFields?.find(it => it?.master_field === 'last_name')
            .default_value,
        );
        setFormattedNumber(
          originalFields?.find(it => it?.master_field === 'telephone')
            .default_value,
        );
        setEmail(
          originalFields?.find(it => it?.master_field === 'email')
            .default_value,
        );
        setdescription(
          originalFields?.find(it => it?.master_field === 'note').default_value,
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

  // Helper
  const handleMatchedMasterField = fieldName => {
    return showHideFields?.find(item => item?.master_field === fieldName);
  };

  const handleMatchedMasterFieldValidation = fieldName => {
    const item = showHideFields?.find(item => item?.master_field === fieldName);
    return (
      (editContactModal === true && item?.edit) ||
      (editContactModal === false && item?.create && item?.required)
    );
  };

  const isFieldVisible = fieldName =>
    showHideFields?.some(
      item =>
        item?.master_field === fieldName &&
        ((editContactModal === true && item?.edit) ||
          (editContactModal === false && item?.create)),
    );

  const isFirstNameFieldVisible = isFieldVisible('first_name');
  const isLastNameFieldVisible = isFieldVisible('last_name');
  const isTelephoneFieldVisible = isFieldVisible('telephone');
  const isEmailFieldVisible = isFieldVisible('email');
  const isNoteFieldVisible = isFieldVisible('note');

  return (
    console.log(editContactModal, 'editContactModal'),
    (
      <View>
        <Modal
          animationType="fade"
          transparent={true}
          propagateSwipe={true}
          visible={handleModal}>
          <View style={styles.modalfirst}>
            <View style={styles.centeredView}>
              <TouchableWithoutFeedback
                style={styles.pswdmodalView(orientation)}>
                <View style={styles.pswdmodalView(orientation)}>
                  <View style={styles.headerView}>
                    {console.log(editContactModal, 'editContactModal>>>>>')}
                    <View>
                      <Text style={styles.headerText(fontSize)}>
                        {editContactModal ? 'Edit Contact' : 'Create Contact'}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => {
                        closeModalAndNavigateBack();
                        resetFields();
                      }}>
                      <Image
                        source={require('../../../../assets/Images/Overlay_Close.png')}
                        style={styles.imageline(iconSize)}
                      />
                    </TouchableOpacity>
                  </View>

                  <View
                    style={{justifyContent: 'center', alignItems: 'center'}}>
                    <TouchableOpacity
                      onPress={handleAttachModal}
                      style={{position: 'relative'}}>
                      {/* Display User Image or Default Placeholder */}
                      {thumbnail ? (
                        <Image
                          source={{
                            uri: getImageUri(thumbnail),
                          }}
                          style={styles.ThumbView}
                        />
                      ) : (
                        <Image
                          source={require('../../../../assets/Images/user_circle_outline_main.png')}
                          style={styles.OutlineView}
                        />
                      )}

                      {/* Conditional Icon: Edit if Thumbnail Exists, Camera Otherwise */}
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
                          shadowOffset: {width: 0, height: 2},
                          shadowOpacity: 0.2,
                          shadowRadius: 3,
                          transform:
                            thumbnail && thumbnail.includes('base64')
                              ? []
                              : [{translateY: -2}],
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
                    </TouchableOpacity>
                  </View>
                  {console.log(
                    handleMatchedMasterField('first_name'),
                    'yrwdhfhdff',
                  )}
                  <View style={styles.UserImageView}></View>
                  <ScrollView>
                    {/* Create Contact first name view */}
                    {console.log(showHideFields, 'showHideFields>>>>>>>>')}
                    <View>
                      {isFirstNameFieldVisible && (
                        <View style={{marginTop: 5}}>
                          <Text
                            style={
                              validationErrors.FirstNamErr
                                ? CreateWoUiStyles.headingTextred(fontSize)
                                : CreateWoUiStyles.headingTextCc(fontSize)
                            }>
                            {validationErrors.FirstNamErr
                              ? 'Please Enter First Name'
                              : handleMatchedMasterField('first_name')?.name ||
                                'First Name'}
                          </Text>

                          <View
                            style={CreateWoUiStyles.CcnameInputView(
                              validationErrors.FirstNamErr,
                            )}>
                            <View style={CreateWoUiStyles.textinputIcon}>
                              <TextInput
                                style={CreateWoUiStyles.custEquipNbrInput(
                                  fontSize,
                                )}
                                multiline
                                placeholder={Strings.MEDIA_FIRST_NAME}
                                onChangeText={handleFirstName}
                                value={firstName}
                              />
                            </View>
                          </View>
                        </View>
                      )}
                    </View>

                    {/* Create Contact last name view */}
                    {isLastNameFieldVisible && (
                      <View style={{marginTop: 5}}>
                        <Text
                          style={
                            validationErrors.LastNamErr
                              ? CreateWoUiStyles.headingTextred(fontSize)
                              : CreateWoUiStyles.headingTextCc(fontSize)
                          }>
                          {validationErrors.LastNamErr
                            ? 'Please Enter Last Name'
                            : handleMatchedMasterField('last_name')?.name ||
                              'Last Name'}
                        </Text>

                        <View
                          style={CreateWoUiStyles.CcnameInputView(
                            validationErrors.LastNamErr,
                          )}>
                          <View style={CreateWoUiStyles.textinputIcon}>
                            <TextInput
                              style={CreateWoUiStyles.custEquipNbrInput(
                                fontSize,
                              )}
                              multiline
                              placeholder={Strings.MEDIA_LAST_NAME}
                              onChangeText={handleLastName}
                              value={lastName}
                            />
                          </View>
                        </View>
                      </View>
                    )}

                    {/* Create Contact phone number view */}
                    {isTelephoneFieldVisible && (
                      <View style={{marginTop: 5}}>
                        <View>
                          <Text
                            style={CreateWoUiStyles.headingTextCc(fontSize)}>
                            {validationErrors.PhoneErr ? (
                              <Text
                                style={CreateWoUiStyles.headingTextred(
                                  fontSize,
                                )}>
                                Please Enter Valid Phone Number
                              </Text>
                            ) : (
                              handleMatchedMasterField('telephone')?.name ||
                              'Phone Number'
                            )}
                          </Text>
                        </View>

                        <View
                          style={CreateWoUiStyles.CcnameInputView(
                            validationErrors.PhoneErr,
                          )}>
                          <View style={CreateWoUiStyles.textinputIcon}>
                            <Text style={{fontSize: 16, alignSelf: 'center'}}>
                              {`+${countryCode}`} -{' '}
                            </Text>
                            <TextInput
                              style={CreateWoUiStyles.custEquipNbrInput(
                                fontSize,
                              )}
                              multiline
                              placeholder={Strings.MEDIA_PHONE_NUMBER}
                              onChangeText={handlePhNum}
                              value={formattedNumber}
                              keyboardType="numeric"
                            />
                          </View>
                        </View>
                      </View>
                    )}

                    {/* Create Contact Email view */}
                    {isEmailFieldVisible && (
                      <View style={{marginTop: 5}}>
                        <View>
                          <Text
                            style={CreateWoUiStyles.headingTextCc(fontSize)}>
                            {validationErrors.EmailErr ? (
                              <Text
                                style={CreateWoUiStyles.headingTextred(
                                  fontSize,
                                )}>
                                Please Enter Valid Email Address
                              </Text>
                            ) : (
                              handleMatchedMasterField('email')?.name ||
                              'Email Address'
                            )}
                          </Text>
                        </View>

                        <View
                          style={CreateWoUiStyles.CcnameInputView(
                            validationErrors.EmailErr,
                          )}>
                          <View style={CreateWoUiStyles.textinputIcon}>
                            <TextInput
                              style={CreateWoUiStyles.custEquipNbrInput(
                                fontSize,
                              )}
                              multiline
                              placeholder={Strings.MEDIA_EMAIL}
                              onChangeText={handleEmail}
                              value={email}
                            />
                          </View>
                        </View>
                      </View>
                    )}

                    {isNoteFieldVisible && (
                      <View style={{marginTop: 5}}>
                        <View>
                          <Text
                            style={CreateWoUiStyles.headingTextCc(fontSize)}>
                            {validationErrors.descriptionErr ? (
                              <Text
                                style={CreateWoUiStyles.headingTextred(
                                  fontSize,
                                )}>
                                Please Enter Description
                              </Text>
                            ) : (
                              handleMatchedMasterField('note')?.name ||
                              'Description'
                            )}
                          </Text>
                        </View>
                        {/* <View>
                          <Text
                            style={CreateWoUiStyles.headingTextCc(fontSize)}>
                            {handleMatchedMasterField('note')?.name ||
                              'Description'}
                          </Text>
                        </View> */}
                        <View
                          style={CreateWoUiStyles.CcnameInputView(
                            validationErrors.descriptionErr,
                          )}>
                          <View style={CreateWoUiStyles.textinputIcon}>
                            <TextInput
                              style={[
                                CreateWoUiStyles.custEquipNbrInput(fontSize),
                              ]}
                              multiline={true}
                              placeholder={Strings.MEDIA_DESCRIPTION}
                              onChangeText={handledescription}
                              value={description}
                            />
                          </View>
                        </View>
                      </View>
                    )}
                  </ScrollView>
                  <View style={styles.footerView}>
                    <View>
                      <CustomButton
                        btnStyle={styles.customBtn}
                        IconUrl={CancelIcon}
                        text={Strings.CANCEL}
                        iconStyle={styles.iconStyle}
                        textStyle={{
                          fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                          letterSpacing: 0.5,
                        }}
                        onClick={() => {
                          closeModalAndNavigateBack();
                          resetFields();
                        }}
                      />
                    </View>
                    <View>
                      <CustomButton
                        btnStyle={styles.customBtn}
                        IconUrl={loading ? '' : SaveIcon}
                        text={
                          loading ? (
                            <ActivityIndicator
                              size="small"
                              color={Colors.blue7}
                            />
                          ) : (
                            Strings.SAVE
                          )
                        }
                        iconStyle={styles.iconSaveStyle}
                        textStyle={styles.buttonText(fontSize)}
                        onClick={() => handleSaveData()}
                      />
                    </View>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </View>
        </Modal>

        {/* camera modal  */}
        {mediaStatus && (
          <Modal
            animationType="fade"
            transparent={true}
            propagateSwipe={true}
            visible={handleModal}>
            <TouchableOpacity
              onPress={() => {
                handleMediaModal();
              }}
              style={styles.modalfirst}>
              <View style={styles.centeredView}>
                <View style={styles.mediamodalView}>
                  <View style={styles.headerView}>
                    <View>
                      <Text style={styles.headerText(fontSize)}>
                        Media Upload
                      </Text>
                    </View>

                    <TouchableOpacity onPress={() => {}}>
                      <Image
                        source={require('../../../../assets/Images/Overlay_Close.png')}
                        style={styles.imageline(iconSize)}
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.mediaMainView}>
                    <View style={styles.mediaListView}>
                      <TouchableOpacity
                        style={styles.mediaImageView}
                        onPress={() => {
                          handleCameraOpen();
                        }}>
                        <Text>Camera</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.mediaImageView}
                        onPress={() => {
                          handleGalary();
                        }}>
                        <Text>Image</Text>
                      </TouchableOpacity>

                      <View style={{height: '69.5%'}}>
                        <FlatList
                          data={dataPhoto}
                          renderItem={renderItem}
                          keyExtractor={item => item.id.toString()}
                          numColumns={3}
                          contentContainerStyle={styles.container}
                        />
                      </View>
                    </View>

                    <View style={styles.footerViewMedia}>
                      <View>
                        <CustomButton
                          btnStyle={styles.customBtn}
                          IconUrl={CancelIcon}
                          text={Strings.CANCEL}
                          iconStyle={styles.iconStyle}
                          textStyle={styles.buttonText(fontSize)}
                          onClick={closeModalAndNavigateBack}
                        />
                      </View>
                      <View>
                        <CustomButton
                          btnStyle={styles.customBtn}
                          IconUrl={SaveIcon}
                          text={Strings.SAVE_AND_UPLOAD}
                          iconStyle={styles.iconSaveStyle}
                          textStyle={styles.buttonText(fontSize)}
                          onClick={() => handleSaveData()}
                        />
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </Modal>
        )}
        <AttachPickerContactModal
          handleAttachPickerModal={() =>
            setSelectedDocPickerModalVisible(false)
          }
          handleAttachPickerCloseModal={selectedDocPickerModalVisible}
          handleimg={handleimgChange}
          handleNextPageNavigation={handleTakeaPhoto}
        />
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
      </View>
    )
  );
};

export default CreateContactModal;

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },

  SubtitleLogout: {
    fontSize: FontsValues.SMALLMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.gray1,
    textAlign: alignProps.ITEMSCENTER,
  },

  pswdmodalView: orientation => ({
    backgroundColor: Colors.white,
    display: 'flex',
    // width: 345,
    height:
      orientation === Varaitions.LANDSCAPE ? (WINDOWHEIGHT * 40) / 100 : '78%',
    width: orientation === Varaitions.LANDSCAPE ? '47.4%' : '90%',
    borderRadius: 8,
    paddingVertical: '2%',
    paddingHorizontal: '2%',
  }),

  mediamodalView: {
    backgroundColor: Colors.white,
    display: 'flex',
    width: 345,
    borderRadius: 8,
    paddingVertical: '2%',
    paddingHorizontal: '2%',
  },

  centeredView: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },

  headerView: {
    display: 'flex',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: 'center',
    flexDirection: 'row',
  },

  headerText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    // fontWeight: '700',
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    lineHeight: 21,
    color: '#050709',
  }),

  imageline: iconSize => ({
    width: increaseIconSize(IconSizes.SEMILARGE, iconSize),
    height: increaseIconSize(IconSizes.SEMILARGE, iconSize),
  }),

  UserImageView: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },

  UserImage: iconSize => ({
    height: increaseIconSize(128, iconSize),
    width: increaseIconSize(128, iconSize),
  }),

  footerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 36,
    width: '100%',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 5,
  },

  footerViewMedia: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '100%',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
  },

  customBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: 158,
    alignSelf: alignProps.ITEMSCENTER,
    // backgroundColor: Colors.inptContainerColor,
    height: 30,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderBottomWidth: 3,
    borderWidth: 1,
    borderColor: Colors.gray4,
  },

  iconStyle: {
    tintColor: Colors.black,
    transform: [{rotate: '45deg'}],
    height: 18,
    width: 18,
    marginTop: 2,
  },

  buttonText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    paddingLeft: 10,
  }),

  iconSaveStyle: {
    tintColor: Colors.black,
    width: 18,
    height: 18,
    marginLeft: 3,
  },

  MediaView: {
    height: 105,
    width: 105,
    backgroundColor: 'red',
  },
  ThumbView: {height: 65, width: 65, borderRadius: 35},
  OutlineView: {height: 65, width: 65},
  container: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  item: {
    width: 105,
    height: 105,
    backgroundColor: 'yellow',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    margin: 4,
  },

  mediaMainView: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 5,
  },

  mediaListView: {
    display: 'flex',
    justifyContent: JustifyContentProps.SPACEAROUND,
    alignItems: alignProps.ITEMSCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    width: '100%',
    flexWrap: 'wrap',
    gap: 6,
  },

  mediaImageView: {
    height: 105,
    width: 105,
    backgroundColor: 'lightgray',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
});
