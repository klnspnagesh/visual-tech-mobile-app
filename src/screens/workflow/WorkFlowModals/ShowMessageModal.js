import React from 'react';
import {View, Text, Modal, StyleSheet, ScrollView, ActivityIndicator,} from 'react-native';


import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { WorkFlowModalStyles } from './WorkFlowModalStyles';
import { alignProps, FlexProps, FontsFamily, FontsValues, increaseFontSize, JustifyContentProps, LettersSpacing, ModalPositions } from '../../../utils/Values';
import { WINDOWHEIGHT } from '../../../utils/constants';
import CheckRing from '../../../assets/Images/CheckRing.svg';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';

const isOkLabel = label => typeof label === 'string' && label.trim().toLowerCase() === Strings.BTNPOSITIVE.toLowerCase();
const isCancelLabel = label => typeof label === 'string' && label.trim().toLowerCase() === Strings.CANCEL.toLowerCase();
const resolveButtonIcon = label => (isOkLabel(label) ? CheckRing : isCancelLabel(label) ? CloseRoundIcon : null);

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
    isLoading,
    centerMessage,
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
                            <View style={{ maxHeight: WINDOWHEIGHT * 0.5 }}>
                    <Text style={[styles.message(fontSize), centerMessage && styles.messageCentered]}>
                      {showMessage}
                    </Text>
                  </View>
                  {isLoading && (
                    <ActivityIndicator size="large" color={Colors.blue7} style={styles.loadingIndicator} />
                  )}
                  {!isLoading && (
                  <View style={[styles.buttonRow, multipleActions && styles.buttonRowMultiple]}>
                  {multipleActions &&
                    <View style={[styles.customButtonView, styles.customButtonViewMultiple]}>
                    <CustomButton
                      btnStyle={[styles.cancelButton, styles.cancelButtonMultiple]}
                      text={secondaryResponseButton}
                      onClick={closeModal}
                      textStyle={[styles.buttonText2(fontSize), styles.buttonTextMultiple]}
                      SvgIcon={secondaryButtonIcon ? secondaryButtonIcon : (!secondaryButtonImageUrl ? resolveButtonIcon(secondaryResponseButton) : null)}
                      imageUrl={secondaryButtonImageUrl ? secondaryButtonImageUrl : null}
                      imageStyle={styles.buttonImageStyle}
                      iconStyle={styles.buttonIconStyle}
                    />
                  </View>
                  }
                  <View style={[styles.customButtonView, multipleActions && styles.customButtonViewMultiple]}>
                    <CustomButton
                      btnStyle={[styles.cancelButton, multipleActions && styles.cancelButtonMultiple]}
                      text={primaryResponseButton}
                      onClick={handleMessageModal}
                      textStyle={[styles.buttonText2(fontSize), multipleActions && styles.buttonTextMultiple]}
                      SvgIcon={primaryButtonIcon ? primaryButtonIcon : (!primaryButtonImageUrl ? resolveButtonIcon(primaryResponseButton) : null)}
                      imageUrl={primaryButtonImageUrl ? primaryButtonImageUrl : null}
                      imageStyle={styles.buttonImageStyle}
                      iconStyle={styles.buttonIconStyle}
                    />
                  </View>
                  </View>
                  )}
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
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginRight: 6,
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
        textAlign: 'left',
        fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
        fontFamily: FontsFamily.SOFIAPROMEDIUM,
        color: Colors.black3,
    }),
    messageCentered: {
        textAlign: 'center',
    },
    loadingIndicator: {
        alignSelf: 'center',
        marginBottom: 10,
    },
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
    buttonRow: {
        flexDirection: FlexProps.DIRECTIONROW,
        justifyContent: JustifyContentProps.CONTENTCENTER,
    },

    buttonRowMultiple: {
        width: '100%',
        alignItems: 'stretch',
    },
    customButtonViewMultiple: {
        flex: 1,
        marginHorizontal: 4,
    },
    cancelButtonMultiple: {
        width: '100%',
        height: undefined,
        minHeight: 35,
        paddingVertical: 6,
        paddingHorizontal: 6,
    },
    buttonTextMultiple: {
        flexShrink: 1,
        textAlign: 'center',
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
