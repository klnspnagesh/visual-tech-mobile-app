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
  KeyboardAvoidingView,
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
import {getContactList} from '../../../../services/CreateWoService';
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
  });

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

  const handlePhNum = text => {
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

  // const handleValidation = () => {
  //   let isValid = true;

  //   if (firstName === '') {
  //     setvalidationErrors(prev => ({
  //       ...prev,
  //       FirstNamErr: true,
  //     }));
  //     isValid = false;
  //   } else {
  //     setvalidationErrors(prev => ({
  //       ...prev,
  //       FirstNamErr: false,
  //     }));
  //   }

  //   if (lastName === '') {
  //     setvalidationErrors(prev => ({
  //       ...prev,
  //       LastNamErr: true,
  //     }));
  //     isValid = false;
  //   } else {
  //     setvalidationErrors(prev => ({
  //       ...prev,
  //       LastNamErr: false,
  //     }));
  //   }

  //   if (phNum === '') {
  //     setvalidationErrors(prev => ({
  //       ...prev,
  //       PhoneErr: true,
  //     }));
  //     isValid = false;
  //   } else {
  //     setvalidationErrors(prev => ({
  //       ...prev,
  //       PhoneErr: false,
  //     }));
  //   }

  //   if (email === '') {
  //     setvalidationErrors(prev => ({
  //       ...prev,
  //       EmailErr: true,
  //     }));
  //     isValid = false;
  //   } else {
  //     setvalidationErrors(prev => ({
  //       ...prev,
  //       EmailErr: false,
  //     }));
  //   }

  //   return isValid;
  // };

  const handleValidation = () => {
    const phoneRegex = /^[0-9]{10}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    let isValid = true;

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

    // Validate Phone Number
    if (!phoneRegex.test(phNum.trim())) {
      setvalidationErrors(prev => ({
        ...prev,
        PhoneErr: true,
      }));
      isValid = false;
    } else {
      setvalidationErrors(prev => ({
        ...prev,
        PhoneErr: false,
      }));
    }

    // Validate Email
    if (!emailRegex.test(email.trim())) {
      setvalidationErrors(prev => ({
        ...prev,
        EmailErr: true,
      }));
      isValid = false;
    } else {
      setvalidationErrors(prev => ({
        ...prev,
        EmailErr: false,
      }));
    }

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

  // useEffect(() => {
  //   if (contactObj !== undefined && Object?.keys(contactObj).length > 0) {
  //     setFirstName(contactObj.name ?? '');
  //     setLastName(contactObj.name ?? '');
  //     setPhNum(contactObj.telephone ?? '');
  //     setEmail(contactObj.email ?? '');
  //   } else {
  //     setFirstName('');
  //     setLastName('');
  //     setPhNum('');
  //     setEmail('');
  //   }
  // }, [contactObj]);

  useEffect(() => {
    if (editData !== undefined && Object?.keys(editData).length > 0) {
      setFirstName(editData.name ?? '');
      setLastName(editData.name ?? '');
      setPhNum(editData.telephone ?? '');
      setEmail(editData.email ?? '');
    } else {
      setFirstName('');
      setLastName('');
      setPhNum('');
      setEmail('');
    }
  }, [editData]);

  // useEffect(() => {

  //   if (Object?.keys(contactObj)?.length > 0) {
  //     setFirstName(contactObj?.name);
  //     setLastName(contactObj?.name);
  //     setPhNum(contactObj?.telephone);
  //     setEmail(contactObj?.email);
  //   }
  // }, [contactObj]);

  const handleSaveData = async () => {
    let validate = handleValidation();
    let resContactSave;
    if (validate) {
      const custdata = {
        // customer_id: `${cidNo}`,
        customer_id: editData?.customer_id ? editData?.customer_id : `${cidNo}`,
        contact_id: editData?.contact_id ? editData?.contact_id : 0,
        name: `${firstName}`,
        address: '',
        address_2: '',
        city: '',
        state: '',
        zip_code: '',
        telephone: `${phNum}`,
        email: `${email}`,
        note: '',
        telephone_2: '',
        country: '',
        contacts_additional_fields: {},
      };

      const network = await InternetConnectionCheck();
      let responseData = {};
      let Type;
      if (custdata.contact_id === 0) {
        Type = 'Add';
      } else {
        Type = 'Edit';
      }
      // if (network) {
      //   setLoading(true);
      //   responseData = await CustomerContactAsyn(custdata);

      //   custdata.contact_id = responseData?.data?.contact_id;

      //   const resContactSave = await DbContactSave(
      //     custdata,
      //     responseData?.data?.contact_id, //needmax contact id +1
      //     Type,
      //   );
      //   // setcustContacts(responseData?.data);
      //   // if (responseData.success) {
      // } else {
      //   const getmaxContactId = await getContactId();

      //   custdata.contact_id = getmaxContactId?.data;

      //   const resContactSave = await DbContactSave(
      //     custdata,
      //     custdata.contact_id, //needmax contact id +1
      //     Type,
      //   );
      // }

      try {
        setLoading(true); // Show loader before making the API call

        if (network) {
          const responseData = await CustomerContactAsyn(custdata);

          custdata.contact_id = responseData?.data?.contact_id;

          const resContactSave = await DbContactSave(
            custdata,
            responseData?.data?.contact_id, // need max contact id +1
            Type,
          );
        } else {
          const getmaxContactId = await getContactId();

          custdata.contact_id = getmaxContactId?.data;

          const resContactSave = await DbContactSave(
            custdata,
            custdata.contact_id, // need max contact id +1
            Type,
          );
        }

        // Show success spinner after saving
        setSuccess(true);

        // Hide success spinner after a delay (optional)
        setTimeout(() => setSuccess(false), 1000); // spinner shows for 3 seconds
        setNewContact(custdata);
        // // }
        setFirstName('');
        setLastName('');
        setPhNum('');
        setEmail('');
        closeModalAndNavigateBack();
      } catch (error) {
        console.error('Error during API call:', error);
      } finally {
        setLoading(false); // Hide initial loading spinner after API call is completed
      }

      // setNewContact(custdata);
      // // // }
      // setFirstName('');
      // setLastName('');
      // setPhNum('');
      // setEmail('');
      // closeModalAndNavigateBack();
      // handleReset();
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
      setFirstName(editData.name);
      setLastName('LastName');
      setPhNum(editData.telephone);
      setEmail(editData.email);
    }
  }, [
    editContactModal,
    editData,
    editData?.email,
    editData?.name,
    editData?.telephone,
  ]);

  const resetFields = () => {
    setFirstName('');
    setLastName('');
    setPhNum('');
    setEmail('');
  };

  // const handleDocument = async () =>{
  //   try {
  //     const res = await DocumentPicker.pick({
  //       type: [DocumentPicker.types.allFiles],
  //     });

  //   } catch (error) {
  //     if (DocumentPicker.isCancel(error)) {

  //     } else {

  //     }
  //   }
  // };

  return (
    <View>
      <Modal
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity
          onPress={() => {
            closeModalAndNavigateBack();
            resetFields();
          }}
          style={styles.modalfirst}>
            <KeyboardAvoidingView style={{flex:1,justifyContent:'center'}} behavior= {(Platform.OS === 'ios')? "padding" : null}>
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

                <View style={styles.UserImageView}>
                  <TouchableOpacity
                    onPress={() => {
                      handleMediaModal();
                    }}>
                    <Image
                      source={require('../../../../assets/Images/user_circle_outline_main.png')}
                      style={styles.UserImage(iconSize)}
                    />
                  </TouchableOpacity>
                </View>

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
                      <TextInput
                        style={[CreateWoUiStyles.custEquipNbrInput(fontSize)]}
                        multiline={true}
                        placeholder={Strings.MEDIA_PHONE_NUMBER}
                        onChangeText={handlePhNum}
                        value={phNum}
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
          </KeyboardAvoidingView>
        </TouchableOpacity>
      </Modal>

      {/* camera modal  */}
      {mediaStatus && (
        <Modal
          animationType="fade"
          supportedOrientations={['portrait', 'landscape']}
          transparent={true}
          propagateSwipe={true}
          visible={handleModal}>
          <TouchableOpacity
            onPress={() => {
              handleMediaModal();
            }}
            style={styles.modalfirst}>
              <KeyboardAvoidingView style={{flex:1,justifyContent:'center'}} behavior= {(Platform.OS === 'ios')? "padding" : null}>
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
                      handleMediaModal();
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
            </KeyboardAvoidingView>
          </TouchableOpacity>
        </Modal>
      )}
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
