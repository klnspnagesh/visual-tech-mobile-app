import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Text,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import Colors from '../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  paddingValues,
  alignProps,
  JustifyContentProps,
  FlexProps,
  ModalPositions,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomText from '../../components/atoms/CustomText';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {WINDOWWIDTH} from '../../utils/constants';
import ColorPickerModal from './ColorPickerModal';
import {addNewTag} from '../../services/WorkOrderService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import LoginStyles from '../../screens/login/LoginStyles';

const ColorModal = ({
  handlecolorModal,
  handleCloseModal,
  navigation,
  serviceId,
  equipmentId,
  workflowId,
  onNewTagPush,
  handleClearAction,
  work_order_workflow_id,
  handleNewTagPushwork,
}) => {
  const [ColorPickerModalVisible, setColorPickerModalVisible] =
    React.useState(false);
  const [oldColor, setOldColor] = React.useState(Colors.gray_7);
  const [title, setTitle] = React.useState('');
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const handleColorChange = color => {
    setOldColor(color);
  };

  const handleSaveColor = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    let error = '';
    let res = '';
    if (!title) {
      error = Strings.TAGERROR;
    }

    if (!error) {
      try {
        const Input = {
          workflow: workflowId || 0,
          workorder: serviceId || 0,
          workorder_workflow: work_order_workflow_id || 0,
          equipment: equipmentId || 0,
          sponsor: 0,
          technician: user,
          name: title,
          color: oldColor,
        };
        // {
        //   "workorder_workflow": {},
        //   "workorder_step": {},

        //   "technician": {},//
        //   "name": "string",
        //   "color": "string"
        // }
        res = await addNewTag(Input);
        if (res?.success) {
          setTitle('');
          handlecolorModal();
          seterrTxt('');
          Alert.alert(Strings.ADDEDSUCCESS);
          let fakeRes = {
            //When the NewTag is saved in databased, fakeRes push to tags list, later technician 2nd time visit wo details at that time newTag is comming from API.
            color: oldColor,
            id: 99999999, // 9999999 hard code vaule, id is not generated from API after saving so.
            name: title,
            workorderwflowid: work_order_workflow_id,
            workorderstep: 0,
          };
          // if (serviceId) {
          onNewTagPush(fakeRes); //Here concept like don't re-call WODetails API for one NewTag.
          // } else if (work_order_workflow_id) {
          //   handleNewTagPushwork(fakeRes); //Here concept like don't re-call WODetails API for one NewTag.
          // }

          handleClearAction();
        }
      } catch (err) {}
    } else {
      setisvalid(true);
      seterrTxt(error);
    }
    setOldColor(Colors.gray_7);
  };
  const handleCancelColor = () => {
    handlecolorModal();
    setTitle('');
    setisvalid(false);
    setOldColor(Colors.gray_7);
    handleClearAction();
  };

  return (
    <View>
      <Modal
        useNativeDriver={true}
        animationInTiming={250}
        animationOutTiming={250}
        backdropTransitionOutTiming={0}
        hideModalContentWhileAnimating={true}
        animationIn={ModalPositions.SLIDEINRIGHT}
        animationOut={ModalPositions.SLIDEOUTRIGHT}
        backdropOpacity={0.3}
        transparent={true}
        propagateSwipe={true}
        visible={handleCloseModal}>
        <TouchableOpacity onPress={handlecolorModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView}>
                <View>
                  <CustomText
                    txtStyle={styles.headertext}
                    text={Strings.CATEGORYCREATION}
                  />
                </View>
                <View style={styles.viewTxt}>
                  <View style={styles.tagNameView}>
                    <Text style={styles.tagNameTxt}>{Strings.TAGNAME}</Text>
                  </View>
                  {isvalid &&
                    (title.length > 0 ? (
                      ''
                    ) : (
                      <View style={LoginStyles.errorTextView}>
                        <CustomText
                          txtStyle={LoginStyles.errorText}
                          text={errTxt}
                        />
                      </View>
                    ))}
                  <View style={styles.loginInputBox}>
                    <CustomTextInput
                      style={styles.customTIPswdstyle}
                      placeholder={Strings.TAGNAMEPLACEHOLDER}
                      inputStyle={styles.inputStyle}
                      value={title}
                      onChangeText={text => {
                        setTitle(text);
                        setisvalid(false);
                      }}
                    />
                  </View>
                  <View style={styles.tagNameView}>
                    <Text style={styles.tagNameTxt}>{Strings.TAGCOLOR}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setColorPickerModalVisible(true)}>
                    <View
                      style={{
                        height: 40,
                        width: (WINDOWWIDTH * 84) / 100,
                        backgroundColor: Colors.bgColor,
                        borderRadius: 8,
                        justifyContent: 'center',
                      }}>
                      <TextInput
                        style={{height: 50}}
                        editable={false}
                        placeholder={oldColor}
                        onChangeText={oldColor}>
                        <Image
                          source={require('../../assets/Images/Wheel.png')}
                          style={{height: 20, width: 20, marginLeft: 20}}
                        />

                        <Text>{oldColor}</Text>
                      </TextInput>
                      {/* <CustomTextInput
                        style={styles.customTIPswdstyle}
                        placeholder={oldColor}
                        inputStyle={styles.inputStyle}
                        onChangeText={oldColor}
                        imageurl={require('../../assets/Images/Wheel.png')}
                        editable={false}
                      /> */}
                    </View>
                  </TouchableOpacity>
                  <View style={styles.buttons}>
                    <CustomButton
                      btnStyle={styles.customButton}
                      text={Strings.SAVE}
                      textStyle={styles.buttonText}
                      onClick={handleSaveColor}
                    />
                    <CustomButton
                      btnStyle={styles.customButton2}
                      text={Strings.CANCEL}
                      textStyle={styles.buttonText2}
                      onClick={handleCancelColor}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
      <ColorPickerModal
        handlecolorModal={() => setColorPickerModalVisible(false)}
        handleCloseModal={ColorPickerModalVisible}
        navigation={navigation}
        onColorChange={handleColorChange}
      />
    </View>
  );
};

