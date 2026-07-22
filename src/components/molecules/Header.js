import React, {useEffect, useState} from 'react';
import {
  StyleSheet,
  View,
  ActivityIndicator,
  Keyboard,
  Pressable,
} from 'react-native';
import CustomText from '../atoms/CustomText';
import CustomIcon from '../atoms/CustomIcon';
import {
  AttachmentDimensions,
  FontsFamily,
  LettersSpacing,
  alignProps,
  JustifyContentProps,
  FlexProps,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import SettingsModal from '../organisms/SettingsModal';
import {
  TAGSEARCH,
  TOP_TABS_NAVIGATION,
  SMALL,
  transactionType,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import DataSyncModal from '../organisms/DataSyncModal';
import {EventRegister} from 'react-native-event-listeners';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';
import {useFontSize} from '../FontSizeContext';
import useIsConnected from '../atoms/useIsConnected';
import db from '../../sqlDatabase/SqliteMainDb';
const GlobalSearchIcon = require('../../assets/Images/Gsearchimg.png');
const BackArrowIcon = require('../../assets/Images/BackArrow.png');

import AddIcon from '../../assets/Images/plus.svg';

import AllWoIcon from '../../assets/Images/Notebook.svg';
import OpenWoIcon from '../../assets/Images/FilledNoteBook.svg';

import GlobalSearchIcons from '../../assets/Images/global_search.svg';
import PersonIcon from '../../assets/Images/PersonButton.svg';
// import ClockIcon from 'react-native-vector-icons/MaterialIcons';
import useSyncLoader from '../../Hooks/useSyncLoader';
import { Avatar } from 'react-native-paper';
import { reusable_component_test_ids, work_order_test_ids } from '../../utils/AutomationTestId';
import CommonSyncIcon from '../../screens/workorder/workorder/createWo/CommonSyncIcon';
import { useIsFocused } from '@react-navigation/native';
import { useAuthStore, useLoginDetailsStore } from '../../store/globalStore';
import { moderateScale, scale } from '../../utils/Responsive';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';

const Header = ({
  IconWidth,
  IconHeight,
  headerText,
  headerStyle,
  textColor,
  textSize,
  textWeight,
  navigation,
  hideSettings,
  isSearch,
  tracker,
  workOder,
  data,
  woListLenth,
  getAssaignmentViaOpen
}) => {
  const {fontSize, iconSize} = useFontSize();
  const isFocused = useIsFocused();
  const [SettingsModalVisible, setSettingsModalVisible] = useState(false);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [collapsableValue, setcollapsableValue] = useState(false);

  const assignmentFilterMode = useWorkOrderListStore(state => state.assignmentFilterMode);
  const filterOpen = assignmentFilterMode === 'open';
  const {iconStatus, handleIconStatusHide, subscribedPackages} = UseAppContext();
  const [details, setDetails] = useState(null);
  const [transData, setTransData] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);
  const IsConnected = useIsConnected();
  const [createWOEnable, setCreateWOEnable] = useState(false);
  const [bgDownloadLoader, setBgDwonloadLoader] = useState(false);
  const [isLoader, setIsLoader] = useState(false);
  const [syncData, setSyncData] = useState(false);
  const [techAvatar, setTechAvatar] = useState('');
  const getIsWriting = useSyncLoader();
  const [isFilterLoading, setIsFilterLoading] = useState(false);
  const isOfflineSyncing = useAuthStore(state => state.isOfflineSyncing)

  useEffect(() => {
    if (isFocused){
      setIsFilterLoading(false);
    }
    setDetails(data);
  }, [isFocused, data]);

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'LASTWORKORDER',
      newStatus => {
        setBgDwonloadLoader(newStatus);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, []);

  const getTransData = async setIsLoader => {
    const data = await getTransactions(setIsLoader);
    setTransData(data);
    return data;
  };

  const getTransactions = setIsLoader => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM Transactions WHERE server_sync = 0`,
          [],
          (_tx, results) => {
            const transactions = [];
            if (results.rows.length > 1) {
              setSyncData(true);
            } else {
              setSyncData(false);
            }
            for (let i = 0; i < results.rows.length; i++) {
              transactions.push(results.rows.item(i));
            }
            resolve(transactions);
            setIsLoader(true);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  };

  // useEffect(() => {
  // if (IsConnected === null) return; 
  // if (!IsConnected) {
  //   setWasOffline(true);
  //   return;
  // }
  // if (wasOffline) {
  //   const syncAndStop = async () => {
  //     setIsSyncing(true);

  //     const data = await getTransactions(setIsLoader);
  //     setTransData(data);

  //     if (data.length > 0) {
  //       setSyncData(true);
  //     }

  //     // Delay to allow ActivityIndicator to render
  //     setTimeout(() => {
  //       setIsSyncing(false);
  //       setWasOffline(false);
  //     }, 4000); // 1 second delay
  //   };

  //   syncAndStop();
  // }
  // }, [IsConnected, isFocused, isLoader, syncData]);
 

  useEffect(() => {
    const checkCreateEnable = async () => {
      const workorderCreateEnable = useLoginDetailsStore.getState()?.create_work_order
      setCreateWOEnable(workorderCreateEnable);
    };
    checkCreateEnable();
    fetchTechAvatar();
  }, []);


    const fetchTechAvatar = async () => {
      try {
        const avatar = useLoginDetailsStore.getState()?.[Strings.TECH_NAME];
        setTechAvatar(avatar);
      } catch (error) {
        console.error('Error fetching techId:', error);
      }
    };

  let orientation = HandleModeChange();

  const expandAllWorkOrdersHandle = async () => {
    setcollapsableValue(!collapsableValue);
    EventRegister.emit('SHOW_OPEN_WORKORDERS', collapsableValue);
  };



  const filterAssaignmentHandler = async () => {
  if (isFilterLoading) return;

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

  const iconSizeValue = increaseIconSize(24, iconSize);
  const avatariconSizeValue = increaseIconSize(26, iconSize);

  const renderSearchIcon = () => {
    if (headerText === Strings.COMMUNICATION) {
      return null;
    }

    if (headerText === Strings.FILEROOM) {
      return (
        <View style={{display:'none'}}>
        <Pressable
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
        {subscribedPackages?.hasVisualTechLabor && (woListLenth > 0 || isFilterLoading) && (
          <View>
            <Pressable
              disabled={isFilterLoading}
              onPress={filterAssaignmentHandler}
              style={{ opacity: isFilterLoading ? 0.6 : 1 }}
            >
              {isFilterLoading ? (
                <ActivityIndicator size={SMALL} color={Colors.blue7} />
              ) : filterOpen ? (
                <AllWoIcon width={26} height={26} />
              ) : (
                <OpenWoIcon width={22} height={22} />
              )}
            </Pressable>
          </View>
        )}

        {createWOEnable === true && (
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

        {/* <Pressable
          onPress={() => {
            SubNavigation({
              to: TAGSEARCH,
              params: {action: true, isSearch: isSearch},
              navigation: navigation,
            });
          }}      style={styles.touchWrapper}>
          <GlobalSearchIcons width={iconSizeValue} height={iconSizeValue} />
        </Pressable> */}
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
          {hideSettings || tracker || iconStatus ? (
            <Pressable
             hitSlop={styles.hitSlopAvatar}
               style={styles.touchWrapper}
              onPress={() => {
                Keyboard.dismiss();
                SubNavigation({
                  to: TOP_TABS_NAVIGATION,
                  screen: Strings.DETAILS,
                  params: {
                    sono: details?.WorkOrderDetails?.id,
                    interfacenumber: details?.WorkOrderDetails?.interfacenumber,
                    custNo: details?.WorkOrderDetails?.Customer?.id,
                    customerName: details?.WorkOrderDetails?.name,
                    customerDesc: details?.WorkOrderDetails?.notes,
                  },
                  navigation: navigation,
                });
                handleIconStatusHide();
              }}>
              <CustomIcon
                imageUrl={BackArrowIcon}
                imageStyle={styles.settingsIcon(22, 22)}
              />
            </Pressable>
          ) : (
            <View style={styles.mainView}>
              {/* <View style={styles.avatarWrapper}> */}
              <Pressable
               hitSlop={styles.hitSlopAvatar}
               testID={reusable_component_test_ids.home_technician_icon}
               accessible={true}
               accessibilityLabel={reusable_component_test_ids.home_technician_icon}
                onPress={handleOpenSettingsModal}>
                {techAvatar ? (
                    <Avatar.Text
                      size={30}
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
                {/* <View style={styles.clockBadge}>
                  <ClockIcon name="access-time" size={13} color={Colors.black} />
                </View> */}
              {/* </View> */}
              {!IsConnected ?
                (<Pressable
               onPress={handleOpenDataSyncModal}
                >
                    <CommonSyncIcon
                      SyncErrorMsgModal={handleSyncPress}
                    />  
                </Pressable>
                  ) : (isOfflineSyncing || getIsWriting) && (
                    <View style={{marginLeft: 2}}>
                      <ActivityIndicator size={SMALL} />
                    </View>
                  )
              }
              {/* {(isOfflineSyncing || getIsWriting) && (
  <View>
    <ActivityIndicator size={SMALL} />
  </View>
)} */}
            </View>
          )}
        </View>
        <View
          style={[
            styles.headerVTStyle,
            workOder ? {marginLeft: '0%'} : {marginLeft: 0},
          ]}>
          <Pressable
           onPress={() => expandAllWorkOrdersHandle()}     style={styles.touchWrapper}>
            <CustomText
              txtStyle={styles.headerTextStyle(textColor, textSize, textWeight)}
              text={headerText}
            />
          </Pressable>
        </View>
        <View style={styles.iconStyle(orientation)}>{renderSearchIcon()}</View>
      </View>
      <View style={styles.borderLine(orientation)} />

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
    height: 40,
    // backgroundColor:'red'
    gap:scale(6),
  },
  indicatorStyle: {marginTop: 1, marginRight: 2},
  globalSearch: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    height: 50,
  },

  borderLine: orientation => ({
    width:'100%',
    height: 2,
    backgroundColor: Colors.blue7,
  }),
iconStyle: orientation => ({
  justifyContent: 'center',       
  width: '25%',
  alignItems: 'flex-end',
  // backgroundColor: 'green',
  height: 40,                     
  marginTop: 2,                    
}),
backbtnIconStyle: {
  justifyContent: 'center',       
  width: '25%',
  alignItems: 'flex-start',
  // backgroundColor: 'blue',
  height: 40,                    
  marginTop: 2,                    
},
  headerTextStyle: (textColor, textSize, textWeight) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: LettersSpacing.NORMAL,
  }),
  headerVTStyle: {
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    height: 40,
    marginTop: 2,
     width: '50%',
  },
  settingsIcon: (IconWidth, IconHeight) => ({
    width: IconWidth,
    height: IconHeight,
    resizeMode: AttachmentDimensions.RESIZEMODE,
    // marginTop: 15,
  }),
    avatar: {
      backgroundColor: Colors.tochableColor,// customize color
      height: 30, width: 30,
      justifyContent: 'center', alignItems: 'center'
    },
   
  addWoImg: {marginRight: 8},
  syncImg: {height: 28, width: 28, marginLeft: 5},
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
