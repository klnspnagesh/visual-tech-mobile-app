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
import DynamicButton from '../../../../components/DynamicButton';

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
                    <DynamicButton
                      title={'Cancel'}
                      Icon={CloseMainIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={onClose}
                    />
                    <DynamicButton
                      title={Strings.DISCARD}
                      Icon={SaveIcon}
                      btnSizeValue={iconSizeValue}
                      onPress={() => {
                        handleDiscardButton();
                      }}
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

export default CreateWoSaveDiscardModal;
const styles = StyleSheet.create({
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 10,
  },
});
