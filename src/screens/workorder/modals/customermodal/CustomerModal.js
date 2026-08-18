import React, { useEffect } from 'react';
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
import { customerContactDetail } from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { wo_list_modal_test_ids } from '../../../../utils/AutomationTestId';
import { getRolePermission } from '../../../../utils/rolePermissions';

const CustomerModal = ({
  closeCustomerModal,
  custModalVisible,
  customerItem,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const navigation = useNavigation();
  const orientation = HandleModeChange();
  const {subscribedPackages} = UseAppContext();
  const canViewCustomerDetails = getRolePermission('customers.details.view');
  const custItem = customerItem?.id;
  const wonum = customerItem?.sono;
  const status = customerItem?.status;
  const custName = customerItem?.name;
  const interfaceNumber = customerItem?.interfacenumber;
  const assignmentId = customerItem?.assignmentId;
  const contactData = useWorkOrderListStore((state) => state.contactsById[state.assignments[assignmentId]?.contactId]);
  const upsertContactById = useWorkOrderListStore((state) => state.upsertContactById);

  const primaryContactFromItem = customerItem?.primaryContact?.[0];

  useEffect(() => {
    const contactId = contactData?.contact_id ?? primaryContactFromItem?.contact_id;
    const hasPicture = contactData?.picture || primaryContactFromItem?.picture;
    if (!contactId || hasPicture) return;
    customerContactDetail(contactId)
      .then(rows => {
        const contact = rows?.[0];
        if (contact?.picture) upsertContactById(contact, null);
      })
      .catch(() => {});
  }, [contactData?.contact_id, primaryContactFromItem?.contact_id]);

  const handleCustomerCloseModal = () => {
    closeCustomerModal();
  };

  const primaryContact = primaryContactFromItem || contactData || {};
  const primary_contact_name = primaryContact?.name || `${primaryContact?.first_name ?? ''} ${primaryContact?.last_name ?? ''}`.trim() || ''

  const getNameInitials = name => {
    if (!name) return '';
    const arr = name.trim().toUpperCase().split(/\s+/);
    return arr.length > 1
      ? `${arr[0][0]}${arr[1][0]}`
      : arr[0].substring(0, 2);
  };

  const iconSizeValue = increaseIconSize(24, iconSize);

  const phoneLink = async telephone => {
    try {
      if (!telephone) return;
      const sponsorCountry = await getSponsorCountry();
      const callingCode = sponsorCountry?.callingCode || '';
      const cleaned = telephone.replace(/\D/g, '');
      Linking.openURL(`tel:+${callingCode}${cleaned}`);
    } catch {
      throw new Error('Unable to make phone call');
    }
  };

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent
      onRequestClose={closeCustomerModal}
      visible={custModalVisible}>
      <Pressable
        testID={wo_list_modal_test_ids.customer_modal_backdrop}
        accessible={true}
        accessibilityLabel={wo_list_modal_test_ids.customer_modal_backdrop}
        style={CustomerModalStyles.mainView}
        onPress={closeCustomerModal}>
        <View style={styles.centerWrapper}>
          <TouchableWithoutFeedback>
            <View style={CustomerModalStyles.customerviewAlign1(orientation)}>
              <View style={CustomerModalStyles.customerviewAlign2(orientation)}>
                <View style={CustomerModalStyles.viewAlignNOte3(orientation)}>
                  
                  {/* Header */}
                  <View style={CustomerModalStyles.fisrtView(orientation)}>
                    <View>
                      {contactData?.picture ? (
                        <Image
                          source={{uri: getImageUri(contactData?.picture)}}
                          style={CustomerModalStyles.contactUserPic(iconSize)}
                        />
                      ) : (
                        <Avatar.Text
                          size={30}
                          label={getNameInitials(primary_contact_name)}
                          style={styles.avatar}
                          labelStyle={styles.labelStyles}
                        />
                      )}
                    </View>
                    <CustomText
                      txtStyle={CustomerModalStyles.ImageGallerytxt(
                        fontSize,
                        orientation,
                      )}
                      text={primary_contact_name}
                    />
                  </View>

                  {/* Close */}
                  <View style={styles.closeWrapper}>
                    <Pressable
                      testID={wo_list_modal_test_ids.customer_modal_close}
                      accessible={true}
                      accessibilityLabel={wo_list_modal_test_ids.customer_modal_close}
                      hitSlop={styles.hitSlop}
                      style={styles.touchWrapper}
                      onPress={handleCustomerCloseModal}>
                      <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                    </Pressable>
                  </View>
                </View>

                {/* Note */}
                {primaryContact?.note?.trim()?.length > 0 && (
                  <View style={styles.noteContainer}>
                    <Text style={styles.noteText}>
                      {primaryContact.note}
                    </Text>
                  </View>
                )}

                {/* Actions */}
                <View style={styles.actionsRow}>
                  {subscribedPackages?.hasCommunications && (
                    <Pressable
                      testID={wo_list_modal_test_ids.customer_modal_call}
                      accessible={true}
                      accessibilityLabel={wo_list_modal_test_ids.customer_modal_call}
                      onPress={() => phoneLink(primaryContact?.telephone)}>
                      <View style={styles.button}>
                        <Text style={styles.textStyle(fontSize)}>Call</Text>
                        <PhoneIcon width={iconSizeValue} height={iconSizeValue} style={styles.iconSmall}/>
                      </View>
                    </Pressable>
                  )}

                  {subscribedPackages?.hasCommunications && (
                    <Pressable
                      testID={wo_list_modal_test_ids.customer_modal_message}
                      accessible={true}
                      accessibilityLabel={wo_list_modal_test_ids.customer_modal_message}
                      onPress={() =>
                        navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                          screen: Strings.COMMUNICATION,
                        })
                      }>
                      <View style={styles.button}>
                        <Text style={styles.textStyle(fontSize)}>Message</Text>
                        <ChatIcon width={iconSizeValue} height={iconSizeValue} style={styles.iconSmall}/>
                      </View>
                    </Pressable>
                  )}

                  {canViewCustomerDetails && (
                    <Pressable
                      testID={wo_list_modal_test_ids.customer_modal_see_customer}
                      accessible={true}
                      accessibilityLabel={wo_list_modal_test_ids.customer_modal_see_customer}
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
                          assignmentId,
                        });
                      }}>
                      <View style={styles.button}>
                        <Text style={styles.textStyle(fontSize)}>
                          See customer
                        </Text>
                        <LogOutIcon width={iconSizeValue} height={iconSizeValue} style={styles.iconLarge}/>
                      </View>
                    </Pressable>
                  )}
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
  centerWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeWrapper: {
    marginTop: 3,
  },
  hitSlop: {top: 25, bottom: 25, left: 25, right: 25},
  noteContainer: {
    paddingHorizontal: 15,
  },
  noteText: {
    fontSize: 14,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
  },
  button: {
    height: 30,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: Colors.gray4,
    marginBottom: 8,
    flexDirection: 'row',
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 3,
  },
  iconSmall: {
    marginLeft: 4,
  },
  iconLarge: {
    marginLeft: 8,
  },
  textStyle: fontSize => ({
    textAlign: 'center',
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  avatar: {
    backgroundColor: Colors.tochableColor,
    height: 30,
    width: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  labelStyles: {
    color: Colors.black,
  },
  touchWrapper: {
    // padding: scale(4),
    borderRadius: moderateScale(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
});