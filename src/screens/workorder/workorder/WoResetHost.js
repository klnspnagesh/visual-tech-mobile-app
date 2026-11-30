import React, { useCallback, useEffect, useMemo } from 'react'
import useWorkflowDataStore from '../../workflow/WorkflowStore/stores/WorkflowDataStore';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { useFocusEffect } from '@react-navigation/native';
import { fetchDetails } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { MathTruncHandler, MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { useWorkOrderListStore } from '../Store/WorkOrderListStore';
import { notesTagsTypes, TERMINAL_ASSIGNMENT_STATUSES, ViewType } from '../../../utils/constants';
import { getAssignIdsViaOnWoId } from '../../../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import { useLoginDetailsStore } from '../../../store/globalStore';
import Strings from '../../../utils/Strings';
import { getFormattedDate } from './workOrderUtils/WorkOrderUtils';
import { refreshWorkOrderContactsIfMissing } from '../../../services/CustomerService';

/**
 * Re-reads each of this device's assignments on a work order from SQLite, so
 * the store's technician list (every assignment row on the work order) picks
 * up co-technicians added from another device.
 */
const refreshHeldAssignments = async woId => {
  if (woId == null || Number(woId) === 0) return;
  const store = useWorkOrderListStore.getState();
  const held = (store.allWoAssignAndWoIdsMaster || []).filter(
    (item) => Number(item?.woId) === Number(woId)
  );
  for (const item of held) {
    const key = MathTruncStringHandler(item.assignmentId);
    const workorder = await fetchDetails(
      MathTruncHandler(woId),
      store.assignments?.[key]?.customerId,
      store.workOrdersById?.[key]?.interfacenumber,
      // Keep the assignment's own status - the co-technician's row is not it.
      store.workOrdersById?.[key]?.assignStatus || '',
      item.assignmentId
    );
    if (workorder) {
      store.addAssignmentWithDetails(workorder);
    }
  }
};

export default function WoResetHost() {
    const clearZustData = useWorkflowDataStore.getState().clearZustData;
      const { resetFlagForSocketRender, getFlagForSocketRender} = useWebSocket();
      const allWoAssignAndWoIds = useWorkOrderListStore(
            (state) => state.allWoAssignAndWoIds
          );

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
    if (!fetchFlag || !workOrderData) return;

    const store = useWorkOrderListStore.getState();

    // 👉 Normalize input (array OR object → single structure)
    const isArray = Array.isArray(workOrderData);

    const record1 = isArray ? workOrderData?.[0] : workOrderData;
    const record2 = isArray ? workOrderData?.[1] : null;

    const first = Array.isArray(record1) ? record1?.[0] : record1;

    const table = first?.tableName;
    const operation = first?.operation;
    const obj = first?.objects?.[0];

    const sono =
      obj?.work_order_id ||
      obj?.reference_id ||
      record1?.objects?.[0]?.work_order_id;

    try {
      switch (table) {
        // ✅ WORK ORDER
        case 'work_order': {
          if (!isArray) break;
          store.bumpContactsSyncVersion();
          const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
          const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

          if (!record2) {
            const existingAssignments = (store.allWoAssignAndWoIdsMaster || []).filter(
              (item) => Number(item?.woId) === Number(sono)
            );
            for (const item of existingAssignments) {
              const workorder = await fetchDetails(
                MathTruncHandler(obj?.work_order_id),
                obj?.customer_id,
                obj?.interface_number,
                // Keep the assignment's own status - the WO payload has none.
                store.workOrdersById?.[item.assignmentId]?.assignStatus || '',
                item.assignmentId,
                obj?.reference_type
              );
              if (workorder) {
                store.addAssignmentWithDetails(workorder);
              }
            }
            await refreshWorkOrderContactsIfMissing(obj?.work_order_id, obj?.customer_id, obj?.contact_id);
            break;
          }

          const assignmentId = record2?.objects?.[0]?.assignment_id;
          const sponsorId = record2?.objects?.[0]?.sponsor_id;
          const technicianId = record2?.objects?.[0]?.technician_code;
          const assignment_status = record2?.objects?.[0]?.status;
          const scheduledDate = record2?.objects?.[0]?.scheduled;

          // Another technician's assignment on a work order this device holds:
          // not a new entry for this list, but a change to its technicians.
          if (technicianId && Tech_Id !== technicianId) {
            if (loggedInSponsor === sponsorId) {
              await refreshHeldAssignments(sono);
            }
            break;
          }

          if (scheduledDate && scheduledDate !== getFormattedDate()) break;

          const isTerminalAssignmentStatus = TERMINAL_ASSIGNMENT_STATUSES.includes(
            String(assignment_status).toUpperCase()
          );

          if (assignment_status && isTerminalAssignmentStatus && store.assignmentFilterMode !== 'all') {
            if (assignmentId != null) {
              store.removeAssignmentById(assignmentId);
            }
            break;
          }

          const workorder = await fetchDetails(
            MathTruncHandler(obj?.work_order_id),
            obj?.customer_id,
            obj?.interface_number,
            obj?.assignmentStatus || assignment_status || '',
            assignmentId,
            obj?.reference_type
          );
          const workOrderExist = allWoAssignAndWoIds?.some((wo) => wo?.woId == sono)
          if (workOrderExist) {
            store.upsertContactById(workorder?.contact, sono)
          }
          if(Tech_Id !== technicianId || loggedInSponsor !== sponsorId) break;
          if (workorder) {
            store.addAssignmentWithDetails(workorder);
          }
          await refreshWorkOrderContactsIfMissing(obj?.work_order_id, obj?.customer_id, obj?.contact_id);
          break;
        }
        case 'assignment': {
          const assignmentId = obj?.assignment_id;
          const assignWorkOrderId = obj?.work_order_id;
          const referenceType = obj?.reference_type;
          const status = obj?.status;

          const isDone = String(status).toUpperCase() === 'DONE';

          // Keep the list store's assignment status in step with the assignment table.
          if (status && assignmentId != null && store.workOrdersById?.[MathTruncStringHandler(assignmentId)]) {
            store.updateWorkOrderField(assignmentId, 'assignStatus', status);
          }

          if (assignWorkOrderId === 0 && referenceType == notesTagsTypes.unapplied_time && isDone) {
            if (assignmentId != null) {
              store.removeAssignmentById(assignmentId);
            }
          }

          // Co-technicians added from another device (one push can carry
          // several, e.g. two technicians added at once): refresh each work
          // order's technician list once.
          if (operation !== 'DELETE') {
            const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
            const coTechWoIds = new Set(
              (first?.objects || [])
                .filter((row) => row?.technician_code && row.technician_code !== Tech_Id)
                .map((row) => Number(row?.work_order_id))
                .filter(Boolean)
            );
            for (const woId of coTechWoIds) {
              await refreshHeldAssignments(woId);
            }
          }
          break;
        }
        case 'contact': {
          const contactRecords = isArray ? workOrderData.flat() : [workOrderData];
          store.mergeContacts(
            contactRecords
              .filter((record) => record?.tableName === 'contact')
              .flatMap((record) => record?.objects || [])
          );
          break;
        }

        // ✅ WORKFLOW
        case 'work_order_workflow': {
          if (operation === 'INSERT' || operation === 'DELETE') {
            store.getWoStatsBasedOnId(sono, {
              workflow: true,
              ...(operation === 'DELETE' && { attachment: true }),
            });
          }
          break;
        }

        // ✅ RECENT VIEW
        case 'recent_view': {
          if (obj?.reference_type !== notesTagsTypes.work_order) break;

          if (Number(obj?.view_type) !== ViewType.MEMORY_BOARD) break;

          const assignmentIds = await getAssignIdsViaOnWoId(
            obj?.work_order_id
          );

          assignmentIds.forEach(id => {
            store.updateWorkOrderField(
              id,
              'isRecentViewExist',
              operation !== 'DELETE'
            );
          });

          break;
        }

        // ✅ ATTACHMENT
        case 'attachment': {
          if (obj?.reference_type !== notesTagsTypes.work_order) break;

          if (operation === 'DELETE' || operation === 'INSERT') {
            store.getWoStatsBasedOnId(sono, { attachment: true });
          }
          break;
        }

        // ✅ TAG
        case 'tag': {
          if (obj?.reference_type !== notesTagsTypes.work_order) break;

          if (operation === 'DELETE') {
            store.deleteTagById(obj?.id ?? obj?.tag_id, obj?.reference_id);
          } else {
            store.upsertTagById(
              { ...obj, id: obj?.tag_id },
              obj?.reference_id
            );
          }
          break;
        }

        // ✅ EQUIPMENT
        case 'work_order_equipment': {
          const equipData = isArray
            ? record2?.objects?.[0]
            : obj;

          if (operation === 'DELETE') {
            store.deleteEquipmentById(
              equipData?.equipment_id,
              equipData?.work_order_id
            );
          } else {
            store.upsertEquipmentById(
              equipData,
              obj?.work_order_id
            );
          }
          break;
        }

        // ✅ NOTE
        case 'note': {
          if (obj?.reference_type !== notesTagsTypes.work_order) break;

          if (operation === 'DELETE') {
            store.deleteNoteById(obj?.note_id, obj?.reference_id);
          } else {
            store.upsertNotesById([obj], obj?.reference_id);
          }
          break;
        }

        default:
          break;
      }
    } catch (error) {
      console.error('Error processing socket update:', error);
    } finally {
      resetFlagForSocketRender();
    }
  },
  [resetFlagForSocketRender]
);


   const rendereComp = useMemo(() => {
       return (<></>);
    },[])
    return rendereComp;
}

