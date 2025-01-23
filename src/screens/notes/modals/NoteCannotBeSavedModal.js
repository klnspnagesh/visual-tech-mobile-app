import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {NoteCannotBeSavedModalStyles} from './NoteCannotBeSavedModalStyles';
import {
  IconNames,
  ModalPositions,
  IconSizes,
  AttachmentDimensions,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {StatusChangeAlertStyles} from '../../workorder/modals/customermodal/StatusChangeAlertStyles';
import {useFontSize} from '../../../components/FontSizeContext';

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
        <TouchableOpacity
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
                    <TouchableOpacity onPress={props.props}>
                      <View>
                        <Image
                          source={require('../../../assets/Images/CloseOverlay.png')}
                          style={{
                            height: increaseIconSize(IconSizes.SMALL, iconSize),
                            width: increaseIconSize(IconSizes.SMALL, iconSize),
                          }}
                        />
                      </View>
                    </TouchableOpacity>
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
                      <TouchableOpacity
                      // onPress={() => props.navigation.goBack()}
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
                      </TouchableOpacity>
                      <TouchableOpacity onPress={props.props}>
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
                      </TouchableOpacity>
                    </View>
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

export default NoteCannotBeSavedModal;
