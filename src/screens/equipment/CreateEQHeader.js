import React from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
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
          <TouchableOpacity onPress={handleBackFun}>
            <Image
              source={require('../../assets/Images/BackArrow.png')}
              style={styles.backbutton(iconSize)}
            />
          </TouchableOpacity>
          <View style={styles.titleView}>
            <Text style={styles.titleColor(fontSize)}>{title}</Text>
          </View>
          <View style={styles.rightSideView}>
            <TouchableOpacity onPress={handleBackFun} style={{marginRight: 10}}>
              <Image
                source={require('../../assets/Images/Cameraimg.png')}
                style={styles.backbutton(iconSize)}
              />
            </TouchableOpacity>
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
  custName: {
    fontSize: FontsValues.MEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    marginLeft: 5,
    width: 80,
  },
  wotxtStyle: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    marginTop: 5,
  },
  eqinfoDetails: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.FLEXEND,
    marginTop: 5,
    marginLeft: 5,
  },
  titleView: {
    marginLeft: 15,
    width: '75%',
    alignItems: 'center',
    alignSelf: Status.AUTO,
    justifyContent: 'center',
  },
  cameraIcon: {
    marginLeft: 20,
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
    marginRight: 20,
  }),
  headerDetails: {marginTop: 40},
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginTop: 1,
    width: '95%',
    alignSelf: 'center',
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
  },
});
