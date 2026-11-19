// import {
  // StyleSheet,
  // Text,
  // View,
  // Modal,
  // TouchableWithoutFeedback,
  // Image,
  // TextInput,
  // Platform,
  // Pressable,
// } from 'react-native';
import {
  StyleSheet,
  View,
  Modal,
  TouchableWithoutFeedback,
  Image,
  TextInput,
  Platform,
  Pressable,
} from 'react-native';
import React, {useState} from 'react';
import {theme} from '../../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
  scaleIconBox,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CreateWoUiStyles from '../workorder/workorder/createWo/CreateWoUiStyles';
import CustomButton from '../../components/atoms/CustomButton';
import Strings from '../../utils/Strings';
import {useFontSize} from '../../components/FontSizeContext';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { Keyboard } from 'react-native';
import { work_order_test_ids } from '../../utils/AutomationTestId';
import ModalHeader from '../../components/molecules/ModalHeader';

const CancelIcon = require('../../assets/Images/AddMain.png');
const SaveIcon = require('../../assets/Images/save.png');

const TagModal = ({ColorModalVisible, handlecolorModal}) => {
  const {fontSize, iconSize} = useFontSize();
  const [firstName, setFirstName] = useState('');

  const closeModalAndNavigateBack = () => {
    Keyboard.dismiss()
    handlecolorModal();
  };

  const handleFirstName = text => {
    setFirstName(text);
  };

  const handleSaveData = async () => {
    closeModalAndNavigateBack();
  };

  return (
    <View>
      <Modal
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={ColorModalVisible}>
                <KeyboardAvoidingView
             style={{flex: 1}}
             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
             keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
             >
              <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <Pressable
          testID={work_order_test_ids.work_order_tag_modal_backdrop}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_tag_modal_backdrop}
          onPress={closeModalAndNavigateBack}
          style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.pswdmodalView}>
              <View style={styles.pswdmodalView}>
                <ModalHeader
                  title="Add Tag"
                  onClose={closeModalAndNavigateBack}
                  closeTestID={work_order_test_ids.work_order_tag_modal_close}
                  closeIcon={
                    <Image
                      source={require('../../assets/Images/Overlay_Close.png')}
                      style={styles.imageline(iconSize)}
                    />
                  }
                  inset={8}
                  radius={8}
                />
                {/* <View style={styles.headerView}> */}
                {/*   <View> */}
                {/*     <Text style={styles.headerText(fontSize)}>Add Tag</Text> */}
                {/*   </View> */}

                {/*   <Pressable onPress={closeModalAndNavigateBack} */}
                {/*     testID={work_order_test_ids.work_order_tag_modal_close} */}
                {/*     accessible={true} */}
                {/*     accessibilityLabel={work_order_test_ids.work_order_tag_modal_close} */}
                {/*     hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}> */}
                {/*     <Image */}
                {/*       source={require('../../assets/Images/Overlay_Close.png')} */}
                {/*       style={styles.imageline(iconSize)} */}
                {/*     /> */}
                {/*   </Pressable> */}
                {/* </View> */}

                {/* Create Contact first name view */}
                <View>
                  <View style={styles.InputView}>
                    <View style={CreateWoUiStyles.textinputIcon}>
                      <TextInput
                        testID={work_order_test_ids.work_order_tag_modal_input}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_tag_modal_input}
                        style={[CreateWoUiStyles.custEquipNbrInput(fontSize)]}
                        multiline={true}
                        placeholder={'Input Tag Name'}
                        onChangeText={handleFirstName}
                        value={firstName}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.footerView}>
                  <View>
                    <CustomButton
                      testID={work_order_test_ids.work_order_tag_modal_cancel}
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
                      testID={work_order_test_ids.work_order_tag_modal_save}
                      btnStyle={styles.customBtn}
                      IconUrl={SaveIcon}
                      text={Strings.SAVE}
                      iconStyle={styles.iconSaveStyle}
                      textStyle={styles.buttonText(fontSize)}
                      onClick={() => handleSaveData()}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
        </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

export default TagModal;

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },

  SubtitleLogout: {
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.medium,
    color: Colors.gray1,
    textAlign: alignProps.ITEMSCENTER,
  },

  pswdmodalView: {
    backgroundColor: Colors.white,
    display: 'flex',
    width: 345,
    borderRadius: 8,
    // paddingVertical: '2%',
    // paddingHorizontal: '2%',
    // Fixed padding so headerView can cancel it exactly.
    paddingVertical: 8,
    paddingHorizontal: 8,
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
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel pswdmodalView's padding so the red bar runs edge to edge.
    marginTop: -8,
    marginHorizontal: -8,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },

  headerText: fontSize => ({
    fontFamily: theme.fontFamily.base,
    fontWeight: '700',
    fontSize: theme.fontSize.lg,
    lineHeight: 21,
    color: '#050709',
    // color: Colors.modalHeaderText,
  }),

  imageline: iconSize => ({
    width: scaleIconBox(theme.iconSize.px15),
    height: scaleIconBox(theme.iconSize.px15),
  }),

  UserImageView: {
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },

  UserImage: {
    height: 128,
    width: 128,
  },

  footerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    minHeight: 36,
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
    minHeight: 36,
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
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    letterSpacing: theme.letterSpacing.wider,
    fontSize: theme.fontSize.sm,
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
  InputView: {
    marginTop: 4,
    paddingHorizontal: theme.fontSize.md,
    paddingLeft: 5,
    minHeight: 36,
    width: 326,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    alignSelf: alignProps.SELFCENTER,
    borderRadius: 7,
  },
});