export default ColorModal;

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    fontSize: FontsValues.SEMIMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: 10,
    paddingHorizontal: 10,
    textAlign: alignProps.ITEMSCENTER,
  },
  pswdmodalView: {
    margin: 20,
    backgroundColor: Colors.white,
    height: 275,
    width: (WINDOWWIDTH * 90) / 100,
    borderRadius: 10,
  },
  textdesc: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
  },
  viewTxt: {
    padding: paddingValues.PADDING_10,
  },
  centeredView: {
    marginTop: 125,
  },
  customButton: {
    marginTop: 10,
    width: '40%',
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.black3,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  customButton2: {
    marginTop: 10,
    width: '40%',
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.black3,
    borderWidth: 1,
  },
  buttonText: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: alignProps.UPPERCASE,
  },
  buttonText2: {
    fontSize: FontsValues.SEMISMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: alignProps.UPPERCASE,
  },
  tagNameView: {paddingHorizontal: 8},
  tagNameTxt: {fontFamily: FontsFamily.SOFIAPROMEDIUM},
  txtinpt: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  inptstyle: {
    marginTop: 4,
    height: 30,
    width: '95%',
    borderColor: Colors.shadow,
    borderWidth: 1,
    borderRadius: 5,
  },
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  loginInputBox: {
    marginTop: 10,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
    marginBottom: 5,
  },
  customTIPswdstyle: {
    height: 35,
    backgroundColor: Colors.customTxInpt,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: FontsValues.SEMILARGE,
    paddingHorizontal: 10,
    marginTop: 5,
    borderBottomColor: Colors.inptContainerColor,
  },
  inputStyle: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    color: Colors.gray_7,
    fontSize: FontsValues.SMALLSEMI,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 5,
  },
});
