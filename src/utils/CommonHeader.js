import React from 'react';
import {View, Text,StyleSheet, Image, Pressable, ActivityIndicator} from 'react-native';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from './Values';
import {WINDOWWIDTH} from './constants';
import {useFontSize} from '../components/FontSizeContext';
import Colors from './Colors';

const CommonHeader = ({title, onBackPress, loading}) => {
  const {fontSize, iconSize} = useFontSize();
  const BACK_ICON = require('../assets/Images/Backimg.png');
  return (
    <View style={styles.container}>
      <View style={styles.backButtonView}>
        <Pressable onPress={onBackPress}>
          <Image source={BACK_ICON} style={styles.backbutton(iconSize)} />
        </Pressable>
      </View>
      <View style={styles.titileView}>
        <Text style={styles.titleColor(fontSize)}>{title}</Text>
      </View>
      <View style={styles.loaderView}>
        {loading && (
          <ActivityIndicator size="small" color={Colors.blue7} />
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
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    height: increaseIconSize(IconSizes.LARGE, iconSize),
  }),
  backButtonView: {
    width: '8%',
    alignItems: 'flex-start',
  },
  loaderView: {
    width: '8%',
    alignItems: 'flex-end',
  },
  backButtonText: {
    fontSize: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    width: (WINDOWWIDTH * 80) / 100,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  titileView: {
    width: '80%',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginLeft: 15,
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
});

export default CommonHeader;
