import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {CustomerModalStyles} from '../../modals/customermodal/CustomerModalStyles';
import {
  AttachmentDimensions,
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  LettersSpacing,
  ModalPositions,
  alignProps,
  increaseFontSize,
} from '../../../../utils/Values';
import CustomText from '../../../../components/atoms/CustomText';
import CheckBox from '@react-native-community/checkbox';
import Strings from '../../../../utils/Strings';
import Colors from '../../../../utils/Colors';
import CustomButton from '../../../../components/atoms/CustomButton';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {
  getWorkOrderEquip,
  getWorkOrderTech,
  getWorkOrderWorkFlow,
} from '../../../../services/CreateWoService';
import InternetConnectionCheck from '../../../../components/molecules/InternetConnectionCheck';
import {CreateDuplicateAsyn} from '../../../../services/CustomerService';
import {
  DbWorkOrderDuplicate,
  insertEquipmentDuplicateWoCreate,
} from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderDuplicate';
import {
  TOP_TABS_NAVIGATION,
  fontContext_values,
} from '../../../../utils/constants';
import {
  InsertWorkorderWorkFlow,
  InsertWorkorderstep,
  insertWorkflowData,
  insertWorkflowDataDuplicate,
} from '../../../../services/WorkFlowService';
import db from '../../../../sqlDatabase/SqliteMainDb';
import {insertTransactionFun} from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import {insertAndStepForWorkflow} from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';

import Icon from 'react-native-vector-icons/Ionicons';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {CommunicationStatusModalStyle} from '../../../communication/modals/CommunicationStatusModal/CommunicationStatusModalStyle';
import {insertAssignments} from '../../../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import {workorderListAsync} from '../../../../services/AuthService';
import insertOrReplaceBulkObjects from '../../../../sqlDatabase/DownloadWoData';

const Close = '../../../../assets/Images/CloseOverlay.png';
const CancelIcon = require('../../../../assets/Images/AddMain.png');
const SaveIcon = require('../../../../assets/Images/save.png');

