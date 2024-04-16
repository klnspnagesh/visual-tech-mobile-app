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
        sono: route?.params?.sono,
        jobStatus: route?.params?.jobStatus,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
        workorder_step_id: 0,
        type: 'Add',
        refreshnewEquipment: refreshnewEquipment,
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
        work_order_workflow_id: 0,
        workorder_step_id: 0,
        equipObj: item,
        type: 'Add',
        refreshnewEquipment: refreshnewEquipment,
      },
    });
  };

  const renderEquipItem = ({item}) => {
    const eqItem = CommonEquipObj(item);
    return (
      <TouchableOpacity
        style={styles.equipCard}
        onPress={() => handleEqipCard(item)}>
        <Text style={styles.equipName(fontSize)}>{eqItem.name}</Text>
        <View style={styles.secondLine}>
          <Text style={styles.modalNoKey(fontSize)}>
            Model:
            <Text style={styles.modalNoValue(fontSize)}>
              {eqItem.model_number}
            </Text>
          </Text>
          <Text style={styles.serialKey(fontSize)}>
            Serial No:
            <Text style={styles.modalNoValue(fontSize)}>
              {eqItem.serial_number}
            </Text>
          </Text>
        </View>
      </TouchableOpacity>
    );
  };
  return (
    <SafeAreaView style={styles.container}>
      <AddEquipHeader uiBackHandler={uiBackHandler} route={route} />
      {/* <CustomButton
        text={'Create New Equipment'}
        IconUrl={require('../../../assets/Images/AddMain.png')}
        iconStyle={styles.iconStyles(iconSize)}
        btnStyle={styles.createEquipStyle}
        textStyle={styles.createTextStyle(fontSize)}
        onClick={handleCreateButton}
      /> */}

      <TouchableOpacity
        onPress={handleCreateButton}
        style={{flexDirection: 'row'}}>
        <View style={styles.createView(orientation)}>
          <View style={{flexDirection: 'row'}}>
            <Icon name={'add'} size={20} />
            <Text style={styles.wobtn(fontSize)}>Create New Equipment</Text>
          </View>
        </View>
      </TouchableOpacity>
      <View style={styles.descView}>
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
  container: {flex: 1},
  createTextStyle: fontSize => ({
    fontSize: 14,
    letterSpacing: 0.1,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black,
  }),
  bodyTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.14,
    textAlign: 'center',
  }),
  createView: orientation => ({
    marginTop: 10,
    marginLeft: 10,
    height: 'auto',
    width: orientation === Varaitions.LANDSCAPE ? '25%' : '50%',
    borderWidth: 1,
    borderColor: Colors.black,
    borderRadius: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  }),
  equipCard: {
    width: '98%',
    height: 60,
    borderWidth: 1,
    alignSelf: alignProps.SELFCENTER,
    borderColor: Colors.TXTINPT,
    // marginTop: 10,
    borderRadius: 5,
    marginTop: 8,
  },
  equipName: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
    paddingHorizontal: 5,
  }),
  wobtn: fontSize => ({
    marginLeft: 4,
    marginTop: 1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
  }),
  secondLine: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
    justifyContent: JustifyContentProps.FLEXSTART,
    paddingLeft: 40,
  },
  modalNoKey: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
  }),
  serialKey: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
    marginLeft: 20,
  }),
  modalNoValue: fontSize => ({
    color: Colors.detailsSearch,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
  }),
  descTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
    paddingHorizontal: 10,
    marginTop: 5,
    textAlign: 'center',
  }),
});
