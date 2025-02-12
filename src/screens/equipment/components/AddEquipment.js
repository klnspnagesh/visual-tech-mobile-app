import {FlatList, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import AddEquipHeader from './AddEquipHeader';
import {SafeAreaView} from 'react-native-safe-area-context';
import CustomButton from '../../../components/atoms/CustomButton';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {CREATEEQUIPMENT, Varaitions} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import CommonEquipObj from '../CommonEquipObj';
import Icon from 'react-native-vector-icons/Ionicons';
import {fetchEquipmentDetails} from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import Strings from '../../../utils/Strings';
import {HandleModeChange} from '../../../utils/OrientationChange';
import AddEquipmentCard from './AddEquipmentCard';

const AddEquipment = ({route, navigation}) => {
  const {sono} = route?.params;
  const {fontSize, iconSize} = useFontSize();
  const [equipList, setEquipList] = React.useState([]);
  let orientation = HandleModeChange();

  const uiBackHandler = () => {
    navigation.goBack();
  };

  const refreshnewEquipment = equipement => {
    navigation.goBack();
  };

  const fetchEquipments = React.useCallback(async () => {
    const equipmentList = await fetchEquipmentDetails(sono);
    setEquipList(equipmentList);
  }, [sono]);

  React.useEffect(() => {
    fetchEquipments();
  }, [fetchEquipments]);

  const handleCreateButton = () => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        equipment_id: 0,
        sono: route?.params?.sono,
        jobStatus: route?.params?.jobStatus,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        interfacenumber: route?.params?.interfacenumber,
        customerDesc: route?.params?.customerDesc,
        work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
        workorder_step_id: 0,
        type: 'Add',
        refreshnewEquipment: refreshnewEquipment,
        pageName: route?.params?.pageName,
      },
    });
  };

  const handleEqipCard = item => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: route?.params?.sono,
        jobStatus: route?.params?.jobStatus,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        interfacenumber: route?.params?.interfacenumber,
        customerDesc: route?.params?.customerDesc,
        work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
        workorder_step_id: 0,
        equipObj: item,
        type: 'Add',
        refreshnewEquipment: refreshnewEquipment,
        pageName: route?.params?.pageName,
      },
    });
  };

  const renderEquipItem = ({item}) => (
    <AddEquipmentCard
      item={item}
      fontSize={fontSize}
      handleEqipCard={handleEqipCard}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <AddEquipHeader uiBackHandler={uiBackHandler} route={route} />
      <View style={{height: 37, marginTop: 10}}>
        <TouchableOpacity
          onPress={handleCreateButton}
          style={{flexDirection: 'row'}}>
          <View style={styles.createView(orientation)}>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Icon
                name={'add'}
                size={increaseIconSize(IconSizes.SMALL, iconSize)}
              />
              <Text style={styles.wobtn(fontSize)}>Create New Equipment</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
      <View>
        {/* <Text style={styles.descTextView(fontSize)}>
            Select a piece of equipment from below to use on this work order.
          </Text> */}
        <Text style={styles.descTextView(fontSize)}>
          Select a piece of equipment from below to use on this work order.
        </Text>
      </View>
      <FlatList
        data={equipList}
        keyExtractor={item => {
          Number(item.equipment_id);
        }}
        renderItem={renderEquipItem}
      />
    </SafeAreaView>
  );
};

export default AddEquipment;

const styles = StyleSheet.create({
  iconStyles: iconSize => ({
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: 'contain',
  }),
  createEquipStyle: {
    flexDirection: 'row',
    borderWidth: 1,
    width: 190,
    height: 30,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    borderRadius: 10,
    marginLeft: 5,
    marginTop: 5,
  },
  container: {height: '100%', width: '100%'},
  bodyTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.14,
    textAlign: 'center',
  }),
  createView: orientation => ({
    // marginTop: orientation === Varaitions.LANDSCAPE ? '4%' : 10,
    marginLeft: 10,
    height: 'auto',
    width: orientation === Varaitions.LANDSCAPE ? 'auto' : 'auto',
    borderWidth: 1,
    borderColor: Colors.black,
    paddingHorizontal: 10,
    borderRadius: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: 'orange',
  }),

  wobtn: fontSize => ({
    marginLeft: 4,
    marginTop: 1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
  }),

  descTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
    paddingHorizontal: 10,
    // paddingTop: 5,
    // marginTop: 5,
    textAlign: 'center',
  }),
});
