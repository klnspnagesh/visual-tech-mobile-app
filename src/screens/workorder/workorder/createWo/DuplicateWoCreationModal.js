import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import {CustomerModalStyles} from '../../modals/customermodal/CustomerModalStyles';
import {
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
import {
  CreateDuplicateAsyn,
  createOfflineDuplicateWorder,
  insertAssignmentDataDuplicate,
  insertEquipmentDataDuplicate,
  insertWorkFlowDataDuplicate,
  insertWorkoredrDataDuplicate,
} from '../../../../services/CustomerService';

import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';

import Icon from 'react-native-vector-icons/Ionicons';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {workorderListAsync} from '../../../../services/AuthService';
import insertOrReplaceBulkObjects from '../../../../sqlDatabase/DownloadWoData';
import {getCustomerDataFromDb} from '../../../../utils/CustomerNameById';
import {fetchDetails} from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import CustomCheckbox from '../../../../utils/CustomCheckbox';
import {generateUuidGlobal} from '../../../../services/Uuid';

const CancelIcon = require('../../../../assets/Images/AddMain.png');
const SaveIcon = require('../../../../assets/Images/saveLarge.png');

const DuplicateWoCreationModal = ({
  handleDuplicateModal,
  duplicateModalStatus,
  cID, //workorderId
  interfaceNo,
  navigation,
  customerId,
}) => {
  const {fontSize} = useFontSize();
  const [work, setWork] = useState([]);
  const [customerDetails, setCustomerDetails] = React.useState(null);
  const [selectedWork, setSelectedWork] = useState([]);

  const [techn, setTech] = useState([]);
  const [selectedTech, setSelectedTech] = useState([]);
  const [techUserId, setTectUserId] = useState(null);
  const [loading, setLoading] = useState(false);

  const [woWf, setWoWf] = useState(
    selectedWork.map((item, _index) => {
      return item?.work_order_workflow_id;
    }),
  );

  const [equipments, setEquipments] = useState([]);
  const [eqData, setEqData] = useState([]);
  const [selectedEquip, setSelectedEquip] = useState([]);
  const [eqId, setEqId] = useState([]);

  const orientation = HandleModeChange();

  useEffect(() => {
    const workflowIDs = selectedWork.map(item => item.work_order_workflow_id);
    const stringArray = workflowIDs.map(number => String(Math.trunc(number)));
    setWoWf(stringArray);
    const techIDs = selectedTech.map(item => item?.id);
    const tech = techIDs.map(number => String(number));

    setTectUserId(tech);

    const updatedEqId = selectedEquip.map(selected =>
      Math.trunc(selected.equipment_id),
    );
    setEqId(updatedEqId);
  }, [eqData, selectedEquip, selectedTech, selectedWork]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getWorkOrderTech(cID);
        console.log(res, 'getWorkOrderTech', cID);

        const res1 = await getWorkOrderWorkFlow(cID);
        const res2 = await getWorkOrderEquip(cID);

        if (res || res1 || res2) {
          setTech(res);
          setWork(res1);
          setEqData(res2);
          setEquipments(res2);
        }
      } catch (error) {}
    };

    fetchData();
  }, [cID]);

  const getcustName = async () => {
    const customerNameFromDb = await getCustomerDataFromDb(customerId);
    setCustomerDetails(customerNameFromDb);
  };

  React.useEffect(() => {
    getcustName();
  }, []);

  const handleConform = async () => {
    if (techUserId.length === 0) {
      Alert.alert(
        'Technician Required',
        'You must select at least one technician before duplicating the work order.',
      );
      return;
    }
    setLoading(true);
    try {
      const user = await getUserFromStorageAsync(Strings.EMPID);

      const uuidNo = await generateUuidGlobal();
      const data = {
        workorder_id: Math.trunc(`${cID}`),
        workorders_workflow: woWf,
        technician_code: techUserId.map(String),
        equipments: eqId,
        uuid: uuidNo,
      };

      console.log(data, 'handleConformDuplicateD');

      const network = await InternetConnectionCheck();
      console.log('handleConform999t', data);
      if (network) {
        const responseData = await CreateDuplicateAsyn(data);
        console.log(responseData, 'responseData999tCreateDuplicateAsyn');
        if (responseData?.success) {
          const newWoId =
            responseData?.data?.WorkOrderData?.data?.work_order_id;
          const newInterfaceNo =
            responseData?.data?.WorkOrderData?.data?.interface_number;
          const duplicateRes = await workorderListAsync(newWoId);

          const parsedRes = duplicateRes;

          const respr = await insertOrReplaceBulkObjects(parsedRes.data);

          const res = {
            WorkOrderDetails: await fetchDetails(user, newWoId, customerId),
          };

          const workOrderDetails = {
            sono: newWoId,
            interfacenumber: newInterfaceNo,
            custNo: customerId,
            customerName: '',
            customerDesc: '',
            jobStatus: 'To Do',
            attachment: [],
            woObject: res.WorkOrderDetails,
          };

          console.log(workOrderDetails, 'workOrderDetails999t');

          if (respr) {
            handleDuplicateModal();

            SubNavigation({
              to: 'CreateWorkOrderUi',
              params: {...workOrderDetails, type: 'Edit', uuid_id: newWoId},
              navigation: navigation,
            });
          }
        } else {
          /* empty */
        }
      } else {
        const responseData = await createOfflineDuplicateWorder(data);
        const insertIntoWorkorderTable = await insertWorkoredrDataDuplicate(
          responseData?.data?.WorkOrderData?.data,
        );
        const insertIntoAssignmentTable = await insertAssignmentDataDuplicate(
          responseData?.data?.WorkOrderData?.data?.assignmentData,
        );
        const insertIntoWrokflowTable = await insertWorkFlowDataDuplicate(
          responseData?.data?.workflowData,
        );
        const insertIntoEquipmentTable = await insertEquipmentDataDuplicate(
          responseData?.data?.EquipmentsResponse,
        );
        console.log(insertIntoWrokflowTable, 'responseData999t');
        if (responseData?.success) {
          const newWoId =
            responseData?.data?.WorkOrderData?.data?.work_order_id;
          const newInterfaceNo =
            responseData?.data?.WorkOrderData?.data?.interface_number;

          const res = {
            WorkOrderDetails: await fetchDetails(user, newWoId, customerId),
          };

          const workOrderDetails = {
            sono: newWoId,
            interfacenumber: newInterfaceNo,
            custNo: customerId,
            customerName: '',
            customerDesc: '',
            jobStatus: 'To Do',
            attachment: [],
            woObject: res.WorkOrderDetails,
          };

          handleDuplicateModal();

          SubNavigation({
            to: 'CreateWorkOrderUi',
            params: {...workOrderDetails, type: 'Edit', uuid_id: newWoId},
            navigation: navigation,
          });
        } else {
          /* empty */
        }
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (work.length > 0 || equipments.length > 0 || techn.length > 0) {
      setSelectedWork([...work]);
      setSelectedEquip([...equipments]);
      setSelectedTech([...techn]);
    }
  }, [equipments, equipments.length, techn, techn.length, work]);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={duplicateModalStatus}>
        <View style={CustomerModalStyles.mainView}>
          <View style={CustomerModalStyles.viewAlign1(orientation)}>
            <View style={CustomerModalStyles.viewAlign2(orientation)}>
              <View style={CustomerModalStyles.viewAlign33(orientation)}>
                <View style={CustomerModalStyles.fisrtView(orientation)}>
                  <CustomText
                    txtStyle={CustomerModalStyles.ImageGallerytxt(fontSize)}
                    text={`Duplicate Work Order for #${interfaceNo}`}
                  />
                </View>

                <View style={{}}>
                  <TouchableOpacity
                    onPress={() => {
                      handleDuplicateModal();
                    }}
                    style={{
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
                <ScrollView style={{maxHeight: 250}}>
                  {selectedWork?.length > 0 || work?.length > 0 ? (
                    <View style={styles.checkBoxView1}>
                      <View>
                        <CustomCheckbox
                          value={selectedWork.length === work.length}
                          onValueChange={value =>
                            setSelectedWork(value ? [...work] : [])
                          }
                        />
                      </View>

                      <Text style={{marginLeft: 8}}>Workflows</Text>
                    </View>
                  ) : (
                    ''
                  )}

                  {work.map((item, index) => {
                    return (
                      <View key={index} style={styles.checkBoxView2}>
                        <View style={{flexDirection: 'row'}}>
                          <CustomCheckbox
                            value={selectedWork.includes(item)}
                            onValueChange={value => {
                              const updatedSelection = value
                                ? [...selectedWork, item]
                                : selectedWork.filter(
                                    selected => selected !== item,
                                  );
                              setSelectedWork(updatedSelection);
                            }}
                          />
                          <View style={{width: '87%'}}>
                            <Text numberOfLines={1} style={{marginLeft: 8}}>
                              {item.workflow_name}
                            </Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                  {/* for Technicians */}

                  <View style={styles.checkBoxView1}>
                    <View>
                      <CustomCheckbox
                        value={selectedTech.length === techn.length}
                        onValueChange={value =>
                          setSelectedTech(value ? [...techn] : [])
                        }
                      />
                    </View>

                    <Text style={{marginLeft: 8}}>Technicians</Text>
                  </View>

                  {techn.map((item, index) => {
                    return (
                      <View key={index} style={styles.checkBoxView2}>
                        <View
                          style={{
                            flexDirection: 'row',
                          }}>
                          <CustomCheckbox
                            value={selectedTech.includes(item)}
                            onValueChange={value => {
                              const updatedSelection = value
                                ? [...selectedTech, item]
                                : selectedTech.filter(
                                    selected => selected !== item,
                                  );
                              setSelectedTech(updatedSelection);
                            }}
                          />

                          <Text
                            style={{
                              marginLeft: 8,
                            }}>{`${item.name}`}</Text>
                        </View>
                      </View>
                    );
                  })}

                  {/* for Equipments */}

                  {selectedEquip?.length > 0 || equipments?.length > 0 ? (
                    <View style={styles.checkBoxView1}>
                      <View>
                        <CustomCheckbox
                          disabled={false}
                          value={selectedEquip.length === equipments.length}
                          onValueChange={value =>
                            setSelectedEquip(value ? [...equipments] : [])
                          }
                        />
                      </View>

                      <Text style={{marginLeft: 8}}>Equipment</Text>
                    </View>
                  ) : (
                    ''
                  )}

                  {equipments.map((item, index) => {
                    return (
                      <View key={index} style={styles.checkBoxView2}>
                        <View>
                          <CustomCheckbox
                            value={selectedEquip.includes(item)}
                            onValueChange={value => {
                              const updatedSelection = value
                                ? [...selectedEquip, item]
                                : selectedEquip.filter(
                                    selected => selected !== item,
                                  );

                              setSelectedEquip(updatedSelection);
                            }}
                            disabled={false}
                          />
                        </View>

                        <Text style={{marginLeft: 8}}>
                          {item.equipment_type}
                        </Text>
                      </View>
                    );
                  })}
                </ScrollView>
                <View style={styles.footerViewMedia}>
                  <View style={{width: '50%'}}>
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
                      width: '50%',
                    }}>
                    {loading ? (
                      <View>
                        <Text>Loading.....</Text>
                      </View>
                    ) : (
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
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default DuplicateWoCreationModal;

const styles = StyleSheet.create({
  customBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '90%',
    alignSelf: alignProps.ITEMSCENTER,
    // backgroundColor: Colors.inptContainerColor,
    height: 36,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
  },

  iconStyle: {
    tintColor: Colors.black,
    transform: [{rotate: '45deg'}],
    height: 18,
    width: 18,
  },

  buttonText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
  }),

  iconSaveStyle: {
    tintColor: Colors.black,
    width: 18,
    height: 18,
  },

  footerViewMedia: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '77%',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignSelf: 'center',
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    marginTop: 5,
    paddingBottom: 10,
  },

  copyNote: {
    marginLeft: 20,
  },

  checkBoxMain: {
    display: 'flex',
    paddingLeft: 4,
  },

  checkBoxView1: {
    display: 'flex',
    height: 25,
    justifyContent: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },

  checkBoxView2: {
    display: 'flex',
    height: 25,
    justifyContent: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    left: 20,
    marginTop: 10,
  },
});
