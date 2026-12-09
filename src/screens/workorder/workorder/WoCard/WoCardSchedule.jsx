import React, { useMemo } from 'react';
import { View, Text, Linking, Pressable, Platform } from 'react-native';
import styles from './WoCardStyles';
import Workorderstyles from '../WorkorderStyles';
import CustomText from '../../../../components/atoms/CustomText';
import moment from 'moment';
import CryptoJS from 'crypto-js';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import UserIcon from '../../../../assets/Images/user.svg';
import ShareIcon from '../../../../assets/Images/share.svg';
import LocationIcon from '../../../../assets/Images/location.svg';
import { useFontSize } from '../../../../components/FontSizeContext';
import { ORIGINALWOMASTERFIELDS } from '../../../../utils/constants';
import Environment, { mapsNavigation } from '../../../../config/Environment';
import Colors from '../../../../utils/Colors';
import useWorkOrderDetailsStore from '../../../workorderdetails/WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { useAssignmentCustomer, useAssignmentTechnicians } from '../../../workorderdetails/WorkorderContainer/AssignSectionData/useAssignSplitData';
import { scale } from '../../../../utils/Responsive';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { openMapWithDestination } from '../../../../components/molecules/MapUtil';
import { getSharePin } from '../../../login/pinStore';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import Strings from '../../../../utils/Strings';
import { getRolePermission } from '../../../../utils/rolePermissions';
import { useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';

const WoCardSchedule = ({ id, assignId, openModal, interfaceNumber, status,openShareModal, item, isRemotePreview = false, walkthroughTourId = null}) => {
  const actionsTourRef = useWalkthroughTarget(walkthroughTourId, 'actions');
  const showHideFields = useWorkOrderDetailsStore(state => state.showHideFields);

  const customerData = useAssignmentCustomer(assignId);
  const TechData = useAssignmentTechnicians(assignId);

    const scheduledTime = Array.isArray(TechData)
      ? TechData[0]?.scheduled_time
      : TechData?.scheduled_time || '';
  
    const scheduledDate = Array.isArray(TechData)
      ? TechData[0]?.scheduled
      : TechData?.scheduled || '';

    const contactPreference =
          showHideFields?.find(item => item?.master_field == ORIGINALWOMASTERFIELDS.CONTACT);

  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = 24;
  const canShareWorkOrder = getRolePermission('workOrders.list.share');


  const fullAddress = [
    item?.woAdress?.street_1 ? item?.woAdress?.street_1 : item?.woAdress?.street_2,
    item?.woAdress?.city,
    item?.woAdress?.state,
    item?.woAdress?.zip,
    item?.woAdress?.country,
  ]
    .filter(Boolean)
    .join(", ");
  const mapUrl = fullAddress ? `${mapsNavigation?.locationUrl}${encodeURIComponent(fullAddress)}` : null;

  const iconColor = mapUrl ? Colors.black : '#f0eeed';  


// usage
// const openMapWithDestination = async () => {
//   if (!fullAddress) return;

//   const destination = encodeURIComponent(fullAddress);

//   try {
//     if (Platform.OS === 'ios') {
//       const googleMapsUrl = `${mapsNavigation.ios.googleMaps}${destination}&directionsmode=driving`;
//       const appleMapsUrl  = `${mapsNavigation.ios.appleMaps}${destination}&dirflg=d`;

//       const canOpenGoogle = await Linking.canOpenURL(googleMapsUrl);
//       await Linking.openURL(canOpenGoogle ? googleMapsUrl : appleMapsUrl);
//     } else {
//       const geoUrl     = `${mapsNavigation.android.geoApp}${destination}`;
//       const webFallback = `${mapsNavigation.android.webFallback}${destination}&travelmode=driving`;

//       const supported = await Linking.canOpenURL(geoUrl);
//       await Linking.openURL(supported ? geoUrl : webFallback);
//     }
//   } catch (error) {
//     console.log('Map open error:', error);
//     Linking.openURL(`${mapsNavigation.locationUrl}${destination}`);
//   }
// };

const handleOpenMap = () => {
  openMapWithDestination(fullAddress);
};
    const formatViewDate = dateStr => {
      if (!dateStr) return 'Select Date';
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const year = parts[0];
        const month = parts[1].padStart(2, '0');
        const day = parts[2].padStart(2, '0');
        return `${month}/${day}/${year}`;
      }
      return dateStr;
    };


  const shareOptionModalFun = async (id, assignId, custId) => {
    if (!canShareWorkOrder) return;
    try {

      const User = useLoginDetailsStore.getState()?.[Strings.EMPID];
      const Password = useLoginDetailsStore.getState()?.[Strings.PSWD];
      const company = useLoginDetailsStore.getState()?.[Strings.COMPANYID];
      const enableTrainingValue =
        useLoginDetailsStore.getState()?.enabled_training;

      const secretKeyforPin = getSharePin();

      if (!secretKeyforPin) {
        console.error('Secret key missing');
        return;
      }

      if (!User || !Password) {
        console.error('User or Password missing');
        return;
      }

      const encryptedPin = CryptoJS.AES.encrypt(
        Password,
        secretKeyforPin,
      ).toString();

      const encryptedUserName = CryptoJS.AES.encrypt(
        User,
        secretKeyforPin,
      ).toString();

      const encodedPass = encryptedPin
        .replace(/\//g, '_')
        .replace(/\+/g, '-');

      const encodedUserNameSafe = encryptedUserName
        .replace(/\//g, '_')
        .replace(/\+/g, '-');

      const enabledTraining =
        enableTrainingValue === true ||
          enableTrainingValue === 'true'
          ? 1
          : 0;

      const woidAndAssign = encodeURIComponent(
        `woid=${id}&assign_id=${assignId}`,
      );

      const customerId = customerData?.id
        ? customerData?.id
        : custId;

      const Url = `${Environment.shareUrl}#/WoDetails/${woidAndAssign}/${customerId}/${encodedUserNameSafe}/${encodedPass}/${company}/1/${enabledTraining}`;

      openShareModal(
        'SHARE',
        Url,
        customerId,
      );
    } catch (error) {
      console.error('Error generating share URL:', error);
    }
  };

  return (
      
            <View testID={work_order_test_ids.work_order_card_schedule} accessible={true} accessibilityLabel={work_order_test_ids.work_order_card_schedule} style={Workorderstyles.statusMainView}>
              {/* Shrinks and wraps so the contact icon keeps its place at a
                  large text size. */}
              <View style={{flexDirection:'row',alignItems:'center',flexShrink:1}}>
              {(scheduledTime?.trim().length > 0 ||
                scheduledDate?.trim().length > 0) && (
                <>
                  <View style={{flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1}}>
                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={moment(scheduledTime, 'HH:mm:ss')
                        .local()
                        .format('h:mm A')}
                    />
                    <View>
                      <Text style={Workorderstyles.reqONDate(fontSize)}>
                        on
                      </Text>
                    </View>

                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={formatViewDate(scheduledDate)}
                    />
                  </View>
                </>
              )}
              </View>

              <View ref={actionsTourRef} collapsable={false} style={Workorderstyles.iconsView}>
                {contactPreference?.view &&
                // A preview has no local customer/contact rows to open yet.
                ((!isRemotePreview && Object.keys(customerData || {})?.length) ? (
                  <Pressable
                  testID={work_order_test_ids.work_order_card_contact_icon}
                  accessible={true}
                  accessibilityLabel={work_order_test_ids.work_order_card_contact_icon}
                  style={styles.touchWrapper}
                    hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                    onPress={() => openModal("CUSTOMER", {...customerData, sono: id, interfacenumber: interfaceNumber, status: status, assignmentId: assignId})}>
                
                      <UserIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={{color: Colors.black}}
                      />
                  
                  </Pressable>
                ) : (
                  <View style={Workorderstyles.personIconFigmablur(iconSize)}>
                    <UserIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      style={{color: '#F0F0F0'}}
                    />
                  </View>
                ))
                }

        {/* <Pressable
                  style={styles.touchWrapper}
                 hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                  onPress={() => Linking.openURL(mapUrl)}
                  disabled={!mapUrl}       
                > */}
        <Pressable
        testID={work_order_test_ids.work_order_card_location_icon}
        accessible={true}
        accessibilityLabel={work_order_test_ids.work_order_card_location_icon}
          style={styles.touchWrapper}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={handleOpenMap}   // ← no runWithTimesheetGuard wrapper
          disabled={!fullAddress}
        >
          <View style={Workorderstyles.locationIconFigma(iconSize)}>
            <LocationIcon
              width={iconSizeValue}
              height={iconSizeValue}
              style={{ color: iconColor }}
            />
          </View>
        </Pressable>

                {/* Sharing needs the work_order_id, which a preview gets only once downloaded. */}
                {canShareWorkOrder && !isRemotePreview && (
                <Pressable
                 testID={work_order_test_ids.work_order_card_share_icon}
                 accessible={true}
                 accessibilityLabel={work_order_test_ids.work_order_card_share_icon}
                // style={{marginLeft: scale(6)}}
                 style={styles.touchWrapper}
                hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                onPress={() => shareOptionModalFun(id, assignId, customerData?.id)}
                >
                <ShareIcon width={iconSizeValue} height={iconSizeValue} />
                </Pressable>
                )}
              </View>
            </View>
  );
};

export default React.memo(WoCardSchedule);