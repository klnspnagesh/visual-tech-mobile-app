import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
  Pressable,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {CustomerModalStyles} from './CustomerModalStyles';
import {theme, SvgTint, buttonPaint, useThemeColors} from '../../../../theme';
import {
  ModalPositions,
} from '../../../../utils/Values';
// import CustomText from '../../../../components/atoms/CustomText';
import Strings from '../../../../utils/Strings';
import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {callPhoneNumber, messagePhoneNumber} from '../../../../utils/phoneLinks';
import Colors from '../../../../utils/Colors';
import { useContactAvatar } from '../../../../Hooks/useContactAvatar';
// import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import ChatIcon from '../../../../assets/Images/chat.svg';
import PhoneIcon from '../../../../assets/Images/phone.svg';
import LogOutIcon from '../../../../assets/Images/logout.svg';
import Avatar from '../../../../components/atoms/Avatar';
import { UseAppContext } from '../../../AppContextLogin/LoginAppContext';
import { useWorkOrderListStore } from '../../Store/WorkOrderListStore';
import { moderateScale, scale } from '../../../../utils/Responsive';
import { wo_list_modal_test_ids } from '../../../../utils/AutomationTestId';
import { getRolePermission } from '../../../../utils/rolePermissions';
import ModalHeader from '../../../../components/molecules/ModalHeader';

// An action button's face, filled like web's buttons: the tenant's button
// colour, and the tertiary colour while pressed (theme/themeColors buttonPaint).
const ButtonFace = ({pressed, label, Icon, iconSize, iconStyle, fontSize}) => {
  const paint = buttonPaint(useThemeColors(), pressed);
  return (
    <SvgTint color={paint.text} surface={paint.fill}>
      <View style={[styles.button, {backgroundColor: paint.fill, borderColor: paint.fill}]}>
        <Text style={[styles.textStyle(fontSize), {color: paint.text}]}>{label}</Text>
        <Icon width={iconSize} height={iconSize} style={iconStyle} />
      </View>
    </SvgTint>
  );
};

