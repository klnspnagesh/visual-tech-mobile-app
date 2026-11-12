import React from 'react';
import {View, Text,StyleSheet, Image, Pressable, ActivityIndicator} from 'react-native';
import {theme} from '../theme';
import {
  scaleIconBox,
} from './Values';
import {WINDOWWIDTH} from './constants';
import {useFontSize} from '../components/FontSizeContext';
import Colors from './Colors';
import SaveIcon from '../../src/assets/Images/save.svg';
import KebabIcon from '../../src/assets/Images/HeaderKebab.svg';
import Shareicon from '../../src/assets/Images/share.svg';
import {utils_shared_test_ids} from './AutomationTestId';

const CommonHeader = ({title, onBackPress, loading, action, handlePdfSave, onSharePress, handleShare, showShareOptionsMenu}) => {
  const {fontSize, iconSize} = useFontSize();
  const BACK_ICON = require('../assets/Images/Backimg.png');
  const iconSizeValue = 24;
  const isViewMode = action === 'view';
  return (
    <View style={styles.container}>
      {/* Side columns grow with their icons (scaleIconBox), so a large back
          arrow or share icon never runs into the title. */}
      <View style={[styles.backButtonView, {minWidth: scaleIconBox(theme.iconSize.px32)}]}>
        <Pressable
          testID={utils_shared_test_ids.common_header_back}
          accessible={true}
          accessibilityLabel={utils_shared_test_ids.common_header_back}
          onPress={onBackPress}>
          <Image source={BACK_ICON} style={styles.backbutton(iconSize)} />
        </Pressable>
      </View>
      <View style={styles.titileView}>
        {/* Trimmed with an ellipsis, not shrunk to fit: a long file name
            shrunk to fit came out far smaller than the rest of the screen. */}
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          maxFontSizeMultiplier={1.2}
          style={styles.titleColor(fontSize)}>
          {title}
        </Text>
      </View>
      <View style={[styles.saveButton, {minWidth: scaleIconBox(iconSizeValue)}]}>
  {!loading ? (
    <Pressable
      testID={utils_shared_test_ids.common_header_action}
      accessible={true}
      accessibilityLabel={utils_shared_test_ids.common_header_action}
      onPress={isViewMode ? (showShareOptionsMenu ? onSharePress : handleShare) : handlePdfSave}>
      {isViewMode ? (
        showShareOptionsMenu ? (
          <KebabIcon width={iconSizeValue} height={iconSizeValue} />
        ) : (
          <Shareicon width={iconSizeValue} height={iconSizeValue} />
        )
      ) : (
        <SaveIcon width={iconSizeValue} height={iconSizeValue} />
      )}
    </Pressable>
  ) : (
    !isViewMode && <ActivityIndicator size={24} color={Colors.blue7} />
  )}
</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#f8f8f8',
  },
  backbutton: iconSize => ({
    marginTop: 3,
    width: scaleIconBox(theme.iconSize.px32),
    height: scaleIconBox(theme.iconSize.px32),
  }),
  backButtonView: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: 0,
    alignItems: 'flex-start',
  },
  loaderView: {
    width: '10%',
    alignItems: 'flex-end',
    backgroundColor: Colors.blue7,
    height: 38,
  },
  backButtonText: {
    fontSize: theme.fontSize.lg,
  },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    width: (WINDOWWIDTH * 70) / 100,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  titileView: {
    flexGrow: 7,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: theme.fontSize.px19,
    fontFamily: theme.fontFamily.bold,
  }),
  saveButton: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: 0,
    minHeight: 38,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  searchButtonText: {
    textAlign: 'center',
    color: Colors.white
  },
});

export default CommonHeader;
