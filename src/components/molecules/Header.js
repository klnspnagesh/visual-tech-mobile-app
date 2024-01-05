import React, {useState} from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  Image,
  Dimensions,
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
  SearchDimensions,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import SettingsModal from '../organisms/SettingsModal';
import {WINDOWWIDTH, TAGSEARCH} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Strings from '../../utils/Strings';
// import {
//   getUserFromStorageAsync,
//   removeUserFromStorageAsync,
// } from '../../services/LocalStorage';
import {HandleModeChange} from '../../utils/OrientationChange';
const SettingsIcon = require('../../assets/Images/Vectorsettings.png');
const GlobalSearchIcon = require('../../assets/Images/GlobalSearch.png');
const BackArrowIcon = require('../../assets/Images/BackArrow.png');
const FilterMain = require('../../assets/Images/FilterIcon.png');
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
  loading,
}) => {
  const [SettingsModalVisible, setSettingsModalVisible] = useState(false);
  let orientation = HandleModeChange();
  // const [iconSource, setIconSource] = useState(LightDownload);
  // const [shouldChangeIcons, setShouldChangeIcons] = useState(loading);
  // const [preAuthTracker, setPreAuthTracker] = useState(false);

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

  const renderSearchIcon = () => {
    if (headerText === Strings.COMMUNICATION) {
      return null;
    }

    if (headerText === Strings.MEDIACENTER) {
      return (
        <TouchableOpacity>
          <Image source={FilterMain} style={styles.imageReSize} />
        </TouchableOpacity>
      );
    }

    return (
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
          imageStyle={styles.settingsIcon(IconWidth, IconHeight)}
        />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container(orientation)}>
      <View style={headerStyle}>
        <View style={styles.iconStyle(orientation)}>
          {hideSettings || tracker ? (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <CustomIcon
                imageUrl={BackArrowIcon}
                imageStyle={styles.settingsIcon(23, 23)}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => setSettingsModalVisible(true)}>
              <CustomIcon
                imageUrl={SettingsIcon}
                imageStyle={styles.settingsIcon(IconWidth, IconHeight)}
              />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.headerVTStyle}>
          <CustomText
            txtStyle={styles.headerTextStyle(textColor, textSize, textWeight)}
            text={headerText}
          />
        </View>
        {/* {shouldChangeIcons && (
          <View
            style={{
              justifyContent: JustifyContentProps.SPACEBETWEEN,
              marginTop: '7.3%',
              right: '15.25%',
            }}>
            <TouchableOpacity>
              <Image source={iconSource} style={styles.imageReSize} />
            </TouchableOpacity>
          </View>
        )} */}
        <View style={styles.iconStyle(orientation)}>{renderSearchIcon()}</View>
      </View>
      <View style={styles.borderLine(orientation)} />

      <SettingsModal
        ModalVisible={() => setSettingsModalVisible(false)}
        handleModal={SettingsModalVisible}
        navigation={navigation}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: orientation => ({
    width:
      orientation === Strings.PORTRAIT
        ? HeaderValues.WIDTH
        : Dimensions.get(Strings.WINDOW).width,
    height: HeaderValues.HEIGHT,
  }),
  borderLine: orientation => ({
    width:
      orientation === Strings.LANDSCAPE
        ? Dimensions.get(Strings.WINDOW).width
        : WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  }),
  iconStyle: orientation => ({
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginTop:
      orientation === Strings.LANDSCAPE
        ? UpdateAppModal.MARGNTOP3
        : UpdateAppModal.MARGNTOP7,
  }),
  headerTextStyle: (textColor, textSize) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: LettersSpacing.NORMAL,
  }),
  headerVTStyle: {
    width: SearchDimensions.WIDTH85,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.FLEXEND,
  },
  settingsIcon: (IconWidth, IconHeight) => ({
    width: IconWidth,
    height: IconHeight,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  imageReSize: {height: 20, width: 20},
});

export default Header;
