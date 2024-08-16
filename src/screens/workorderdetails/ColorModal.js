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
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomText from '../../components/atoms/CustomText';
import CustomTextInput from '../../components/molecules/CustomTextInput';
import CustomButton from '../../components/atoms/CustomButton';
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import ColorPickerModal from './ColorPickerModal';
import {addNewTag} from '../../services/WorkOrderService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import LoginStyles from '../../screens/login/LoginStyles';
import inserttaglistFn from '../../sqlDatabase/LocalDbComponents/DbTags';
import {useFontSize} from '../../components/FontSizeContext';

const ColorModal = ({
  handlecolorModal,
  handleCloseModal,
  navigation,
  serviceId,
  equipmentId,
  workflowId,
  onNewTagPush,
  handleClearAction,
  workorderworkflowId,
  onNewTagPushWorkFlow,
  customertag,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [ColorPickerModalVisible, setColorPickerModalVisible] =
    React.useState(false);
  const [oldColor, setOldColor] = React.useState(Colors.gray_7);
  const [title, setTitle] = React.useState('');
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  let internetConnection = true;
  const handleColorChange = color => {
    setOldColor(color);
  };

  const handleSaveColor = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    let res = '';
    const error = !title ? Strings.TAGERROR : '';

    if (!error) {
      const handleSuccessCase = async resp => {
        handlecolorModal();

        setTitle('');
        seterrTxt('');

        const fakeRes = {
          referenceType: 100,
          referenceId: serviceId,
          name: title,
          color: oldColor,
          uuid: 'string',
          work_order_id: serviceId,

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
        let item = [];

        item.unshift({
          work_order_id: Number(serviceId),
          workflow_id: res?.data?.tag?.workflow_id,
          tag_data: title,
          color: oldColor,
          equipment_id: resp?.data?.tag?.equipment_id,
          tag_id: resp?.data?.tag?.tag_id,
          workorder_workflow_id: workorderworkflowId,
          workorder_step_id: 0,
          created_by: 124,
          modified_by: 124,
          created_date: Strings.CREATEMODIFYDATE,
          modified_date: Strings.CREATEMODIFYDATE,
          sponsor_id: 1,
        });
        item.sort((a, b) => b.tag_id - a.tag_id);

        // await inserttaglistFn(item, serviceId);

        handleClearAction();
      };

      try {
        const Input = {
          referenceType: workorderworkflowId ? 50 : 100,
          referenceId: workorderworkflowId ? workorderworkflowId : serviceId,
          name: title,
          color: oldColor,
          uuid: 'string',
          work_order_id: serviceId || 0,

          // workflow: workflowId || 0,
          // workorder: serviceId || 0,
          // equipment: equipmentId || 0,
          // workorder_workflow: workorderworkflowId || 0,
          // sponsor: 0,
          // technician: user,
          // name: title,
          // color: oldColor,
        };

        if (internetConnection) {
          res = await addNewTag(Input);
          if (res?.success) {
            await handleSuccessCase(res);
          } else {
            await handleSuccessCase(Input);
          }
        }
      } catch (err) {}
    } else {
      setisvalid(true);
      seterrTxt(error);
    }
    title && setOldColor(Colors.gray_7);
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
                <View
                  style={{
                    flexDirection: FlexProps.DIRECTIONROW,
                    justifyContent: JustifyContentProps.SPACEBETWEEN,
                  }}>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={
                      customertag === true
                        ? Strings.TEXTCUSTTAG
                        : Strings.TEXTTAG
                    }
                  />
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={`#${serviceId}`}
                  />
                </View>
                <View style={styles.viewTxt}>
                  <View style={styles.tagNameView}>
                    <Text style={styles.tagNameTxt(fontSize)}>
                      {Strings.TAGNAME}
                    </Text>
                  </View>
                  {isvalid &&
                    (title.length > 0 ? (
                      ''
                    ) : (
                      <View style={styles.inputViewStyle}>
                        <CustomText
                          txtStyle={styles.errorText(fontSize)}
                          text={errTxt}
                        />
                      </View>
                    ))}
                  <View style={styles.loginInputBox}>
                    <CustomTextInput
                      style={styles.customTIPswdstyle(fontSize)}
                      placeholder={Strings.TAGNAMEPLACEHOLDER}
                      inputStyle={styles.inputStyle(fontSize)}
                      value={title}
                      onChangeText={text => {
                        setTitle(text);
                        setisvalid(false);
                      }}
                    />
                  </View>
                  {/* <View style={styles.tagNameView}>
                    <Text style={styles.tagNameTxt(fontSize)}>{Strings.TAGCOLOR}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setColorPickerModalVisible(true)}>
                    <View style={styles.imageWheelView}>
                      <TextInput
                        style={[styles.viewImg, {backgroundColor: oldColor}]}
                        editable={false}
                        placeholder={`${oldColor}`}
                        onChangeText={() => {}}>
                        <Image
                          source={require('../../assets/Images/Wheel.png')}
                          style={{}}
                        />
                        <Text>{` ${oldColor}`}</Text>
                      </TextInput>
                    </View>
                  </TouchableOpacity> */}
                  <View style={styles.buttons}>
                    <CustomButton
                      btnStyle={styles.customButton}
                      text={Strings.SAVE}
                      textStyle={styles.buttonText(fontSize)}
                      onClick={handleSaveColor}
                    />
                    <CustomButton
                      btnStyle={styles.customButton2}
                      text={Strings.CANCEL}
                      textStyle={styles.buttonText2(fontSize)}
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
  errorText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    color: Colors.red2,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  }),
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    paddingTop: 10,
    paddingHorizontal: 10,
    textAlign: alignProps.ITEMSCENTER,
  }),
  pswdmodalView: {
    // flex: 2,
    // marginTop: (WINDOWHEIGHT * 10.3) / 100,
    height: 'auto',
    // margin: 20,
    backgroundColor: Colors.white,
    // height: 275,
    width: (WINDOWWIDTH * 90) / 100,
    // alignItems: 'center',
    // justifyContent: 'center',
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
    flex: 1,
    alignSelf: alignProps.ITEMSCENTER,
    justifyContent: 'center',
  },
  customButton: {
    marginTop: 10,
    width: SearchDimensions.WIDTH40,
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.black3,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  customButton2: {
    marginTop: 10,
    width: SearchDimensions.WIDTH40,
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.black3,
    borderWidth: 1,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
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
  tagNameView: {paddingHorizontal: 8},
  tagNameTxt: fontSize => ({fontFamily: FontsFamily.SOFIAPROMEDIUM}),
  txtinpt: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  inptstyle: {
    marginTop: 4,
    height: 30,
    width: SearchDimensions.WIDTH95,
    borderColor: Colors.shadow,
    borderWidth: 1,
    borderRadius: 5,
  },
  buttons: {
    // marginTop: 15,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  loginInputBox: {
    marginTop: 8,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 8,
    marginBottom: 5,
  },
  customTIPswdstyle: fontSize => ({
    height: 35,
    backgroundColor: Colors.customTxInpt,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    paddingHorizontal: 10,
    marginTop: 5,
    borderBottomColor: Colors.inptContainerColor,
  }),
  inputStyle: fontSize => ({
    paddingVertical: 0,
    paddingHorizontal: 0,
    color: Colors.gray_7,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 5,
  }),
  imageWheelView: {
    marginTop: 8,
    height: 40,
    width: (WINDOWWIDTH * 84) / 100,
    backgroundColor: Colors.bgColor,
    borderRadius: 8,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  inputViewStyle: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  imageWheelView2: {height: 20, width: 20, marginLeft: 20},
  viewImg: {borderRadius: 8, color: Colors.INWHITE, paddingLeft: 8},
});
