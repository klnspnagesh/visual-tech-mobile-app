import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {NoteCannotBeSavedModalStyles} from './NoteCannotBeSavedModalStyles';
import {
  IconNames,
  ModalPositions,
  IconSizes,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import {notes_test_ids} from '../../../utils/AutomationTestId';

const NoteCannotBeSavedModal = ({...props}) => {
  const {fontSize, iconSize} = useFontSize();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <Pressable
          testID={notes_test_ids.note_cannot_saved_backdrop}
          accessible={true}
          accessibilityLabel={notes_test_ids.note_cannot_saved_backdrop}
          style={NoteCannotBeSavedModalStyles.mainView}
          onPress={props.props}>
          <View>
            <TouchableWithoutFeedback>
              <View style={NoteCannotBeSavedModalStyles.modalView}>
                <View style={NoteCannotBeSavedModalStyles.ImageGalleryView}>
                  <View style={NoteCannotBeSavedModalStyles.fisrtView}>
                    <CustomText
                      txtStyle={NoteCannotBeSavedModalStyles.ImageGallerytxt(
                        fontSize,
                      )}
                      text={Strings.NOTECANNOTBESAVED}
                    />
                    <Pressable
                      testID={notes_test_ids.note_cannot_saved_close}
                      accessible={true}
                      accessibilityLabel={notes_test_ids.note_cannot_saved_close}
                      onPress={props.props}>
                      <View>
                        <Image
                          source={require('../../../assets/Images/CloseOverlay.png')}
                          style={{
                            height: increaseIconSize(IconSizes.SMALL, iconSize),
                            width: increaseIconSize(IconSizes.SMALL, iconSize),
                          }}
                        />
                      </View>
                    </Pressable>
                  </View>
                </View>

                <View>
                  <Text
                    numberOfLines={1}
                    style={NoteCannotBeSavedModalStyles.custdescTxtStyle(
                      fontSize,
                    )}>
                    {Strings.NOTECONNOTBESAVEDDESC1}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={NoteCannotBeSavedModalStyles.custdescTxtStyle2(
                      fontSize,
                    )}>
                    {Strings.NOTECONNOTBESAVEDDESC2}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={NoteCannotBeSavedModalStyles.custdescTxtStyle3(
                      fontSize,
                    )}>
                    {Strings.NOTECONNOTBESAVEDDESC3}
                  </Text>
                </View>
                <View>
                  <View style={NoteCannotBeSavedModalStyles.iconTop}>
                    <View style={NoteCannotBeSavedModalStyles.button1}>
                      <Pressable
                      >
                        <View
                          style={NoteCannotBeSavedModalStyles.buttonDiscard}>
                          <Text
                            style={NoteCannotBeSavedModalStyles.buttonDiscardText(
                              fontSize,
                            )}>
                            {Strings.DISCARD}
                          </Text>
                          <Icon
                            name={IconNames.TRASH}
                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                            style={NoteCannotBeSavedModalStyles.icon2}
                          />
                        </View>
                      </Pressable>
                      <Pressable
                        testID={notes_test_ids.note_cannot_saved_return}
                        accessible={true}
                        accessibilityLabel={notes_test_ids.note_cannot_saved_return}
                        onPress={props.props}>
                        <View style={NoteCannotBeSavedModalStyles.buttonReturn}>
                          <Text
                            style={NoteCannotBeSavedModalStyles.buttonReturnText(
                              fontSize,
                            )}>
                            {Strings.RETURNTONOTE}
                          </Text>
                          <Icon
                            name={IconNames.PENCIL}
                            size={increaseIconSize(IconSizes.SMALL2, iconSize)}
                            style={NoteCannotBeSavedModalStyles.icon1}
                          />
                        </View>
                      </Pressable>
                    </View>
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

export default NoteCannotBeSavedModal;
