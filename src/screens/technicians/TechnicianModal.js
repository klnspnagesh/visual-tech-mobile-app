import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Linking,
  Alert,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {CustomerModalStyles} from '../workorder/modals/customermodal/CustomerModalStyles';
import {
  AttachmentDimensions,
  FontsFamily,
  FontsValues,
  ModalPositions,
  increaseFontSize,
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
import {deleteWoAssignment} from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
const CustomerImg = require('../../assets/Images/customerImg.png');
const Close = '../../assets/Images/CloseOverlay.png';
const CallImg = '../../assets/Images/FocussedCall.png';
const ChatImg = '../../assets/Images/FocussedChat.png';
const logout = '../../assets/Images/logout.png';

const TechnicianModal = ({...props}) => {
  const {fontSize, iconSize} = useFontSize();
  const navigation = useNavigation();
  let orientation = HandleModeChange();

  // const deleteTechFormDetails = async () => {
  //   if (props.techItem.length > 1) {
  //     const removeDetailsTech = deleteWoAssignment(
  //       props.selectedId,
  //       props.woId,
  //     );
  //     if (removeDetailsTech === true) {
  //       Alert.alert('Deleted successfully');
  //       // props.props3;
  //     }
  //   } else {
  //     Alert.alert('Atleast one technician is needed');
  //   }
  // };
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <TouchableOpacity
          style={CustomerModalStyles.mainView}
          onPress={props.props}>
          <View>
            <TouchableWithoutFeedback>
              <View style={CustomerModalStyles.viewAlign1(orientation)}>
                <View style={CustomerModalStyles.viewAlign2}>
                  <View style={CustomerModalStyles.viewAlign3(orientation)}>
                    <View style={CustomerModalStyles.fisrtView}>
                      <Image
                        source={CustomerImg}
                        resizeMode={AttachmentDimensions.AttachmentDimensions}
                        style={CustomerModalStyles.custImage(iconSize)}
                      />
                      <CustomText
                        txtStyle={CustomerModalStyles.ImageGallerytxt(fontSize)}
                        text={props.technicianName}
                      />
                    </View>

                    <View>
                      <TouchableOpacity onPress={props.props}>
                        <Image
                          source={require(Close)}
                          resizeMode={AttachmentDimensions.AttachmentDimensions}
                          style={CustomerModalStyles.closeIcon(iconSize)}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* {props.customerdesc && (
                    <View>
                      <Text
                        numberOfLines={2}
                        style={CustomerModalStyles.custdescTxtStyle}>
                        {props.customerdesc}
                      </Text>
                    </View>
                  )} */}

                  <View>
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
                            // width: 70,
                            // width:
                            //   orientation === Varaitions.LANDSCAPE ? 60 : 70,
                            // paddingHorizontal:
                            //   orientation === Varaitions.LANDSCAPE ? 10 : 10,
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
                            borderColor: 'black',
                            marginBottom: 8,
                            flexDirection: 'row',
                            marginRight: 10,
                            justifyContent: 'center',
                            alignItems: 'center',
                            backgroundColor: '#E9EBEC',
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
                          <Image
                            source={require(CallImg)}
                            style={{marginLeft: 4}}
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
                            // paddingHorizontal:
                            //   orientation === Varaitions.LANDSCAPE ? 10 : 10,
                            // width:
                            //   orientation === Varaitions.LANDSCAPE ? 130 : 100,
                            paddingHorizontal:
                              props?.techItem?.length === 1
                                ? orientation === Varaitions.LANDSCAPE
                                  ? 20
                                  : (WINDOWWIDTH * 10) / 100 // Adjust these values as needed
                                : orientation === Varaitions.LANDSCAPE
                                ? 10
                                : 10, // Adjust these values as needed
                            borderWidth: 1,
                            borderColor: 'black',
                            marginBottom: 8,
                            borderRadius: 6,
                            flexDirection: 'row',
                            marginRight: 10,
                            justifyContent: 'center',
                            alignItems: 'center',
                            backgroundColor: '#E9EBEC',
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
                          <Image
                            source={require(ChatImg)}
                            style={{marginLeft: 4, resizeMode: 'contain'}}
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
                              // width:
                              //   orientation === Varaitions.LANDSCAPE ? 170 : 160,
                              borderWidth: 1,
                              borderRadius: 6,
                              borderColor: 'black',
                              marginBottom: 8,
                              flexDirection: 'row',
                              justifyContent: 'center',
                              alignItems: 'center',
                              backgroundColor: '#E9EBEC',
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
                            <Image
                              source={require(logout)}
                              style={{marginLeft: 8}}
                            />
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>

                  {/* <View>
                    <View style={CustomerModalStyles.footerView}>
                      <TouchableOpacity
                        style={CustomerModalStyles.callView}
                        onPress={() => {
                          Linking.openURL(`tel:${props.Phone}`);
                        }}>
                        <Image
                          source={require(CallImg)}
                          resizeMode={AttachmentDimensions.AttachmentDimensions}
                          style={CustomerModalStyles.locationIcon}
                        />
                        <CustomText
                          txtStyle={CustomerModalStyles.calltxtStyle}
                          text={Strings.CALL}
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() =>
                          navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                            screen: Strings.COMMUNICATION,
                          })
                        }
                        style={CustomerModalStyles.chatViewStyle}>
                        <Image
                          source={require(ChatImg)}
                          resizeMode={AttachmentDimensions.AttachmentDimensions}
                          style={CustomerModalStyles.locationIcon}
                        />
                        <CustomText
                          txtStyle={CustomerModalStyles.chatTxtStyle}
                          text={Strings.MESSAGE}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          Linking.openURL(
                            `google.navigation:q=${props.latitude}+${props.longitude}`,
                          )
                        }
                        style={CustomerModalStyles.locationViewStyle}>
                        <Image
                          source={require(LocationImg)}
                          resizeMode={AttachmentDimensions.AttachmentDimensions}
                          style={CustomerModalStyles.locationIcon}
                        />
                        <CustomText
                          txtStyle={CustomerModalStyles.locationTxtStyle}
                          text={Strings.DIRECTION}
                        />
                      </TouchableOpacity>
                    </View>
                  </View> */}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default TechnicianModal;
