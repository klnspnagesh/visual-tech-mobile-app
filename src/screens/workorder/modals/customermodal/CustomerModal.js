import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  Image,
  Linking,
  StyleSheet,
  Pressable,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {CustomerModalStyles} from './CustomerModalStyles';
import {
  FontsFamily,
  FontsValues,
  ModalPositions,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import CustomText from '../../../../components/atoms/CustomText';
import Strings from '../../../../utils/Strings';
import {BOTTOM_TAB_NAVIGATION, Varaitions} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {getSponsorCountry} from '../../../../services/LocalStorage';
import Colors from '../../../../utils/Colors';
import {getImageUri} from '../../workorder/workOrderUtils/WorkOrderUtils';
import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import ChatIcon from '../../../../assets/Images/chat.svg';
import PhoneIcon from '../../../../assets/Images/phone.svg';
import LogOutIcon from '../../../../assets/Images/logout.svg';
import { Avatar } from 'react-native-paper';
import { UseAppContext } from '../../../AppContextLogin/LoginAppContext';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { moderateScale, scale } from '../../../../utils/Responsive';

const CustomerModal = ({
  closeCustomerModal,
  custModalVisible,
  customerItem,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const navigation = useNavigation();
  const custItem = customerItem?.id;
  const wonum = customerItem?.sono;
  const status = customerItem?.status;
  const custName = customerItem?.name;
  const interfaceNumber = customerItem?.interfacenumber;
  const assignmentId = customerItem?.assignmentId;
  const contactData = useWorkOrderListStore((state) => state.contactsById[state.assignments[assignmentId]?.contactId]);
  let orientation = HandleModeChange();

  const {subscribedPackages} = UseAppContext()

  const handleCustomerCloseModal = () => {
    closeCustomerModal();
  };

  const primaryContact_note =
    Array.isArray(customerItem?.primaryContact) &&
    customerItem?.primaryContact[0]?.note !== null &&
    !customerItem.primaryContact[0]?.note?.includes('null')
      ? customerItem?.primaryContact[0]
      : contactData &&
        contactData?.note !== null &&
        !contactData?.note?.includes('null')
      ? contactData
      : {};

  const primaryContact_name =
    Array.isArray(customerItem?.primaryContact) &&
    customerItem.primaryContact[0]?.name !== null &&
    !customerItem.primaryContact[0]?.name?.includes('null')
      ? customerItem.primaryContact[0]
      : contactData &&
        contactData?.name !== null &&
        !contactData?.name?.includes('null')
      ? contactData
      : {};
  const telephone =
    Array.isArray(customerItem?.primaryContact) &&
    customerItem.primaryContact[0]?.telephone !== null &&
    !customerItem.primaryContact[0]?.telephone?.includes('null')
      ? customerItem.primaryContact[0]
      : contactData &&
        contactData?.telephone !== null &&
        !contactData?.telephone?.includes('null')
      ? contactData
      : {};



  const getNameInitials = (name) => {
    if (!name) return '';
    const nameArray = name.trim().toUpperCase().split(/\s+/);
    if (nameArray.length > 1) {
      // Take first letter of first two words
      return `${nameArray[0][0]}${nameArray[1][0]}`;
    } else {
      // Take first two letters of single word
      return nameArray[0].substring(0, 2);
    }
  };
 

  const iconSizeValue = increaseIconSize(24, iconSize);
  const phoneLink = async (telephone) => {
  try {
    if (!telephone) return;

    const sponsorCountry = await getSponsorCountry();
    const callingCode = sponsorCountry?.callingCode || "";

    const cleaned = telephone.replace(/\D/g, "");
    const fullNumber = `tel:+${callingCode}${cleaned}`;

    Linking.openURL(fullNumber);
  }  catch (error) {
  throw new Error('Unable to make phone call');
}
};
  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      onRequestClose={closeCustomerModal}
      propagateSwipe={true}
      visible={custModalVisible}>
      <Pressable
        style={CustomerModalStyles.mainView}
        onPress={closeCustomerModal}>
        <View style={{width: '100%',alignItems:'center',justifyContent:'center'}}>
          <TouchableWithoutFeedback
            style={{width: '100%',alignItems:'center',justifyContent:'center'}}>
            <View style={CustomerModalStyles.customerviewAlign1(orientation)}>
              <View style={CustomerModalStyles.customerviewAlign2(orientation)}>
                <View style={CustomerModalStyles.viewAlignNOte3(orientation)}>
                  <View style={[CustomerModalStyles.fisrtView(orientation)]}>
                    <View>
                      {contactData?.picture ? (
                        <Image
                          source={{
                            uri: getImageUri(contactData?.picture),
                          }}
                          style={CustomerModalStyles.contactUserPic(iconSize)}
                        />
                      ) : (
                    
                          <View>
                            <Avatar.Text
                              size={30}
                              label={getNameInitials(primaryContact_name?.name
                                ? primaryContact_name?.name
                                : '')}
                              style={styles.avatar}
                              labelStyle={styles.lableStyles}
                            />
                          </View>
                     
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
                    <Pressable
                      hitSlop={{ top: 25, bottom: 25, left: 25, right: 25}} 
                      style={styles.touchWrapper}
                      onPress={() => handleCustomerCloseModal()}>
                      <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                    </Pressable>
                  </View>
                </View>
                {primaryContact_note?.note?.trim()?.length > 0 && (
                  <View
                    style={{
                      paddingHorizontal: 15,
                    }}>
                    <Text
                      style={{fontSize: 14, fontFamily: FontsFamily.SOFIAPRO,color:Colors.black}}>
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
                    {subscribedPackages?.hasCommunications && (
                      <Pressable
                        onPress={() => phoneLink(telephone?.telephone)}>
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
                            style={styles.textStyle(fontSize)}>
                            Call
                          </Text>
                          <PhoneIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                            style={{marginLeft: 4}}
                          />
                        </View>
                      </Pressable>
                    )}
                    {subscribedPackages?.hasCommunications && (
                      <Pressable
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
                            style={styles.textStyle(fontSize)}>
                            Message
                          </Text>
                          <ChatIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                            style={{marginLeft: 4}}
                          />
                        </View>
                      </Pressable>
                    )}
                    <Pressable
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
                          interfaceNumber,
                          assignmentId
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
                          style={styles.textStyle(fontSize)}>
                          See customer
                        </Text>
                        <LogOutIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                          style={{marginLeft: 8}}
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
  );
};

export default CustomerModal;
const styles = StyleSheet.create({
  textStyle: fontSize => ({
    textAlign: 'center',
    fontSize: increaseFontSize(
      FontsValues.SMALL,
      fontSize,
    ),
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
    avatar: {
      backgroundColor: Colors.tochableColor,// customize color
      height: 30, width: 30,
      justifyContent: 'center', alignItems: 'center'
    },
  lableStyles: {
    color: Colors.black,
  },
      touchWrapper: {
        padding: scale(4),
        borderRadius: moderateScale(8),
        justifyContent: 'center',
        alignItems: 'center',
      },
});