const DuplicateWoCreationModal = ({
  handleDuplicateModal,
  duplicateModalStatus,
  cID,
  navigation,
  route,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [work, setWork] = useState([]);
  const [selectedWork, setSelectedWork] = useState([]);
  const [techn, setTech] = useState([]);
  const [selectedTech, setSelectedTech] = useState([]);
  const [techUserId, setTectUserId] = useState(null);
  const [workOrderId, setWorkOrderId] = useState(null);
  const [loading, setLoading] = useState(false);
  const IsConnected = useIsConnected();
  const [woWf, setWoWf] = useState(
    selectedWork.map((item, index) => {
      return item?.work_order_workflow_id;
    }),
  );

  const [equipKey, setEquipKey] = useState([
    {value: 'AC Unit', key: 1},
    {value: 'Heaters', key: 2},
    {value: 'Humedifer', key: 3},
    {value: 'Evaporative Coolers', key: 4},
    {value: 'Thermostats', key: 5},
  ]);
  const [equipments, setEquipments] = useState([]);
  const [eqData, setEqData] = useState([]);
  const [selectedEquip, setSelectedEquip] = useState([]);
  const [eqId, setEqId] = useState([]);

  let orientation = HandleModeChange();

  useEffect(() => {
    const workflowIDs = selectedWork.map(item => item.work_order_workflow_id);
    const stringArray = workflowIDs.map(number => String(Math.trunc(number)));
    setWoWf(stringArray);

    const techIDs = selectedTech.map(item => item.technician_code);
    const tech = techIDs.map(number => Number(number));

    setTectUserId(tech);

    const SelectedEqKey = selectedEquip.map((item, index) => {
      return item.equipment_type;
    });

    const selectedEquipmentIds = eqData
      .filter(item => SelectedEqKey.includes(item.equipment_type))
      .map(item => item.equipment_id);
    const EqId = selectedEquipmentIds.map(number => String(number));
    setEqId(EqId);
  }, [eqData, selectedEquip, selectedTech, selectedWork]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getWorkOrderTech(cID);

        const res1 = await getWorkOrderWorkFlow(cID);
        const res2 = await getWorkOrderEquip(cID);

        if (res || res1 || res2) {
          setTech(res);
          setWork(res1);
          setEqData(res2);
          // const EquipKeyData = res2.map((item, index) => {
          //   return item.equipment_type;
          // });
          // const UpdatedEquip = equipKey.filter(item =>
          //   EquipKeyData.includes(item.key),
          // );
          setEquipments(res2);
        }
      } catch (error) {}
    };

    fetchData();
  }, [cID, equipKey]);

  // const handleConform = async () => {
  //   const user = await getUserFromStorageAsync(Strings.EMPID);
  //   const Today = new Date();
  //   const data = {
  //     workorder_id: `${cID}`,
  //     workorders_workflow: woWf,
  //     technician_code: techUserId[0],
  //     equipments: eqId,
  //   };

  //   const network = await InternetConnectionCheck();

  //   if (network) {
  //     const responseData = await CreateDuplicateAsyn(data);

  //     if (responseData?.success === true) {
  //       await DbWorkOrderDuplicate(
  //         responseData?.data?.WorkOrderData?.data,
  //         cID,
  //       );

  //       await insertWorkflowData(responseData?.data?.workflowData);
  //       //  await insertEquipmentDuplicateWoCreate(
  //       //   responseData?.data?.equipmentsResponse,
  //       //   0,
  //       //   '',
  //       //   responseData?.data?.WorkOrderData?.data?.work_order_id,
  //       //   null,
  //       //  );

  //       await insertEquipmentDuplicateWoCreate(
  //         responseData?.data?.equipmentsResponse || [],
  //         [{transaction_id: 0}], // Ensure proper format
  //         '',
  //         responseData?.data?.WorkOrderData?.data?.work_order_id || 0,
  //         null,
  //       );

  //       //  export const insertEquipment = async (
  //       //   item,
  //       //   transID,
  //       //   technician,
  //       //   workorder,
  //       //   workOrderWorkflowid,
  //       // )

  //       // let newdata = await insertData(
  //       //   selectedWork,
  //       //   responseData?.data?.workorderResponse?.work_order_id,
  //       //   user,
  //       //   Today,
  //       // );

  //       await insertWorkflowData(responseData?.data?.workflowData);
  //       //  await insertEquipmentDuplicateWoCreate(
  //       //   responseData?.data?.equipmentsResponse,
  //       //   0,
  //       //   '',
  //       //   responseData?.data?.WorkOrderData?.data?.work_order_id,
  //       //   null,
  //       //  );

  //       await insertEquipmentDuplicateWoCreate(
  //         responseData?.data?.equipmentsResponse || [],
  //         [{transaction_id: 0}], // Ensure proper format
  //         '',
  //         responseData?.data?.WorkOrderData?.data?.work_order_id || 0,
  //         null,
  //       );

  //       //  export const insertEquipment = async (
  //       //   item,
  //       //   transID,
  //       //   technician,
  //       //   workorder,
  //       //   workOrderWorkflowid,
  //       // )

  //       // let newdata = await insertData(
  //       //   selectedWork,
  //       //   responseData?.data?.workorderResponse?.work_order_id,
  //       //   user,
  //       //   Today,
  //       // );

  //       handleDuplicateModal();

  //       SubNavigation({
  //         to: TOP_TABS_NAVIGATION,
  //         screen: Strings.DETAILS,
  //         params: {
  //           sono: responseData?.data?.WorkOrderData?.data?.work_order_id,
  //           interfacenumber:
  //             responseData?.data?.WorkOrderData?.data?.interface_number,
  //           custNo: responseData?.data?.WorkOrderData?.data?.customer_id,
  //           customerName: responseData?.data?.WorkOrderData?.data?.name,
  //           customerDesc: '',
  //           jobStatus: responseData?.data?.WorkOrderData?.data?.status,
  //           // cookies: params?.cookies,
  //           // attachment: item?.attachments,
  //           woObject: responseData?.data?.WorkOrderData?.data,
  //           duplicateWoData: responseData?.data,
  //         },
  //         navigation: navigation,
  //       });
  //     }
  //   }
  // };

  //   const handleConform = async () => {
  //     setLoading(true)
  // try
  // {    const user = await getUserFromStorageAsync(Strings.EMPID);
  //     const Today = new Date();
  //     const data = {
  //       workorder_id: `${cID}`,
  //       workorders_workflow: woWf,
  //       technician_id: techUserId.map(String),
  //       equipments: eqId,
  //     };

  //     const network = await InternetConnectionCheck();

  //     if (network) {
  //       const responseData = await CreateDuplicateAsyn(data);
  //       console.log(responseData, 'lime273');
  //       console.log(responseData?.data?.work_order_id, 'lineakjsgjhasf');
  //       let newWoId = responseData?.data?.work_order_id;
  //       if (responseData?.success) {
  //         // console.log(responseData.data.work_order_id, 'line272');
  //         let DuplicateRes = await workorderListAsync(newWoId);

  //         DuplicateRes = JSON.parse(DuplicateRes);
  //         console.log(DuplicateRes, 'DuplicateRes');
  //         const respr = await insertOrReplaceBulkObjects(DuplicateRes.data);
  //         console.log(respr, 'line28266');
  //         handleDuplicateModal();

  //         SubNavigation({
  //           to: TOP_TABS_NAVIGATION,
  //           screen: Strings.DETAILS,
  //           params: {
  //             sono: newWoId,
  //             interfacenumber: newWoId,
  //             custNo: cID,
  //             customerName: 'sudheer',
  //             customerDesc: '',
  //             jobStatus: 'To Do',
  //             // cookies: params?.cookies,
  //             // attachment: item?.attachments,
  //             // woObject: responseData?.data?.WorkOrderData?.data,
  //             // duplicateWoData: responseData?.data,
  //           },
  //           navigation: navigation,
  //         });
  //       } else {
  //       }
  //       // if (responseData?.success === true) {
  //       //   await DbWorkOrderDuplicate(
  //       //     responseData?.data?.WorkOrderData?.data,
  //       //     cID,
  //       //   );
  //       //   await insertAssignments(
  //       //     responseData?.data?.WorkOrderData?.data?.assignmentData,
  //       //   );
  //       //   await insertWorkflowDataDuplicate(responseData?.data?.workflowData);
  //       //   await insertEquipmentDuplicateWoCreate(
  //       //     responseData?.data?.equipmentsResponse || [],
  //       //     [{transaction_id: 0}], // Ensure proper format
  //       //     '',
  //       //     responseData?.data?.WorkOrderData?.data?.work_order_id || 0,
  //       //     null,
  //       //   );
  //       //   handleDuplicateModal();

  //       //   SubNavigation({
  //       //     to: TOP_TABS_NAVIGATION,
  //       //     screen: Strings.DETAILS,
  //       //     params: {
  //       //       sono: responseData?.data?.WorkOrderData?.data?.work_order_id,
  //       //       interfacenumber:
  //       //         responseData?.data?.WorkOrderData?.data?.interface_number,
  //       //       custNo: responseData?.data?.WorkOrderData?.data?.customer_id,
  //       //       customerName: responseData?.data?.WorkOrderData?.data?.name,
  //       //       customerDesc: '',
  //       //       jobStatus: responseData?.data?.WorkOrderData?.data?.status,
  //       //       // cookies: params?.cookies,
  //       //       // attachment: item?.attachments,
  //       //       woObject: responseData?.data?.WorkOrderData?.data,
  //       //       duplicateWoData: responseData?.data,
  //       //     },
  //       //     navigation: navigation,
  //       //   });
  //       // }
  //     }}catch(error){

  //     }finally{
  //       setLoading(false)
  //     }
  //   };
  const handleConform = async () => {
    setLoading(true); // Start loading
    try {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const Today = new Date();
      const data = {
        workorder_id: `${cID}`,
        workorders_workflow: woWf,
        technician_id: techUserId.map(String),
        equipments: eqId,
      };

      const network = await InternetConnectionCheck();
      if (network) {
        const responseData = await CreateDuplicateAsyn(data);
        console.log(responseData, 'lime273');

        if (responseData?.success) {
          const newWoId = responseData?.data?.work_order_id;
          console.log(newWoId, 'lineakjsgjhasf');

          const duplicateRes = await workorderListAsync(newWoId);
          const parsedRes = JSON.parse(duplicateRes);
          console.log(parsedRes, 'DuplicateRes');

          const respr = await insertOrReplaceBulkObjects(parsedRes.data);
          console.log(respr, 'line28266');

          handleDuplicateModal();

          SubNavigation({
            to: TOP_TABS_NAVIGATION,
            screen: Strings.DETAILS,
            params: {
              sono: newWoId,
              interfacenumber: newWoId,
              custNo: cID,
              customerName: 'sudheer',
              customerDesc: '',
              jobStatus: 'To Do',
            },
            navigation: navigation,
          });
        } else {
          console.error('Failed to create duplicate work order', responseData);
        }
      } else {
        console.warn('No network connection detected');
      }
    } catch (error) {
      console.error('Error in handleConform:', error);
      // Optionally, show a user-friendly error message
    } finally {
      setLoading(false); // Stop loading
    }
  };

  useEffect(() => {
    if (work.length > 0 || equipments.length > 0 || techn.length > 0) {
      setSelectedWork([...work]);
      setSelectedEquip([...equipments]);
      setSelectedTech([...techn]);
    }
  }, [equipments, equipments.length, techn, techn.length, work]);

  const getMaxWoworkflowId = async () => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT MAX(work_order_workflow_id) AS maxId FROM work_order_workflow',
          [],
          (_tx, result) => {
            if (result.rows.length > 0) {
              const maxWoId = result.rows.item(0).maxId + 1;
              resolve(maxWoId);
            } else {
              resolve(1); // If the table is empty, start with ID 1
            }
          },
          error => {
            reject(error); // Reject if there's an error in the SQL execution
          },
        );
      });
    });
  };

  const getMaxWoworkstepId = async () => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT MAX(work_order_workflow_step_id) AS maxId FROM work_order_workflow_step',
          [],
          (_tx, result) => {
            if (result.rows.length > 0) {
              const maxWoId = result.rows.item(0).maxId + 1;
              resolve(maxWoId);
            } else {
              resolve(1); // If the table is empty, start with ID 1
            }
          },
          error => {
            reject(error); // Reject if there's an error in the SQL execution
          },
        );
      });
    });
  };

  const insertworkorderstep = async (
    workorder_step_id,
    workflowstepitem,
    workorder_workflow_id,
    user,
    Today,
    woId,
  ) => {
    const network = await InternetConnectionCheck();
    insertAndStepForWorkflow(workflowstepitem, workorder_workflow_id, user);
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

    try {
      db.transaction(tx => {
        tx.executeSql(
          'INSERT INTO work_order_workflow_step (work_order_workflow_step_id, work_order_id, workflow_step_id, content_note, attachment_id_list, created_by, modified_by, created_date, modified_date, sponsor_id, work_order_workflow_id, choice_result, step_complete,line_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)',
          [
            workorder_step_id,
            woId,
            workflowstepitem.step_id,
            '',
            [],
            user,
            user,
            Today,
            Today,
            sponsor_id,
            workorder_workflow_id,
            '',
            0,
            0,
          ],
          (_tx, wostep) => {
            tx.executeSql(
              'SELECT * FROM work_order_workflow_step',
              [],
              (_txwos, wostepsselection) => {
                const woflowsteparray = [];

                for (let i = 0; i < wostepsselection.rows.length; i++) {
                  woflowsteparray.push(wostepsselection.rows.item(i));
                }
              },
            );

            if (wostep.rowsAffected > 0) {
              if (network) {
                insertTransactionFun(
                  'work_order_workflow_step',
                  'add',
                  workorder_step_id,
                  true,
                  workorder_step_id,
                );
              }
            }
          },
          error => {},
        );
      });
    } catch (error) {}
  };

  function insertData(selOptions, wono, user, Today) {
    return new Promise(async (resolve, reject) => {
      try {
        const promises = [];
        for (const it of selOptions) {
          let workorder_workflow_id = 0;
          let woworkflowres;
          const network = await InternetConnectionCheck();
          if (network) {
            try {
              woworkflowres = await InsertWorkorderWorkFlow({
                work_order_id: JSON.parse(wono),
                label: it?.workflow_name,
                notes: it?.workflow_name || '',
                workflow_id: it?.workflow_id,
              });

              if (woworkflowres.success) {
                workorder_workflow_id = woworkflowres.data.woworkflowId;
              }
            } catch (error) {}
          } else {
            workorder_workflow_id = getMaxWoworkflowId();
          }
          const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);

          promises.push(
            new Promise((resolve, reject) => {
              db.transaction(
                tx => {
                  tx.executeSql(
                    'INSERT INTO work_order_workflow(workflow_id,work_order_workflow_id, work_order_id, sponsor_id,label_workflow, notes, created_by, created_date) VALUES (?,?,?,?,?,?,?,?)',
                    [
                      it.workflow_id,
                      workorder_workflow_id,
                      wono,
                      sponsor_id,
                      it.workflow_name,
                      it?.note || null,
                      user,
                      Today,
                    ],
                    (_tx, woworkflow) => {
                      if (woworkflow.rowsAffected > 0) {
                        if (network) {
                          insertTransactionFun(
                            'work_order_workflow',
                            'add',
                            workorder_workflow_id,
                            true,
                            workorder_workflow_id,
                          );
                        }
                      }
                      tx.executeSql(
                        'SELECT * FROM workflow_step WHERE workflow_id=?',
                        [it.workflow_id],
                        (_txres, workflowstepresults) => {
                          const workflowsteparray = [];
                          for (
                            let i = 0;
                            i < workflowstepresults.rows.length;
                            i++
                          ) {
                            workflowsteparray.push(
                              workflowstepresults.rows.item(i),
                            );
                          }

                          const promises = workflowsteparray.map(
                            async workflowstepitem => {
                              let workorder_step_id = 0;

                              if (network) {
                                try {
                                  const response = await InsertWorkorderstep({
                                    work_order_id: wono,
                                    workflow_id: workflowstepitem.workflow_id,
                                    step_id: workflowstepitem.step_id,
                                    attachment_list: 0,
                                    content_note: '',
                                    workorder_workflow_id:
                                      workorder_workflow_id,
                                  });

                                  if (response.success) {
                                    workorder_step_id =
                                      response.data.woworkflowstepId;
                                  }
                                } catch (ex) {}
                              } else {
                                workorder_step_id = await getMaxWoworkstepId();
                              }

                              const resultwostep = await insertworkorderstep(
                                workorder_step_id,
                                workflowstepitem,
                                workorder_workflow_id,
                                user,
                                Today,
                                wono,
                              );

                              return resultwostep;
                            },
                          );

                          Promise.all(promises)
                            .then(results => {
                              resolve();
                            })
                            .catch(error => {
                              reject(error);
                            });
                        },
                      );
                    },
                  );
                },
                error => {
                  reject(error);
                },
              );
            }),
          );
        }

        Promise.all(promises)
          .then(() => {
            // setSpinnerSave(false);
            // All tasks completed successfully, navigate here
            navigation.goBack();
            // SubNavigation({
            //   to: TOP_TABS_NAVIGATION,
            //   params: { ...route?.params, isRefresh: true },
            //   navigation: navigation,
            // });
            resolve();
          })
          .catch(error => {
            reject(error);
          });
      } catch (error) {
        reject(error);
      }
    });
  }

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={duplicateModalStatus}>
        <TouchableOpacity
          style={CustomerModalStyles.mainView}
          onPress={() => {
            handleDuplicateModal();
          }}>
          <View>
            <TouchableWithoutFeedback>
              <View style={CustomerModalStyles.viewAlign1(orientation)}>
                <View style={CustomerModalStyles.viewAlign2}>
                  <View style={CustomerModalStyles.viewAlign33(orientation)}>
                    <View style={CustomerModalStyles.fisrtView}>
                      <CustomText
                        txtStyle={CustomerModalStyles.ImageGallerytxt(fontSize)}
                        text={`Duplicate Work Order for #${cID}`}
                      />
                    </View>

                    <View style={{}}>
                      <TouchableOpacity
                        onPress={() => {
                          handleDuplicateModal();
                        }}
                        style={{
                          // backgroundColor: 'orange',
                          height: 40,
                          width: 40,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                        <Icon
                          name={'close'}
                          size={20}
                          style={{height: 20, width: 20, marginBottom: 10}}
                        />
                        {/* <Image
                          source={require(Close)}
                          resizeMode={AttachmentDimensions.RESIZEMODE}
                          style={CustomerModalStyles.closeIcon(iconSize)}
                        /> */}
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.copyNote}>
                    <Text>
                      Please select which sections you would like to copy.
                    </Text>
                  </View>

                  <View style={styles.checkBoxMain}>
                    {/* for workFlows */}

                    <View style={styles.checkBoxView1}>
                      <CheckBox
                        value={selectedWork.length === work.length}
                        onValueChange={value =>
                          setSelectedWork(value ? [...work] : [])
                        }
                        boxType="square"
                        onCheckColor="#fff"
                        onFillColor="#009988"
                        onTintColor="#009988"
                        style={{width: 20, height: 20, marginRight: 5}}
                      />
                      <Text>Workflows</Text>
                    </View>

                    {work.map((item, index) => {
                      return (
                        <View key={index} style={styles.checkBoxView2}>
                          <CheckBox
                            value={selectedWork.includes(item)}
                            onValueChange={value => {
                              const updatedSelection = value
                                ? [...selectedWork, item]
                                : selectedWork.filter(
                                    selected => selected !== item,
                                  );
                              setSelectedWork(updatedSelection);
                            }}
                            boxType="square"
                            onCheckColor="#fff"
                            onFillColor="#009988"
                            onTintColor="#009988"
                            style={{width: 20, height: 20, marginRight: 5}}
                          />
                          <Text>{item.workflow_name}</Text>
                        </View>
                      );
                    })}
                    {/* for Technicians */}

                    <View style={styles.checkBoxView1}>
                      <CheckBox
                        value={selectedTech.length === techn.length}
                        onValueChange={value =>
                          setSelectedTech(value ? [...techn] : [])
                        }
                        boxType="square"
                        onCheckColor="#fff"
                        onFillColor="#009988"
                        onTintColor="#009988"
                        style={{width: 20, height: 20, marginRight: 5}}
                      />
                      <Text>Technicians</Text>
                    </View>
                    <View style={styles.checkBoxView1}>
                      {techn.map((item, index) => {
                        return (
                          <View key={index} style={styles.checkBoxView2}>
                            <CheckBox
                              value={selectedTech.includes(item)}
                              onValueChange={value => {
                                const updatedSelection = value
                                  ? [...selectedTech, item]
                                  : selectedTech.filter(
                                      selected => selected !== item,
                                    );
                                setSelectedTech(updatedSelection);
                              }}
                              boxType="square"
                              onCheckColor="#fff"
                              onFillColor="#009988"
                              onTintColor="#009988"
                              style={{width: 20, height: 20, marginRight: 5}}
                            />
                            <Text>{`${item.first_name} ${item.last_name}`}</Text>
                          </View>
                        );
                      })}
                    </View>
                    {/* for Equipments */}

                    <View style={styles.checkBoxView1}>
                      <CheckBox
                        disabled={false}
                        value={selectedEquip.length === equipments.length}
                        onValueChange={value =>
                          setSelectedEquip(value ? [...equipments] : [])
                        }
                        boxType="square"
                        onCheckColor="#fff"
                        onFillColor="#009988"
                        onTintColor="#009988"
                        style={{width: 20, height: 20, marginRight: 5}}
                      />
                      <Text>Equipments</Text>
                    </View>

                    {equipments.map((item, index) => {
                      return (
                        <View key={index} style={styles.checkBoxView2}>
                          <CheckBox
                            disabled={false}
                            value={selectedEquip.includes(item)}
                            onValueChange={value => {
                              const updatedSelection = value
                                ? [...selectedEquip, item]
                                : selectedEquip.filter(
                                    selected => selected !== item,
                                  );
                              setSelectedEquip(updatedSelection);
                            }}
                            boxType="square"
                            onCheckColor="#fff"
                            onFillColor="#009988"
                            onTintColor="#009988"
                            style={{width: 20, height: 20, marginRight: 5}}
                          />
                          <Text>{item.equipment_type}</Text>
                        </View>
                      );
                    })}

                    <View style={styles.footerViewMedia}>
                      <View>
                        <CustomButton
                          btnStyle={styles.customBtn}
                          IconUrl={CancelIcon}
                          text={Strings.CANCEL}
                          iconStyle={styles.iconStyle}
                          textStyle={styles.buttonText(fontSize)}
                          onClick={() => {
                            handleDuplicateModal();
                          }}
                        />
                      </View>
                      <View
                        style={{
                          position: 'relative',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                        {loading ? (
                          <View>
                            <Text>Loading.....</Text>
                          </View>
                        ) : (
                          // <ActivityIndicator
                          //   size="small"
                          //   color="#ffffff" // Ensure this contrasts with the button background
                          //   style={{
                          //     alignSelf: 'center',
                          //     position: 'absolute', // Ensures the spinner is centered
                          //   }}
                          // />
                          <CustomButton
                            btnStyle={styles.customBtn}
                            IconUrl={SaveIcon}
                            text={Strings.CONFIRM}
                            iconStyle={styles.iconSaveStyle}
                            textStyle={styles.buttonText(fontSize)}
                            onClick={() => {
                              handleConform();
                            }}
                          />
                        )}
                      </View>

                      {/* <View>
                        {loading ? (
                          <ActivityIndicator
                            size="small"
                            color="#ffffff" // Adjust color to match your button style
                            style={{
                              alignSelf: 'center', // Center within the button
                              position: 'absolute', // Ensures it doesn't affect the layout
                            }}
                          />
                        ) : (
                          <CustomButton
                            btnStyle={styles.customBtn}
                            IconUrl={SaveIcon}
                            text={loading ? null : Strings.CONFIRM} // Hide text when loading
                            iconStyle={styles.iconSaveStyle}
                            textStyle={styles.buttonText(fontSize)}
                            onClick={() => {
                              handleConform();
                            }}
                          />
                        )}
                      </View> */}
                    </View>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default DuplicateWoCreationModal;

const styles = StyleSheet.create({
  customBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '96%',
    alignSelf: alignProps.ITEMSCENTER,
    backgroundColor: Colors.inptContainerColor,
    height: 36,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.black,
  },

  iconStyle: {
    tintColor: Colors.black,
    transform: [{rotate: '45deg'}],
  },

  buttonText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    paddingLeft: 10,
  }),

  iconSaveStyle: {
    tintColor: Colors.black,
    width: 20,
    height: 20,
  },

  footerViewMedia: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '77%',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    marginTop: 5,
  },

  copyNote: {
    marginLeft: 20,
  },

  checkBoxMain: {
    display: 'flex',
  },

  checkBoxView1: {
    display: 'flex',
    height: 25,
    justifyContent: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
    marginHorizontal: 2,
  },

  checkBoxView2: {
    display: 'flex',
    height: 25,
    justifyContent: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    left: 15,
    marginVertical: 2,
    marginHorizontal: 2,
  },
});
