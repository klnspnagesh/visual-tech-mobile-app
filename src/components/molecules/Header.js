import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  Dimensions,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import CustomText from '../atoms/CustomText';
import CustomIcon from '../atoms/CustomIcon';
import {
  AttachmentDimensions,
  FontsFamily,
  LettersSpacing,
  HeaderValues,
  alignProps,
  JustifyContentProps,
  FlexProps,
  increaseIconSize,
  IconSizes,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import SettingsModal from '../organisms/SettingsModal';
import {
  WINDOWWIDTH,
  TAGSEARCH,
  TOP_TABS_NAVIGATION,
  Varaitions,
} from '../../utils/constants';
import { SubNavigation } from '../../navigation/SubNavigation';
import Strings from '../../utils/Strings';
import { HandleModeChange } from '../../utils/OrientationChange';
import DataSyncModal from '../organisms/DataSyncModal';
import { EventRegister } from 'react-native-event-listeners';
import InternetConnectionCheck from './InternetConnectionCheck';
import { UseAppContext } from '../../screens/AppContextLogin/LoginAppContext';
import { useFontSize } from '../FontSizeContext';
import useIsConnected from '../atoms/useIsConnected';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import UserAvatar from 'react-native-user-avatar';

const SyncImg = require('../../assets/Images/syncImg.png');
const GlobalSearchIcon = require('../../assets/Images/Gsearchimg.png');
const BackArrowIcon = require('../../assets/Images/BackArrow.png');

import AddIcon from '../../assets/Images/plus.svg';
import EditPlusIcon from '../../assets/Images/EditPlus.svg';
import GlobalSearchIcons from '../../assets/Images/global_search.svg';
import PersonIcon from '../../assets/Images/PersonButton.svg';
import { Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useSyncLoader from '../../Hooks/useSyncLoader';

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
  isFocused,
  woListLenth,
}) => {
  const { fontSize, iconSize } = useFontSize();
  const [SettingsModalVisible, setSettingsModalVisible] = useState(false);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [collapsableValue, setcollapsableValue] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const { iconStatus, handleIconStatusHide } = UseAppContext();
  const [details, setDetails] = useState(null);
  const [transData, setTransData] = useState([]);
  const IsConnected = useIsConnected();
  const [createWOEnable, setCreateWOEnable] = useState(false);
  const [bgDownloadLoader, setBgDwonloadLoader] = useState(false);
  const [isLoader, setIsLoader] = useState(false);
  const [syncData, setSyncData] = useState(false);
  const [techAvatar, setTechAvatar] = useState('');
  const getIsWriting = useSyncLoader();

  useEffect(() => {
    setDetails(data);
  }, [isFocused, data]);

  React.useEffect(() => {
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

  // useEffect(()=>{
  //    if(syncData){
  //     getTransData();
  //     setSyncData(false);
  //    }
  // },[syncData])

  const getTransactions = setIsLoader => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM transactions WHERE server_sync = 0`,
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

  useEffect(() => {
    const timer = setTimeout(async () => {
      const data = await getTransData(setIsLoader);
      if (data.length > 0) {
        setSyncData(true);
      }
      setTransData(data);
    }, 10000);

    return () => {
      clearTimeout(timer);
    };
  }, [IsConnected, isFocused, isLoader, syncData]);

  React.useEffect(() => {
    const checkInternetConnection = async () => {
      const workorderCreateEnable = await getUserFromStorageAsync(
        'create_work_order',
      );
      setCreateWOEnable(workorderCreateEnable);
      const internet = await InternetConnectionCheck();
      setIsConnected(internet);
    };

    checkInternetConnection();
  }, []);

  React.useEffect(() => {
    const fetchTechAvatar = async () => {
      try {
        const avatar = await getUserFromStorageAsync(Strings.TECH_NAME);
        setTechAvatar(avatar);
      } catch (error) {
        console.error('Error fetching techId:', error);
      }
    };
    fetchTechAvatar();
  }, []);

  let orientation = HandleModeChange();

  const expandAllWorkOrdersHandle = async () => {
    setcollapsableValue(!collapsableValue);
    EventRegister.emit('SHOW_OPEN_WORKORDERS', collapsableValue);
  };

  const iconSizeValue = increaseIconSize(24, iconSize);

  const renderSearchIcon = () => {
    if (headerText === Strings.COMMUNICATION) {
      return null;
    }

    if (headerText === Strings.FILEROOM) {
      return (
        <TouchableOpacity
          onPress={() => {
            SubNavigation({
              to: TAGSEARCH,
              params: { action: true, isSearch: isSearch },
              navigation: navigation,
            });
          }}>
          <View
            style={{
              justifyContent: 'center',
              alignItems: 'center',
              // marginTop: 4,
              height: 50,
            }}>
            <CustomIcon
              imageUrl={GlobalSearchIcon}
              imageStyle={{
                height: IconHeight,
                width: IconWidth,
              }}
            />
          </View>
        </TouchableOpacity>
      );
    }

    // eslint-disable-next-line react-hooks/rules-of-hooks

    const handlePress = () => {
      if (woListLenth > 0) {
        SubNavigation({
          to: 'CreateWorkOrderScreen',
          navigation: navigation,
        });
      } else {
        SubNavigation({
          to: 'CreateWorkOrderUi',
          params: { type: 'Add' },
          navigation: navigation,
        });
      }
    };

    return (
      <View style={styles.mainView}>
        {transData.length > 0 && (
          <View style={{ marginTop: 1, marginRight: 2 }}>
            <ActivityIndicator size="small" />
          </View>
        )}
        {/* {createWOEnable === true && (
          <TouchableOpacity onPress={handlePress} disabled={getIsWriting}>
            <View style={styles.addWoImg}>
              {getIsWriting ? (
                <EditPlusIcon width={26} height={26} />
              ) : (
                <AddIcon width={26} height={26} />
              )}
            </View>
          </TouchableOpacity>
        )} */}

        {createWOEnable === true && (
          <TouchableOpacity onPress={handlePress}>
            <View style={styles.addWoImg}>
              <AddIcon width={26} height={26} />
            </View>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => {
            SubNavigation({
              to: TAGSEARCH,
              params: { action: true, isSearch: isSearch },
              navigation: navigation,
            });
          }}>
          <GlobalSearchIcons width={iconSizeValue} height={iconSizeValue} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container(orientation)}>
      <View style={headerStyle}>
        <View style={styles.backbtnIconStyle}>
          {hideSettings || tracker || iconStatus ? (
            <TouchableOpacity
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
                    jobStatus: details?.WorkOrderDetails?.status,
                  },
                  navigation: navigation,
                });
                handleIconStatusHide();
              }}>
              <CustomIcon
                imageUrl={BackArrowIcon}
                imageStyle={styles.settingsIcon(22, 22)}
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.mainView}>
              <TouchableOpacity onPress={() => setSettingsModalVisible(true)}>
                {techAvatar ? (
                  <UserAvatar size={26}
                    name={techAvatar}
                    bgColor="#dddddd"
                    textColor="black"
                  />
                ) : (
                  <PersonIcon width={26} height={26} />
                )}
              </TouchableOpacity>
              {isConnected ? (
                <View></View>
              ) : (
                <TouchableOpacity onPress={() => setDataSyncModalVisible(true)}>
                  <CustomIcon
                    imageUrl={SyncImg}
                    imageStyle={{
                      height: IconHeight,
                      width: IconWidth,
                      marginLeft: 7,
                    }}
                  />
                </TouchableOpacity>
              )}
              {!getIsWriting ? (
                <View></View>
              ) : (
                <View>
                  <ActivityIndicator size="small" />
                </View>
              )}
            </View>
          )}
        </View>
        <View
          style={[
            styles.headerVTStyle,
            workOder ? { marginLeft: '0%' } : { marginLeft: 0 },
          ]}>
          <TouchableOpacity onPress={() => expandAllWorkOrdersHandle()}>
            <CustomText
              txtStyle={styles.headerTextStyle(textColor, textSize, textWeight)}
              text={headerText}
            />
          </TouchableOpacity>
        </View>
        <View style={styles.iconStyle(orientation)}>{renderSearchIcon()}</View>
      </View>
      <View style={styles.borderLine(orientation)} />

      <SettingsModal
        ModalVisible={() => setSettingsModalVisible(false)}
        handleModal={SettingsModalVisible}
        navigation={navigation}
      />
      <DataSyncModal
        ModalVisible={() => setDataSyncModalVisible(false)}
        handleModal={DataSyncModalVisible}
        navigation={navigation}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 2,
    height: 40,
  },
  container: orientation => ({
    // width:
    //   orientation === Varaitions.PORTRAIT
    //     ? HeaderValues.WIDTH
    //     : Dimensions.get(Varaitions.WINDOW).width,
    // height: HeaderValues.HEIGHT,
  }),
  borderLine: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
  }),
  iconStyle: orientation => ({
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width: '15%',
    alignItems: 'flex-end',
  }),
  backbtnIconStyle: {
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width: '15%',
    alignItems: 'flex-start',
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
    width: '70%',
  },
  settingsIcon: (IconWidth, IconHeight) => ({
    width: IconWidth,
    height: IconHeight,
    resizeMode: AttachmentDimensions.RESIZEMODE,
    marginTop: 15,
  }),
  syncIcon: (IconWidth, IconHeight) => ({
    width: IconWidth,
    height: IconHeight,
    resizeMode: AttachmentDimensions.RESIZEMODE,
    marginLeft: 4,
  }),
  imageReSize: { height: 20, width: 20 },
  addWoImg: { marginRight: 10 },
  imgStyle: { height: 23, width: 23 },
  settingsImg: { height: 26, width: 26 },
  syncImg: { height: 28, width: 28, marginLeft: 5 },
});

export default Header;
