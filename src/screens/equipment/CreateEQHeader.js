import React, {useEffect} from 'react';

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
import {
  Status,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import WorkflowSaveLoader from '../workflow/WorkFlowModals/WorkflowSaveLoader';
import {backgroundUpload} from 'react-native-compressor';
import {SafeAreaView} from 'react-native-safe-area-context';
import {HandleModeChange} from '../../utils/OrientationChange';
import db from '../../sqlDatabase/SqliteMainDb';
import Strings from '../../utils/Strings';
import {getCustomerDataFromDb} from '../../utils/CustomerNameById';

const CreateEQHeader = ({
  route,
  title,
  handleBackFun,
  handleSaveFun,
  spinnerSave,
  handleScanDataFun,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [custNameFromdb, setcustNameFromdb] = React.useState('');
  let orientation = HandleModeChange();

  const getcustName = async () => {
    try {
      const customerNameFromDb = await getCustomerDataFromDb(
        route?.equipObj?.customer_id,
      );

      setcustNameFromdb(customerNameFromDb?.name || 'Unknown Customer'); // Use the name field
    } catch (error) {
      console.error('Error fetching customer name:', error);
    }
  };

  React.useEffect(() => {
    getcustName();
  }, []);
  return (
    <SafeAreaView style={{width: '100%'}}>
      <View style={styles.headerDetails(orientation)}>
        <View style={styles.threeViews(orientation)}>
          <View style={styles.leftSideView}>
            <TouchableOpacity onPress={handleBackFun}>
              <Icon
                name={Strings.ARROWBACK}
                size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                color={Colors.shadow}
                style={styles.backbutton(iconSize)}
                // style={NotesStyles.IconLeftMarginnotes}
              />
              {/* <Image
                source={require('../../assets/Images/BackArrow.png')}
                style={styles.backbutton(iconSize)}
              /> */}
            </TouchableOpacity>
          </View>
          <View style={styles.titleView}>
            <Text style={styles.titleColor(fontSize)}>
              {title ? title : route?.equipObj?.equipment_type}
            </Text>
          </View>
          <View style={styles.rightSideView(orientation)}>
            {/* <View style={styles.rightSideButton}>
              <TouchableOpacity
                onPress={handleScanDataFun}
                // onPress={() => {
                //   ToastAndroid.show(
                //     'This feature will be available in a future update.',
                //     ToastAndroid.SHORT,
                //   );
                // }}
                style={styles.rightSideViewStyle}>
                <Image
                  source={require('../../assets/Images/Cameraimg.png')}
                  style={styles.backbutton(iconSize)}
                />
              </TouchableOpacity>
            </View> */}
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
            {route?.customerName ? route?.customerName : custNameFromdb}
          </Text>
        </View>
        <View style={styles.bottomLine(orientation)} />
      </View>
    </SafeAreaView>
  );
};
export default CreateEQHeader;

const styles = StyleSheet.create({
  rightSideButton: {
    width: '2%',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leftSideView: {
    width: '10%',
    paddingLeft: 5,
  },
  rightSideViewStyle: {marginRight: 0},
  bottomLine: orientation => ({
    borderBottomWidth: 2,
    width: orientation === Varaitions.LANDSCAPE ? WINDOWHEIGHT : WINDOWWIDTH,
    marginTop: 2,
    borderBottomColor: Colors.blue7,
  }),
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
    width: '75%',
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
    paddingHorizontal: 5,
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
  headerDetails: orientation => ({
    width: '100%',
  }),
  threeViews: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginTop: 1,
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
    // paddingHorizontal: 10,
  }),
  filterMain: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: 20,
    height: 20,
  },
  filterMainTop: {flexDirection: FlexProps.DIRECTIONROW},
  rightSideView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    width: '10%',
    width: orientation === Varaitions.LANDSCAPE ? '10%' : '15%',
    alignSelf: 'center',
    justifyContent: 'space-around',
    // marginRight: 99,
  }),
});
