import {Alert, StyleSheet, View} from 'react-native';
import React from 'react';
import CustomText from '../atoms/CustomText';
import CustomIcon from '../atoms/CustomIcon';

const SettingsIcon = '../../assets/Images/Vectorsettings.png';
const SearchIcon = '../../assets/Images/Vectorsearch.png';

const Header = ({
  IconWidth,
  IconHeight,
  headerText,
  headerStyle,
  textColor,
  textSize,
  textWeight,
}) => {
  return (
    <View style={styles.container}>
      <View style={headerStyle}>
        <View style={styles.iconStyle}>
          <CustomIcon
            imageUrl={require(SettingsIcon)}
            imageStyle={styles.settingsIcon(IconWidth, IconHeight)}
          />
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
    </View>
  );
};

export default Header;

const styles = StyleSheet.create({
  container: {width: '100%', height: 50},
  borderLine: {
    width: '100%',
    height: 2,
    backgroundColor: '#1A60A3',
    marginVertical: 5,
  },
  iconStyle: {
    width: '10%',
    justifyContent: 'flex-end',
  },
  headerTextStyle: (textColor, textSize, textWeight) => ({
    color: textColor,
    fontSize: textSize,
    fontFamily: 'Sofia Pro Bold',
    letterSpacing: 0.2,
  }),
  headerVTStyle: {
    width: '85%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  settingsIcon: (IconWidth, IconHeight) => ({
    width: IconWidth,
    height: IconHeight,
    resizeMode: 'contain',
  }),
});
