import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useState } from 'react';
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

import SaveIcon from '../../../assets/Images/save.svg';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import useIsConnected from '../../../components/atoms/useIsConnected';
import CustomIcon from '../../../components/atoms/CustomIcon';
import CommonSyncIcon from '../../workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../../../components/organisms/DataSyncModal';
const AddEquipHeader = ({
  uiBackHandler,
  route,
  handleAddEquipmentSave,
  bulkSave,
  pageName,
  creation_type,
  navigation
}) => {
  const {fontSize, iconSize} = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
   const isConnected = useIsConnected();
   const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
   const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
  return (
    <View style={styles.container}>
      <View style={[styles.threeViews,{ flexDirection: 'row', alignItems: 'center' }]}>
        <View style={styles.leftView(pageName)}>
          <TouchableOpacity
            testID='addEqptHeader'
            onPress={!bulkSave ? uiBackHandler : undefined} // disable touch
            activeOpacity={bulkSave ? 1 : 0.7} // don't show press effect
            style={bulkSave ? {opacity: 0.5} : null}>
            <ArrowIcon width={28} height={28} />
            {/* <Icon
              name={Strings.ARROWBACK}
              size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
              color={Colors.shadow}
              style={styles.backbutton(iconSize)}
            /> */}
          </TouchableOpacity>
          <CommonSyncIcon
            isConnected={isConnected}
            onPress={handleSyncPress}
            containerStyle={styles.SyncImg}
          />   
        </View>
        
        <View style={styles.titleView(pageName)}>
          <Text style={styles.titleColor(fontSize)}>
            {creation_type === 'Duplicate'
              ? 'Create Equipment333'
              : 'Add Equipment'}
          </Text>
        </View>
        {(pageName === 'workorder' || pageName === 'workflows' || pageName === 'equipment') && creation_type !== 'Duplicate' ? (
          <View style={pageName === 'workflows' ? {width: 15} : styles.saveView}>
            {bulkSave === true ? (
              <View style={styles.preogressINdicator}>
                <ActivityIndicator size="small" color={Colors.blue7} />
              </View>
            ) : ((pageName === 'workorder' || pageName === 'equipment') &&
              <TouchableOpacity
                testID='saveEqptIcon'
                onPress={() => {
                  handleAddEquipmentSave();
                }}>
                {/* <Image source={SaveIcon} /> */}
                <SaveIcon width={iconSizeValue} height={iconSizeValue} />
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.saveView} />
        )}
      </View>
      <View style={styles.subTitleView}>
        <Text numberOfLines={1} style={styles.subtitleColor(fontSize)}>
          {route?.params?.customerName}
        </Text>
      </View>
      <View style={styles.bottomLine} />
       {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={() => setDataSyncModalVisible(false)}
        handleModal={DataSyncModalVisible}
        navigation={navigation}
      />}
    </View>
    
  );
  
};

export default AddEquipHeader;

const styles = StyleSheet.create({
  bottomLine: {
    marginTop: 1,
    height: 2,
    // width: '100%',
    backgroundColor: Colors.blue7,
  },
  container: {},
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 5,
    marginTop: 1,
  },
  leftView: pageName => ({
    width: (pageName === 'workorder' || pageName === 'equipment') ? '20%' : '5%',
    alignItems: 'flex-start',
    flexDirection:'row'
  }),

  titleView: pageName => ({
    width:
    (pageName === 'workorder' || pageName === 'equipment')
      ? '60%'
      : pageName === 'workflows'
      ? '90%'
      : '95%',
    justifyContent: 'center',
    alignItems: 'center',
  }),
  saveView: {
    width: '20%',
    alignItems: 'flex-end',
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
  preogressINdicator: {
    marginRight: 5,
    marginTop: 3,
  },
});
