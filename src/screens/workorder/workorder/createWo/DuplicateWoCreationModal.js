import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import {CustomerModalStyles} from '../../modals/customermodal/CustomerModalStyles';
import {theme} from '../../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  ModalPositions,
  alignProps,
  creationTypes,
} from '../../../../utils/Values';
// import CustomText from '../../../../components/atoms/CustomText';
import Strings from '../../../../utils/Strings';
import Colors from '../../../../utils/Colors';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {
  getWorkOrderEquip,
  getWorkOrderTech,
  getWorkOrderWorkFlow,
} from '../../../../services/CreateWoService';
// import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {getCustomerDataFromDb} from '../../../../utils/CustomerNameById';
import {fetchDetails} from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import CustomCheckbox from '../../../../utils/CustomCheckbox';
import {generateUuidGlobal} from '../../../../services/Uuid';
import CloseIcon from '../../../../assets/Images/CloseOverlay.svg';
import SaveIcon from '../../../../assets/Images/save.svg';
import CheckMarkFilledIcon from '../../../../assets/Images/CheckmarkFilled.svg';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { useLoginDetailsStore } from '../../../../store/globalStore';
import DynamicButton from '../../../../components/DynamicButton';
import { moderateScale, scale } from '../../../../utils/Responsive';
import { work_order_test_ids, utils_shared_test_ids } from '../../../../utils/AutomationTestId';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const DuplicateWoCreationModal = ({
  handleDuplicateModal,
  duplicateModalStatus,
  cID, //workorderId
  interfaceNo,
  navigation,
  customerId,
}) => {
  // const {fontSize} = useFontSize();
  const iconSizeValue = 20;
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
    const workflowIDs = selectedWork.map(item =>item?.workflow_id);
    const stringArray = workflowIDs.map(number =>
      String(MathTruncHandler(number)),
    );
    setWoWf(stringArray);
    const techIDs = selectedTech.map(item => item?.technician_code);
    const tech = techIDs.map(number => String(number));

    setTectUserId(tech);

    const updatedEqId = selectedEquip.map(selected =>
      MathTruncHandler(selected.equipment_id),
    );
    setEqId(updatedEqId);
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
          setEquipments(res2);
        }
      } catch (error) {}
    };

    fetchData();
  }, [cID]);

  const toggleWork = item => {
    const value = !selectedWork.includes(item);
    const updatedSelection = value
      ? [...selectedWork, item]
      : selectedWork.filter(selected => selected !== item);
    setSelectedWork(updatedSelection);
  };

  const toggleTech = item => {
    const value = !selectedTech.includes(item);
    const updatedSelection = value
      ? [...selectedTech, item]
      : selectedTech.filter(selected => selected !== item);
    setSelectedTech(updatedSelection);
  };

  const toggleEquip = item => {
    const value = !selectedEquip.includes(item);
    const updatedSelection = value
      ? [...selectedEquip, item]
      : selectedEquip.filter(selected => selected !== item);
    setSelectedEquip(updatedSelection);
  };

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
      const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
      const uuidNo = await generateUuidGlobal();
      const data = {
        workorder_id: MathTruncHandler(`${cID}`),
        workflowIds: woWf,
        technician_code: techUserId.map(String),
        equipments: eqId,
        uuid: uuidNo,
      };

      const res = {
        WorkOrderDetails: await fetchDetails(data?.workorder_id, customerId, interfaceNo),
      };

        const workOrderDetails = {
          sono: data?.workorder_id,
          interfacenumber: interfaceNo,
          custNo: customerId,
          customerName: '',
          customerDesc: '',
          attachment: [],
          woObject: res.WorkOrderDetails,
        };

        handleDuplicateModal();

        SubNavigation({
          to: 'CreateWorkOrderUi',
          params: {
            ...workOrderDetails,
            type: 'Edit',
            creation_type: creationTypes.DUPLICATE,
            techIds: data?.technician_code,
            equipIds: data?.equipments,
            workflowIds: woWf,
          },
          navigation: navigation,
        });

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
              <View>
                {/* <View style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingHorizontal:scale(4)}}> */}
                {/* <View style={styles.header}> */}
                  {/* Shrinks so a title wrapped by the text size leaves the close button on screen. */}
                  {/* <View style={{flexShrink: 1}}> */}
                    {/* <CustomText */}
                      {/* // txtStyle={CustomerModalStyles.ImageGallerytxt(fontSize)} */}
                      {/* txtStyle={[ */}
                        {/* CustomerModalStyles.ImageGallerytxt(fontSize), */}
                        {/* styles.headerText, */}
                      {/* ]} */}
                      {/* text={`Duplicate Work Order for #${interfaceNo ? interfaceNo : cID}`} */}
                    {/* /> */}
                  {/* </View> */}
             

                {/* <View> */}
                  {/* <Pressable disabled={loading} */}
                    {/* testID={work_order_test_ids.duplicate_wo_modal_close} */}
                    {/* accessible={true} */}
                    {/* accessibilityLabel={work_order_test_ids.duplicate_wo_modal_close} */}
                    {/* onPress={() => { */}
                      {/* handleDuplicateModal(); */}
                    {/* }} */}
                    {/* style={ */}
                      {/* { */}
                        {/* height: 30, */}
                        {/* width: 30, */}
                        {/* justifyContent: 'center', */}
                        {/* alignItems: 'center', */}
                      {/* } */}
                    {/* }> */}
                      {/* <View> */}
                        {/* <CloseIcon width={theme.iconSize.sm} height={theme.iconSize.sm} /> */}
                      {/* </View> */}
                  {/* </Pressable> */}
                {/* </View> */}
              {/* </View> */}
                <ModalHeader
                  title={`Duplicate Work Order for #${interfaceNo ? interfaceNo : cID}`}
                  numberOfLines={2}
                  onClose={handleDuplicateModal}
                  closeDisabled={loading}
                  closeTestID={work_order_test_ids.duplicate_wo_modal_close}
                  closeIcon={
                    <CloseIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
                  }
                  inset={{top: 4, horizontal: 0}}
                  radius={5}
                  style={styles.modalHeaderBar}
                />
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
                          testID={utils_shared_test_ids.custom_checkbox('duplicate_wo_select_all_workflows')}
                          value={selectedWork.length === work.length}
                          onValueChange={value =>
                            setSelectedWork(value ? [...work] : [])
                          }
                        />
                      </View>

                      <Pressable
                        testID={work_order_test_ids.duplicate_wo_select_all_workflows_label}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.duplicate_wo_select_all_workflows_label}
                        onPress={() =>
                          setSelectedWork(
                            selectedWork.length === work.length ? [] : [...work],
                          )
                        }>
                        <Text style={{marginLeft: 8}}>Workflows</Text>
                      </Pressable>
                    </View>
                  ) : (
                    ''
                  )}

                  {work.map((item, index) => {
                    return (
                      <View key={index} style={styles.checkBoxView2}>
                        <View style={{flexDirection: 'row'}}>
                          <CustomCheckbox
                            testID={utils_shared_test_ids.custom_checkbox(`duplicate_wo_workflow_${item?.workflow_id ?? index}`)}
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
                          <Pressable
                            testID={work_order_test_ids.duplicate_wo_workflow_label(item?.workflow_id ?? index)}
                            accessible={true}
                            accessibilityLabel={work_order_test_ids.duplicate_wo_workflow_label(item?.workflow_id ?? index)}
                            style={{flex: 1}}
                            onPress={() => toggleWork(item)}>
                            <Text style={{marginLeft: 8, flexWrap: 'wrap'}}>
                              {item.workflow_name}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                  {/* for Technicians */}

                  <View style={styles.checkBoxView1}>
                    <View>
                      <CustomCheckbox
                        testID={utils_shared_test_ids.custom_checkbox('duplicate_wo_select_all_technicians')}
                        value={selectedTech.length === techn.length}
                        onValueChange={value =>
                          setSelectedTech(value ? [...techn] : [])
                        }
                      />
                    </View>

                    <Pressable
                      testID={work_order_test_ids.duplicate_wo_select_all_technicians_label}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.duplicate_wo_select_all_technicians_label}
                      onPress={() =>
                        setSelectedTech(
                          selectedTech.length === techn.length ? [] : [...techn],
                        )
                      }>
                      <Text style={{marginLeft: 8}}>Technicians</Text>
                    </Pressable>
                  </View>

                  {techn.map((item, index) => {
                    return (
                      <View key={index} style={styles.checkBoxView2}>
                        <View
                          style={{
                            flexDirection: 'row',
                          }}>
                          <CustomCheckbox
                            testID={utils_shared_test_ids.custom_checkbox(`duplicate_wo_technician_${item?.technician_code ?? index}`)}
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

                          <Pressable
                            testID={work_order_test_ids.duplicate_wo_technician_label(item?.technician_code ?? index)}
                            accessible={true}
                            accessibilityLabel={work_order_test_ids.duplicate_wo_technician_label(item?.technician_code ?? index)}
                            style={{flexShrink: 1}}
                            onPress={() => toggleTech(item)}>
                            <Text
                              style={{
                                marginLeft: 8,
                              }}>{`${item.name}`}</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}

                  {/* for Equipments */}

                  {selectedEquip?.length > 0 || equipments?.length > 0 ? (
                    <View style={styles.checkBoxView1}>
                      <View>
                        <CustomCheckbox
                          testID={utils_shared_test_ids.custom_checkbox('duplicate_wo_select_all_equipment')}
                          disabled={false}
                          value={selectedEquip.length === equipments.length}
                          onValueChange={value =>
                            setSelectedEquip(value ? [...equipments] : [])
                          }
                        />
                      </View>

                      <Pressable
                        testID={work_order_test_ids.duplicate_wo_select_all_equipment_label}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.duplicate_wo_select_all_equipment_label}
                        onPress={() =>
                          setSelectedEquip(
                            selectedEquip.length === equipments.length
                              ? []
                              : [...equipments],
                          )
                        }>
                        <Text style={{marginLeft: 8}}>Equipment</Text>
                      </Pressable>
                    </View>
                  ) : (
                    ''
                  )}

                  {equipments.map((item, index) => {
                    return (
                      <View key={index} style={styles.equipCard}>
                        <CustomCheckbox
                          testID={utils_shared_test_ids.custom_checkbox(`duplicate_wo_equipment_${item?.equipment_id ?? index}`)}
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
                        <Pressable
                          testID={work_order_test_ids.duplicate_wo_equipment_card(item?.equipment_id ?? index)}
                          accessible={true}
                          accessibilityLabel={work_order_test_ids.duplicate_wo_equipment_card(item?.equipment_id ?? index)}
                          style={styles.equipCardContent}
                          onPress={() => toggleEquip(item)}>
                          <Text style={styles.equipType}>{item.equipment_type}</Text>
                          {item.model_number ? (
                            <Text style={styles.equipSubText}>Model : {item.model_number}</Text>
                          ) : null}
                          {item.serial_number ? (
                            <Text style={styles.equipSubText}>Serial : {item.serial_number}</Text>
                          ) : null}
                        </Pressable>
                      </View>
                    );
                  })}
                </ScrollView>
                <View style={styles.footerViewMedia}>
                  {/* <View style={{width: '50%'}}>
                    <Pressable
                      style={[styles.customBtn, loading && {opacity: 0.6}]}
                      onPress={handleDuplicateModal}
                      disabled={loading}>
                      <Text style={styles.buttonText(fontSize)}>
                        {Strings.CANCEL}
                      </Text>
                      <CloseMainIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    </Pressable>
                  </View>
                  <View
                    style={{
                      position: 'relative',
                      justifyContent: 'center',
                      alignItems: 'center',
                      width: '50%',
                    }}>
                    <Pressable
                      style={styles.customBtn}
                      onPress={handleConform}
                      disabled={loading} // optional: disable while loading
                    >
                      {loading ? (
                        <ActivityIndicator
                          size="small"
                          color={Colors.blue7} // change color as needed
                          style={{marginLeft: 8}} // optional spacing
                        />
                      ) : (
                        <View style={{flexDirection: 'row'}}>
                          <Text style={styles.buttonText(fontSize)}>
                            {Strings.CONFIRM}
                          </Text>
                          <SaveIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </View>
                      )}
                    </Pressable>
                  </View> */}

                  <DynamicButton
                    testID={work_order_test_ids.duplicate_wo_modal_cancel_button}
                    title={Strings.CANCEL}
                    Icon={CloseMainIcon}
                    btnSizeValue={iconSizeValue}
                    disabled={loading}
                    onPress={handleDuplicateModal}
                  />

                    <DynamicButton
                      testID={work_order_test_ids.duplicate_wo_modal_confirm_button}
                      title={Strings.CONFIRM}
                      Icon={CheckMarkFilledIcon}
                      btnSizeValue={iconSizeValue}
                      loading={loading}
                      onPress={handleConform}
                    />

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
  // Red header bar, pulled up over the card's paddingTop 4
  // (CustomerModalStyles.viewAlign2) so it runs edge to edge.
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -4,
    marginBottom: 6,
    paddingHorizontal: scale(4),
    paddingBottom: 4,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  modalHeaderBar: {
    marginBottom: 6,
  },
  btn: {
    borderRadius: moderateScale(8),
    borderWidth: 1,
    borderColor: Colors.gray4,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    width: '45%',
    height: 37,
  },

  btnText: {
    fontSize: theme.fontSize.sm,
    fontFamily:
      theme.fontFamily.medium,
  },

  buttonText: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    letterSpacing: theme.letterSpacing.wider,
    fontSize: theme.fontSize.sm,
  }),

  footerViewMedia: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '77%',
    flexWrap: 'wrap',
    rowGap: 8,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignSelf: 'center',
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.white,
    marginTop: 5,
    paddingBottom: 10,
  },

  copyNote: {
    paddingHorizontal: 18
  },

  checkBoxMain: {
    display: 'flex',
    paddingLeft: 4,
  },

  checkBoxView1: {
    display: 'flex',
    minHeight: 25,
    justifyContent: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    left:15,
  },

  checkBoxView2: {
    display: 'flex',
    minHeight: 25,
    justifyContent: 'flex-start',
    flexDirection: 'row',
    alignItems: 'flex-start',
    left: 40,
    marginTop: 10,
    paddingRight: 50,
  },

  equipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(6),
    padding: moderateScale(8),
    marginTop: 8,
    marginRight: 16,
    marginLeft: 36,
    backgroundColor: Colors.white,
  },

  equipCardContent: {
    flex: 1,
    marginLeft: 8,
  },

  equipType: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
  },

  equipSubText: {
    // color: Colors.gray4,
    fontSize: theme.fontSize.sm,
    // marginTop: 2,
    fontFamily:theme.fontFamily.regular
  },
});
