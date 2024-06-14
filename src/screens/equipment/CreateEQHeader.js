import React from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  // SafeAreaView,
  StatusBar,
  ToastAndroid,
} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  alignProps,
  FlexProps,
  FontWeight,
  JustifyContentProps,
  AttachmentDimensions,
  increaseIconSize,
  IconSizes,
  increaseFontSize,
} from '../../utils/Values';
import {Image} from 'react-native';
import {Status, WINDOWWIDTH} from '../../utils/constants';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import WorkflowSaveLoader from '../workflow/WorkFlowModals/WorkflowSaveLoader';
import {backgroundUpload} from 'react-native-compressor';
import {SafeAreaView} from 'react-native-safe-area-context';

const CreateEQHeader = ({
  route,
  title,
  handleBackFun,
  handleSaveFun,
  spinnerSave,
}) => {
  const {fontSize, iconSize} = useFontSize();
  return (
    <SafeAreaView>
      <View style={styles.headerDetails}>
        <View style={styles.threeViews}>
          <View style={styles.leftSideView}>
            <TouchableOpacity onPress={handleBackFun}>
              <Image
                source={require('../../assets/Images/BackArrow.png')}
                style={styles.backbutton(iconSize)}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.titleView}>
            <Text style={styles.titleColor(fontSize)}>{title}</Text>
          </View>
          <View style={styles.rightSideView}>
            <View style={styles.rightSideButton}>
              <TouchableOpacity
                onPress={() => {
                  ToastAndroid.show(
                    'This feature will be available in a future update.',
                    ToastAndroid.SHORT,
                  );
                }}
                style={styles.rightSideViewStyle}>
                <Image
                  source={require('../../assets/Images/Cameraimg.png')}
                  style={styles.backbutton(iconSize)}
                />
              </TouchableOpacity>
            </View>
            <View style={styles.rightSideButton}>
              {!spinnerSave ? (
                <TouchableOpacity onPress={handleSaveFun}>
                  <Image
                    source={require('../../assets/Images/saveLarge.png')}
                    style={styles.backbuttonsave(iconSize)}
                  />
                </TouchableOpacity>
              ) : (
                <WorkflowSaveLoader />
              )}
            </View>
          </View>
        </View>
        <View style={styles.eqinfoDetails}>
          <Text style={styles.eqinfoDetailsText(fontSize)}>
            {route?.customerName}
          </Text>
        </View>
        <View style={[styles.bottomLine, {borderBottomColor: Colors.blue7}]} />
      </View>
    </SafeAreaView>
  );
};
export default CreateEQHeader;

const styles = StyleSheet.create({
  rightSideButton: {
    width: (WINDOWWIDTH * 5) / 100,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leftSideView: {
    width: (WINDOWWIDTH * 6) / 100,
  },
  rightSideViewStyle: {marginRight: 0},
  bottomLine: {
    borderBottomWidth: 2,
    width: WINDOWWIDTH,
    marginTop: 2,
  },
  jobStatusStyle: {
    alignSelf: alignProps.FLEXEND,
    marginRight: 1,
    marginTop: 8,
  },
  eqinfoDetails: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.FLEXEND,
    marginTop: 5,
    marginLeft: 5,
  },
  titleView: {
    // marginLeft: 15,
    width: (WINDOWWIDTH * 75) / 100,
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
  },
  cameraIcon: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  eqinfoDetailsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.INBLACK,
  }),
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontWeight: FontWeight.BOLD,
    marginLeft: 30,
  }),
  direction: {flexDirection: FlexProps.DIRECTIONROW},
  backbutton: iconSize => ({
    marginTop: 2,
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  backbuttonsave: iconSize => ({
    marginTop: 2,
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    // marginRight: 20,
  }),
  headerDetails: {width: WINDOWWIDTH},
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginTop: 1,
    width: WINDOWWIDTH,
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  filterMain: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: 20,
    height: 20,
  },
  filterMainTop: {flexDirection: FlexProps.DIRECTIONROW},
  rightSideView: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: (WINDOWWIDTH * 14) / 100,
    alignSelf: 'center',
    justifyContent: 'space-between',
  },
});
