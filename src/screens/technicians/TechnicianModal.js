import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Linking,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {CustomerModalStyles} from '../workorder/modals/customermodal/CustomerModalStyles';
import {
  AttachmentDimensions,
  FontsFamily,
  FontsValues,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import CustomText from '../../components/atoms/CustomText';
import Strings from '../../utils/Strings';
import {
  BOTTOM_TAB_NAVIGATION,
  Varaitions,
  WINDOWWIDTH,
} from '../../utils/constants';
import {useFontSize} from '../../components/FontSizeContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import {isTablet} from 'react-native-device-info';
import Colors from '../../utils/Colors';
const CustomerImg = require('../../assets/Images/customerImg.png');
const Close = '../../assets/Images/CloseOverlay.png';
const CallImg = '../../assets/Images/FocussedCall.png';
const ChatImg = '../../assets/Images/FocussedChat.png';
const logout = '../../assets/Images/logout.png';

import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import PhoneIcon from '../../assets/Images/phone.svg';
import ChatIcon from '../../assets/Images/chat.svg';
import LogOutIcon from '../../assets/Images/logout.svg';

const TechnicianModal = ({...props}) => {
  const {fontSize, iconSize} = useFontSize();
  const navigation = useNavigation();
  let orientation = HandleModeChange();

  const iconSizeValue = increaseIconSize(20, iconSize);
  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      onRequestClose={props.props}
      propagateSwipe={true}
      visible={props.props3}>
      <TouchableOpacity
        style={CustomerModalStyles.mainView}
        onPress={props.props}>
        <View style={{width: '100%'}}>
          <TouchableWithoutFeedback style={{width: '100%'}}>
            <View style={CustomerModalStyles.customerviewAlign1(orientation)}>
              <View style={CustomerModalStyles.customerviewAlign2(orientation)}>
                <View
                  style={CustomerModalStyles.viewAligncustomer3(orientation)}>
                  <View style={[CustomerModalStyles.fisrttechnicianView(orientation)]}>
                    <Image
                      source={CustomerImg}
                      resizeMode={AttachmentDimensions.AttachmentDimensions}
                      style={CustomerModalStyles.custImage(iconSize)}
                    />
                    <View style={CustomerModalStyles.techWidth(orientation)}>
                      <CustomText
                        txtStyle={CustomerModalStyles.ImageTechGallerytxt(fontSize)}
                        text={props.technicianName}
                      />
                    </View>
                    {/* <View style={{marginLeft: (WINDOWWIDTH * 8) / 100}}> */}
                      <TouchableOpacity
                        onPress={props.props}>
                        <CloseIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </TouchableOpacity>
                    {/* </View> */}
                  </View>

                  {/* <View style={{justifyContent: 'flex-end'}}>
                    <TouchableOpacity
                      onPress={props.props}
                      style={{marginBottom: 4, marginRight: 10}}>
                      <CloseIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={{marginRight: 10}}
                      />
                    </TouchableOpacity>
                  </View> */}
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'center',
                    marginTop: 5,
                  }}>
                  <TouchableOpacity
                    onPress={() => {
                      Linking.openURL(`tel:${props.Phone}`);
                    }}>
                    <View
                      style={{
                        height: 30,
                        paddingHorizontal:
                          props?.techItem?.length === 1
                            ? orientation === Varaitions.LANDSCAPE
                              ? 20
                              : (WINDOWWIDTH * 10) / 100 // Adjust these values as needed
                            : orientation === Varaitions.LANDSCAPE
                            ? 10
                            : 10, // Adjust these values as needed
                        borderWidth: 1,
                        borderRadius: 6,
                        borderColor: Colors.gray4,
                        marginBottom: 8,
                        flexDirection: 'row',
                        marginRight: 10,
                        borderBottomWidth: 3,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <Text
                        style={{
                          textAlign: 'center',
                          fontSize: increaseFontSize(
                            FontsValues.SMALL,
                            fontSize,
                          ),
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        }}>
                        Call
                      </Text>
                      <PhoneIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={{marginLeft: 5}}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                        screen: Strings.COMMUNICATION,
                      })
                    }>
                    <View
                      style={{
                        height: 30,
                        paddingHorizontal:
                          props?.techItem?.length === 1
                            ? orientation === Varaitions.LANDSCAPE
                              ? 20
                              : (WINDOWWIDTH * 10) / 100 // Adjust these values as needed
                            : orientation === Varaitions.LANDSCAPE
                            ? 10
                            : 10, // Adjust these values as needed
                        borderWidth: 1,
                        borderColor: Colors.gray4,
                        marginBottom: 8,
                        borderRadius: 6,
                        borderBottomWidth: 3,
                        flexDirection: 'row',
                        marginRight: 10,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <Text
                        style={{
                          textAlign: 'center',
                          fontSize: increaseFontSize(
                            FontsValues.SMALL,
                            fontSize,
                          ),
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        }}>
                        Message
                      </Text>
                      <ChatIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={{marginLeft: 5}}
                      />
                    </View>
                  </TouchableOpacity>
                  {props.techItem.length === 1 ? (
                    ''
                  ) : (
                    <TouchableOpacity onPress={props.deleteTechFormDetails}>
                      <View
                        style={{
                          height: 30,
                          paddingHorizontal:
                            orientation === Varaitions.LANDSCAPE ? 10 : 8,
                          borderWidth: 1,
                          borderRadius: 6,
                          borderColor: Colors.gray4,
                          marginBottom: 8,
                          borderBottomWidth: 3,
                          flexDirection: 'row',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                        <Text
                          style={{
                            textAlign: 'center',
                            fontSize: increaseFontSize(
                              FontsValues.SMALL,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                          }}>
                          Remove From Wo
                        </Text>
                        {/* <Image
                          source={require(logout)}
                          style={{marginLeft: 8}}
                        /> */}
                        <LogOutIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                          style={{marginLeft: 8}}
                        />
                      </View>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};
 
export default TechnicianModal;