const CustomerModal = ({
  closeCustomerModal,
  custModalVisible,
  customerItem,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const navigation = useNavigation();
  const orientation = HandleModeChange();
  const {height: windowHeight} = useWindowDimensions();
  const {subscribedPackages} = UseAppContext();
  const canViewCustomerDetails = getRolePermission('customers.details.view');
  const custItem = customerItem?.id;
  const wonum = customerItem?.sono;
  const status = customerItem?.status;
  const custName = customerItem?.name;
  const interfaceNumber = customerItem?.interfacenumber;
  const assignmentId = customerItem?.assignmentId;
  const contactData = useWorkOrderListStore((state) => state.contactsById[state.assignments[assignmentId]?.contactId]);

  const primaryContactFromItem = customerItem?.primaryContact?.[0];

  const contactAvatar = useContactAvatar(contactData?.contact_id ?? primaryContactFromItem?.contact_id);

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

  const iconSizeValue = 24;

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
                {/* <View style={CustomerModalStyles.viewAlignNOte3(orientation)}> */}
                <ModalHeader
                  left={
                    contactAvatar?.uri ? (
                      <Image
                        source={{uri: contactAvatar.uri}}
                        style={CustomerModalStyles.contactUserPic(iconSize)}
                      />
                    ) : (
                      <Avatar.Text
                        size={25}
                        label={getNameInitials(primary_contact_name)}
                        style={styles.avatar}
                        labelStyle={styles.labelStyles}
                      />
                    )
                  }
                  title={primary_contact_name}
                  onClose={handleCustomerCloseModal}
                  closeTestID={wo_list_modal_test_ids.customer_modal_close}
                  inset={{top: 4, horizontal: 10}}
                  radius={5}
                />
                {/* <View */}
                {/*   style={[ */}
                {/*     CustomerModalStyles.viewAlignNOte3(orientation), */}
                {/*     styles.header, */}
                {/*   ]}> */}

                  {/* Header */}
                {/*   <View style={CustomerModalStyles.fisrtView(orientation)}> */}
                {/*     <View> */}
                {/*       {contactAvatar?.uri ? ( */}
                {/*         <Image */}
                {/*           source={{uri: contactAvatar.uri}} */}
                {/*           style={CustomerModalStyles.contactUserPic(iconSize)} */}
                {/*         /> */}
                {/*       ) : ( */}
                {/*         <Avatar.Text */}
                {/*           size={25} */}
                {/*           label={getNameInitials(primary_contact_name)} */}
                {/*           style={styles.avatar} */}
                {/*           labelStyle={styles.labelStyles} */}
                {/*         /> */}
                {/*       )} */}
                {/*     </View> */}
                {/*     <CustomText */}
                {/*       // txtStyle={CustomerModalStyles.ImageGallerytxt( */}
                {/*       //   fontSize, */}
                {/*       //   orientation, */}
                {/*       // )} */}
                {/*       txtStyle={[ */}
                {/*         CustomerModalStyles.ImageGallerytxt( */}
                {/*           fontSize, */}
                {/*           orientation, */}
                {/*         ), */}
                {/*         styles.headerText, */}
                {/*       ]} */}
                {/*       text={primary_contact_name} */}
                {/*     /> */}
                {/*   </View> */}

                  {/* Close */}
                {/*   <View style={styles.closeWrapper}> */}
                {/*     <Pressable */}
                {/*       testID={wo_list_modal_test_ids.customer_modal_close} */}
                {/*       accessible={true} */}
                {/*       accessibilityLabel={wo_list_modal_test_ids.customer_modal_close} */}
                {/*       hitSlop={styles.hitSlop} */}
                {/*       style={styles.touchWrapper} */}
                {/*       onPress={handleCustomerCloseModal}> */}
                {/*       <CloseIcon width={iconSizeValue} height={iconSizeValue} /> */}
                {/*     </Pressable> */}
                {/*   </View> */}
                {/* </View> */}

                {/* Note */}
                {primaryContact?.note?.trim()?.length > 0 && (
                  // Capped and scrollable so a long note at a large text size
                  // cannot push the action buttons off the screen.
                  <ScrollView
                    style={{maxHeight: windowHeight * 0.5}}
                    contentContainerStyle={styles.noteContainer}>
                    <Text style={styles.noteText}>
                      {primaryContact.note}
                    </Text>
                  </ScrollView>
                )}

                {/* Actions */}
                <View style={styles.actionsRow}>
                  {subscribedPackages?.hasCommunications && (
                    <Pressable
                      testID={wo_list_modal_test_ids.customer_modal_call}
                      accessible={true}
                      accessibilityLabel={wo_list_modal_test_ids.customer_modal_call}
                      onPress={() => callPhoneNumber(primaryContact?.telephone)}>
                      {({pressed}) => (
                        <ButtonFace
                          pressed={pressed}
                          label="Call"
                          Icon={PhoneIcon}
                          iconSize={iconSizeValue}
                          iconStyle={styles.iconSmall}
                          fontSize={fontSize}
                        />
                      )}
                      {/* <View style={styles.button}> */}
                      {/*   <Text style={styles.textStyle(fontSize)}>Call</Text> */}
                      {/*   <PhoneIcon width={iconSizeValue} height={iconSizeValue} style={styles.iconSmall}/> */}
                      {/* </View> */}
                    </Pressable>
                  )}

                  {subscribedPackages?.hasCommunications && (
                    <Pressable
                      testID={wo_list_modal_test_ids.customer_modal_message}
                      accessible={true}
                      accessibilityLabel={wo_list_modal_test_ids.customer_modal_message}
                      onPress={() => messagePhoneNumber(primaryContact?.telephone)}>
                      {({pressed}) => (
                        <ButtonFace
                          pressed={pressed}
                          label="Message"
                          Icon={ChatIcon}
                          iconSize={iconSizeValue}
                          iconStyle={styles.iconSmall}
                          fontSize={fontSize}
                        />
                      )}
                      {/* <View style={styles.button}> */}
                      {/*   <Text style={styles.textStyle(fontSize)}>Message</Text> */}
                      {/*   <ChatIcon width={iconSizeValue} height={iconSizeValue} style={styles.iconSmall}/> */}
                      {/* </View> */}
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
                      {({pressed}) => (
                        <ButtonFace
                          pressed={pressed}
                          label="See customer"
                          Icon={LogOutIcon}
                          iconSize={iconSizeValue}
                          iconStyle={styles.iconLarge}
                          fontSize={fontSize}
                        />
                      )}
                      {/* <View style={styles.button}> */}
                      {/*   <Text style={styles.textStyle(fontSize)}> */}
                      {/*     See customer */}
                      {/*   </Text> */}
                      {/*   <LogOutIcon width={iconSizeValue} height={iconSizeValue} style={styles.iconLarge}/> */}
                      {/* </View> */}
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
  // Red header bar, pulled out over the card's padding (paddingHorizontal 10,
  // paddingTop 4 in customerviewAlign2) so it runs edge to edge.
  header: {
    width: 'auto',
    marginTop: -4,
    marginHorizontal: -10,
    marginBottom: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  closeWrapper: {
    marginTop: 3,
  },
  hitSlop: {top: 25, bottom: 25, left: 25, right: 25},
  noteContainer: {
    paddingHorizontal: 15,
  },
  noteText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 4,
  },
  button: {
    minHeight: 30,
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
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.medium,
  }),
  avatar: {
    backgroundColor: Colors.tochableColor,
    height: 30,
    width: 30,
    borderRadius: 15,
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