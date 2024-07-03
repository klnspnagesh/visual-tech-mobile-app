import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import {
  IconNames,
  ModalPositions,
  IconSizes,
  increaseIconSize,
} from '../../../../utils/Values';
import CustomText from '../../../../components/atoms/CustomText';
import Strings from '../../../../utils/Strings';
import {CreateWoSaveDiscardStyles} from './CreateWoSaveDiscardStyles';
import {useFontSize} from '../../../../components/FontSizeContext';
import CustomIcon from '../../../../components/atoms/CustomIcon';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {TOP_TABS_NAVIGATION} from '../../../../utils/constants';

const CloseImg = require('../../../../assets/Images/CloseOverlay.png');

const CreateWoSaveDiscardModal = ({
  isVisible,
  onClose,
  // onCloseAlert,
  //   equipObj,
  //   setEquipObj,
  //   createEquipFun,
  route,
  navigation,
}) => {
  const {fontSize, iconSize} = useFontSize();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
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
                  <View style={CreateWoSaveDiscardStyles.iconTop}>
                    <View style={CreateWoSaveDiscardStyles.button1}>
                      <TouchableOpacity onPress={onClose}>
                        <View style={CreateWoSaveDiscardStyles.buttonReturn}>
                          <Text
                            style={CreateWoSaveDiscardStyles.buttonReturnText(
                              fontSize,
                            )}>
                            {'Cancel'}
                          </Text>
                          <Icon
                            name={'close'}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
                            style={CreateWoSaveDiscardStyles.icon1}
                          />
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          if (route?.params?.editable) {
                            SubNavigation({
                              to: TOP_TABS_NAVIGATION,
                              screen: Strings.DETAILS,
                              params: {
                                sono: route?.params?.sono,
                                interfacenumber: route?.params?.interfacenumber,
                                custNo: route?.params?.custNo,
                                customerName: route?.params?.customerName,
                                customerDesc: route?.params?.customerDesc,
                                jobStatus: route?.params?.jobStatus,
                                // cookies: params?.cookies,
                                // attachment: route?.params?.custItem?.attachments,
                                // woObject: route?.params?.custItem,
                              },
                              navigation: navigation,
                            });
                          } else {
                            navigation.goBack();
                          }
                        }}>
                        <View style={CreateWoSaveDiscardStyles.buttonDiscard}>
                          <Text
                            style={CreateWoSaveDiscardStyles.buttonDiscardText(
                              fontSize,
                            )}>
                            {Strings.DISCARD}
                          </Text>
                          <Icon
                            name={IconNames.TRASH}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
                            style={CreateWoSaveDiscardStyles.icon2}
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

export default CreateWoSaveDiscardModal;
