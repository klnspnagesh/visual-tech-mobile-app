import NetInfo from '@react-native-community/netinfo';

import {
  action,
  referenceType,
  tableName,
  TOKEN,
  transactionType,
} from '../utils/constants';

import {
  insertWorkOrderOfflineDb,
  createandUpdateWoFn,
} from '../sqlDatabase/LocalDbComponents/DbCreateUpdatewo';
import db from '../sqlDatabase/SqliteMainDb';
import Strings from '../utils/Strings';
import {
  addTransactionInUUID,
  UpdateTransactionIdInUUID,
  UpdateTransactionInUUID,
} from './uuidOperations';
import {
  checkForExistedTransaction,
  getTransactionIdFun,
  insertTransactionAndInsertUuid,
  insertTransactionFun,
  UpdateReqBodyInTransactionBasedOnClientId,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';
import Environment from '../config/Environment';
import { Alert } from 'react-native';
import { MathTruncHandler } from '../components/MathTruncHandler';
import { getToken, useLoginDetailsStore } from '../store/globalStore';

export const createWorkOrderasync = async (
  createWorkOrderData,
  uuid,
  route,
) => {
  try {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const techId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    const activeUuid = route?.params?.uuid_id || uuid;
    // await addTransactionInUUID(
    //   createWorkOrderData,
    //   route.params.uuid_id ? route.params.uuid_id : uuid,
    // );

    const requestUrl =
      Environment.ninePackUrl + '/workorder/add/workorderwithuuid';

    // await insertTransactionFun(
    //   tableName?.work_order,
    //   (route.params.type === transactionType?.TYPE_ADD || route?.params?.creation_type === 'Duplicate')
    //     ? transactionType?.TYPE_ADD
    //     : transactionType?.TYPE_EDIT,
    //   (route.params.type === transactionType?.TYPE_ADD || route?.params?.creation_type === 'Duplicate')
    //     ? 0
    //     : createWorkOrderData.work_order_id, // Zero
    //   isConnected,
    //   route.params.uuid_id ? route.params.uuid_id : uuid, // Client-UUID
    //   requestUrl,
    //   createWorkOrderData,
    //   isConnected,
    // );

    const actionTypeAdd = route?.params?.type === transactionType?.TYPE_ADD || route?.params?.creation_type === 'Duplicate'
    const insertNewTransaction = async () => {
      return await insertTransactionAndInsertUuid(
        createWorkOrderData,
        activeUuid,
        tableName?.work_order,
        actionTypeAdd ? transactionType?.TYPE_ADD : transactionType?.TYPE_EDIT,
        actionTypeAdd ? 0 : createWorkOrderData.work_order_id,
        isConnected,
        activeUuid,
        requestUrl,
        createWorkOrderData,
        isConnected,
      );
    };
    let transactionResult;
    if(isConnected || actionTypeAdd){
      console.log(createWorkOrderData,route,activeUuid,'uyhedbgdjfvjdujgefedf')
      transactionResult = await insertNewTransaction();
    }else if(!actionTypeAdd){
      console.log(createWorkOrderData,route,activeUuid,'createWorkOrderData')
      const work_order_id = createWorkOrderData?.work_order_id
      const woNum = Number(work_order_id);
  
      console.log(Number.isNaN(woNum),'rufhuehfuhgfeuhrub')

      if (Number.isNaN(woNum)) { 
        // for the WOs which were created in offline itself
        const transaction_data = { ...createWorkOrderData, uuid_id: work_order_id }
        const updatedTransaction = await UpdateReqBodyInTransactionBasedOnClientId(work_order_id, JSON.stringify(transaction_data));
        transactionResult = {...updatedTransaction, transactionId: updatedTransaction?.transaction_id}
        console.log(transactionResult,'jhefnubdcufubgfujed')
      } else{
        // for the WOs which were created in online and now editing in offline
        const existedTRansaction = await checkForExistedTransaction(work_order_id);
        if(existedTRansaction){
          const updatedTransaction = await UpdateReqBodyInTransactionBasedOnClientId(work_order_id, JSON.stringify(createWorkOrderData));
          transactionResult = {...updatedTransaction, transactionId: updatedTransaction?.transaction_id}
        }else{
          transactionResult = await insertNewTransaction();
        }
      }
    }




    // const transId = await getTransactionIdFun(
    //   route.params.uuid_id ? route.params.uuid_id : uuid,
    // );

    const obj = {
      device_local_db_id: transactionResult?.transactionId, //client side transaction id
      device_id: referenceType.device_id,
      action: action?.POST,
      uuid: activeUuid,
      reference_type: referenceType.WORK_ORDER,
      data: createWorkOrderData,
    };
    // await UpdateTransactionIdInUUID(
    //   transId[0].transaction_id, // Client-TransactionId
    //   route.params.uuid_id ? route.params.uuid_id : uuid,
    // );

    if (!isConnected) {
      const res = await insertWorkOrderOfflineDb(
        createWorkOrderData,
        transactionResult?.transactionId,
        createWorkOrderData?.scheduled,
        createWorkOrderData?.scheduled_time,
        createWorkOrderData?.technician_code,
         route?.params?.woObject?.assignmentId || route?.params?.assignmentId// assignment_id,
      );

      return res;
    } else {
      const headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${getToken()}`,
      };
      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(obj),
      });

      const responseData = await response.json();
      if (responseData?.success === true) {
          const response_assignment = responseData?.data?.workOrderResponse?.data?.assignmentData?.find((item)=>
        item?.technician_code == techId
      )
        await createandUpdateWoFn(
          responseData?.data?.workOrderResponse?.data,
          createWorkOrderData.scheduled,
          createWorkOrderData.scheduled_time,
          createWorkOrderData.technician_code,
          response_assignment?.assignment_id,
          responseData?.data?.workOrderResponse?.data?.assignmentData
        );

        await UpdateTransactionFun(
          responseData?.data?.workOrderResponse?.data != null ? true : false,
          responseData?.data?.workOrderResponse != null &&
            responseData?.data?.workOrderResponse?.data?.work_order_id != null
            ? Number(responseData?.data?.workOrderResponse?.data?.work_order_id)
            : 0,
          activeUuid,
          responseData?.data ? JSON.stringify(responseData?.data) : null,
        );

        await UpdateTransactionInUUID(
          responseData?.data,
          transactionResult?.transactionId,
          activeUuid,
        );
      } else {
      }

      return responseData;
    }
  } catch (error) {
    throw error;
  }
};

export const getWoAdditionalFieldsAync = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR]


  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id = ?',
          [MathTruncHandler(sponsor_id)],

          async (_, result) => {
            const sponsorArray = [];

            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }

            const AdditionalFields =
              sponsorArray[0]?.work_order_preferences !== 'null'
                ? sponsorArray[0]?.work_order_preferences
                : [];
            const workordersAdditionalField =
              AdditionalFields?.length > 0
                ? JSON.parse(
                    //after enable this
                    AdditionalFields || [],
                  ).map(field => ({
                    field_id: field.field_id,
                    control_type: field.control_type,
                    name: field.name,
                    value: '',
                    required: field.required,
                    order: field.order,
                    active: field.active,
                    browse: field.browse,
                    browsecheck: field.browsecheck,
                    packcolumn: field.packcolumn,
                  }))
                : [];

            resolve(workordersAdditionalField);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const getcustomerWoAdditionalFieldsAync = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id = ?',
          [Number(sponsor_id)],
          async (_, result) => {
            const sponsorArray = [];
            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }
            const AdditionalFields = sponsorArray[0]?.customer_preferences;

            const customerAdditionalField = JSON.parse(
              //after enable this
              AdditionalFields || '[]',
            ).map(field => ({
              field_id: field.field_id,
              control_type: field.control_type,
              name: field.name,
              value: field?.value || '',
              required: field.required,
              order: field.order,
              active: field.active,
              browse: field.browse,
              browsecheck: field.browsecheck,
              packcolumn: field.packcolumn,
            }));

            resolve(customerAdditionalField);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const geteqptAdditionalFieldsAync = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

  try {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM sponsor WHERE sponsor_id = ?',
          [Number(sponsor_id)],
          async (_, result) => {
            const sponsorArray = [];
            for (let i = 0; i < result.rows.length; i++) {
              sponsorArray.push(result.rows.item(i));
            }
            const EqptAdditionalFields =
              sponsorArray[0]?.equipment_preferences;
            const AdditionalFieldForEqpt = JSON.parse(
              EqptAdditionalFields || '[]',
            ).map(field => ({
              field_id: field.field_id,
              control_type: field.control_type,
              name: field.name,
              value: '',
              required: field.required,
              order: field.order,
            }));

            resolve(AdditionalFieldForEqpt);
          },
          error => {
            reject(error);
          },
        );
      });
    });
  } catch (error) {
    throw error;
  }
};

export const getContactList = async cusID => {
  try {
    return new Promise(async (resolve, reject) => {
      const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact where sponsor_id = ? and customer_id=?',
          [Number(sponsor_id), cusID],
          (_, {rows}) => {
            const data = rows.raw();
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
    // }
  } catch (error) {
    throw error;
  }
};

export const getDbContactdata = async contactId => {
  try {
    return new Promise(async (resolve, reject) => {
      const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM contact where sponsor_id = ? and contact_id = ?',
          [sponsor_id, contactId],
          (_, {rows}) => {
            const data = rows.raw();

            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
    // }
  } catch (error) {
    throw error;
  }
};

export const getWODuplicateList = async () => {
  const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];

  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order where sponsor_id = ?',
        [sponsor_id],
        (_, {rows}) => {
          const data = rows.raw();

          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getWorkOrderWorkFlow = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT flow.workflow_name,woflow.work_order_workflow_id,woflow.workflow_id FROM work_order_workflow woflow inner join work_Flows flow on woflow.workflow_id=flow.workflow_id where woflow.work_order_id=?',
        [Number(sono)],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
//added technician_code
export const getWorkOrderTech = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT DISTINCT us.name, us.technician_code FROM assignment assign INNER JOIN technician us ON assign.technician_code = us.technician_code WHERE assign.work_order_id = ?',
        [Number(sono)],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export const getWorkOrderEquip = sono => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT equip.equipment_id,equip.equipment_type FROM work_order_equipment woequp inner join equipment equip on woequp.equipment_id=equip.equipment_id where woequp.work_order_id=?',
        [Number(sono)],
        (_, {rows}) => {
          const data = rows.raw();
          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};
