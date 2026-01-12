import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Pressable,
} from 'react-native';

import {
  ModalPositions,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  FontsValues,
  FontsFamily,
  LettersSpacing,
  FlexProps,
  increaseIconSize,
} from '../../../../utils/Values';
import CustomText from '../../../../components/atoms/CustomText';
import Strings from '../../../../utils/Strings';
import {CreateWoSaveDiscardStyles} from './CreateWoSaveDiscardStyles';
import {useFontSize} from '../../../../components/FontSizeContext';
import Colors from '../../../../utils/Colors';

import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../../assets/Images/save.svg';

const CreateWoSaveDiscardModal = ({isVisible, onClose, _route, navigation, handleDiscardButton,discardText}) => {
  const {fontSize, iconSize} = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}s
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <Pressable
          style={CreateWoSaveDiscardStyles.mainView}
          onPress={onClose}>
          <View>
            <TouchableWithoutFeedback>
              <View style={CreateWoSaveDiscardStyles.modalView}>
                <View style={CreateWoSaveDiscardStyles.ImageGalleryView}>
                  <View style={CreateWoSaveDiscardStyles.fisrtView}>
                    <CustomText
                      txtStyle={CreateWoSaveDiscardStyles.ImageGallerytxt(
                        fontSize,
                      )}
                      text={Strings.DISCARDCHANGES}
                    />
                    <Pressable onPress={onClose}
                       hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
                      <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                    </Pressable>
                  </View>
                </View>

                <View>
                  <Text
                    style={CreateWoSaveDiscardStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {discardText || Strings.CHANGESHAVENOTSAVED}
                  </Text>
                </View>
                <View>
                  <View style={styles.buttons}>
                    <Pressable
                      style={styles.cancelButton}
                      onPress={onClose}
                      activeOpacity={0.7}>
                      <Text style={styles.buttonText2(fontSize)}>Cancel</Text>
                      <CloseMainIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    </Pressable>

                    <Pressable
                      style={styles.saveButton}
                      onPress={() => {
                        handleDiscardButton();
                      }}
                      activeOpacity={0.7}>
                      <Text style={styles.buttonText(fontSize)}>
                        {Strings.DISCARD}
                      </Text>
                      <SaveIcon width={iconSizeValue} height={iconSizeValue} />
                    </Pressable>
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

export default CreateWoSaveDiscardModal;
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
  },
  cancelButton: {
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
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
  }),
  buttonText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
  }),

  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
});
