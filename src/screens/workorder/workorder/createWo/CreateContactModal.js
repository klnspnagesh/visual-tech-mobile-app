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
  Alert,
  ActivityIndicator,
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
import {
  CustomerContactAsyn,
  getContactId,
} from '../../../../services/CustomerService';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import ImagePicker from 'react-native-image-crop-picker';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import DbContact, {
  DbContactSave,
} from '../../../../sqlDatabase/LocalDbComponents/DbContactSave';
import {
  parsePhoneNumberFromString,
  isValidPhoneNumber,
  isPossiblePhoneNumber,
  getCountryCallingCode,
} from 'libphonenumber-js';
import db from '../../../../sqlDatabase/SqliteMainDb';
import AttachPickerContactModal from '../modals/AttachPickerContactModal';
import CameraModal from '../../../workflow/CameraModal';
import {storeLocalDeviceAttachments} from '../../../../services/LocalDeviceStorage';
import {compressImagefun} from '../../../../components/organisms/CompressFunction';
import {DocumentPickerTabs} from '../../../../utils/constants';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
// import DocumentPicker from 'react-native-document-picker';

const CancelIcon = require('../../../../assets/Images/AddMain.png');
const SaveIcon = require('../../../../assets/Images/save.png');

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

  const {handleMediaModal, mediaStatus} = WorkOrderUseContext();

  const closeModalAndNavigateBack = () => {
    handleModalContact();
    // handleReset();
  };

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
    if (firstName.trim() === '') {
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
    if (lastName.trim() === '') {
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

    // if (description.trim() === '') {
    //   setvalidationErrors(prev => ({
    //     ...prev,
    //     descriptionErr: true,
    //   }));
    //   isValid = false;
    // }
    // else {
    //   setvalidationErrors(prev => ({
    //     ...prev,
    //     descriptionErr: false,
    //   }));
    // }

    // if (!phoneRegex.test(phNum.trim())) {
    //   setvalidationErrors(prev => ({
    //     ...prev,
    //     PhoneErr: true,
    //   }));
    //   isValid = false;
    // } else {
    //   setvalidationErrors(prev => ({
    //     ...prev,
    //     PhoneErr: false,
    //   }));
    // }

    // // Validate Email
    // if (!emailRegex.test(email.trim())) {
    //   setvalidationErrors(prev => ({
    //     ...prev,
    //     EmailErr: true,
    //   }));
    //   isValid = false;
    // } else {
    //   setvalidationErrors(prev => ({
    //     ...prev,
    //     EmailErr: false,
    //   }));
    // }

    const isPhoneValid = phoneRegex.test(phNum.trim());
    const isEmailValid = emailRegex.test(email.trim());

    // Check if both fields are empty
    if (!phNum.trim() && !email.trim()) {
      phoneError = true;
      emailError = true;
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
      telephone: `${phNum}`,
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
      console.error('Error during save operation:', error);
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
      .catch(e => console.log('error in camera', e));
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
              console.error(`No mapping found for country: ${userCountry}`);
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
    // const user = await getUserFromStorageAsync(Strings.EMPID);
    const conpanyId = await getUserFromStorageAsync('companyId');
    if (!data?.uri) {
      console.warn('Invalid data: URI is missing');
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
      thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
      attachment_name: inpObj.filename,
      file_path: localfileattachmentscompressed,
      original_file_path: localfileattachmentsoriginal,
    };

    setThumbnail(attachmentData.thumbnail);
    setcameraModalVisible(false);
  };

  const takePicture = async function (camera) {
    // setLoading(true);
    const options = {quality: 0.1, base64: true};
    const data = await camera.takePictureAsync(options);
    // const metaDataaa = await RNFetchBlob.fs.stat(data.uri);
    //  let metaDataaa = await getImageMetaData(data.uri);
    const base64Compressed = await compressImagefun(data.uri);

    const reqBody = {
      ...data,
      base64Original: data.base64,
      base64Compressed: base64Compressed?.base64,
      uri: data.uri,
    };
    const res = await PostAttachmentMedia(reqBody, DocumentPickerTabs.IMAGE);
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

  // const resetErrFields = () => {
  //   setvalidationErrors({
  //     FirstNamErr: false,
  //     LastNamErr: false,
  //     PhoneErr: false,
  //     EmailErr: false,
  //     descriptionErr: false,
  //   });
  // };

  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity
          onPress={() => {
            closeModalAndNavigateBack();
            resetFields();
          }}
          style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView}>
                <View style={styles.headerView}>
                  <View>
                    <Text style={styles.headerText}>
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

                <View style={{justifyContent: 'center', alignItems: 'center'}}>
                  <TouchableOpacity
                    onPress={() => {
                      handleAttachModal();
                      // handleMediaModal();
                    }}>
                    {thumbnail && thumbnail?.includes('base64') ? (
                      <Image
                        source={{uri: thumbnail}}
                        style={{height: 124, width: 124}}
                      />
                    ) : (
                      <Image
                        source={require('../../../../assets/Images/user_circle_outline_main.png')}
                        style={{height: 128, width: 124}}
                      />
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.UserImageView}></View>

                {/* Create Contact first name view */}
                <View>
                  <View style={CreateWoUiStyles.CcTextInputView}>
                    <Text style={CreateWoUiStyles.headingTextCc(fontSize)}>
                      {validationErrors.FirstNamErr ? (
                        <Text style={CreateWoUiStyles.headingTextred(fontSize)}>
                          Please Enter First Name
                        </Text>
                      ) : (
                        'First Name'
                      )}
                    </Text>
                  </View>
                  <View
                    style={CreateWoUiStyles.CcnameInputView(
                      validationErrors.FirstNamErr,
                    )}>
                    <View style={CreateWoUiStyles.textinputIcon}>
                      <TextInput
                        style={[CreateWoUiStyles.custEquipNbrInput(fontSize)]}
                        multiline={true}
                        placeholder={Strings.MEDIA_FIRST_NAME}
                        onChangeText={handleFirstName}
                        value={firstName}
                      />
                    </View>
                  </View>
                </View>

                {/* Create Contact last name view */}
                <View>
                  <View style={CreateWoUiStyles.CcTextInputView}>
                    <Text style={CreateWoUiStyles.headingTextCc(fontSize)}>
                      {validationErrors.LastNamErr ? (
                        <Text style={CreateWoUiStyles.headingTextred(fontSize)}>
                          Please Enter Last Name
                        </Text>
                      ) : (
                        'Last Name'
                      )}
                    </Text>
                  </View>
                  <View
                    style={CreateWoUiStyles.CcnameInputView(
                      validationErrors.LastNamErr,
                    )}>
                    <View style={CreateWoUiStyles.textinputIcon}>
                      <TextInput
                        style={[CreateWoUiStyles.custEquipNbrInput(fontSize)]}
                        multiline={true}
                        placeholder={Strings.MEDIA_LAST_NAME}
                        onChangeText={handleLastName}
                        value={lastName}
                      />
                    </View>
                  </View>
                </View>

                {/* Create Contact phone number view */}
                <View>
                  <View style={CreateWoUiStyles.CcTextInputView}>
                    <Text style={CreateWoUiStyles.headingTextCc(fontSize)}>
                      {validationErrors.PhoneErr ? (
                        <Text style={CreateWoUiStyles.headingTextred(fontSize)}>
                          Please Enter Valid Phone Number
                        </Text>
                      ) : (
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
                        {`+${countryCode}`} -
                      </Text>
                      <TextInput
                        style={[CreateWoUiStyles.custEquipNbrInput(fontSize)]}
                        multiline={true}
                        placeholder={Strings.MEDIA_PHONE_NUMBER}
                        onChangeText={handlePhNum}
                        value={formattedNumber}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                </View>

                {/* Create Contact Email view */}
                <View>
                  <View style={CreateWoUiStyles.CcTextInputView}>
                    <Text style={CreateWoUiStyles.headingTextCc(fontSize)}>
                      {validationErrors.EmailErr ? (
                        <Text style={CreateWoUiStyles.headingTextred(fontSize)}>
                          Please Enter Valid Email Address
                        </Text>
                      ) : (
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
                        style={[CreateWoUiStyles.custEquipNbrInput(fontSize)]}
                        multiline={true}
                        placeholder={Strings.MEDIA_EMAIL}
                        onChangeText={handleEmail}
                        value={email}
                      />
                    </View>
                  </View>
                </View>

                <View>
                  <View style={CreateWoUiStyles.CcTextInputView}>
                    <Text style={CreateWoUiStyles.headingTextCc(fontSize)}>
                      {/* {validationErrors.descriptionErr ? (
                        <Text style={CreateWoUiStyles.headingTextred(fontSize)}>
                          Please Enter Description.
                        </Text>
                      ) : (
                        'Description'
                      )} */}
                      Description
                    </Text>
                  </View>
                  <View
                    style={CreateWoUiStyles.CcnameInputView(
                      validationErrors.descriptionErr,
                    )}>
                    <View style={CreateWoUiStyles.textinputIcon}>
                      <TextInput
                        style={[CreateWoUiStyles.custEquipNbrInput(fontSize)]}
                        multiline={true}
                        placeholder={Strings.MEDIA_DESCRIPTION}
                        onChangeText={handledescription}
                        value={description}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.footerView}>
                  <View>
                    <CustomButton
                      btnStyle={styles.customBtn}
                      IconUrl={CancelIcon}
                      text={Strings.CANCEL}
                      iconStyle={styles.iconStyle}
                      textStyle={styles.buttonText}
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
        </TouchableOpacity>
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

                  <TouchableOpacity
                    onPress={() => {
                      // handleMediaModal();
                    }}>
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

                    {/* <TouchableOpacity style={{
      height:105,
      width:105,
      backgroundColor:'lightgray',
      justifyContent:'center',
      alignItems:'center',
    }}
    onPress={()=>{handleDocument()}}
    >
      <Text>Document</Text>
      </TouchableOpacity> */}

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
        handleAttachPickerModal={() => setSelectedDocPickerModalVisible(false)}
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
      />
    </View>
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

  pswdmodalView: {
    backgroundColor: Colors.white,
    display: 'flex',
    width: 345,
    borderRadius: 8,
    paddingVertical: '2%',
    paddingHorizontal: '2%',
  },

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
    fontFamily: FontsFamily.ROBOTO,
    fontWeight: '700',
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
    marginTop: 18,
  },

  footerViewMedia: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '100%',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    marginTop: 5,
  },

  customBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: 158,
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.inptContainerColor,
    height: 36,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.black,
  },

  iconStyle: {
    tintColor: Colors.black,
    transform: [{rotate: '45deg'}],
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
    width: 20,
    height: 20,
  },

  MediaView: {
    height: 105,
    width: 105,
    backgroundColor: 'red',
  },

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
