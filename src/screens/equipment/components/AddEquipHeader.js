import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import {Status} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import Strings from '../../../utils/Strings';

const AddEquipHeader = ({uiBackHandler, route}) => {
  const {fontSize, iconSize} = useFontSize();
  return (
    <View style={styles.container}>
      <View style={styles.threeViews}>
        <TouchableOpacity onPress={uiBackHandler}>
          <Icon
            name={Strings.ARROWBACK}
            size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
            color={Colors.shadow}
            style={styles.backbutton(iconSize)}
          />
        </TouchableOpacity>
        <View style={styles.titleView}>
          <Text style={styles.titleColor(fontSize)}>{'Add Equipment'}</Text>
        </View>
      </View>
      <View style={styles.subTitleView}>
        <Text numberOfLines={1} style={styles.subtitleColor(fontSize)}>
          {route?.params?.customerName}
        </Text>
      </View>
      <View style={styles.bottomLine} />
    </View>
  );
};

export default AddEquipHeader;

const styles = StyleSheet.create({
  bottomLine: {
    marginTop: 1,
    height: 2,
    width: '100%',
    backgroundColor: Colors.blue7,
  },
  container: {
  },
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 5,
    marginTop: 1,
  },
  titleView: {
    width: '98%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backbutton: iconSize => ({
    marginTop: 2,
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 0.18,
  }),
  subtitleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.14,
    paddingHorizontal: 5,
  }),
  subTitleView: {
    marginLeft: 5,
    width: '75%',
    alignSelf: Status.AUTO,
    marginVertical: 2,
  },
});
