import React, {useEffect, useState} from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  Dimensions,
  ActivityIndicator,
  Alert,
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
  UpdateAppModal,
  FlexProps,
  increaseFontSize,
  increaseIconSize,
  IconSizes,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import SettingsModal from '../organisms/SettingsModal';
import {
  WINDOWWIDTH,
  TAGSEARCH,
  TOP_TABS_NAVIGATION,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Strings from '../../utils/Strings';
import {Varaitions} from '../../utils/constants';
import {HandleModeChange} from '../../utils/OrientationChange';
import DataSyncModal from '../organisms/DataSyncModal';
import {EventRegister} from 'react-native-event-listeners';
import InternetConnectionCheck from './InternetConnectionCheck';
import {Image} from 'react-native';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';
import {useFontSize} from '../FontSizeContext';
import {getTransactions} from '../../services/DbInteractor';
import NetInfo from '@react-native-community/netinfo';
import useIsConnected from '../atoms/useIsConnected';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
const SettingsIcon = require('../../assets/Images/settings.png');
const SyncImg = require('../../assets/Images/syncImg.png');
const GlobalSearchIcon = require('../../assets/Images/Gsearchimg.png');
const BackArrowIcon = require('../../assets/Images/BackArrow.png');
const AddWo = require('../../assets/Images/Addimg.png');
//This code is required for offline sync
// const FilterMain = require('../../assets/Images/FilterIcon.png');
// const LightDownload = require('../../assets/Images/LightDownload.png');
// const DarkDownload = require('../../assets/Images/DarkDownload.png');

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
  const {fontSize, iconSize} = useFontSize();
  const [SettingsModalVisible, setSettingsModalVisible] = useState(false);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [collapsableValue, setcollapsableValue] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const {iconStatus, handleIconStatusHide} = UseAppContext();
  const [details, setDetails] = useState(null);
  const [transData, setTransData] = useState([]);
  const IsConnected = useIsConnected();
  const [createWOEnable, setCreateWOEnable] = useState(false);
  const [bgDownloadLoader, setBgDwonloadLoader] = useState(false);

  useEffect(() => {
    setDetails(data);
  }, [isFocused, data]);

  const getTransData = async () => {
    const data = await getTransactions();
    setTransData(data);
  };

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

  useEffect(() => {
    const timer = setTimeout(async () => {
      await getTransData();
    }, 10000);

    // Cleanup function
    return () => {
      clearTimeout(timer);
    };
  }, [IsConnected, isFocused]);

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

  //This code is required for offline sync
  // const [iconSource, setIconSource] = useState(LightDownload);
  // const [shouldChangeIcons, setShouldChangeIcons] = useState(loading);
  // const [preAuthTracker, setPreAuthTracker] = useState(false);
  let orientation = HandleModeChange();

  // need this code for offline sync and download indicator for future use

  //Need terse commented code for offline sync indicator as well downloader for future ref
  // useEffect(() => {
  //   setShouldChangeIcons(loading && preAuthTracker);
  //   const intervalId = setInterval(async () => {
  //     const getPreAuthTracker = (await getUserFromStorageAsync(
  //       'preAuthTracker',
  //     ))
  //       ? true
  //       : false;
  //     setPreAuthTracker(getPreAuthTracker);
  //     if (shouldChangeIcons && getPreAuthTracker) {
  //       setIconSource(prevSource =>
  //         prevSource === LightDownload ? DarkDownload : LightDownload,
  //       );
  //     }
  //   }, 400); // Change icons every 500 milliseconds

  //   return () => clearInterval(intervalId); // Cleanup interval on component unmount
  // }, [loading, preAuthTracker, shouldChangeIcons]); // Re-run effect when shouldChangeIcons changes

  const expandAllWorkOrdersHandle = async () => {
    setcollapsableValue(!collapsableValue);
    EventRegister.emit('SHOW_OPEN_WORKORDERS', collapsableValue);
  };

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
              params: {action: true, isSearch: isSearch},
              navigation: navigation,
            });
          }}>
          <View
            style={{
              justifyContent: 'center',
              alignItems: 'center',
              marginTop: 4,
              height: 50,
            }}>
            <CustomIcon
              imageUrl={GlobalSearchIcon}
              imageStyle={{
                height: IconHeight,
                width: IconWidth,

                // alignItems: 'center',
                // marginTop: 18,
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
          params: {type: 'Add'},
          navigation: navigation,
        });
      }
    };

    return (
      <View style={styles.mainView}>
        {transData.length > 0 && (
          <View style={{marginTop: 1, marginRight: 2}}>
            <ActivityIndicator size="small" />
          </View>
        )}
        {createWOEnable === true && (
          <TouchableOpacity onPress={handlePress}>
            <View style={styles.addWoImg}>
              <Image
                source={require('../../assets/Images/Addimg.png')}
                style={{
                  height: increaseIconSize(IconSizes.SIZE17, iconSize),
                  width: increaseIconSize(IconSizes.SIZE17, iconSize),
                  marginRight: 4,
                }}
              />
            </View>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => {
            SubNavigation({
              to: TAGSEARCH,
              params: {action: true, isSearch: isSearch},
              navigation: navigation,
            });
          }}>
          <CustomIcon
            imageUrl={GlobalSearchIcon}
            imageStyle={{height: IconHeight, width: IconWidth}}
          />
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
                <CustomIcon
                  imageUrl={SettingsIcon}
                  imageStyle={{height: IconHeight, width: IconWidth}}
                />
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
              {!bgDownloadLoader ? (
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
            workOder ? {marginLeft: '0%'} : {marginLeft: 0},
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
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
    height: 54,
  },
  container: orientation => ({
    width:
      orientation === Varaitions.PORTRAIT
        ? HeaderValues.WIDTH
        : Dimensions.get(Varaitions.WINDOW).width,
    height: HeaderValues.HEIGHT,
    // backgroundColor: 'orange',
  }),
  borderLine: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
    // marginVertical: 5,
  }),
  iconStyle: orientation => ({
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // backgroundColor: 'red',
    width: '15%',
    alignItems: 'flex-end',
    // marginTop: orientation === Varaitions.LANDSCAPE ? '1.5%' : 16,
  }),
  backbtnIconStyle: {
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // backgroundColor: 'green',
    width: '15%',
    alignItems: 'flex-start',
  },
  headerTextStyle: (textColor, textSize, textWeight) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: LettersSpacing.NORMAL,
    // color: 'white',
  }),
  headerVTStyle: {
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    height: 50,
    marginTop: 2,
    width: '70%',
    // marginBottom: 3,
    // backgroundColor: 'green',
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
  imageReSize: {height: 20, width: 20},
  addWoImg: {marginRight: 10},
  imgStyle: {height: 23, width: 23},
  settingsImg: {height: 26, width: 26},
  syncImg: {height: 28, width: 28, marginLeft: 5},
});

export default Header;
