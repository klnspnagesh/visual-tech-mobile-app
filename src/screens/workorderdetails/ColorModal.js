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
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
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
  SearchDimensions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomText from '../../components/atoms/CustomText';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import ColorPickerModal from './ColorPickerModal';
import {addNewTag} from '../../services/WorkOrderService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {useFontSize} from '../../components/FontSizeContext';
import {postTagsAsync} from '../../services/TagService';
import DeviceInfo from 'react-native-device-info';
import Icon from 'react-native-vector-icons/Ionicons';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
const ColorModal = ({
  handlecolorModal,
  handleCloseModal,
  navigation,
  serviceId,
  equipmentId,
  workflowId,
  custNo,
  onNewTagPush,
  handleClearAction,
  workorderworkflowId,
  onNewTagPushWorkFlow,
  customertag,
  uuid,
  referenceType,
  equipmentTag,
  workflowTag,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [ColorPickerModalVisible, setColorPickerModalVisible] =
    React.useState(false);
  const [oldColor, setOldColor] = React.useState(Colors.gray_7);
  const [title, setTitle] = React.useState('');
  const [isValid, setIsValid] = React.useState(false);
  const [isTagSaving, setIsTagSaving] = React.useState(false);
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [internetConnection, setInternetConnection] = React.useState(true);

  const handleColorChange = color => {
    setOldColor(color);
  };

  const generateUuid = async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    let res = await DeviceInfo.getUniqueId();
    // UUID format: device id, dd-mm-yy, hr-min-sec
    if (Platform.OS === 'ios') {
      res = res.replace(/-/g, '');
    }
    return `${res}${day}${month}${year}${hours}${minutes}${seconds}`;
  };

  const handleSaveColor = async () => {
    if (title && title.trim() == '') {
      return;
    }

    setIsTagSaving(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const uuid = await generateUuid();
    let res;
    const error = !title ? Strings.TAGERROR : '';

    if (!error) {
      const handleSuccessCase = async resp => {
        handlecolorModal();

        setTitle('');
        seterrTxt('');

        const fakeRes = {
          // referenceType: referenceType ? referenceType : 100,
          referenceType: referenceType,
          referenceId: equipmentId ? equipmentId : serviceId,
          name: title,
          color: oldColor,
          uuid: uuid,
          work_order_id: serviceId,
          id: resp?.tag_id,

          // color: oldColor,
          // id: resp?.data?.tag?.tag_id,
          // name: title,
          // workorder_workflow: workorderworkflowId,
          // workflow_id: resp?.data?.tag?.workflow_id,
          // work_order_id: serviceId,
          // equipment_id: resp?.data?.tag?.equipment_id,
        };

        if (serviceId) {
          onNewTagPush(fakeRes);
        }

        if (workorderworkflowId) {
          onNewTagPushWorkFlow(fakeRes);
        }
        // let item = [];

        // item.unshift({
        //   work_order_id: Number(serviceId),
        //   workflow_id: resp?.workflow_id || 0,
        //   tag_data: title,
        //   color: oldColor,
        //   equipment_id: resp?.equipment_id || undefined,
        //   tag_id: resp?.tag_id,
        //   workorder_workflow_id: workorderworkflowId,
        //   workorder_step_id: 0,
        //   created_by: resp?.created_by,
        //   modified_by: resp?.modified_by,
        //   created_date: resp?.created_date,
        //   modified_date: resp?.modified_date,
        //   sponsor_id: resp?.sponsor_id,
        // });
        // item.sort((a, b) => b.tag_id - a.tag_id);

        // await inserttaglistFn(item, serviceId);

        handleClearAction();
      };

      try {
        // const inpObj = {
        //   referenceType: workorderworkflowId ? 50 : 100,
        //   referenceId: workorderworkflowId ? workorderworkflowId : serviceId,
        //   name: title,
        //   color: oldColor,
        //   uuid: 'string',
        //   work_order_id: serviceId || 0,

        // workflow: workflowId || 0,
        // workorder: serviceId || 0,
        // equipment: equipmentId || 0,
        // workorder_workflow: workorderworkflowId || 0,
        // sponsor: 0,
        // technician: user,
        // name: title,
        // color: oldColor,
        // };

        const inpObj = {
          work_order_id: customertag === true ? 0 : serviceId,
          // referenceType: referenceType ? referenceType : 100,
          referenceType: referenceType,
          referenceId: equipmentId
            ? equipmentId
            : workorderworkflowId
            ? workorderworkflowId
            : custNo
            ? custNo
            : serviceId,
          name: title,
          color: oldColor,
        };

        res = await postTagsAsync(inpObj, uuid);
        console.log(res, 'respostTagsAsync');
        if (
          res?.tag_data !== '' &&
          res?.tag_data !== undefined &&
          res?.tag_data !== null
        ) {
          await handleSuccessCase(res);
        } else if (
          res?.data?.tag_data !== '' &&
          res?.data?.tag_data !== undefined &&
          res?.data?.tag_data !== null
        ) {
          await handleSuccessCase(res?.data);
        }
        setIsTagSaving(false);
      } catch (err) {
        setIsTagSaving(false);
      }
    } else {
      setisvalid(true);
      seterrTxt(error);
      setIsTagSaving(false);
    }
    title && setOldColor(Colors.gray_7);
  };

  const handleCancelColor = () => {
    setTitle('');
    setIsValid(false);
    setOldColor(Colors.gray_7);
    handleClearAction();
    setIsTagSaving(false);
    handlecolorModal();
  };

  return (
    <Modal
      useNativeDriver={true}
      supportedOrientations={['portrait', 'landscape']}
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
      <TouchableOpacity
        onPress={handlecolorModal}
        style={styles.modalBackground}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.centeredView}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              <View style={styles.headerContainer}>
                {/* <CustomText
                  txtStyle={styles.headerText(fontSize)}
                  text={customertag ? Strings.TEXTCUSTTAG : Strings.TEXTTAG}
                /> */}
                <View style={{flexDirection: 'row'}}>
                  <CustomText
                    txtStyle={styles.headerText(fontSize)}
                    text={'Add Tag'}
                  />
                  {/* <CustomText
                    txtStyle={styles.headerText(fontSize)}
                    text={
                      customertag
                        ? Strings.TEXTCUSTTAG
                        : equipmentTag
                        ? Strings.TEXTEQUIPTAG
                        : workflowTag
                        ? Strings.TEXTWORKFLOWTAG
                        : Strings.TEXTTAG
                    }
                  /> */}

                  <View>
                    {/* <CustomText
                      txtStyle={styles.headerText(fontSize)}
                      // text={`#${equipmentId ? equipmentId : serviceId}`}
                      text={`${
                        customertag
                          ? `#${custNo}`
                          : `#${equipmentId ? equipmentId : serviceId}`
                      }`}
                    /> */}
                  </View>
                </View>
                <TouchableOpacity onPress={handleCancelColor}>
                  <View>
                    <Image
                      source={require('../../assets/Images/Overlay_Close.png')}
                      style={{
                        height: 20,
                        width: 20,
                        // marginRight: 5,
                        resizeMode: 'contain',
                      }}
                    />
                  </View>
                </TouchableOpacity>
              </View>

              <View>
                <View style={styles.inputContainer}>
                  {/* <Text style={styles.labelText(fontSize)}>
                    {Strings.TAGNAME}
                  </Text> */}
                  {isValid && !title && (
                    <CustomText
                      txtStyle={styles.errorText(fontSize)}
                      text={errTxt}
                    />
                  )}
                  <View style={{marginTop: 10}}>
                    <CustomTextInput
                      style={styles.textInput(fontSize)}
                      placeholder={Strings.TAGNAMEPLACEHOLDER}
                      inputStyle={styles.inputStyle(fontSize)}
                      value={title}
                      multiline={true}
                      onChangeText={text => {
                        setTitle(text);
                        setIsValid(false);
                      }}
                    />
                  </View>
                </View>
                <View style={styles.buttons}>
                  <CustomButton
                    btnStyle={styles.cancelButton}
                    text={Strings.CANCEL}
                    textStyle={styles.buttonText2(fontSize)}
                    onClick={handleCancelColor}
                    imageUrl={require('../../assets/Images/AddMain.png')}
                    imageStyle={{
                      transform: [{rotate: '45deg'}],
                      height: 20,
                      width: 20,
                    }}
                  />

                  {isTagSaving ? (
                    <View style={styles.saveButton}>
                      <ActivityIndicator size={'small'} color={Colors.black} />
                    </View>
                  ) : (
                    <CustomButton
                      btnStyle={styles.saveButton}
                      text={Strings.SAVE}
                      textStyle={styles.buttonText(fontSize)}
                      onClick={handleSaveColor}
                      imageUrl={require('../../assets/Images/saveLarge.png')}
                      imageStyle={{
                        height: 20,
                        width: 20,
                        marginLeft: 5,
                      }}
                    />
                  )}
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </TouchableOpacity>
      <ColorPickerModal
        handlecolorModal={() => setColorPickerModalVisible(false)}
        handleCloseModal={ColorPickerModalVisible}
        navigation={navigation}
        onColorChange={handleColorChange}
      />
    </Modal>
  );
};

