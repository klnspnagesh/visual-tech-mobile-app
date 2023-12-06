import {StyleSheet, TouchableOpacity, Text, View, Image} from 'react-native';
import React from 'react';
import CustomText from '../atoms/CustomText';
import CustomIcon from '../atoms/CustomIcon';
import {
  AttachmentDimensions,
  FontsFamily,
  LettersSpacing,
  HeaderValues,
  alignProps,
  JustifyContentProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import SettingsModal from '../organisms/SettingsModal';
import {WINDOWWIDTH, TAGSEARCH} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Strings from '../../utils/Strings';

const SettingsIcon = '../../assets/Images/Vectorsettings.png';
const GlobalSearchIcon = '../../assets/Images/GlobalSearch.png';
const BackArrowIcon = '../../assets/Images/BackArrow.png';
const FilterMain = '../../assets/Images/FilterIcon.png';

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
}) => {
  const [SettingsModalVisible, setSettingsModalVisible] = React.useState(false);

  const renderSearchIcon = () => {
    if (headerText === Strings.COMMUNICATION) {
      // Additional content for Strings.COMMUNICATION
      return null;
    }

    if (headerText === Strings.MEDIACENTER) {
      return (
        <TouchableOpacity>
          <Image source={require(FilterMain)} style={styles.imageReSize} />
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        onPress={() => {
          SubNavigation({
            to: TAGSEARCH,
            params: { action: true, isSearch: isSearch },
            navigation: navigation,
          });
        }}>
        <CustomIcon
          imageUrl={require(GlobalSearchIcon)}
          imageStyle={styles.settingsIcon(IconWidth, IconHeight)}
        />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={headerStyle}>
        <View style={styles.iconStyle}>
          {hideSettings || tracker ? (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <CustomIcon
                imageUrl={require(BackArrowIcon)}
                imageStyle={styles.settingsIcon(23, 23)}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => setSettingsModalVisible(true)}>
              <CustomIcon
                imageUrl={require(SettingsIcon)}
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
        <View style={styles.iconStyle}>{renderSearchIcon()}</View>
      </View>
      <View style={styles.borderLine} />

      <SettingsModal
        ModalVisible={() => setSettingsModalVisible(false)}
        handleModal={SettingsModalVisible}
        navigation={navigation}
      />
    </View>
  );
};

export default Header;

const styles = StyleSheet.create({
  container: {width: HeaderValues.WIDTH, height: HeaderValues.HEIGHT},
  borderLine: {
    width: WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  },
  iconStyle: {
    // width: '10%',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginTop:'7%',
  },
  headerTextStyle: (textColor, textSize) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: LettersSpacing.NORMAL,
  }),
  headerVTStyle: {
    width: '85%',
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.FLEXEND,
  },
  settingsIcon: (IconWidth, IconHeight) => ({
    width: IconWidth,
    height: IconHeight,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
  imageReSize:{height: 20, width: 20},
});
