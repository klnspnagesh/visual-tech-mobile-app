// import {
  // View,
  // Text,
  // Modal,
  // TouchableWithoutFeedback,
  // StyleSheet,
  // Image,
  // Pressable,
// } from 'react-native';
import {
  View,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Pressable,
} from 'react-native';
import React from 'react';
import {theme} from '../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  ModalPositions,
} from '../../../utils/Values';
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import CustomButton from '../../../components/atoms/CustomButton';
import ModalHeader from '../../../components/molecules/ModalHeader';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {ADDTECHNICIAN} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import { work_order_test_ids } from '../../../utils/AutomationTestId';

const SelectComTypeModal = ({handleModal, navigation, handleComModal}) => {
  const {fontSize} = useFontSize();
  const handleComMethod = type => {
    switch (type) {
      case Strings.CALL:
        SubNavigation({
          to: ADDTECHNICIAN,
          params: {type: Strings.CALL},
          navigation: navigation,
        });
        break;
      case Strings.CHAT:
        SubNavigation({
          to: ADDTECHNICIAN,
          params: {type: Strings.CHAT},
          navigation: navigation,
        });
        break;
      case Strings.EMAILS:
        SubNavigation({
          to: ADDTECHNICIAN,
          params: {type: Strings.EMAILS},
          navigation: navigation,
        });
        break;
      default:
        break;
    }
    handleComModal();
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <Pressable
          testID={work_order_test_ids.work_order_com_type_backdrop}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_com_type_backdrop}
          onPress={handleComModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                {/* <View style={styles.container}> */}
                <ModalHeader
                  title={Strings.SELECTCOMMETHOD}
                  // Long prompt: let it wrap instead of truncating.
                  numberOfLines={2}
                  centerTitle
                  onClose={handleComModal}
                  closeTestID={work_order_test_ids.work_order_com_type_close}
                  closeIcon={
                    <Image
                      source={require('../../../assets/Images/Overlay_Close.png')}
                      style={styles.headerCloseImg}
                    />
                  }
                  inset={0}
                  radius={10}
                  style={styles.modalHeaderBar}
                />
                {/* <View style={[styles.container, styles.header]}> */}
                  {/* <Text style={styles.taginfoTxt(fontSize)}> */}
                {/*   <Text style={[styles.taginfoTxt(fontSize), styles.headerText]}> */}
                {/*     {Strings.SELECTCOMMETHOD} */}
                {/*   </Text> */}
                {/*   <Pressable onPress={handleComModal} */}
                {/*     testID={work_order_test_ids.work_order_com_type_close} */}
                {/*     accessible={true} */}
                {/*     accessibilityLabel={work_order_test_ids.work_order_com_type_close} */}
                {/*     hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}> */}
                {/*     <Image */}
                {/*       source={require('../../../assets/Images/Overlay_Close.png')} */}
                {/*       style={styles.closeicon} */}
                {/*     /> */}
                {/*   </Pressable> */}
                {/* </View> */}
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      testID={work_order_test_ids.work_order_com_type_call}
                      btnStyle={WorkFlowModalStyles.customButtonCommunication}
                      text={Strings.CALL}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={() => handleComMethod(Strings.CALL)}
                      IconUrl={require('../../../assets/Images/Call.png')}
                      iconStyle={styles.iconViewStyle}
                    />
                    <CustomButton
                      testID={work_order_test_ids.work_order_com_type_chat}
                      btnStyle={WorkFlowModalStyles.customButtonCommunication}
                      text={Strings.CHAT}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={() => handleComMethod(Strings.CHAT)}
                      IconUrl={require('../../../assets/Images/chatImg.png')}
                      iconStyle={styles.iconViewStyle}
                    />
                    <CustomButton
                      testID={work_order_test_ids.work_order_com_type_email}
                      btnStyle={WorkFlowModalStyles.customButtonCommunication}
                      text={Strings.EMAILS}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={() => handleComMethod(Strings.EMAILS)}
                      IconUrl={require('../../../assets/Images/EmailIcon.png')}
                      iconStyle={styles.iconViewStyle}
                    />
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default SelectComTypeModal;

const styles = StyleSheet.create({
  container: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  // Red header bar. The card (WorkFlowModalStyles.DelTAGmodalView) has no
  // padding, so the row already runs edge to edge.
  header: {
    alignItems: 'center',
    paddingVertical: 6,
    marginBottom: 4,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  // Keeps the old header's gap above the buttons.
  modalHeaderBar: {
    marginBottom: 4,
  },
  // Close image inside the shared ModalHeader (the bar handles the spacing).
  headerCloseImg: {
    height: 20,
    width: 20,
  },
  taginfoTxt: fontSize => ({
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    paddingHorizontal: 19,
    textAlign: 'center',
    width: '85%',
  }),
  closeicon: {
    marginRight: 15,
    marginTop: 5,
    color: Colors.black3,
    height: 20,
    width: 20,
  },
  tagFullName: {
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
    paddingHorizontal: 19,
    marginTop: 10,
  },
  iconViewStyle: {
    width: 15,
    height: 15,
    marginLeft:3,
    resizeMode: 'contain',
  },
});
