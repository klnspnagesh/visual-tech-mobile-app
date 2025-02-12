import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
} from 'react-native';
import React from 'react';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconNames,
  IconSizes,
  JustifyContentProps,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import {WorkFlowModalStyles} from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import Strings from '../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import CustomButton from '../../../components/atoms/CustomButton';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {ADDTECHNICIAN} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';

const SelectComTypeModal = ({handleModal, navigation, handleComModal}) => {
  const {fontSize, iconSize} = useFontSize();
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
        <TouchableOpacity
          onPress={handleComModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                <View style={styles.container}>
                  <Text style={styles.taginfoTxt(fontSize)}>
                    {Strings.SELECTCOMMETHOD}
                  </Text>
                  <TouchableOpacity onPress={handleComModal}>
                    {/* <Icon
                      name={IconNames.CLOSE}
                      style={styles.closeicon}
                      size={increaseIconSize(IconSizes.LITTLESMALL, iconSize)}
                    /> */}

                    <Image
                      source={require('../../../assets/Images/Overlay_Close.png')}
                      style={styles.closeicon}
                      // size={increaseIconSize(IconSizes.LITTLESMALL, iconSize)}
                    />
                  </TouchableOpacity>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.CALL}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={() => handleComMethod(Strings.CALL)}
                      IconUrl={require('../../../assets/Images/Call.png')}
                      iconStyle={styles.iconViewStyle}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.CHAT}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={() => handleComMethod(Strings.CHAT)}
                      IconUrl={require('../../../assets/Images/chatImg.png')}
                      iconStyle={styles.iconViewStyle}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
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
        </TouchableOpacity>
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
  taginfoTxt: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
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
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black3,
    paddingHorizontal: 19,
    marginTop: 10,
  },
  iconViewStyle: {
    width: 15,
    height: 15,
    resizeMode: 'contain',
  },
});
