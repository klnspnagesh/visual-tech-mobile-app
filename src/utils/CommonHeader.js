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

const CommonHeader = ({title, onBackPress, loading, action, handlePdfSave}) => {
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
      {action !== 'view' &&
      <View style={styles.saveButton}>
        {!loading ? (
          <Pressable onPress={handlePdfSave}>
            <Text style={styles.searchButtonText}>Save</Text>
          </Pressable>
        ) : (
          <ActivityIndicator size="small" color={Colors.white} />
        )}
      </View>
      }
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
    flex: 1,
    alignItems: 'flex-start',
  },
  loaderView: {
    width: '10%',
    alignItems: 'flex-end',
    backgroundColor: Colors.blue7,
    height: 38,
  },
  backButtonText: {
    fontSize: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    width: (WINDOWWIDTH * 70) / 100,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  titileView: {
    flex: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  saveButton: {
    flex: 1,
    height: 38,
    backgroundColor: Colors.blue7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonText: {
    textAlign: 'center',
    color: Colors.white
  },
});

export default CommonHeader;
