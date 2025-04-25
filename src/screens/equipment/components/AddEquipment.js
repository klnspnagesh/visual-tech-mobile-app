import {FlatList, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import AddEquipHeader from './AddEquipHeader';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {CREATEEQUIPMENT, Varaitions} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {fetchEquipmentDetails} from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {HandleModeChange} from '../../../utils/OrientationChange';
import AddEquipmentCard from './AddEquipmentCard';
import db from '../../../sqlDatabase/SqliteMainDb';

const AddEquipment = ({route, navigation}) => {
  const {sono} = route?.params;
  const {fontSize, iconSize} = useFontSize();
  const [equipList, setEquipList] = React.useState([]);
  const [globalProcessing, setGlobalProcessing] = React.useState(false); // Shared processing state
  let orientation = HandleModeChange();

  const uiBackHandler = () => {
    navigation.goBack();
  };

  const refreshnewEquipment = equipement => {
    navigation.goBack();
  };

  // const fetchEquipments = React.useCallback(async () => {
  //   const equipmentList = await fetchEquipmentDetails(sono);
  //   setEquipList(equipmentList);
  // }, [sono]);

  const getCustomerEquipmentList = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM equipment WHERE customer_id=?',
        [route?.params?.custNo],
        (_, results) => {
          if (results.rows.length > 0) {
            let eqptAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              eqptAllData.push(results.rows.item(i));
            }
            setEquipList(eqptAllData);
          } else {
          }
        },
        (_, error) => {},
      );
    });
  }, [route?.params?.custNo]);

  React.useEffect(() => {
    getCustomerEquipmentList();
  }, [getCustomerEquipmentList]);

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
        screen:'Duplicate_Equipment',
        pageName: route?.params?.pageName,
      },
    });
  };

  const renderEquipItem = ({item}) => (
    <AddEquipmentCard
      item={item}
      fontSize={fontSize}
      handleEqipCard={handleEqipCard}
      pageName={route?.params?.pageName}
      woWfId={route?.params?.work_order_workflow_id}
      navigation={navigation}
      sono={route?.params?.sono}
      globalProcessing={globalProcessing}
      setGlobalProcessing={setGlobalProcessing} 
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
    marginLeft: 10,
    height: 'auto',
    width: orientation === Varaitions.LANDSCAPE ? 'auto' : 'auto',
    borderWidth: 1,
    borderColor: Colors.black,
    paddingHorizontal: 10,
    borderRadius: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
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
    textAlign: 'center',
  }),
});