export default ColorModal;

const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'orange',
  },
  modalContent: {
    backgroundColor: Colors.white,
    width: (WINDOWWIDTH * 90) / 100,
    borderRadius: 10,
    padding: 10,
  },
  headerContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // marginBottom: 10,
  },
  headerText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    // width: (WINDOWWIDTH * 30) / 100,
  }),
  bodyContainer: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 20,
  },
  labelText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    // marginBottom: 5,
    marginTop: 5,
  }),
  textInput: fontSize => ({
    height: 'auto', // Allows height to adjust based on content
    // backgroundColor: '#E9EBEC',
    borderWidth: 1.5,
    // paddingVertical: 4,
    borderColor: Colors.gray4,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    // paddingHorizontal: 10,
    // borderBottomColor: Colors.inptContainerColor,
    borderRadius: 5,
    alignItems: 'center',
  }),
  inputStyle: fontSize => ({
    paddingVertical: 5,
    paddingHorizontal: 0,
    color: Colors.gray_7,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    maxHeight: (WINDOWHEIGHT * 60) / 100,

    // marginBottom: 5,
  }),
  errorText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    color: Colors.red2,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  }),
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    // paddingVertical: 10,
    // marginBottom: 5,
  },
  saveButton: {
    flexDirection: 'row',
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: 'black',
    borderWidth: 1,
  },
  cancelButton: {
    flexDirection: 'row',
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.black3,
    borderWidth: 1,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: alignProps.UPPERCASE,
  }),
  buttonText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    textTransform: alignProps.UPPERCASE,
  }),
});
