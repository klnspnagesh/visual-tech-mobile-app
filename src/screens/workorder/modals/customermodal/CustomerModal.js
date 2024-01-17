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
import {CustomerModalStyles} from './CustomerModalStyles';
import {
  AttachmentDimensions,
  IconNames,
  IconSizes,
  ModalPositions,
} from '../../../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import CustomText from '../../../../components/atoms/CustomText';
import Strings from '../../../../utils/Strings';
import {BOTTOM_TAB_NAVIGATION} from '../../../../utils/constants';
import {WoDetailsStyles} from '../../../customer/info/CustInfoStyles';
import Colors from '../../../../utils/Colors';
const CustomerImg = '../../../../assets/Images/customerImg.png';
const ForwardImg = '../../../../assets/Images/ForwardArrow.png';
const CallImg = '../../../../assets/Images/Calling.png';
const ChatImg = '../../../../assets/Images/chatImg.png';
const LocationImg = '../../../../assets/Images/locationImg.png';

const CustomerModal = ({...props}) => {
  console.log(props, 'line24');
  const navigation = useNavigation();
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
              <View style={CustomerModalStyles.viewAlign1}>
                <View style={CustomerModalStyles.viewAlign2}>
                  <View style={CustomerModalStyles.viewAlign3}>
                    <View style={CustomerModalStyles.fisrtView}>
                      <Image
                        source={require(CustomerImg)}
                        resizeMode={AttachmentDimensions.RESIZEMODE}
                        style={CustomerModalStyles.custImage}
                      />
                      <CustomText
                        txtStyle={CustomerModalStyles.ImageGallerytxt}
                        text={props.customerName}
                      />
                    </View>

                    <View>
                      <TouchableOpacity
                        onPress={() => {
                          navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                            screen: 'INFO_CUSTOMER',
                            params: {
                              ...props,
                            },
                          });
                        }}>
                        <Image
                          source={require(ForwardImg)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={CustomerModalStyles.closeIcon}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {props?.params ? (
                    <View style={{marginTop: 4}}>
                      <View style={WoDetailsStyles.callimg}>
                        <TouchableOpacity style={{marginTop: 5}}>
                          <Icon
                            name={IconNames.CALL}
                            style={WoDetailsStyles.callIconView}
                            size={IconSizes.VERYSMALL}
                            color={Colors.black}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity style={{marginTop: 3}}>
                          <Icon
                            name={IconNames.VIDEOCAMS}
                            style={WoDetailsStyles.callIconView}
                            size={IconSizes.SMALL}
                            color={Colors.black}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity style={{marginTop: 3}}>
                          <Icon
                            name={IconNames.MAIL}
                            style={WoDetailsStyles.callIconView}
                            size={IconSizes.SMALL}
                            color={Colors.black}
                          />
                        </TouchableOpacity>
                      </View>
                      <View>
                        <Text>{props?.Phone}</Text>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={() => {
                        navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                          screen: 'INFO_CUSTOMER',
                          params: {
                            ...props,
                          },
                        });
                      }}>
                      <Image
                        source={require(ForwardImg)}
                        resizeMode={AttachmentDimensions.RESIZEMODE}
                        style={CustomerModalStyles.closeIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                <View>
                  <Text
                    numberOfLines={2}
                    style={CustomerModalStyles.custdescTxtStyle}>
                    {props.customerdesc}
                  </Text>
                </View>
                <View>
                  {/* <View
                    style={
                      props.customerdesc
                        ? CustomerModalStyles.footerView
                        : CustomerModalStyles.footerView2
                    }> */}
                  {props?.params ? (
                    ''
                  ) : (
                    <View style={CustomerModalStyles.footerView}>
                      <TouchableOpacity
                        style={CustomerModalStyles.callView}
                        onPress={() => {
                          Linking.openURL(`tel:${props.Phone}`);
                        }}>
                        <Image
                          source={require(CallImg)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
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
                          resizeMode={AttachmentDimensions.RESIZEMODE}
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
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={CustomerModalStyles.locationIcon}
                        />
                        <CustomText
                          txtStyle={CustomerModalStyles.locationTxtStyle}
                          text={Strings.DIRECTION}
                        />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default CustomerModal;
