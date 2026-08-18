import {Pressable, StyleSheet, Text, View} from 'react-native';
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
  ADD_WORKFLOW_PAGE,
  APIMETHODS,
  CREATE_WARRANTY,
  notesTagsTypes,
  Varaitions,
  WINDOWWIDTH,
} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import Strings from '../../../utils/Strings';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import {equipmentDelete, updateWoWfEquipment} from '../../../services/EquipmentServices';
import {createWorkflowEquipFun, deleteWorkflowEquipFun} from '../workflows/workflowEquipUtils';
import Icon from 'react-native-vector-icons/Ionicons';
import {generateUuiduuidv4} from '../../../services/Uuid';
import {getTransactionIdFun} from '../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import {HandleModeChange} from '../../../utils/OrientationChange';
import { MathTruncHandler, MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { deleteEquipmentByIdLocal, getEquipmentBasedOnWoWfId } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { equipment_test_ids } from '../../../utils/AutomationTestId';

const AddEquipmentCard = ({
  item,
  handleEqipCard,
  pageName,
  woWfId,
  navigation,
  sono,
  globalProcessing,
  setGlobalProcessing,
  type,
  addToCurrentEquipments,
  removeFromCurrentEquipments,
  creation_type,
  custNo,
  getCustomerEquipmentList,
  getWoWfEquipmentList,
  route,
  setBulkSave,
  bulkSave,
  assignmentId,
  handleEquipSelectionInAddWorkflow
}) => {
  const eqItem = CommonEquipObj(item);
  const {fontSize} = useFontSize();
  let orientation = HandleModeChange();

   
  const handlewfEqpt = async (item, type) => {
    if (globalProcessing) return;
  
    setGlobalProcessing(true);
    setBulkSave(true);
    try {
      const equipment = await getEquipmentBasedOnWoWfId(woWfId, sono);

     // If deleting only
      if (type === 'delete') {
        await equipmentDelete(
          item?.equipment_id,
          sono,
          woWfId,
        );
        await deleteWorkflowEquipFun(
              item?.equipment_id,
              woWfId,
              sono
            );
        await deleteEquipmentByIdLocal(String(item?.equipment_id), woWfId, [woWfId], sono, route?.params?.custNo || route?.params?.custItem,);
        await getWoWfEquipmentList();
        await getCustomerEquipmentList(route);
         removeFromCurrentEquipments(item); 
        return;
      }
  
  
      // Delete existing equipment if any
      if (equipment?.length > 0) {
        const woWfIds = [woWfId]
        db.transaction(tx => {
          for (let i = 0; i < woWfIds?.length; i++) {
            tx.executeSql(
              `UPDATE work_order_workflow
                   SET equipment_id = ?
                   WHERE work_order_workflow_id = ?`,
              ['', MathTruncStringHandler(woWfIds[i])],
              () => {
                resolve({
                  success: true,
                  message: 'workflow updated',
                });
              },
              (tx, error) => {
                console.error('workflow Update failed:', error);
                reject({
                  success: false,
                  message: 'workflow update failed',
                  error,
                });
              },
            );
          }
        });        
      }
      // Create new equipment link
      const uuidNo = await generateUuiduuidv4();
      const transId = await getTransactionIdFun(uuidNo);
      const userId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  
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
  

      // Update workflow and insert into work_order_equipment if needed
      await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `UPDATE work_order_workflow
             SET equipment_id = ?
             WHERE work_order_workflow_id = ?`,
            [MathTruncStringHandler(item?.equipment_id), MathTruncStringHandler(woWfId)],
            (tx, updateResults) => {
              if (updateResults.rowsAffected > 0) {
                tx.executeSql(
                  `SELECT * FROM work_order_equipment
                   WHERE equipment_id = ? AND work_order_id = ?`,
                  [MathTruncStringHandler(item?.equipment_id), MathTruncStringHandler(sono)],
                  (tx, selectResults) => {
                    if (selectResults.rows.length <= 0) {
                      tx.executeSql(
                        `INSERT INTO work_order_equipment
                         (equipment_id, work_order_id, sponsor_id, created_date, modified_date, created_by, modified_by, transaction_id)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                          item?.equipment_id,
                          MathTruncStringHandler(sono),
                          item?.sponsor_id,
                          item?.created_date || 'not available',
                          '',
                          userId,
                          0,
                          transId,
                        ],
                      );
                    }
                  },
                );
              }
              resolve();
            },
            (tx, error) => reject(error),
          );
        });
      });

      await createWorkflowEquipFun(
        MathTruncStringHandler(woWfId),
        item,
        sono,
        assignmentId,
        route?.params?.workorder_step_id ?? null
      );
      
      updateWoWfEquipment(request_body);
  
      navigation.goBack();
      return { success: true, message: 'Workflow updated' };
  
    } catch (error) {
      console.error('Error in handlewfEqpt:', error);
      return { success: false, message: 'Error updating workflow', error };
    } finally {
      // Always reset loading states
      setGlobalProcessing(false);
      setBulkSave(false);
    }
  };
 
  const handleDeleteFun = async () => {
    if (pageName !== 'workflows') {
      removeFromCurrentEquipments(item);
    } else {
      await handlewfEqpt(item, 'delete');
    }
  }

  const handleSelectedEquipmentInAddWorkflowScreen = () => {
    route?.params?.handleEquipSelectionInAddWorkflow(item);
    navigation.goBack();
  }

  return (
    <View style={{flex: 1, width: '100%'}} pointerEvents={bulkSave ? 'none' : 'auto'}>
      <Pressable
        testID={equipment_test_ids.equipment_add_card_item}
        accessible={true}
        accessibilityLabel={equipment_test_ids.equipment_add_card_item}
        style={styles.equipCard(orientation)}
        disabled={globalProcessing}
        onPress={async () => {
            if (pageName === 'workorder' || pageName === 'equipment') {
              if (type === 'custEpmnt') {
                addToCurrentEquipments(item);
              }
            } else if (pageName === Strings.WOWORKFLOWS) {
              await handlewfEqpt(item,'add');
              removeFromCurrentEquipments(item); 
            } else if ([ADD_WORKFLOW_PAGE, CREATE_WARRANTY].includes(pageName)) {
              handleSelectedEquipmentInAddWorkflowScreen();
            }
        }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
          }}>
          <Text style={styles.equipName(fontSize)}>
            {eqItem?.name?.equipment_code || eqItem?.equipment_type} {'  '}
            {eqItem?.manufacturer_code}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* Dupliate*/}
            <Pressable
              testID={equipment_test_ids.equipment_add_card_duplicate}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_add_card_duplicate}
              onPress={() => {
                handleEqipCard(item);
              }}
                hitSlop={{ top: 0, bottom: 10, left: 10, right: 10 }}
              style={{ marginRight: type === 'woEpmnt' ? 15 : 0 }}
            >
              <Icon
                name={'copy-outline'}
                size={23}
                color={'black'}
              />
            </Pressable>
            
            {/* Delete*/}
            {type === 'woEpmnt' && (
              <Pressable
                testID={equipment_test_ids.equipment_add_card_delete}
                accessible={true}
                accessibilityLabel={equipment_test_ids.equipment_add_card_delete}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={handleDeleteFun}
              >
                <Icon
                  name="trash"
                  size={23}
                  color={Colors.black}
                />
              </Pressable>
            )}
          </View>
        </View>


        <View
          style={styles.modalSerial}>
          <Text style={{ fontFamily: FontsFamily.SOFIAPROMEDIUM }}>
            Model: {eqItem?.model_number}
          </Text>
          <View style={{ width: 15 }} /> 
          <Text
            style={styles.serialText}>
            Serial No: {eqItem?.serial_number}
          </Text>
        </View>

   
      </Pressable>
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
            flexDirection: 'row',
            alignItems: 'center',
            flexWrap: 'nowrap', // prevent wrapping to next line
            marginLeft:7
          },
          serialText:{
              textAlign: 'right',
              alignSelf: 'stretch',
              fontFamily: FontsFamily.SOFIAPROMEDIUM,
            }
});
