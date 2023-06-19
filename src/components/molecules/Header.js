import {StyleSheet, TouchableOpacity, View} from 'react-native';
import React from 'react';
import CustomText from '../atoms/CustomText';
import CustomIcon from '../atoms/CustomIcon';
import {
  AttachmentDimensions,
  FontsFamily,
  LettersSpacing,
  HeaderValues,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import SettingsModal from '../organisms/SettingsModal';
import { WINDOWWIDTH } from '../../utils/constants';

const SettingsIcon = '../../assets/Images/VectorSettings.png';
const SearchIcon = '../../assets/Images/VectorSearch.png';

const Header = ({
  IconWidth,
  IconHeight,
  headerText,
  headerStyle,
  textColor,
  textSize,
  textWeight,
  navigation,
}) => {
  const [SettingsModalVisible, setSettingsModalVisible] = React.useState(false);
  return (
    <View style={styles.container}>
      <View style={headerStyle}>
        <View style={styles.iconStyle}>
          <TouchableOpacity onPress={() => setSettingsModalVisible(true)}>
            <CustomIcon
              imageUrl={require(SettingsIcon)}
              imageStyle={styles.settingsIcon(IconWidth, IconHeight)}
            />
          </TouchableOpacity>
        </View>
        <View style={styles.headerVTStyle}>
          <CustomText
            txtStyle={styles.headerTextStyle(textColor, textSize, textWeight)}
            text={headerText}
          />
        </View>
        <View style={styles.iconStyle}>
          <CustomIcon
            imageUrl={require(SearchIcon)}
            imageStyle={styles.settingsIcon(IconWidth, IconHeight)}
          />
        </View>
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
    width: '10%',
    justifyContent: 'flex-end',
  },
  headerTextStyle: (textColor, textSize) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: LettersSpacing.NORMAL,
  }),
  headerVTStyle: {
    width: '85%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  settingsIcon: (IconWidth, IconHeight) => ({
    width: IconWidth,
    height: IconHeight,
    resizeMode: AttachmentDimensions.RESIZEMODE,
  }),
});
