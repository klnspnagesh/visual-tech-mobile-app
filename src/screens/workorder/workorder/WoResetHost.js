import { View, Text } from 'react-native'
import React, { useCallback, useEffect, useMemo } from 'react'
import useWorkflowDataStore from '../../workflow/WorkflowStore/stores/WorkflowDataStore';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { useFocusEffect } from '@react-navigation/native';
import { fetchDetails } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import { useWorkOrderListStore } from '../Store/WorkOrderListStore';
import Notes from '../../notes/Notes';
import { notesTagsTypes } from '../../../utils/constants';
import { getAssignIdsViaOnWoId } from '../../../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';

export default function WoResetHost() {
    const clearZustData = useWorkflowDataStore.getState().clearZustData;
      const { resetFlagForSocketRender, getFlagForSocketRender} = useWebSocket();

    useFocusEffect(
       useCallback(() => {
          clearZustData();

        }, [clearZustData])
      );

  useEffect(() => {
      const {fetchFlag, workOrderData} = getFlagForSocketRender();
    if (fetchFlag) {
      setSocketUpdate(fetchFlag, workOrderData);
    }
  }, [ setSocketUpdate, getFlagForSocketRender]);


  
  const setSocketUpdate = useCallback(
  async (fetchFlag, workOrderData) => {
    if (!fetchFlag) return;
      if (Array.isArray(workOrderData) && workOrderData.length > 0) {
        const [record1, record2, record3] = workOrderData;
        const table = Array.isArray(record1) ? record1[0]?.tableName : record1?.tableName;
        const operation = Array.isArray(record1) ? record1[0]?.operation : record1?.operation;
        const obj = Array.isArray(record1) ? record1[0]?.objects?.[0] : record1?.objects?.[0];

        try {
          if (table === 'work_order' && workOrderData.length >= 1) {
            const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;
            const assignmentId = record2?.objects?.[0]?.assignment_id;
            const workorder = await fetchDetails(
              '',
              MathTruncHandler(obj.work_order_id),
              obj.customer_id,
              [],
              obj.assignmentStatus,
              assignmentId,
              obj
            );
            if (workorder) {
              addAssignmentWithDetails(workorder);
            }
            resetFlagForSocketRender();
            return;
          } else if (table === 'work_order_workflow' && operation === 'INSERT') {
            const sono = obj?.work_order_id;
            const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
            getWoStatsBasedOnId(sono, { workflow: true });
            return;
          } else if (table === 'recent_view' && obj?.reference_type === notesTagsTypes.work_order) {
            const updateWorkOrderField = useWorkOrderListStore.getState().updateWorkOrderField;
            const assignmentIds = await getAssignIdsViaOnWoId(obj?.work_order_id);
            assignmentIds.forEach(id => { updateWorkOrderField(id, 'isRecentViewExist', true) });
            return;
          } else if (table === 'attachment' && (obj?.reference_type === notesTagsTypes.work_order)) {
            const sono = obj?.reference_id;
            const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
            getWoStatsBasedOnId(sono, { attachment: true });
            return;
          } else if (table === 'tag' && obj?.reference_type === notesTagsTypes.work_order) {
            const upsertTagById = useWorkOrderListStore.getState().upsertTagById;
            upsertTagById({ ...obj, id: obj.tag_id }, obj?.reference_id);
            return;
          } else if (table === 'work_order_equipment') {
            const upsertEquipmentById = useWorkOrderListStore.getState().upsertEquipmentById;
            const equipData = record2?.objects?.[0];
            upsertEquipmentById(equipData, obj?.work_order_id);
            return;
          } else if (table === 'note' && obj?.reference_type === notesTagsTypes.work_order) {
            const upsertNotesById = useWorkOrderListStore.getState().upsertNotesById;
            upsertNotesById([obj], obj?.reference_id);
            return;
          }
        } catch (error) {
          console.error('Error processing socket update:', error);
        } finally {
          resetFlagForSocketRender();
        }
      } else if (
        typeof workOrderData === 'object' && workOrderData !== null
      ) {
        const table = workOrderData?.tableName;
        const operation = workOrderData?.operation;
        const sono = workOrderData?.objects?.[0]?.work_order_id || workOrderData?.objects?.[0]?.reference_id;
        const obj = workOrderData?.objects?.[0];
        try {
          if(table === 'work_order_workflow' && operation === 'DELETE') {
            const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
            getWoStatsBasedOnId(sono, { workflow: true });
            return;
          } else if (table === 'recent_view' && obj?.reference_type === notesTagsTypes.work_order) {
            const assignmentIds = await getAssignIdsViaOnWoId(obj?.work_order_id);
            const updateWorkOrderField = useWorkOrderListStore.getState().updateWorkOrderField;
            assignmentIds.forEach(id => { updateWorkOrderField(id, 'isRecentViewExist', false) });
            return;
          } else if (table === 'tag' && obj?.reference_type === notesTagsTypes.work_order) {
            const deleteTagById = useWorkOrderListStore.getState().deleteTagById;
            deleteTagById(obj?.id, obj?.reference_id);
            return;
          } else if (table === 'attachment' && operation === 'DELETE' && obj?.reference_type === notesTagsTypes.work_order) {
            const getWoStatsBasedOnId = useWorkOrderListStore.getState().getWoStatsBasedOnId;
            getWoStatsBasedOnId(sono, { attachment: true });
            return;
          } else if (table === 'work_order_equipment' && operation === 'DELETE') {
            const equipData = workOrderData?.objects?.[0];
            const deleteEquipmentById = useWorkOrderListStore.getState().deleteEquipmentById;
            deleteEquipmentById(equipData?.equipment_id, equipData?.work_order_id);
            return;
          } else if (table === 'note' && operation === 'DELETE' && obj?.reference_type === notesTagsTypes.work_order) {
            const deleteNoteById = useWorkOrderListStore.getState().deleteNoteById;
            deleteNoteById(obj?.id, obj?.reference_id);
            return;
          } 
        } finally {
          resetFlagForSocketRender();
        }
      }
  },
  [ resetFlagForSocketRender]
);



   const rendereComp = useMemo(() => {
       return (<></>);
    },[])
    return rendereComp;
}

