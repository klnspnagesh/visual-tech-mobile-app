import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Alert, Platform, SafeAreaView} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Header from '../../components/molecules/Header';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Search from './search/Search';
import {
  addDeviceDetailsfun,
  downloadAttachmentsAsync,
  generateTokenAsync,
  initialworkorderListAsync,
  refreshWorkOrdersAsync,
  WolistdownloadAttachmentsAsync,
  workorderListAsync,
} from '../../services/AuthService';

import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import {
  getUserFromStorageAsync,
  saveLoginTimeStampAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import moment from 'moment';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  SearchDimensions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import NetInfo from '@react-native-community/netinfo';

// import { DAYS, FilterDate} from '../../utils/constants';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import {fetchWoList} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import {insertAttachment} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import db from '../../sqlDatabase/SqliteMainDb';
import {uploadTransactions} from '../../services/TransactionUploader';
import {WorkOrderUseContext} from './workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import BackgroundFetch from 'react-native-background-fetch';
import {configureBackgroundFetch} from '../../services/BackGroundService';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import LocationService from '../../services/LocationService';
import DeviceInfo from 'react-native-device-info';
import {BottomTabValues} from '../../utils/constants';
import {EventRegister} from 'react-native-event-listeners';
import { generateUuiduuidv4 } from '../../services/Uuid';
// import {firebase} from '@react-native-firebase/messaging';

const Workorder = ({navigation, route}) => {
  const {resetState} = useTabData();
  const {fontSize, iconSize} = useFontSize();
  const [selectedStatus, setSelectedStatus] = useState([]);
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);

  const [woNumFilter, setWoNumFilter] = useState(false);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = useState('');
  const isFocused = useIsFocused();
  const [isRefreshing, setisRefreshing] = React.useState(false);
  const workOrderState = WorkOrderUseContext();
  const isFirstLoad = useRef(true);

  const backgroundFetchHeadlessTask = async event => {
    if (event.taskId) {
      await uploadTransactions();
      BackgroundFetch.finish(event.taskId);
    }
  };

  BackgroundFetch.registerHeadlessTask(backgroundFetchHeadlessTask);
  configureBackgroundFetch();

  useEffect(() => {
    selectUUID();
  }, [route]);
  const selectUUID = async () => {
    const name = await getUserFromStorageAsync(BottomTabValues.DeviceId);
    const data = {
      equipments: ["23652", "23653"],
      technician_code: ["16"],
      uuid: "f6ff54953f4527de132025134034",
      workorder_id: "5114",
      workorders_workflow: ["12969", "12970"]
    }
    

    const res = createOfflineDuplicateWorder(data);
    console.log(name,"deviceId999t")
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          // 'SELECT * FROM Transactions',
          // 'SELECT * FROM work_order',
          // 'SELECT * FROM work_order_workflow',
          'SELECT * FROM work_order_workflow_step',
          // 'SELECT * FROM note',
          // 'SELECT * FROM equipment',
          // 'SELECT * FROM recent_view',
          // 'SELECT * FROM attachment',
          [],
          (_, {rows}) => {
            const data = rows.raw();
            console.log(data, 'mian999t');
            resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  const createOfflineDuplicateWorder = async (data) =>{
     try{
     const reswo = await workorderDuplicaeDetails(data);
     const resAssignment = await assignmentDataDuplicaeDetails(data,reswo?.work_order_id);
     const resTech = await technicianDataDuplicaeDetails(data?.technician_code);
     const resEquipment = await equipmentDataDuplicaeDetails(data?.equipments);
     console.log(reswo,"999anisht")
     console.log(resAssignment,"999anisht")
     console.log(resTech,"999anisht")
     console.log(resEquipment,"resEquipment999t")

     if(reswo && resAssignment && resTech){
      const DuplicateResponse =  {
        success: true,
        data: {
            WorkOrderData: {
                success: true,
                data: {
                      ...reswo,
                    assignmentData: [resAssignment],
                    techncians: [resTech],
                },
                reason: "Created Successfully"
            },
            workflowData: [
               
            ],
            equipments: {
             
          
            },
            newEquipment: {
         
            }
        }
    }
    console.log(DuplicateResponse,"DuplicateResponse999t")
     }else{
      console.log("Note data found duplicate workorder");
     }




  //    return {
  //     "success": true,
  //     "data": {
  //         "WorkOrderData": {
  //             "success": true,
  //             "data": {
  //                 "work_order_id": 5036,
  //                 "customer_id": 800,
  //                 "work_order_date": "2025-02-27T07:16:54.782Z",
  //                 "status": "To Do",
  //                 "call_type_code": "Test",
  //                 "contact_id": 1263,
  //                 "name": "Work Order",
  //                 "description": "tes",
  //                 "sponsor_id": 1,
  //                 "modified_by": 15,
  //                 "reason": "res",
  //                 "modified_date": "2025-02-27T07:16:54.782Z",
  //                 "extra_field_1": "1",
  //                 "extra_field_2": "1",
  //                 "extra_field_3": "1",
  //                 "extra_field_4": "1",
  //                 "extra_field_5": "1",
  //                 "extra_field_6": "1",
  //                 "extra_field_7": "1",
  //                 "extra_field_8": "1",
  //                 "extra_field_9": "1",
  //                 "extra_field_10": "1",
  //                 "extra_field_11": null,
  //                 "extra_field_12": null,
  //                 "extra_field_13": null,
  //                 "extra_field_14": null,
  //                 "extra_field_15": null,
  //                 "extra_field_16": null,
  //                 "extra_field_17": null,
  //                 "extra_field_18": null,
  //                 "extra_field_19": null,
  //                 "extra_field_20": null,
  //                 "extra_field_21": null,
  //                 "extra_field_22": null,
  //                 "extra_field_23": null,
  //                 "extra_field_24": null,
  //                 "extra_field_25": null,
  //                 "extra_field_26": null,
  //                 "extra_field_27": null,
  //                 "extra_field_28": null,
  //                 "extra_field_29": null,
  //                 "extra_field_30": null,
  //                 "work_order_type": "new nbn",
  //                 "uuid_id": null,
  //                 "created_date": "2025-02-27T07:16:54.782Z",
  //                 "created_by": 15,
  //                 "bill_comment": null,
  //                 "work_comment": null,
  //                 "user_id": null,
  //                 "transaction_id": null,
  //                 "telephone": null,
  //                 "interface_number": "387732",
  //                 "assignmentData": [
  //                     {
  //                         "assignment_id": 5932,
  //                         "sponsor_id": 1,
  //                         "work_order_id": 5036,
  //                         "status": "To Do",
  //                         "note": "",
  //                         "created_date": "2025-02-27T07:16:55.258Z",
  //                         "modified_date": "2025-02-27T07:16:55.258Z",
  //                         "created_by": 15,
  //                         "modified_by": 15,
  //                         "scheduled": "2025-02-27",
  //                         "received": null,
  //                         "arrived": null,
  //                         "departed": null,
  //                         "scheduled_time": "07:16:54.782+00",
  //                         "transaction_id": null,
  //                         "uuid_id": null,
  //                         "technician_code": "16",
  //                         "interface_number": "387732"
  //                     }
  //                 ],
  //                 "techncians": [
  //                     {
  //                         "technician_id": 23,
  //                         "name": "RANDY LEONARD",
  //                         "email": "RANDY@ANDERSONLOCK.COM",
  //                         "phone": "(847) 774-9809",
  //                         "password": null,
  //                         "division_id": null,
  //                         "avatar": null,
  //                         "status": null,
  //                         "created_by": 1,
  //                         "modified_by": 1,
  //                         "created_date": "2025-02-12T16:54:37.833Z",
  //                         "modified_date": "2025-02-12T16:54:37.833Z",
  //                         "technician_code": "16",
  //                         "sponsor_id": 1
  //                     }
  //                 ]
  //             },
  //             "reason": "Created Successfully"
  //         },
  //         "workflowData": [
  //             {
  //                 "WoWorkflow": {
  //                     "work_order_workflow_id": 12839,
  //                     "workflow_id": 666,
  //                     "work_order_id": 5036,
  //                     "sponsor_id": 1,
  //                     "label_workflow": "Test New",
  //                     "note": null,
  //                     "created_by": 15,
  //                     "modified_by": 15,
  //                     "created_date": "2025-02-27T07:16:55.494Z",
  //                     "modified_date": "2025-02-27T07:16:55.494Z",
  //                     "uuid": "f6ff54953f4527de2722025124511",
  //                     "equipment_id": null,
  //                     "display_order": null,
  //                     "line_number": null
  //                 },
  //                 "Steps": [
  //                     {
  //                         "work_order_workflow_step_id": 142847,
  //                         "sponsor_id": 1,
  //                         "work_order_id": 5036,
  //                         "workflow_step_id": 5431,
  //                         "workflow_id": 666,
  //                         "line_number": 0,
  //                         "work_order_workflow_id": 12839,
  //                         "created_by": 15,
  //                         "modified_by": 15,
  //                         "created_date": "2025-02-27T07:16:55.494Z",
  //                         "modified_date": "2025-02-27T07:16:55.494Z",
  //                         "step_complete": "0",
  //                         "uuid": "f6ff54953f4527de2722025124511",
  //                         "content_note": null,
  //                         "step_icon_id": null,
  //                         "choice_result": null,
  //                         "attachment_id_list": null
  //                     }
  //                 ]
  //             },
  //             {
  //                 "WoWorkflow": {
  //                     "work_order_workflow_id": 12840,
  //                     "workflow_id": 666,
  //                     "work_order_id": 5036,
  //                     "sponsor_id": 1,
  //                     "label_workflow": "Test New",
  //                     "note": null,
  //                     "created_by": 15,
  //                     "modified_by": 15,
  //                     "created_date": "2025-02-27T07:16:55.494Z",
  //                     "modified_date": "2025-02-27T07:16:55.494Z",
  //                     "uuid": "f6ff54953f4527de2722025124511",
  //                     "equipment_id": null,
  //                     "display_order": null,
  //                     "line_number": null
  //                 },
  //                 "Steps": [
  //                     {
  //                         "work_order_workflow_step_id": 142848,
  //                         "sponsor_id": 1,
  //                         "work_order_id": 5036,
  //                         "workflow_step_id": 5431,
  //                         "workflow_id": 666,
  //                         "line_number": 0,
  //                         "work_order_workflow_id": 12840,
  //                         "created_by": 15,
  //                         "modified_by": 15,
  //                         "created_date": "2025-02-27T07:16:55.494Z",
  //                         "modified_date": "2025-02-27T07:16:55.494Z",
  //                         "step_complete": "0",
  //                         "uuid": "f6ff54953f4527de2722025124511",
  //                         "content_note": null,
  //                         "step_icon_id": null,
  //                         "choice_result": null,
  //                         "attachment_id_list": null
  //                     }
  //                 ]
  //             }
  //         ],
  //         "equipments": {
  //             "equipment_id": 23327,
  //             "transaction_id": 0,
  //             "uuid_id": null,
  //             "customer_id": 800,
  //             "equipment_type": "ACE",
  //             "location": "Yyy",
  //             "manufacturer_code": "Pigeon",
  //             "model_number": "Yy",
  //             "sequence_id": 0,
  //             "serial_number": "Rr",
  //             "created_by": 15,
  //             "modified_by": 15,
  //             "created_date": "2025-02-25T18:23:08.447Z",
  //             "modified_date": "2025-02-25T18:23:08.447Z",
  //             "extra_field_1": "Y",
  //             "extra_field_2": "T",
  //             "extra_field_3": null,
  //             "extra_field_4": "F",
  //             "extra_field_5": "T",
  //             "extra_field_6": "F",
  //             "extra_field_7": "F",
  //             "extra_field_8": "F",
  //             "extra_field_9": "T",
  //             "extra_field_10": "Gt",
  //             "extra_field_11": "T",
  //             "extra_field_12": "Y",
  //             "extra_field_13": "T",
  //             "extra_field_14": "R",
  //             "extra_field_15": "R",
  //             "extra_field_16": "R",
  //             "extra_field_17": "T",
  //             "extra_field_18": "F",
  //             "extra_field_19": "Y",
  //             "extra_field_20": "F",
  //             "extra_field_21": "T",
  //             "extra_field_22": null,
  //             "extra_field_23": null,
  //             "extra_field_24": null,
  //             "extra_field_25": null,
  //             "extra_field_26": null,
  //             "extra_field_27": null,
  //             "extra_field_28": null,
  //             "extra_field_29": null,
  //             "extra_field_30": null,
  //             "note": "Tt",
  //             "interface_number": "YOSH",
  //             "interface_sub_number": "0267",
  //             "sponsor_id": 1,
  //             "install_date": "2025-02-25",
  //             "warranty_date": "2025-02-25",
  //             "active": "1",
  //             "unit_reference": "91819"
  //         },
  //         "newEquipment": {
  //             "work_order_equipment_id": 27031,
  //             "equipment_id": 23327,
  //             "work_order_id": 5036,
  //             "sponsor_id": 1,
  //             "created_date": "2025-02-27T07:16:55.487Z",
  //             "modified_date": "2025-02-27T07:16:55.487Z",
  //             "created_by": 15,
  //             "modified_by": 15,
  //             "transaction_id": 0
  //         }
  //     }
  // }

     }catch(error){
      console.log(error,"error in createOfflineDuplicateWorder")
     }
  };

  const workorderDuplicaeDetails = async data =>{
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM work_order WHERE work_order_id = ?`,
          [data?.workorder_id],
          async(_tx, {rows}) => {
         if(rows.raw().length > 0 ){
          const uuidNo = await generateUuiduuidv4();
          const data = rows.raw();
          const woDetails = { 
            work_order_id: uuidNo,
            customer_id: data[0]?.customer_id || null,
            work_order_date: data[0]?.work_order_date || null,
            status: data[0]?.status || null,
            call_type_code: data[0]?.call_type_code || null,
            contact_id: data[0]?.contact_id || null,
            name: data[0]?.name || null,
            description: data[0]?.description || null,
            sponsor_id: data[0]?.sponsor_id || null,
            modified_by: data[0]?.modified_by || null,
            reason: data[0]?.reason || null,
            modified_date: data[0]?.modified_date || null,
            extra_field_1: data[0]?.extra_field_1 || "",
            extra_field_2: data[0]?.extra_field_2 || "",
            extra_field_3: data[0]?.extra_field_3 || "",
            extra_field_4: data[0]?.extra_field_4 || "",
            extra_field_5: data[0]?.extra_field_5 || "",
            extra_field_6: data[0]?.extra_field_6 || "",
            extra_field_7: data[0]?.extra_field_7 || "",
            extra_field_8: data[0]?.extra_field_8 || "",
            extra_field_9: data[0]?.extra_field_9 || "",
            extra_field_10: data[0]?.extra_field_10 || "",
            extra_field_11: data[0]?.extra_field_11 || "",
            extra_field_12: data[0]?.extra_field_12 || '',
            extra_field_13: data[0]?.extra_field_13 || '',
            extra_field_14: data[0]?.extra_field_14 || '',
            extra_field_15: data[0]?.extra_field_15 || '',
            extra_field_16: data[0]?.extra_field_16 || '',
            extra_field_17: data[0]?.extra_field_17 || '',
            extra_field_18: data[0]?.extra_field_18 || '',
            extra_field_19: data[0]?.extra_field_19 || '',
            extra_field_20: data[0]?.extra_field_20 || '',
            extra_field_21: data[0]?.extra_field_21 || '',
            extra_field_22: data[0]?.extra_field_22 || '',
            extra_field_23: data[0]?.extra_field_23 || '',
            extra_field_24: data[0]?.extra_field_24 || '',
            extra_field_25: data[0]?.extra_field_25 || '',
            extra_field_26: data[0]?.extra_field_26 || '',
            extra_field_27: data[0]?.extra_field_27 || '',
            extra_field_28: data[0]?.extra_field_28 || '',
            extra_field_29: data[0]?.extra_field_29 || '',
            extra_field_30: data[0]?.extra_field_30 || '',
            work_order_type: data[0]?.work_order_type || "",
            uuid_id: data[0]?.uuid_id || uuidNo,
            created_date: data[0]?.created_date || "",
            created_by: data[0]?.created_by || '',
            bill_comment: data[0]?.bill_comment || null,
            work_comment: data[0]?.work_comment || null,
            user_id: data[0]?.user_id || null,
            transaction_id: data[0]?.transaction_id || null,
            telephone: data[0]?.telephone || null,
            interface_number: data[0]?.interface_number || ""
          };
          console.log(woDetails,"workorderDuplicaeDetails999t")
          resolve(woDetails);
         }
          console.log(rows.raw(),"workorderDuplicaeDetails999t")
          },
          error => {
            reject(error, 'error in workorderDuplicaeDetails');
          },
        );
      });
    });
  };

  const assignmentDataDuplicaeDetails = async (data , woId) =>{
    console.log(data,"assignmentDataDuplicaeDetails999t")
    console.log(woId,"assignmentDataDuplicaeDetails999t")
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM assignment WHERE work_order_id = ?`,
          [data?.workorder_id],
          async(_tx, {rows}) => {
         if(rows.raw().length > 0 ){
          const uuidNo = await generateUuiduuidv4();
          const data = rows.raw();
          const AssignmentDetails = {
                          assignment_id:uuidNo || null,
                          sponsor_id: data[0]?.sponsor_id || null,
                          work_order_id: woId || null,
                          status: data[0]?.status || null,
                          note:data[0]?.note || null,
                          created_date: data[0]?.created_date || null,
                          modified_date:data[0]?.modified_date || null,
                          created_by: data[0]?.created_by || '',
                          modified_by: data[0]?.modified_by || '',
                          scheduled: data[0]?.scheduled || '',
                          received: data[0]?.received || '',
                          arrived: data[0]?.arrived || null,
                          departed: data[0]?.departed || null ,
                          scheduled_time:data[0]?.scheduled_time || null,
                          transaction_id: data[0]?.transaction_id || null,
                          uuid_id: uuidNo,
                          technician_code: data[0]?.technician_code || null,
                          interface_number: data[0]?.interface_number || null,
          };
          console.log(AssignmentDetails,"assignmentDataDuplicaeDetails")
          resolve(AssignmentDetails);
         }
          console.log(rows.raw(),"assignmentDataDuplicaeDetails")
          },
          error => {
            reject(error, 'error in assignmentDataDuplicaeDetails');
          },
        );
      });
    });
  }

  const technicianDataDuplicaeDetails = async (data) =>{
      for(let techId of data){
        console.log(techId,"techId999t")
        return new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              `SELECT * FROM technician WHERE id = ?`,
              [techId],
              async(_tx, {rows}) => {
             if(rows.raw().length > 0 ){
              const data = rows.raw();
              const TechnicianDetails = {
                technician_id: data[0]?.technician_id || null,
                name: data[0]?.name || null,
                email: data[0]?.email || null,
                phone: data[0]?.phone || null,
                password: data[0]?.password || null,
                division_id: data[0]?.division_id || null,
                avatar: data[0]?.avatar || null,
                status: data[0]?.status || null,
                created_by: data[0]?.created_by || null,
                modified_by: data[0]?.modified_by || null,
                created_date: data[0]?.created_date || null,
                modified_date: data[0]?.modified_date || null,
                technician_code: data[0]?.id || null,
                sponsor_id: data[0]?.sponsor_id || null,
              };
              console.log(TechnicianDetails,"technicianDataDuplicaeDetails")
              resolve(TechnicianDetails);
             }
              console.log(rows.raw(),"technicianDataDuplicaeDetails")
              },
              error => {
                reject(error, 'error in technicianDataDuplicaeDetails');
              },
            );
          });
        });
      }
  };

  const equipmentDataDuplicaeDetails = async (data) => {
    console.log(data, "equipmentDataDuplicaeDetails");
  
    // Array to store promises
    const promises = data.map((equipId) => {
      console.log(equipId, "equipId999t");
  
      return new Promise((resolve, reject) => {
        db.transaction((tx) => {
          tx.executeSql(
            `SELECT * FROM equipment WHERE equipment_id = ?`,
            [equipId],
            async (_tx, { rows }) => {
              if (rows.raw().length > 0) {
                const uuidNo = await generateUuiduuidv4();
                const data = rows.raw();
  
                const EquipmentDetails = {
                  equipment_id:  uuidNo || null,
                  transaction_id: data[0]?.transaction_id || null,
                  uuid_id: uuidNo,
                  customer_id: data[0]?.customer_id || null,
                  equipment_type: data[0]?.equipment_type || null,
                  location: data[0]?.location || null,
                  manufacturer_code: data[0]?.manufacturer_code || null,
                  model_number: data[0]?.model_number || null,
                  sequence_id: data[0]?.sequence_id || null,
                  serial_number: data[0]?.serial_number || null,
                  created_by: data[0]?.created_by || null,
                  modified_by: data[0]?.modified_by || null,
                  created_date: data[0]?.created_date || null,
                  modified_date: data[0]?.modified_date || null,
                  extra_field_1: data[0]?.extra_field_1 || null,
                  extra_field_2: data[0]?.extra_field_2 || null,
                  extra_field_3: data[0]?.extra_field_3 || null,
                  extra_field_4: data[0]?.extra_field_4 || null,
                  extra_field_5: data[0]?.extra_field_5 || null,
                  extra_field_6: data[0]?.extra_field_6 || null,
                  extra_field_7: data[0]?.extra_field_7 || null,
                  extra_field_8: data[0]?.extra_field_8 || null,
                  extra_field_9: data[0]?.extra_field_9 || null,
                  extra_field_10: data[0]?.extra_field_10 || null,
                  extra_field_11: data[0]?.extra_field_11 || null,
                  extra_field_12: data[0]?.extra_field_12 || null,
                  extra_field_13: data[0]?.extra_field_13 || null,
                  extra_field_14: data[0]?.extra_field_14 || null,
                  extra_field_15: data[0]?.extra_field_15 || null,
                  extra_field_16: data[0]?.extra_field_16 || null,
                  extra_field_17: data[0]?.extra_field_17 || null,
                  extra_field_18: data[0]?.extra_field_18 || null,
                  extra_field_19: data[0]?.extra_field_19 || null,
                  extra_field_20: data[0]?.extra_field_20 || null,
                  extra_field_21: data[0]?.extra_field_21 || null,
                  extra_field_22: data[0]?.extra_field_22 || null,
                  extra_field_23: data[0]?.extra_field_23 || null,
                  extra_field_24: data[0]?.extra_field_24 || null,
                  extra_field_25: data[0]?.extra_field_25 || null,
                  extra_field_26: data[0]?.extra_field_26 || null,
                  extra_field_27: data[0]?.extra_field_27 || null,
                  extra_field_28: data[0]?.extra_field_28 || null,
                  extra_field_29: data[0]?.extra_field_29 || null,
                  extra_field_30: data[0]?.extra_field_30 || null,
                  note: data[0]?.note || null,
                  interface_number: data[0]?.interface_number || null,
                  interface_sub_number: data[0]?.interface_sub_number || null,
                  sponsor_id: data[0]?.sponsor_id || null,
                  install_date: data[0]?.install_date || null,
                  warranty_date: data[0]?.warranty_date || null,
                  active: data[0]?.active || null,
                  unit_reference: data[0]?.unit_reference || null,
                };
  
                console.log(EquipmentDetails, "equipmentDataDuplicaeDetails");
                resolve(EquipmentDetails);
              } else {
                resolve(null); // No data found, return null
              }
            },
            (error) => {
              reject(error);
            }
          );
        });
      });
    });
  
    // Wait for all database calls to finish
    const results = await Promise.all(promises);
    return results.filter(Boolean); // Remove null values if no records were found
  };

  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter?.WorkOrderList].filter(
          item =>
            item?.interfacenumber
              ?.toString()
              .toLowerCase()
              .includes(lowercaseText) ||
            item?.description?.toLowerCase().includes(lowercaseText) ||
            item?.tags?.some(tag =>
              tag.name?.toLowerCase().includes(lowercaseText),
            ),
        )
      : woListforFilter.WorkOrderList;
    setWorkOrderList(searchResults);
    setSearch(text);
  };

  const getWorkOrdersList = useCallback(async () => {
    setLoading(true);

    filterWorkOrdersByDateRange();
  }, [filterWorkOrdersByDateRange]);

  useFocusEffect(
    React.useCallback(() => {
      setSearch('');
      getWorkOrdersList();
      resetState();
    }, [getWorkOrdersList]),
  );

  const sortList = typeofSort => {
    const sortedWList = [...workOrderList].sort(function (a, b) {
      setWoNumFilter(!woNumFilter);
      return typeofSort === Strings.ASC ? a.id - b.id : b.id - a.id;
    });
    setWorkOrderList(sortedWList);
  };

  const yourBackgroundTask = async item => {
    try {
      const res = await workorderListAsync(item);
      // const parseData = JSON.parse(res);
      await insertOrReplaceBulkObjects(res?.data);

      // if (item.length > 0) {
      //   await saveUserInLocalStorageAsync(1, 'DownloadCount');
      // }
      //await fetchAndStoreDeviceDetails(item);
    } catch (error) {}
  };

  const startBackgroundTask = async workorders => {
    EventRegister.emit('LASTWORKORDER', true);
    // await yourBackgroundTask(item);
    const res = await workorderListAsync();

    const timestamp = Date.now();

    const formattedLoginDate = moment(timestamp)
      .utc() // Convert to UTC
      .format('YYYY-MM-DD HH:mm:ssZ'); // Format in UTC

    await saveUserInLocalStorageAsync(
      formattedLoginDate,
      Strings.FORMATTEDLOGINDATE,
    );
    // const parseData = res;
    await insertOrReplaceBulkObjects(res?.data);
    const lastWorkorder = workorders[workorders.length - 1];
    await saveUserInLocalStorageAsync(lastWorkorder, 'LastWorkorder');

    await saveUserInLocalStorageAsync(1, 'DownloadCount');
    await saveLoginTimeStampAsync(
      formattedLoginDate,
      Strings.FORMATTEDLOGINDATE,
    );
  };

  const fetchAndStoreDeviceDetails = async workorder => {
    try {
      let fcmToken = '';
      if (Platform.OS === 'ios') {
        fcmToken = await firebase.messaging().getToken();
      }

      const location = await LocationService.getCurrentLocation();
      const deviceName = await DeviceInfo.getDeviceName();
      const deviceToken = await getUserFromStorageAsync(
        BottomTabValues.DeviceId,
      );

      const inpObj = {
        name: deviceName,
        device_id: deviceToken,
        device_detail_id: 0,
        work_order_ids: workorder,
        longitude: location?.longitude,
        latitude: location?.latitude,
      };

      const devicedetails = await addDeviceDetailsfun(inpObj);
    } catch (error) {
      console.error('Error fetching and storing device details:', error);
    }
  };

  const filterWorkOrdersByDateRange = useCallback(async () => {
    setLoading(true);
    try {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const downloadcount = await getUserFromStorageAsync('DownloadCount');
      const network = await InternetConnectionCheck();
      if (network && (downloadcount < 1 || downloadcount === undefined)) {
        const res = await initialworkorderListAsync();
        await saveUserInLocalStorageAsync(1, 'DownloadCount');

        // const parseData = JSON.parse(res);
        // const item = parseData;
        let workorder = [];
        res?.data.map(async workOrder => {
          workorder.push(workOrder?.id);
        });

        setWorkOrderList(res?.data);
        setLoading(false);
        startBackgroundTask(workorder);
        await fetchAndStoreDeviceDetails(workorder);
      } else {
        const techId = await getUserFromStorageAsync(Strings.TECH_ID);
        const Wores = await fetchWoList(techId);
        setWorkOrderList(Wores.WorkOrderList);
        if (Wores?.WorkOrderList?.length > 0) {
          await saveUserInLocalStorageAsync(1, 'DownloadCount');
        }
        setWoListforFilter(Wores);
      }
    } catch (error) {
    } finally {
      setLoading(false);
      isFirstLoad.current = false;
    }
  });

  // const processDownLoadAttachments = async inputList => {
  //   for (const input of inputList) {
  //     try {
  //       const attachments = await downloadAttachmentsAsync(input);
  //       // const conpanyId = await getUserFromStorageAsync('companyId');

  //       for (const attachment of attachments) {
  //         for (const operation of attachment) {
  //           const localfileattachmentsthumbnail =
  //             await storeLocalDeviceAttachments(
  //               operation.filename,
  //               operation.thumbnail_content,
  //             );
  //           const localfileattachmentsoriginal =
  //             await storeLocalDeviceAttachments(
  //               'original_' + operation.filename,
  //               operation.content,
  //             );

  //           const attachmentsUpload = await insertAttachment(
  //             operation,
  //             localfileattachmentsthumbnail,
  //             localfileattachmentsoriginal,
  //           );
  //         }
  //       }
  //     } catch (error) {
  //       console.error(
  //         'downloadAttachmentsAsync::res',
  //         'Error downloading attachment:',
  //         error,
  //       );
  //     }
  //   }
  // };

  const originalWoDownLoadAttachments = async inputList => {
    for (const input of inputList) {
      try {
        // const attachments = await downloadAttachmentsAsync(input);
        // const conpanyId = await getUserFromStorageAsync('companyId');

        for (const attachment of attachments) {
          for (const operation of attachment) {
            const localfileattachmentsthumbnail =
              await storeLocalDeviceAttachments(
                operation.filename,
                operation.thumbnail_content,
              );
            const localfileattachmentsoriginal =
              await storeLocalDeviceAttachments(
                'original_' + operation.filename,
                operation.content,
              );

            const attachmentsUpload = await insertAttachment(
              operation,
              localfileattachmentsthumbnail,
              localfileattachmentsoriginal,
            );
          }
        }
      } catch (error) {
        console.error(
          'downloadAttachmentsAsync::res',
          'Error downloading attachment:',
          error,
        );
      }
    }
  };

  const getUTCDate = () => {
    const now = new Date();
    const utcDate = now.toISOString();
    const formattedDate = utcDate.replace('T', ' ').split('.')[0] + '+00:00';

    return formattedDate;
  };

  const getWorkOrderIdsByTechnicianCode = async technicianCode => {
    const sql = `SELECT work_order_id FROM assignment WHERE technician_code = ?`;

    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            sql,
            [technicianCode], // Passing the technician code as a parameter
            (tx, result) => {
              const workOrderIds = [];
              for (let i = 0; i < result.rows.length; i++) {
                workOrderIds.push(result.rows.item(i).work_order_id);
              }
              resolve(workOrderIds); // Resolving the workorder_ids array
            },
            (tx, error) => {
              console.error('Error executing SQL:', error);
              reject(error); // Rejecting if there's an error
            },
          );
        });
      } catch (error) {
        console.error('Error fetching data from database:', error);
        reject(error); // Rejecting if there's an exception
      }
    });
  };

  const onRefresh = async (startDate, endDate) => {
    setisRefreshing(true);
    try {
      const LoginDate = await getUserFromStorageAsync(
        Strings.FORMATTEDLOGINDATE,
      );
      // Alert.alert('entered');
      const newLoginDate = getUTCDate();
      const TechId = await getUserFromStorageAsync(Strings.TECH_ID);

      isFirstLoad.current = true;
      const res = await initialworkorderListAsync();
      await saveUserInLocalStorageAsync(1, 'DownloadCount');

      // const parseData = JSON.parse(res);
      // const item = parseData;
      let totaLworkorder = [];
      res?.data.map(workOrder => {
        totaLworkorder.push(workOrder?.id);
      });
      let updatedWorkorders = [];
      // Assuming `technicianCode` is already defined
      await getWorkOrderIdsByTechnicianCode(TechId)
        .then(workOrderIds => {
          // Remove common workorder_ids from totaLworkorder
          updatedWorkorders = totaLworkorder.filter(
            id => !workOrderIds.includes(id),
          );

          // updatedWorkorders will now contain the workorder_ids excluding those present in workOrderIds
        })
        .catch(error => {
          console.error('Error:', error);
        });

      setWorkOrderList(res?.data);
      setLoading(false);
      // startBackgroundTask(updatedWorkorders);
      updatedWorkorders.map(async workOrder => {
        await yourBackgroundTask(Number(workOrder));
      });

      // if (
      //   Array.isArray(Wores.WorkOrderList) &&
      //   Wores.WorkOrderList.length > 0
      // ) {
      //   setWorkOrderList(Wores.WorkOrderList);
      //   await saveUserInLocalStorageAsync(1, 'DownloadCount');
      // } else {
      //   setWorkOrderList([]);
      // }

      // // Update the filter data
      // setWoListforFilter(Wores);
    } catch (error) {
    } finally {
      setisRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={Workorderstyles.mainView}>
      <Header
        IconWidth={increaseIconSize(IconSizes.SEMILARGE, iconSize)}
        IconHeight={increaseIconSize(IconSizes.SEMILARGE, iconSize)}
        headerText={Strings.WORKORDERS}
        headerStyle={Workorderstyles.headerStyle}
        textColor={Colors.shadow}
        textSize={increaseFontSize(FontsValues.SEMILARGE, fontSize)}
        navigation={navigation}
        loading={loading}
        workOder={true}
        isFocused={isFocused}
        woListLenth={workOrderList?.length}
      />
      {/* <Filters
        handleWOnumberfilter={handleWOFilter}
        handleWODatefilter={hideDatePicker}
        handleStatusFilter={hadleStatus}
      /> */}
      <Search
        onChangeText={text => searchFilterFunction(text)}
        placeholder={Strings.SEARCH}
        value={search}
        width={SearchDimensions.WIDTH98}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.searchbgColor}
        inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
        borderBottomWidth={2}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
      />
      {!loading || !isFirstLoad.current ? (
        // {!loading ? (
        <WorkorderList
          workorderList={workOrderList}
          params={route.params}
          navigation={navigation}
          selectedStatus={selectedStatus}
          isRefreshing={isRefreshing}
          onRefresh={onRefresh}
        />
      ) : (
        <WorkOrderSkeleton />
      )}
    </SafeAreaView>
  );
};

export default Workorder;
