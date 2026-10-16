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
import {
  AttachmentDimensions,
  alignProps,
  JustifyContentProps,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import SettingsModal from '../organisms/SettingsModal';
import {
  TAGSEARCH,
  SMALL,
  transactionType,
  GLOBALSEARCH,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Strings from '../../utils/Strings';
import DataSyncModal from '../organisms/DataSyncModal';
import {EventRegister} from 'react-native-event-listeners';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';
import useIsConnected from '../atoms/useIsConnected';
const GlobalSearchIcon = require('../../assets/Images/Gsearchimg.png');

import AddIcon from '../../assets/Images/plus.svg';

import AllWoIcon from '../../assets/Images/Notebook.svg';
import OpenWoIcon from '../../assets/Images/FilledNoteBook.svg';

import PersonIcon from '../../assets/Images/PersonButton.svg';
import GlobalSearchIcons from '../../assets/Images/global_search.svg';
import useSyncLoader from '../../Hooks/useSyncLoader';
import { useTechnicianAvatar } from '../../Hooks/useTechnicianAvatar';
import { Avatar } from 'react-native-paper';
import { reusable_component_test_ids, work_order_test_ids, molecules_common_test_ids } from '../../utils/AutomationTestId';
import CommonSyncIcon from '../../screens/workorder/workorder/createWo/CommonSyncIcon';
import { useIsFocused } from '@react-navigation/native';
import { useAuthStore, useLoginDetailsStore } from '../../store/globalStore';
import { moderateScale, scale } from '../../utils/Responsive';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { getRolePermission } from '../../utils/rolePermissions';
import { hasAnyAssignmentsForTech } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';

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
}) => {
  const isFocused = useIsFocused();
  const [SettingsModalVisible, setSettingsModalVisible] = useState(false);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [collapsableValue, setcollapsableValue] = useState(false);
  const [woListLenth, setWoListLenth] = useState(0);
  const assignmentFilterMode = useWorkOrderListStore(state => state.assignmentFilterMode);
  const filterOpen = assignmentFilterMode === 'open';
  const IsConnected = useIsConnected();
  const { subscribedPackages} = UseAppContext();
  const getIsWriting = useSyncLoader();
  const [isFilterLoading, setIsFilterLoading] = useState(false);
  const isOfflineSyncing = useAuthStore(state => state.isOfflineSyncing)
  const techAvatar = useLoginDetailsStore.getState()?.[Strings.TECH_NAME];
  const loggedInTechCode = useLoginDetailsStore(state => state?.[Strings.TECH_ID]);
  const techPhoto = useTechnicianAvatar({ technicianCode: loggedInTechCode });
  const createWOEnable = useLoginDetailsStore.getState()?.create_work_order
  const canCreateWorkOrder = getRolePermission('workOrders.list.create');
  const canFilterWorkOrdersList = getRolePermission('workOrders.list.filters');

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

  const closeSettingsModal = () => {
    setSettingsModalVisible(false);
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

    const handlePress = () => {
      if (woListLenth > 0) {
        SubNavigation({
          to: Strings.CREATE_WORKORDER,
          navigation: navigation,
        });
      } else {
        SubNavigation({
          to: Strings.CREATE_WORKORDER_UI,
          params: {type: transactionType.TYPE_ADD},
          navigation: navigation,
        });
      }
    };

    return (
      <View style={styles.mainView}>
        {canFilterWorkOrdersList && subscribedPackages?.hasVisualTechLabor && (woListLenth > 0 || isFilterLoading) && (
          <View>
            <Pressable
              testID={molecules_common_test_ids.header_filter_assignment}
              accessible={true}
              accessibilityLabel={molecules_common_test_ids.header_filter_assignment}
              disabled={isFilterLoading}
              onPress={filterAssaignmentHandler}
              style={{ opacity: isFilterLoading ? 0.6 : 1 }}
            >
              {isFilterLoading ? (
                <ActivityIndicator size={SMALL} color={Colors.blue7} />
              ) : filterOpen ? (
                <AllWoIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
              ) : (
                <OpenWoIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
              )}
            </Pressable>
          </View>
        )}

        {createWOEnable && canCreateWorkOrder && (
          <Pressable
          style={styles.touchWrapper}
          testID={work_order_test_ids.work_order_creation}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_creation}
          onPress={handlePress}>
              <AddIcon
                width={avatariconSizeValue}
                height={avatariconSizeValue}
              />
          </Pressable>
        )}

        {IsConnected && (
          <Pressable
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
  setSettingsModalVisible(true);
  };

  const handleOpenDataSyncModal = () => {
  setDataSyncModalVisible(true);
};

  return (
    <View>
      <View style={headerStyle}>
        <View style={styles.backbtnIconStyle}>
            <View style={styles.mainView}>
              <Pressable
               hitSlop={styles.hitSlopAvatar}
               testID={reusable_component_test_ids.home_technician_icon}
               accessible={true}
               accessibilityLabel={reusable_component_test_ids.home_technician_icon}
                onPress={handleOpenSettingsModal}>
                {techPhoto?.uri ? (
                    <Avatar.Image
                      size={30}
                      source={{ uri: techPhoto.uri }}
                      style={styles.avatarImage}
                    />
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
                    />  
                </Pressable>
                  ) : (isOfflineSyncing || getIsWriting) && (
                    <View style={{marginLeft: 2}}>
                      <ActivityIndicator size={SMALL} color={Colors.blue7} />
                    </View>
                  )
              }
            </View>
            
        </View>
        <View
          style={styles.headerVTStyle}>
          <Pressable
           testID={molecules_common_test_ids.header_title_toggle}
           accessible={true}
           accessibilityLabel={molecules_common_test_ids.header_title_toggle}
           onPress={() => (onTitlePress ? onTitlePress() : expandAllWorkOrdersHandle())}     style={styles.touchWrapper}>
            <CustomText
              txtStyle={styles.headerTextStyle(textColor, textSize)}
              text={headerText}
            />
          </Pressable>
        </View>
        <View style={styles.iconStyle}>{renderSearchIcon()}</View>
      </View>
      <View style={styles.borderLine} />

      {SettingsModalVisible && <SettingsModal
        handleModal={closeSettingsModal} 
        ModalVisible={SettingsModalVisible}
        navigation={navigation}
      />}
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
    height: 30,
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
  width: '25%',
  alignItems: 'flex-end',
  height: 40,                     
  marginTop: 2,                    
},
backbtnIconStyle: {
  justifyContent: 'center',       
  width: '25%',
  alignItems: 'flex-start',
  height: 40,                    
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
    height: 40,
    marginTop: 2,
     width: '50%',
  },
    avatar: {
      backgroundColor: Colors.tochableColor,// customize color
      height: 30, width: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center',  
    },
  avatarImage: {
    backgroundColor: Colors.tochableColor,
  },
  hitSlopAvatar:{ top: 30, bottom: 30, left: 30, right: 30},
  touchWrapper: {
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
