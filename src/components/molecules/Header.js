import React, {useEffect, useState} from 'react';
import {
  StyleSheet,
  View,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import CustomText from '../atoms/CustomText';
import CustomIcon from '../atoms/CustomIcon';
import {theme} from '../../theme';
import {ScaleLimit, HEADER_SCALE_LIMIT} from '../../theme/ScaleLimit';
import {
  AttachmentDimensions,
  alignProps,
  JustifyContentProps,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {DrawerActions} from '@react-navigation/native';
import {
  TAGSEARCH,
  SMALL,
  GLOBALSEARCH,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Strings from '../../utils/Strings';
import DataSyncModal from '../organisms/DataSyncModal';
import {EventRegister} from 'react-native-event-listeners';
import useIsConnected from '../atoms/useIsConnected';
const GlobalSearchIcon = require('../../assets/Images/Gsearchimg.png');

import CreateMenuButton from './CreateMenu';

import AllWoIcon from '../../assets/Images/Notebook.svg';
import OpenWoIcon from '../../assets/Images/FilledNoteBook.svg';

import PersonIcon from '../../assets/Images/PersonButton.svg';
import GlobalSearchIcons from '../../assets/Images/global_search.svg';
import useSyncLoader from '../../Hooks/useSyncLoader';
import { useTechnicianAvatar } from '../../Hooks/useTechnicianAvatar';
import { useUserProfileImage } from '../../Hooks/useUserProfileImage';
import Avatar from '../atoms/Avatar';
import { reusable_component_test_ids, molecules_common_test_ids } from '../../utils/AutomationTestId';
import CommonSyncIcon from '../../screens/workorder/workorder/createWo/CommonSyncIcon';
import { useIsFocused } from '@react-navigation/native';
import { useAuthStore, useLoginDetailsStore, useSubscribedPackagesStore } from '../../store/globalStore';
import { moderateScale, scale } from '../../utils/Responsive';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { getRolePermission } from '../../utils/rolePermissions';
import { usePageTitle } from '../../Hooks/usePageNames';
import { hasAnyAssignmentsForTech } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useWalkthroughTarget } from '../organisms/walkthrough/walkthroughRegistry';

const Header = ({
  IconWidth,
  IconHeight,
  headerText,
  headerStyle,
  textColor,
  textSize,
  navigation,
  isSearch,
  getAssaignmentViaOpen,
  onTitlePress,
  // Page tour that points at this header's controls; only the screen running
  // that tour passes it, so other screens' headers register nothing.
  walkthroughTourId = null,
  showActions = true,
  // Permission-tree key of the page ('workOrders', 'fileRoom', ...): the
  // title shows the sponsor's page name. headerText stays the built-in text
  // the checks below compare against.
  pageKey,
}) => {
  const isFocused = useIsFocused();
  const displayHeaderText = usePageTitle(pageKey, headerText);
  // const [SettingsModalVisible, setSettingsModalVisible] = useState(false);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [collapsableValue, setcollapsableValue] = useState(false);
  const [woListLenth, setWoListLenth] = useState(0);
  const [avatarImageFailed, setAvatarImageFailed] = useState(false);
  const assignmentFilterMode = useWorkOrderListStore(state => state.assignmentFilterMode);
  const filterOpen = assignmentFilterMode === 'open';
  const IsConnected = useIsConnected();
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);
  const getIsWriting = useSyncLoader();
  const [isFilterLoading, setIsFilterLoading] = useState(false);
  const isOfflineSyncing = useAuthStore(state => state.isOfflineSyncing)
  const techAvatar = useLoginDetailsStore.getState()?.[Strings.TECH_NAME];
  const loggedInTechCode = useLoginDetailsStore(state => state?.[Strings.TECH_ID]);
  const techPhoto = useTechnicianAvatar({ technicianCode: loggedInTechCode });
  // The photo set in Profile > Details comes first, then the technician's photo.
  const userImageUri = useUserProfileImage();
  const headerPhotoUri = userImageUri || techPhoto?.uri;
  const canFilterWorkOrdersList = getRolePermission('workOrders.list.filters');
  const profileTourRef = useWalkthroughTarget(walkthroughTourId, 'profile');
  const openAllTourRef = useWalkthroughTarget(walkthroughTourId, 'openAll');
  const createTourRef = useWalkthroughTarget(walkthroughTourId, 'create');
  const globalSearchTourRef = useWalkthroughTarget(walkthroughTourId, 'globalSearch');
  const titleTourRef = useWalkthroughTarget(walkthroughTourId, 'title');


  useEffect(() => {
    setAvatarImageFailed(false);
  }, [headerPhotoUri]);

  useEffect(() => {
    if (isFocused){
      setIsFilterLoading(false);
      const fetchAssignmentsCount = async () => {
        const workOrderList = await hasAnyAssignmentsForTech();
        setWoListLenth(workOrderList);
      };
    fetchAssignmentsCount();
    }
  }, [isFocused]);

  const expandAllWorkOrdersHandle = async () => {
    setcollapsableValue(!collapsableValue);
    EventRegister.emit('SHOW_OPEN_WORKORDERS', collapsableValue);
  };

  const filterAssaignmentHandler = async () => {
  if (isFilterLoading || !canFilterWorkOrdersList) return;

  setIsFilterLoading(true);

  try {
    const nextValue = !filterOpen;
    await getAssaignmentViaOpen(nextValue);
  } catch (e) {
    console.error('Filter assignment error', e);
  } finally {
    setIsFilterLoading(false);
  }
};


  const avatariconSizeValue = 26;

  const renderSearchIcon = () => {
    if (headerText === Strings.COMMUNICATION) {
      return null;
    }

    if (headerText === Strings.FILEROOM) {
      return (
        <View style={{display:'none'}}>
        <Pressable
          testID={molecules_common_test_ids.header_file_room_search}
          accessible={true}
          accessibilityLabel={molecules_common_test_ids.header_file_room_search}
          hitSlop={styles.hitSlopAvatar}
          onPress={() => {
            SubNavigation({
              to: TAGSEARCH,
              params: {action: true, isSearch: isSearch},
              navigation: navigation,
            });
          }}>
          <View style={styles.globalSearch}>
            <CustomIcon
              imageUrl={GlobalSearchIcon}
              imageStyle={{
                height: IconHeight,
                width: IconWidth,
              }}
            />
          </View>
        </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.mainView}>
        {canFilterWorkOrdersList && subscribedPackages?.hasVisualTechLabor && (woListLenth > 0 || isFilterLoading) && (
          <View>
            <Pressable
              ref={openAllTourRef}
              testID={molecules_common_test_ids.header_filter_assignment}
              accessible={true}
              accessibilityLabel={molecules_common_test_ids.header_filter_assignment}
              disabled={isFilterLoading}
              onPress={filterAssaignmentHandler}
              style={{ opacity: isFilterLoading ? 0.6 : 1 }}
            >
              {isFilterLoading ? (
                <ActivityIndicator size={SMALL} color={Colors.blue7} />
                // <ActivityIndicator size={SMALL} color={themeColors.headerText} />
              ) : filterOpen ? (
                <AllWoIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
              ) : (
                <OpenWoIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
              )}
            </Pressable>
          </View>
        )}

        <CreateMenuButton
          navigation={navigation}
          hasAssignments={woListLenth > 0}
          iconSize={avatariconSizeValue}
          style={styles.touchWrapper}
          tourRef={createTourRef}
        />

        {IsConnected && (
          <Pressable
            ref={globalSearchTourRef}
            testID={molecules_common_test_ids.header_global_search_icon}
            accessible={true}
            accessibilityLabel={molecules_common_test_ids.header_global_search_icon}
            onPress={() => {
              SubNavigation({
                to: GLOBALSEARCH,
                params: {action: true, isSearch: isSearch},
                navigation: navigation,
              });
            }}
            style={styles.touchWrapper}>
            <GlobalSearchIcons width={avatariconSizeValue} height={avatariconSizeValue} />
          </Pressable>
        )}
      </View>
    );
  };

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
const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}

  const handleOpenSettingsModal = () => {
  // setSettingsModalVisible(true);
  navigation.dispatch(DrawerActions.openDrawer());
  };

  const handleOpenDataSyncModal = () => {
  setDataSyncModalVisible(true);
};

  return (
    <View>
      <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
      {/* <SvgTint color={themeColors.headerText} surface={themeColors.header}> */}
      <View style={headerStyle}>
        <View style={styles.backbtnIconStyle}>
            <View style={styles.mainView}>
              <Pressable
               ref={profileTourRef}
               hitSlop={styles.hitSlopAvatar}
               testID={reusable_component_test_ids.home_technician_icon}
               accessible={true}
               accessibilityLabel={reusable_component_test_ids.home_technician_icon}
                onPress={handleOpenSettingsModal}>
                {headerPhotoUri && !avatarImageFailed ? (
                  // Ring keeps the circle visible when the photo's edges match the header.
                  <View style={styles.avatarRing}>
                    <Avatar.Image
                      size={30}
                      source={{ uri: headerPhotoUri }}
                      style={styles.avatarImage}
                      onError={() => setAvatarImageFailed(true)}
                    />
                    {/* OLD: bevel drawn over the photo - it darkened and cut the photo's edge.
                    <View pointerEvents="none" style={styles.avatarBevel} /> */}
                  </View>
                ) : techAvatar ? (
                    <Avatar.Text
                      size={25}
                      label={getNameInitials(techAvatar)}
                      style={styles.avatar}
                      labelStyle={{
                        color: Colors.black,
                      }}
                    />
                ) : (
                  <PersonIcon
                    width={avatariconSizeValue}
                    height={avatariconSizeValue}
                  />
                )}
              </Pressable>
              {!IsConnected ?
                (<Pressable
               testID={molecules_common_test_ids.header_data_sync_icon}
               accessible={true}
               accessibilityLabel={molecules_common_test_ids.header_data_sync_icon}
               onPress={handleOpenDataSyncModal}
                >
                    <CommonSyncIcon
                      SyncErrorMsgModal={handleSyncPress}
                      // tintColor={themeColors.headerText}
                    />
                </Pressable>
                  ) : (isOfflineSyncing || getIsWriting) && (
                    <View style={{marginLeft: 2}}>
                      <ActivityIndicator size={SMALL} color={Colors.blue7} />
                      {/* <ActivityIndicator size={SMALL} color={themeColors.headerText} /> */}
                    </View>
                  )
              }
            </View>
            
        </View>
        <View
          style={styles.headerVTStyle}>
          <Pressable
           ref={titleTourRef}
           testID={molecules_common_test_ids.header_title_toggle}
           accessible={true}
           accessibilityLabel={molecules_common_test_ids.header_title_toggle}
           onPress={() => (onTitlePress ? onTitlePress() : expandAllWorkOrdersHandle())}     style={styles.touchWrapper}>
            <CustomText
              txtStyle={styles.headerTextStyle(textColor, textSize)}
              text={displayHeaderText}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
            />
          </Pressable>
        </View>
        <View style={styles.iconStyle}>{showActions ? renderSearchIcon() : null}</View>
      </View>
      {/* </SvgTint> */}
      </ScaleLimit>
      <View style={styles.borderLine} />
      {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
    </View>
  );
};

const styles = StyleSheet.create({
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 2,
    paddingHorizontal:scale(2),
    minHeight: 30,
    gap:scale(6),
  },
  globalSearch: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    height: 50,
  },
  borderLine:{
    width:'100%',
    height: 2,
    backgroundColor: Colors.blue7,
  },
iconStyle:{
  justifyContent: 'center',       
  minWidth: '25%',
  alignItems: 'flex-end',
  minHeight: 40,                   
  marginTop: 2,                    
},
backbtnIconStyle: {
  justifyContent: 'center',       
  minWidth: '25%',
  alignItems: 'flex-start',
  minHeight: 40,                  
  marginTop: 2,                    
},
  headerTextStyle: (textColor, textSize) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: theme.letterSpacing.tight,
  }),
  headerVTStyle: {
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    minHeight: 40,
    marginTop: 2,
    flex: 1,
  },
    avatar: {
      backgroundColor: Colors.tochableColor,// customize color
      height: 30, width: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center',  
    },
  avatarImage: {
    backgroundColor: Colors.tochableColor,
    // Clips the photo to the circle - Android doesn't always round the Image itself.
    borderRadius: 15,
    overflow: 'hidden',
  },
  // OLD: thin white rim + grey hairline with a drop shadow.
  // avatarRing: {
  //   borderRadius: 999,
  //   borderWidth: StyleSheet.hairlineWidth,
  //   borderColor: Colors.gray4,
  //   padding: 1,
  //   backgroundColor: Colors.white,
  //   elevation: 8,
  //   shadowColor: Colors.black,
  //   shadowOffset: { width: 0, height: 3 },
  //   shadowOpacity: 0.35,
  //   shadowRadius: 4,
  // },
  avatarRing: {
    // OLD: borderRadius: 999 - boxShadow doesn't clamp it, so the rim drew square.
    // Exact half of the 30 photo.
    borderRadius: 15,
    // OLD: outer neumorphic shadow.
    // boxShadow: '-2px -2px 4px rgba(255, 255, 255, 0.22), 3px 4px 7px rgba(0, 0, 0, 0.5)',
    // OLD: raised-button rim (read as a border).
    // padding: 2,
    // boxShadow: 'inset 2px 2px 2px rgba(255, 255, 255, 0.55), inset -2px -2px 3px rgba(0, 0, 0, 0.5)',
  },
  // OLD: bevel overlay on the photo (cut its edge).
  // avatarBevel: {
  //   ...StyleSheet.absoluteFillObject,
  //   borderRadius: 999,
  //   boxShadow: 'inset 2px 2px 2px rgba(255, 255, 255, 0.55), inset -2px -2px 3px rgba(0, 0, 0, 0.5)',
  // },
  hitSlopAvatar:{ top: 30, bottom: 30, left: 30, right: 30},
  touchWrapper: {
    maxWidth: '100%',
    paddingHorizontal:scale(2),
    borderRadius: moderateScale(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
    pressed: {
      backgroundColor: 'rgba(0,0,0,0.08)',
    },
  avatarWrapper: {
    position: 'relative',
  },
  clockBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2.5,
    borderColor: Colors.green,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default Header;
