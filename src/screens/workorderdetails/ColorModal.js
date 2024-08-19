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
  const [isValid, setIsValid] = React.useState(false);
  const [errTxt, setErrTxt] = React.useState('');
  const [internetConnection, setInternetConnection] = React.useState(true);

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
        setErrTxt('');

        const fakeRes = {
          referenceType: 100,
          referenceId: serviceId,
          name: title,
          color: oldColor,
          uuid: 'string',
          work_order_id: serviceId,
        };

        if (serviceId) {
          onNewTagPush(fakeRes);
        }

        if (workorderworkflowId) {
          onNewTagPushWorkFlow(fakeRes);
        }

        let item = [
          {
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
          },
        ];

        item.sort((a, b) => b.tag_id - a.tag_id);

        handleClearAction();
      };

      try {
        const Input = {
          referenceType: workorderworkflowId ? 50 : 100,
          referenceId: workorderworkflowId || serviceId,
          name: title,
          color: oldColor,
          uuid: 'string',
          work_order_id: serviceId || 0,
        };

        if (internetConnection) {
          res = await addNewTag(Input);
          if (res?.success) {
            await handleSuccessCase(res);
          } else {
            // await handleSuccessCase(Input);
          }
        } else {
          await handleSuccessCase(Input);
        }
      } catch (err) {}
    } else {
      setIsValid(true);
      setErrTxt(error);
    }
  };

  const handleCancelColor = () => {
    handlecolorModal();
    setTitle('');
    setIsValid(false);
    setOldColor(Colors.gray_7);
    handleClearAction();
  };

  return (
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
      <TouchableOpacity
        onPress={handlecolorModal}
        style={styles.modalBackground}>
        <View style={styles.centeredView}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              <View style={styles.headerContainer}>
                <CustomText
                  txtStyle={styles.headerText(fontSize)}
                  text={customertag ? Strings.TEXTCUSTTAG : Strings.TEXTTAG}
                />
                <CustomText
                  txtStyle={styles.headerText(fontSize)}
                  text={`#${serviceId}`}
                />
              </View>
              {/* <View>
                <Text>ho</Text>
              </View> */}
              <View>
                <View style={styles.inputContainer}>
                  <Text style={styles.labelText(fontSize)}>
                    {Strings.TAGNAME}
                  </Text>
                  {isValid && !title && (
                    <CustomText
                      txtStyle={styles.errorText(fontSize)}
                      text={errTxt}
                    />
                  )}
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
                <View style={styles.buttons}>
                  <CustomButton
                    btnStyle={styles.saveButton}
                    text={Strings.SAVE}
                    textStyle={styles.buttonText(fontSize)}
                    onClick={handleSaveColor}
                  />
                  <CustomButton
                    btnStyle={styles.cancelButton}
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
    padding: 20,
  },
  headerContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginBottom: 10,
  },
  headerText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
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
    marginBottom: 5,
  }),
  textInput: fontSize => ({
    height: 'auto', // Allows height to adjust based on content
    backgroundColor: Colors.gray4,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    // paddingHorizontal: 10,
    borderBottomColor: Colors.inptContainerColor,
    borderRadius: 4,
  }),
  inputStyle: fontSize => ({
    paddingVertical: 0,
    paddingHorizontal: 0,
    color: Colors.gray_7,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 5,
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
  },
  saveButton: {
    width: SearchDimensions.WIDTH40,
    backgroundColor: Colors.black3,
    height: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
  },
  cancelButton: {
    width: SearchDimensions.WIDTH40,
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
});
