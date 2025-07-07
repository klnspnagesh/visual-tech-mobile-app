import React, {useEffect, useState} from 'react';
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
import {BOTTOM_TAB_NAVIGATION, Varaitions} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import DeviceInfo from 'react-native-device-info';
import Colors from '../../../../utils/Colors';
import {
  convertToBase64,
  getImageUri,
} from '../../workorder/workOrderUtils/WorkOrderUtils';
const CustomerImg = '../../../../assets/Images/customerImg.png';
const Close = '../../../../assets/Images/CloseOverlay.png';
const CallImg = '../../../../assets/Images/Callimg.png';
const ChatImg = '../../../../assets/Images/Chatbubbleimg.png';
const logout = '../../../../assets/Images/logout.png';

import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import ChatIcon from '../../../../assets/Images/chat.svg';
import PhoneIcon from '../../../../assets/Images/phone.svg';

const CustomerModal = ({
  closeCustomerModal,
  custModalVisible,
  customerItem,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [communicationEnable, setCommunicationenable] = useState(false);
  const navigation = useNavigation();
  const custItem = customerItem?.Customer?.id;
  const wonum = customerItem?.id;
  const status = customerItem?.status;
  const custName = customerItem?.Customer?.name;
  const interface_number = customerItem?.interfacenumber;
  let orientation = HandleModeChange();

  const handleCustomerCloseModal = () => {
    closeCustomerModal();
  };
  useEffect(() => {
    const updateCommunication = async () => {
      const communication_enable = await getUserFromStorageAsync(
        'communication_enable',
      );
      setCommunicationenable(communication_enable);
    };
    updateCommunication();
  }, []);
  const isTablet = DeviceInfo.isTablet();
  const primaryContact_note =
    Array.isArray(customerItem?.primaryContact) &&
    customerItem?.primaryContact[0]?.note !== null &&
    !customerItem.primaryContact[0]?.note?.includes('null')
      ? customerItem?.primaryContact[0]
      : customerItem?.contact &&
        customerItem?.contact?.note !== null &&
        !customerItem?.contact?.note?.includes('null')
      ? customerItem?.contact
      : {};

  const primaryContact_name =
    Array.isArray(customerItem?.primaryContact) &&
    customerItem.primaryContact[0]?.name !== null &&
    !customerItem.primaryContact[0]?.name?.includes('null')
      ? customerItem.primaryContact[0]
      : customerItem?.contact &&
        customerItem?.contact?.name !== null &&
        !customerItem?.contact?.name?.includes('null')
      ? customerItem?.contact
      : {};
  const telephone =
    Array.isArray(customerItem?.primaryContact) &&
    customerItem.primaryContact[0]?.telephone !== null &&
    !customerItem.primaryContact[0]?.telephone?.includes('null')
      ? customerItem.primaryContact[0]
      : customerItem?.contact &&
        customerItem?.contact?.telephone !== null &&
        !customerItem?.contact?.telephone?.includes('null')
      ? customerItem?.contact
      : {};

  const iconSizeValue = increaseIconSize(20, iconSize);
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
        <View style={{width: '100%'}}>
          <TouchableWithoutFeedback
            style={{width: '100%', backgroundColor: 'yellow'}}>
            <View style={CustomerModalStyles.customerviewAlign1(orientation)}>
              <View style={CustomerModalStyles.customerviewAlign2(orientation)}>
                <View style={CustomerModalStyles.viewAlignNOte3(orientation)}>
                  <View style={[CustomerModalStyles.fisrtView(orientation)]}>
                    <View>
                      {customerItem?.contact?.picture ? (
                        <Image
                          source={{
                            uri: getImageUri(customerItem?.contact?.picture),
                          }}
                          style={CustomerModalStyles.contactUserPic(iconSize)}
                        />
                      ) : (
                        <Image
                          source={require(CustomerImg)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={CustomerModalStyles.custImage(iconSize)}
                        />
                      )}
                    </View>
                    <CustomText
                      txtStyle={CustomerModalStyles.ImageGallerytxt(
                        fontSize,
                        orientation,
                      )}
                      text={
                        primaryContact_name?.name
                          ? primaryContact_name?.name
                          : ''
                      }
                    />
                  </View>
                  <View style={{marginTop: 3}}>
                    <TouchableOpacity
                      onPress={() => handleCustomerCloseModal()}>
                      <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                    </TouchableOpacity>
                  </View>
                </View>
                {primaryContact_note?.note?.trim()?.length > 0 && (
                  <View
                    style={{
                      paddingHorizontal: 15,
                    }}>
                    <Text
                      style={{fontSize: 14, fontFamily: FontsFamily.SOFIAPRO}}>
                      {primaryContact_note?.note}
                    </Text>
                  </View>
                )}

                <View>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'center',
                      marginTop: 4,
                    }}>
                    {communicationEnable === true && (
                      <TouchableOpacity
                        onPress={() => {
                          Linking.openURL(`tel:${telephone?.telephone}`);
                        }}>
                        <View
                          style={{
                            height: 30,
                            paddingHorizontal:
                              orientation === Varaitions.LANDSCAPE ? 10 : 10,
                            borderWidth: 1,
                            borderRadius: 6,
                            borderColor: Colors.gray4,
                            marginBottom: 8,
                            flexDirection: 'row',
                            marginRight: 10,
                            justifyContent: 'center',
                            borderBottomWidth: 3,
                            alignItems: 'center',
                          }}>
                          <Text
                            style={{
                              textAlign: 'center',
                              fontSize: increaseFontSize(
                                FontsValues.SMALLMEDIUM,
                                fontSize,
                              ),
                              // marginLeft: 7,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            Call
                          </Text>
                          {/* <PhoneIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          /> */}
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
                      </TouchableOpacity>
                    )}
                    {communicationEnable === true && (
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
                              orientation === Varaitions.LANDSCAPE ? 10 : 10,
                            borderWidth: 1,
                            borderColor: Colors.gray4,
                            marginBottom: 8,
                            borderRadius: 6,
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
                                FontsValues.SMALLMEDIUM,
                                fontSize,
                              ),
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            Message
                          </Text>
                          {/* <ChatIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          /> */}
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
                    )}
                    <TouchableOpacity
                      onPress={() => {
                        closeCustomerModal();
                        navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                          screen: 'INFO_CUSTOMER',
                          pageName: 'Customer',
                          from_screen: Strings.WORKORDERLIST,
                          custItem,
                          wonum,
                          status,
                          custName,
                          interface_number,
                        });
                      }}>
                      <View
                        style={{
                          height: 30,
                          paddingHorizontal:
                            orientation === Varaitions.LANDSCAPE ? 10 : 10,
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
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

export default CustomerModal;
