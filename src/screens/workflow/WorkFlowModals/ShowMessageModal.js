import React from 'react';
import {View, Text, Modal, StyleSheet, ScrollView,} from 'react-native';


import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { WorkFlowModalStyles } from './WorkFlowModalStyles';
import { alignProps, FlexProps, FontsFamily, FontsValues, increaseFontSize, JustifyContentProps, LettersSpacing, ModalPositions } from '../../../utils/Values';
import { WINDOWHEIGHT } from '../../../utils/constants';

const ShowMessageModal = ({
    handleMessageModal,
    messageModalVisible,
    showMessage,
    type,
    closeModal,
    multipleActions,
    primaryResponseButton,
    secondaryResponseButton,
    primaryButtonIcon,
    secondaryButtonIcon,
    primaryButtonImageUrl,
    secondaryButtonImageUrl,
}) => {
  const {fontSize} = useFontSize();

  const orientation = HandleModeChange();

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={messageModalVisible}
        supportedOrientations={['portrait', 'landscape']}
        >
        <View style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <View style={WorkFlowModalStyles.pswdmodalView(orientation)}>
              <View style={styles.modalView}>
                <View style={styles.contentView}>
                  <ScrollView style={{ maxHeight: WINDOWHEIGHT * 0.5 }}>
                    <Text style={styles.message(fontSize)}>
                      {showMessage}
                    </Text>
                  </ScrollView>
                  <View style={{flexDirection: 'row',justifyContent: JustifyContentProps.CONTENTCENTER}}>
                  {multipleActions &&
                    <View style={styles.customButtonView}>
                    <CustomButton
                      btnStyle={styles.cancelButton}
                      text={secondaryResponseButton}
                      onClick={closeModal}
                      textStyle={styles.buttonText2(fontSize)}
                      SvgIcon={secondaryButtonIcon ? secondaryButtonIcon : null}
                      imageUrl={secondaryButtonImageUrl ? secondaryButtonImageUrl : null}
                      imageStyle={styles.buttonImageStyle}
                      iconStyle={styles.buttonIconStyle}
                    />
                  </View>
                  }
                  <View style={styles.customButtonView}>
                    <CustomButton
                      btnStyle={styles.cancelButton}
                      text={primaryResponseButton}
                      onClick={handleMessageModal}
                      textStyle={styles.buttonText2(fontSize)}
                      SvgIcon={primaryButtonIcon ? primaryButtonIcon : null}
                      imageUrl={primaryButtonImageUrl ? primaryButtonImageUrl : null}
                      imageStyle={styles.buttonImageStyle}
                      iconStyle={styles.buttonIconStyle}
                    />
                  </View>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ShowMessageModal;
const styles = StyleSheet.create({
  saveButton: {
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  cancelButton: {
    width: '65%',
    // backgroundColor: Colors.blue7,
    height: 35,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth:3,
    
    // borderBottomWidth: 3,
    // elevation: 5,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
  buttonText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    fontFamily:FontsFamily.SOFIAPROBOLD
    // textTransform: alignProps.UPPERCASE,
  }),
  buttonText3: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
    message: fontSize => ({
        textAlign: 'center',
        fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
        fontFamily: FontsFamily.SOFIAPROMEDIUM,
        color: Colors.black3,
    }),
  modalView: {
    backgroundColor: Colors.white,
    width: '97%',
    borderRadius: 10,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    padding: 16,
    maxHeight: '80%',
  },
    customButtonView: {
        flexDirection: FlexProps.DIRECTIONROW,
        justifyContent: JustifyContentProps.SPACEEVENLY,
        marginTop: 20,
        marginBottom: 0,
    },
  contentView: {
    paddingHorizontal: 15,
    marginTop: 2,
    borderRadius: 8,
  },
  buttonImageStyle: {
    height: 20,
    width: 20,
    resizeMode: 'contain',
    marginLeft: 4
  },
  buttonIconStyle: {
    marginLeft: 4
  },
});
