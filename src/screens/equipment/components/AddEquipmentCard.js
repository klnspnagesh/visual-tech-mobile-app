import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import CommonEquipObj from '../CommonEquipObj';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import {WINDOWWIDTH} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import Strings from '../../../utils/Strings';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import {updateWoWfEquipment} from '../../../services/EquipmentServices';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import { createWorkflowEquipFun } from '../workflows/workflowEquipUtils';

const AddEquipmentCard = ({
  item,
  handleEqipCard,
  pageName,
  woWfId,
  navigation,
  sono,
  globalProcessing,
  setGlobalProcessing,
}) => {
  const eqItem = CommonEquipObj(item);
  const {fontSize} = useFontSize();

  const {setworkflows} = useTabData();

  const handlewfEqpt = async item => {
    if (globalProcessing) return;
    setGlobalProcessing(true);

    const isConnected = await InternetConnectionCheck();
    if (isConnected) {
      const resOfUpdateWoWfEquip = await updateWoWfEquipment(
        sono,
        woWfId,
        item?.equipment_id,
      );
    }

    await createWorkflowEquipFun(setworkflows,undefined,  woWfId, item, sono, isConnected)
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE work_order_workflow 
           SET equipment_id = ? 
           WHERE work_order_workflow_id = ?`,
          [item?.equipment_id, woWfId],
          (tx, updateResults) => {
            resolve({
              success: true,
              message: `workflow updated`,
            });

               // saveFlagForTabRender(true);
            navigation.goBack();
            setGlobalProcessing(false);
          },
          (tx, error) => {
            reject({
              success: false,
              message: 'Failed to update workflow',
              error,
            });
            setGlobalProcessing(false);
          },
        );
      });
    });
  };

  return (
    <TouchableOpacity
      style={styles.equipCard}
      disabled={globalProcessing} 
      onPress={async () =>
        pageName === Strings.WOWORKFLOWS
          ? await handlewfEqpt(item)
          : await handleEqipCard(item)
      }>
      <Text style={styles.equipName(fontSize)}>
        {eqItem?.name?.equipment_type_name} {'  '}
        {eqItem?.manufacturer_code}
      </Text>
      <View style={styles.modalNum}>
        <View style={{width: (WINDOWWIDTH * 47) / 100}}>
          <Text> {eqItem?.model_number}</Text>
        </View>
        <View
          style={{
            width: (WINDOWWIDTH * 47) / 100,
            alignItems: 'flex-end',
          }}>
          <Text>{eqItem?.serial_number}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default AddEquipmentCard;

const styles = StyleSheet.create({
  equipCard: {
    width: '98%',
    height: 'auto',
    padding: 5,
    borderWidth: 1,
    alignSelf: alignProps.SELFCENTER,
    borderColor: Colors.TXTINPT,
    borderRadius: 5,
    marginTop: 8,
  },
  modalNum: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 5,
  },
  secondLine: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
    justifyContent: JustifyContentProps.FLEXSTART,
    paddingLeft: 4,
    backgroundColor: 'red',
    width: (WINDOWWIDTH * 50) / 100,
  },
  equipName: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    letterSpacing: 0.18,
    paddingHorizontal: 5,
  }),
  modalNoKey: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
  }),
  modalNoValue: fontSize => ({
    color: Colors.detailsSearch,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
    width: 30,
  }),
  serialKey: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
    backgroundColor: 'green',
    width: (WINDOWWIDTH * 50) / 100,
  }),
});
