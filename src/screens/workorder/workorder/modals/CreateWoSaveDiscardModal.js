import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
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
} from '../../../../utils/Values';
import CustomText from '../../../../components/atoms/CustomText';
import Strings from '../../../../utils/Strings';
import {CreateWoSaveDiscardStyles} from './CreateWoSaveDiscardStyles';
import {useFontSize} from '../../../../components/FontSizeContext';
import CustomIcon from '../../../../components/atoms/CustomIcon';
import CustomButton from '../../../../components/atoms/CustomButton';
import Colors from '../../../../utils/Colors';

const CloseImg = require('../../../../assets/Images/CloseOverlay.png');

const CreateWoSaveDiscardModal = ({isVisible, onClose, _route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}s
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <TouchableOpacity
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
                    <TouchableOpacity onPress={onClose}>
                      <CustomIcon
                        imageUrl={CloseImg}
                        imageStyle={CreateWoSaveDiscardStyles.closeImgStyle(
                          iconSize,
                        )}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View>
                  <Text
                    style={CreateWoSaveDiscardStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {Strings.CHANGESHAVENOTSAVED}
                  </Text>
                </View>
                <View>
                  <View style={styles.buttons}>
                    <CustomButton
                      btnStyle={styles.cancelButton}
                      text={'Cancel'}
                      textStyle={styles.buttonText2(fontSize)}
                      onClick={onClose}
                      imageUrl={require('../../../../assets/Images/AddMain.png')}
                      imageStyle={{
                        transform: [{rotate: '45deg'}],
                        height: 18,
                        width: 18,
                        marginTop: 1,
                        marginLeft: 1,
                      }}
                    />

                    <CustomButton
                      btnStyle={styles.saveButton}
                      text={Strings.DISCARD}
                      textStyle={styles.buttonText(fontSize)}
                      onClick={() => {
                        navigation.goBack();
                      }}
                      imageUrl={require('../../../../assets/Images/saveLarge.png')}
                      imageStyle={{
                        height: 18,
                        width: 18,
                        marginLeft: 1,
                        marginLeft: 3,
                      }}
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
  buttonText3: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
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
