import { View, Text } from 'react-native'
import React, { useCallback, useEffect, useMemo } from 'react'
import useWorkflowDataStore from '../../workflow/WorkflowStore/stores/WorkflowDataStore';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { useFocusEffect } from '@react-navigation/native';

export default function WoResetHost() {
    const clearZustData = useWorkflowDataStore.getState().clearZustData;
      const { resetFlagForSocketRender, getFlagForSocketRender} = useWebSocket();

    useFocusEffect(
       useCallback(() => {
          clearZustData();

        }, [clearZustData])
      );

  // useEffect(() => {
  //     const {fetchFlag, workOrderData} = getFlagForSocketRender();
  //   if (fetchFlag) {
  //     setSocketUpdate(fetchFlag, workOrderData);
  //   }
  // }, [ setSocketUpdate, getFlagForSocketRender]);


  
//   const setSocketUpdate = useCallback(
//   async (fetchFlag, workOrderData) => {
//     if (!fetchFlag) return;
    
//     if (Array.isArray(workOrderData) && workOrderData.length > 0) {
//       const entry = workOrderData[0];
//       const table = Array.isArray(entry) ? entry[0]?.tableName : entry?.tableName;
//       const operation = Array.isArray(entry) ? entry[0]?.operation : entry?.operation;
//       const obj = Array.isArray(entry) ? entry[0]?.objects?.[0] : entry?.objects?.[0];
//       const needsFetch =
//         table === 'work_order' ||
//         (table === 'work_order_workflow' && operation === 'INSERT') ||
//         table === 'work_order_equipment' ||
//         (table === 'recent_view' && obj?.reference_type === notesTagsTypes.work_order) ||
//         table === 'attachment' || table === 'tag' && obj?.reference_type === notesTagsTypes.work_order;

//       if (needsFetch) {
//         try {
//           await getWorkOrdersList();
//         } finally {
//           resetFlagForSocketRender();
//         }
//       }
//       return;
//     }

//     if (
//       typeof workOrderData === 'object' &&
//       (workOrderData?.tableName === 'work_order_workflow' || workOrderData?.tableName === 'recent_view' || workOrderData?.tableName === 'tag') &&
//       workOrderData?.operation === 'DELETE'
//     ) {
//       try {
//         await getWorkOrdersList();
//       } finally {
//         resetFlagForSocketRender();
//       }
//     }
//   },
//   [getWorkOrdersList]
// );



   const rendereComp = useMemo(() => {
       return (<></>);
    },[])
    return rendereComp;
}

