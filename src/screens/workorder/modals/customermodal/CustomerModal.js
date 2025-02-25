import React, { useEffect, useState } from 'react';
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
  FontsFamily,
  FontsValues,
  IconSizes,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import CustomText from '../../../../components/atoms/CustomText';
import Strings from '../../../../utils/Strings';
import {
  BOTTOM_TAB_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import { getUserFromStorageAsync } from '../../../../services/LocalStorage';
import DeviceInfo from 'react-native-device-info';
const CustomerImg = '../../../../assets/Images/customerImg.png';
const Close = '../../../../assets/Images/CloseOverlay.png';
const CallImg = '../../../../assets/Images/Callimg.png';
const ChatImg = '../../../../assets/Images/Chatbubbleimg.png';
const logout = '../../../../assets/Images/logout.png';

const CustomerModal = ({
  closeCustomerModal,
  custModalVisible,
  // customerName,
  // customerdesc,
  // custNo,
  // Phone,
  // latitude,
  // longitude,
  // params,
  customerItem,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [communicationEnable, setCommunicationenable] = useState(false);
  const navigation = useNavigation();
  const custItem = customerItem?.Customer?.id;
  const wonum = customerItem?.id;
  const status = customerItem?.status;
  const custName = customerItem?.Customer.name;
  const interface_number = customerItem?.interfacenumber;
  let orientation = HandleModeChange();

  const handleCustomerCloseModal = () => {
    closeCustomerModal();
  };
useEffect(()=>{
   const updateCommunication = async() => {
      const communication_enable = await getUserFromStorageAsync('communication_enable');
      setCommunicationenable(communication_enable);
   };
   updateCommunication();
},[]);
const isTablet = DeviceInfo.isTablet();
  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      onRequestClose={closeCustomerModal}
      propagateSwipe={true}
      visible={custModalVisible}>
      <TouchableOpacity
        style={CustomerModalStyles.mainView}
        onPress={closeCustomerModal}>
        <View style={{width:'100%'}}>
          <TouchableWithoutFeedback style={{width:'100%'}}>
            <View style={CustomerModalStyles.viewAlign1(orientation)}>
              <View style={CustomerModalStyles.viewAlign2}>
                <View style={CustomerModalStyles.viewAlign3(orientation)}>
                  <View style={[CustomerModalStyles.fisrtView,{marginLeft:15}]}>
                    <Image
                      source={require(CustomerImg)}
                      resizeMode={AttachmentDimensions.RESIZEMODE}
                      style={CustomerModalStyles.custImage(iconSize)}
                    />
                    <CustomText
                      txtStyle={CustomerModalStyles.ImageGallerytxt(
                        fontSize,
                        orientation,
                      )}
                      text={
                        customerItem?.contact?.name
                          ? customerItem.contact.name
                          : customerItem?.contact?.first_name &&
                            customerItem?.contact?.last_name
                          ? `${customerItem.contact.first_name} ${customerItem.contact.last_name}`
                          : ''
                      }
                    />
                  </View>
                  <View style={{   paddingRight:
                            orientation === Varaitions.LANDSCAPE ? 0 : 10,
                            right: isTablet && orientation === Varaitions.LANDSCAPE ? 25 : 0,
                            }}>
                    <TouchableOpacity
                      onPress={()=>handleCustomerCloseModal()} hitSlop={{top:10,bottom:10,left:10,right:10}}
                      // style={{
                      //   backgroundColor: 'orange',
                      // }}
                      >
                      <Image
                        source={require(Close)}
                        resizeMode={AttachmentDimensions.RESIZEMODE}
                        style={CustomerModalStyles.closeIcon(iconSize)}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* {customerdesc && (
                    <View>
                      <Text
                        numberOfLines={2}
                        style={CustomerModalStyles.custdescTxtStyle}>
                        {customerdesc}
                      </Text>
                    </View>
                  )} */}
                {customerItem?.contact?.note?.trim().length > 0 &&
                  <View
                    style={{
                      paddingHorizontal: 10,
                    }}>
                    <Text
                      style={{ fontSize: 14, fontFamily: FontsFamily.SOFIAPRO }}>
                      {customerItem?.contact?.note}
                    </Text>
                  </View>}

                <View>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'center',
                      marginTop: 4,
                    }}>
                      {communicationEnable === true &&
                    <TouchableOpacity
                      onPress={() => {
                        Linking.openURL(`tel:${customerItem.Customer.phone}`);
                      }}>
                      <View
                        style={{
                          height: 30,
                          // width: 70,
                          // width:
                          //   orientation === Varaitions.LANDSCAPE ? 70 : 70,
                          paddingHorizontal:
                            orientation === Varaitions.LANDSCAPE ? 10 : 10,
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
                              FontsValues.SEMIMEDIUM,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                          }}>
                          Call
                        </Text>
                        <Image
                          source={require(CallImg)}
                          style={{
                            marginLeft: 7,
                            height: increaseIconSize(
                              IconSizes.ICONSIZE13,
                              iconSize,
                            ),
                            width: increaseIconSize(
                              IconSizes.ICONSIZE13,
                              iconSize,
                            ),
                            marginTop: 3,
                          }}
                        />
                      </View>
                    </TouchableOpacity>}
                    {communicationEnable === true &&
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                          screen: Strings.COMMUNICATION,
                        })
                      }>
                      <View
                        style={{
                          height: 30,
                          // width:
                          //   orientation === Varaitions.LANDSCAPE ? 140 : 100,
                          paddingHorizontal:
                            orientation === Varaitions.LANDSCAPE ? 10 : 10,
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
                          style={{
                            marginLeft: 7,
                            height: increaseIconSize(
                              IconSizes.ICONSIZE13,
                              iconSize,
                            ),
                            width: increaseIconSize(
                              IconSizes.ICONSIZE13,
                              iconSize,
                            ),
                            marginTop: 2,
                          }}
                        />
                      </View>
                    </TouchableOpacity>
                    }
                    <TouchableOpacity
                      onPress={() => {
                        closeCustomerModal();
                        navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                          screen: 'INFO_CUSTOMER',
                          pageName: 'Customer',

                          // closeCustomerModal,
                          // custModalVisible,
                          custItem,
                          wonum,
                          status,
                          custName,
                          interface_number,
                          // customerName,
                          // customerdesc,
                          // custNo,
                          // Phone,
                          // latitude,
                          // longitude,
                          // params: {
                          //   params,
                          // },
                        });
                      }}>
                      <View
                        style={{
                          height: 30,
                          // width: 134,
                          paddingHorizontal:
                            orientation === Varaitions.LANDSCAPE ? 10 : 10,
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
                          See customer
                        </Text>
                        <Image
                          source={require(logout)}
                          style={{marginLeft: 8}}
                        />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* <View>
                    <View style={CustomerModalStyles.footerView}>
                      <TouchableOpacity
                        style={CustomerModalStyles.callView}
                        onPress={() => {
                          Linking.openURL(`tel:${Phone}`);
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
                            `google.navigation:q=${latitude}+${longitude}`,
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
                  </View> */}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

export default CustomerModal;
