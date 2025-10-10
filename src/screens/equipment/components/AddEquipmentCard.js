import {Alert, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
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
import {
  APIMETHODS,
  notesTagsTypes,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import Strings from '../../../utils/Strings';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import {equipmentDelete, updateWoWfEquipment} from '../../../services/EquipmentServices';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import {createWorkflowEquipFun} from '../workflows/workflowEquipUtils';
import Icon from 'react-native-vector-icons/Ionicons';
import {generateUuiduuidv4} from '../../../services/Uuid';
import {getTransactionIdFun} from '../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {HandleModeChange} from '../../../utils/OrientationChange';
import { checkNumberOrString } from '../../../services/WorkOrderService';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import { deleteEquipmentByIdLocal, getEquipmentBasedOnWoWfId } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';

const AddEquipmentCard = ({
  item,
  handleEqipCard,
  pageName,
  woWfId,
  navigation,
  sono,
  globalProcessing,
  setGlobalProcessing,
  backWardItem,
  backwardworkflowfun,
  type,
  addToCurrentEquipments,
  removeFromCurrentEquipments,
  creation_type,
  custNo,
}) => {
  const {saveFlagForTabRender} = useTabData();
  const eqItem = CommonEquipObj(item);
  const {fontSize} = useFontSize();
  let orientation = HandleModeChange();
  const {setworkflows, setWorkOrderList} = useTabData();

  const handlewfEqpt = async item => {
    if (globalProcessing) return;
    setGlobalProcessing(true);
    const equipment = await getEquipmentBasedOnWoWfId(woWfId,sono);
    if (equipment?.length > 0) {
      await equipmentDelete(
        equipment[0]?.equipment_id,
        sono,
        woWfId,
      );
      await deleteEquipmentByIdLocal(
        String(equipment[0]?.equipment_id),
        woWfId,
        [woWfId],
        sono,
        custNo,
      );
    }
    const uuidNo = await generateUuiduuidv4();
    const transId = await getTransactionIdFun(uuidNo);
    const userId = await getUserFromStorageAsync(Strings.TECH_ID);
    const isConnected = await InternetConnectionCheck();

    // if (isConnected) {
      const request_body = {
        device_local_db_id: 0,
        device_id: '',
        action: APIMETHODS.PUT,
        uuid: uuidNo,
        work_order_id: MathTruncHandler(sono),
        work_order_woworkflowid: MathTruncHandler(woWfId),
        equipmentid: MathTruncHandler(item?.equipment_id),
        reference_type: notesTagsTypes.work_order_work_flow,
      };

      const resOfUpdateWoWfEquip = await updateWoWfEquipment(request_body);
    // }
    if (backWardItem && 'step_complete' in backWardItem) {
      const updatedBackWardItem = {...backWardItem, step_complete: 1};
      await backwardworkflowfun(updatedBackWardItem, false);
    }

    await createWorkflowEquipFun(
      setworkflows,
      setWorkOrderList,
      woWfId,
      item,
      sono,
      isConnected,
    );
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `UPDATE work_order_workflow 
           SET equipment_id = ? 
           WHERE work_order_workflow_id = ?`,
          [item?.equipment_id, woWfId],
          (tx, updateResults) => {
            if (updateResults.rowsAffected > 0) {
              db.transaction(tx => {
                tx.executeSql(
                  `SELECT * FROM work_order_equipment WHERE equipment_id = ? AND work_order_id = ?`,
                  [item?.equipment_id, sono],
                  (tx, selectResults) => {
                    if (selectResults.rows.length <= 0) {
                      db.transaction(tx => {
                        tx.executeSql(
                          `INSERT INTO work_order_equipment (equipment_id, work_order_id, sponsor_id, created_date, modified_date, created_by, modified_by ,transaction_id)
                           VALUES (?, ?, ?, ?, ?, ?, ? , ?)`,
                          [
                            item?.equipment_id,
                            sono,
                            item?.sponsor_id,
                            item?.created_date || 'not available',
                            '',
                            userId,
                            0,
                            transId,
                          ],
                          (tx, insertResults) => {},
                        );
                      });
                    }
                  },
                );
              });
            }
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
    <View style={{flex: 1, width: '100%'}}>
      <TouchableOpacity
        style={styles.equipCard(orientation)}
        disabled={globalProcessing}
        onPress={async () => {
          if (creation_type !== 'Duplicate') {
            if (pageName === 'workorder') {
              if (type === 'custEpmnt') {
                addToCurrentEquipments(item);
              }
            } else if (pageName === Strings.WOWORKFLOWS) {
              await handlewfEqpt(item);
            }
          } else {
            await handleEqipCard(item);
          }
        }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
          }}>
          <Text style={styles.equipName(fontSize)}>
            {eqItem?.equipment_type} {'  '}
            {eqItem?.manufacturer_code}
          </Text>
          {type === 'woEpmnt' && (
            <TouchableOpacity
            onPress={async () => {
              if (pageName === 'workorder') {
                removeFromCurrentEquipments(item);  
              }
              else{
                try {
                  const equipment = await getEquipmentBasedOnWoWfId(woWfId, sono);
            
                  if (equipment?.length > 0) {
                    
                    await equipmentDelete(equipment[0]?.equipment_id, sono, woWfId);
                    await deleteEquipmentByIdLocal(
                      String(equipment[0]?.equipment_id),
                      woWfId,
                      [woWfId],
                      sono,
                      custNo,
                    );
                  }                
                  removeFromCurrentEquipments(item);  
                  saveFlagForTabRender(true);        
                  navigation.goBack();
                } catch (error) {
                  console.error('Error during equipment deletion or workflow update:', error);
                }
              }

            }}
          >
              <Icon
                name={'trash'}
                size={20}
                color={Colors.black} // optional, depends on your design
              />
            </TouchableOpacity>
          )}
        </View>


        <View
          style={styles.modalSerial}>
          <Text style={{ fontFamily: FontsFamily.SOFIAPROMEDIUM }}>
            Model: {eqItem?.model_number}
          </Text>
          <Text
            style={styles.serialText}>
            Serial No: {eqItem?.serial_number}
          </Text>
        </View>

   
      </TouchableOpacity>
    </View>
  );
};

export default AddEquipmentCard;

const styles = StyleSheet.create({
  equipCard: orientation => ({
    width: orientation === Varaitions.LANDSCAPE ? '100%' : '100%',
    height: 'auto',
    padding: 5,
    borderWidth: 1,
    alignSelf: alignProps.SELFCENTER,
    borderColor: Colors.TXTINPT,
    borderRadius: 5,
    marginTop: 8,
    marginHorizontal: -4,
  }),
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
  modalSerial:{
            width: '100%',
            justifyContent: "space-evenly",
            flexDirection: 'row',
            flexWrap: 'wrap',
          },
          serialText:{
              textAlign: 'right',
              alignSelf: 'stretch',
              fontFamily: FontsFamily.SOFIAPROMEDIUM,
            }
});
