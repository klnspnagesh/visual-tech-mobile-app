import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  StyleSheet,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowStyles} from '../../workflow/WorkFlowStyles';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconNames,
  IconSizes,
  JustifyContentProps,
  LettersSpacing,
  SearchDimensions,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import ColorModal from '../../workorderdetails/ColorModal';
import CompleteWoModal from '../../workflow/WorkFlowModals/CompleteWoModal';
import TagNameModal from '../../workorder/modals/tagdeletemodal/TagNameModal';
import {
  deleteWorkFlowAsync,
  getEquipmentWorkFlows,
} from '../../../services/WorkFlowService';

import {
  EquipmentWorkFlows_Values,
  Status,
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import WorkFlowSteps from '../../workflow/WorkFlowSteps';
import Loader from '../../../utils/Loader';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import DeleteWorkFlowModal from '../../workflow/WorkFlowModals/DeleteWorkFlowModal';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import {useFocusEffect} from '@react-navigation/native';
import ErrorMsgModal from '../../workflow/WorkFlowModals/ErrorMsgModal';
import {checkStepRules} from '../../workflow/CheckStepRules';
import {wostatusasync} from '../../../services/WorkOrderService';
import {deleteWorkorderWorkflows} from '../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import WorkflowErrorModal from '../../workflow/WorkFlowModals/WorkflowErrorModal';
import {EventRegister} from 'react-native-event-listeners';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../../services/LocalStorage';
import db from '../../../sqlDatabase/SqliteMainDb';
import moment from 'moment';
import Search from '../../workorder/search/Search';
import {SubNavigation} from '../../../navigation/SubNavigation';
import CustomText from '../../../components/atoms/CustomText';
import {useFontSize} from '../../../components/FontSizeContext';
import {getCustomerDataFromDb} from '../../../utils/CustomerNameById';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../../components/atoms/useIsConnected';

const EquipmentWorkFlows = ({
  route,
  navigation,
  handleWoStatusFun,
  jobStatus,
}) => {
  const {saveFlagForTabRender} = useTabData();
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();
  const sono = EquipmentWorkFlows_Values.Static_SONO;
  const customerNum = EquipmentWorkFlows_Values.Static_custNo;
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [tagViewExpanded, setTagViewExpanded] = React.useState({});
  const [CompleteWoModalVisible, setCompleteWoModalVisible] =
    React.useState(false);
  const [workflows, setworkflows] = React.useState([]);
  const [expandedLabel, setExpandedLabel] = React.useState([]);
  const [workflowsFilter, setworkflowsFilter] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workflowId, setWorkflowId] = React.useState('');
  const [delworkflowId, setdelWorkflowId] = React.useState('');
  const [delworkordWrkflowId, setworkordWrkflowId] = React.useState('');
  const [deleteobj, setdeleteobj] = React.useState('');
  const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] =
    React.useState(false);
  const [search, setSearch] = React.useState('');
  const [workorderwfId] = React.useState('');
  const [workorderworkflowId, setWorkorderworkflowId] = React.useState('');
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagFullName, SetTagFullName] = React.useState({});
  const [workflowData, setWorkflowData] = React.useState({steps: []});
  const [ErrorMsgVisible, setErrorMsgVisible] = React.useState(false);
  const [ErrorMsg, setErrorMsg] = React.useState(null);
  const [requiredSteps, setRequiredSteps] = React.useState([]);
  const [requiredStepsVisible, setRequiredStepsVisibleVisible] =
    React.useState(false);
  const [custNameFromdb, setcustNameFromdb] = React.useState('');

  let orientation = HandleModeChange();

  const handleCheckbox = item => {
    let AttachContentRules = [];
    if (
      item.required === true ||
      (item.required === false && item.resallowNote === false)
    ) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push(EquipmentWorkFlows_Values.Note_Required);
    }
    if (
      item.required === true ||
      (item.required === false && item.resallowAttachment === false)
    ) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push(EquipmentWorkFlows_Values.Attachment_Required);
    }
    if (
      item.required === true ||
      (item.required === false && item.resallowCustomerView === false)
    ) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push(
        EquipmentWorkFlows_Values.Customer_Share_Required,
      );
    }
    if (item.required === true || item.required === false) {
      if (
        item.type === EquipmentWorkFlows_Values.Add_Input_Field &&
        item.content_note === ''
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Value_Required);
      } else if (
        item.type === EquipmentWorkFlows_Values.Create_Equipment &&
        item.content_note === ''
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Value_Required);
      } else if (
        item.type === EquipmentWorkFlows_Values.Create_Drop_Down &&
        item.choice_result === ''
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
      } else if (
        item.type === EquipmentWorkFlows_Values.YesNo_Selection &&
        item.choice_result === ''
      ) {
        setErrorMsgVisible(!ErrorMsgVisible);
        AttachContentRules.push(EquipmentWorkFlows_Values.Choice_Required);
      }
    }

    setErrorMsg(AttachContentRules);
  };

  const getcustName = async () => {
    const customerNameFromDb = await getCustomerDataFromDb(
      route?.params?.equipObj?.customer_id,
    );

    setcustNameFromdb(customerNameFromDb);
  };

  React.useEffect(() => {
    // Alert.alert('eqptworkorders');
    getcustName();
  }, []);

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    setWorkorderworkflowId('');
  };

  const handleNewTagPush = tag => {
    const updatedWorkflows = workflows?.map(workflow => {
      if (workflow.work_order_workflow_id === workorderworkflowId) {
        const updatedTags = [...workflow.tags, tag];
        return {...workflow, tags: updatedTags};
      }
      return workflow;
    });
    setworkflows(updatedWorkflows);
    setWorkorderworkflowId('');
  };

  const handleWorkflowData = (stepName, data, workorderstepId) => {
    setWorkflowData(prevData => ({
      ...prevData,

      [stepName]: {
        content_note: data,
        work_order_step_id: workorderstepId,
      },
    }));
  };

  React.useEffect(() => {
    async function fetchData() {
      try {
        const LocalExpandedLabel = await getUserFromStorageAsync(
          EquipmentWorkFlows_Values.ExpandedLabel,
        );
        setExpandedLabel(LocalExpandedLabel || []);
      } catch (error) {}
    }

    fetchData();
  }, []);

  const toggleIconExpand = async item => {
    let data = [...expandedLabel];

    if (data.includes(item.work_order_workflow_id)) {
      data = data.filter(it => it !== item.work_order_workflow_id);
    } else {
      data.push(item.work_order_workflow_id);
    }

    await saveUserInLocalStorageAsync(
      data,
      EquipmentWorkFlows_Values.ExpandedLabel,
    );

    const LocalExpandedLabel = await getUserFromStorageAsync(
      EquipmentWorkFlows_Values.ExpandedLabel,
    );
    setExpandedLabel(LocalExpandedLabel || data);
  };

  const handleDeleteWorkflow = async it => {
    setdeleteobj(it);
    setdelWorkflowId(it.workflow_id);
    setworkordWrkflowId(it.work_order_workflow_id);
    SetDeleteWorkFlowModalVisible(true, deleteobj);
  };

  const toggleExpands = item => {
    setTagViewExpanded(prevState => ({
      ...prevState,
      [item.workflow_id]: !prevState[item.workflow_id],
    }));
  };

  function fetchEquipmentDetails(equipId) {
    return new Promise((resolve, reject) => {
      db.transaction(
        tx => {
          tx.executeSql(
            'SELECT * FROM work_order_equipment woEquip inner join work_order wo on woEquip.work_order_id =wo.work_order_id Where woEquip.equipment_id=?',
            [equipId],
            async (_, res) => {
              const equipments = [];
              for (let i = 0; i < res.rows.length; i++) {
                equipments.push(res.rows.item(i));
              }

              resolve(equipments);
            },
            (_, error) => {
              reject(error);
            },
          );
        },
        error => {
          reject(error);
        },
        () => {
          // Transaction completed successfully if needed
        },
      );
    });
  }

  const getWorkFlows = React.useCallback(async () => {
    setLoading(true);
    const equipId = route?.params?.equipmentId;
    const res = await fetchEquipmentDetails(equipId);

    setworkflows(res);
    setworkflowsFilter(res);
    setLoading(false);
  }, [route?.params?.equipmentId]);

  const DeleteWorkFlows = React.useCallback(async () => {
    const res = await deleteWorkFlowAsync(
      delworkflowId,
      delworkordWrkflowId,
      sono,
    );

    if (res.success) {
      const result = await deleteWorkorderWorkflows(delworkordWrkflowId);
      if (result) {
        Alert.alert(Strings.DELETESUCCESS);
        const deletedWFArr = workflows.filter(
          item => item.work_order_workflow_id !== delworkordWrkflowId,
        );
        setworkflows(deletedWFArr);
        SetDeleteWorkFlowModalVisible(false);
      }
    }
  }, [delworkflowId, delworkordWrkflowId, sono, workflows]);
  useFocusEffect(
    React.useCallback(() => {
      setServiceId('');
      setEquipmentId('');
      setWorkflowId('');
      getWorkFlows();
    }, [getWorkFlows]),
  );

  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;
    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }
    return chunkedArr;
  }

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };

  const handleTagDeletePush = tagId => {
    const updatedWorkflows = workflows.map(workflow => {
      if (workflow.work_order_workflow_id === workorderworkflowId) {
        const updatedTags = workflow.tags.filter(tag => tag.id !== tagId);
        return {...workflow, tags: updatedTags};
      }
      return workflow;
    });
    setworkflows(updatedWorkflows);
    setWorkorderworkflowId('');
  };

  const setCompleteWoFun = React.useCallback(
    async newJobStatus => {
      if (!workflows && newJobStatus) {
        const res = await wostatusasync(sono, Status.COMPLETED);
        if (res?.success) {
          Alert.alert(EquipmentWorkFlows_Values.WOCompleted);
          handleWoStatusFun(res);
        }
      }

      const result = workflows.map(workflow => {
        const stepsMissing = workflow.Workflows_steps.filter(
          step => step.required && !checkStepRules({item:step , isConnected:isConnected}),
        ).map(step => step.name);

        return {
          work_order_workflow_id: workflow.work_order_workflow_id,
          workflow_name: workflow.workflow_name,
          stepsMissing,
        };
      });

      if (result.some(workflow => workflow?.stepsMissing?.length > 0)) {
        setRequiredSteps(result.filter(r => r.stepsMissing?.length > 0));
        setRequiredStepsVisibleVisible(true);
      } else {
        const res = await wostatusasync(sono, Status.COMPLETED);
        if (res?.success) {
          Alert.alert(EquipmentWorkFlows_Values.WOCompleted);
          handleWoStatusFun(res);
        }
      }
    },
    [handleWoStatusFun, sono, workflows],
  );

  React.useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      EquipmentWorkFlows_Values.eventListener,
      newStatus => {
        setCompleteWoFun(Status.COMPLETED);
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, [setCompleteWoFun]);

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...workflowsFilter].filter(
          item =>
            item?.equipment_type
              ?.toString()
              .toLowerCase()
              .includes(lowercaseText) ||
            item?.work_order_id
              ?.toString()
              ?.toLowerCase()
              .includes(lowercaseText),
          // item?.model_number?.toLowerCase().includes(lowercaseText),
          // item?.model_number?.some(tag =>
          //   tag.name?.toLowerCase().includes(lowercaseText),
          //     ),
        )
      : workflowsFilter;
    setworkflows(searchResults);
    setSearch(text);
  };

  return (
    <ScrollView style={WorkFlowStyles.mainView}>
      {loading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View>
          <Search
            onChangeText={text => searchFilterFunction(text)}
            placeholder={Strings.SEARCH}
            value={search}
            width={SearchDimensions.WIDTH}
            height={SearchDimensions.HEIGHT}
            backgroundColor={Colors.searchbgColor}
            inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
            borderBottomWidth={2}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
          />
          {workflows?.length > 0 ? (
            <View style={{marginTop: 5, flex: 1}}>
              {workflows.map((it, index) => (
                <TouchableOpacity
                  style={{width: '100%'}}
                  onPress={() => {
                    saveFlagForTabRender(true);
                    SubNavigation({
                      to: TOP_TABS_NAVIGATION,
                      screen: Strings.DETAILS,
                      params: {
                        sono: it.work_order_id,
                        interfacenumber: it.interface_number,
                        custNo: it.customer_id,
                        customerName:
                          route?.params?.route?.customerName ||
                          route?.params?.custName ||
                          custNameFromdb?.name,
                        // customerName: route?.params?.route?.customerName
                        //   ? route?.params?.route?.customerName
                        //   : route?.params.custName,
                        // customerDesc: item?.note,
                        jobStatus: it.status,
                        // cookies: params?.cookies,
                        // attachment: item?.attachments,
                        // woObject: item,
                        screen: Strings.EQUIPMENTS,
                      },
                      navigation: navigation,
                    });
                  }}>
                  <View style={styles.bordertextView(orientation)}>
                    <View style={styles.nameanddate}>
                      <View
                        style={{
                          flexDirection: 'row',
                          // backgroundColor: 'red',
                          width: '60%',
                          overflow: 'hidden',
                        }}>
                        <View
                          style={{
                            flexDirection: 'row',
                            // backgroundColor: 'red',
                            width: '100%',
                          }}>
                          <View style={{width: 'auto', maxWidth: '50%'}}>
                            <Text
                              numberOfLines={1}
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SMALLMEDIUM,
                                  fontSize,
                                ),
                                color: Colors.black2,
                                letterSpacing: LettersSpacing.NORMAL,
                              }}>
                              {it.name}
                            </Text>
                          </View>

                          <View
                            style={{
                              width: 'auto',
                              maxWidth: '50%',
                              marginLeft: 5,
                            }}>
                            <Text
                              numberOfLines={1}
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SMALLMEDIUM,
                                  fontSize,
                                ),
                                color: Colors.black2,
                                letterSpacing: LettersSpacing.NORMAL,
                              }}>
                              {'#' + it?.interface_number}
                            </Text>
                          </View>
                        </View>
                        {/* <CustomText
                          txtStyle={styles.woNameTextmain(fontSize)}
                          numberOfLines={1}
                          text={it.name}
                        />
                        <CustomText
                          numberOfLines={1}
                          txtStyle={styles.woNameTextsubmain(fontSize)}
                          text={
                            '#dssdsdsdssdsdsdsdsdssd' + it?.interface_number
                          }
                        /> */}
                      </View>

                      <View style={{width: '40%', alignItems: 'flex-end'}}>
                        <Text style={styles.dateView(fontSize)}>
                          {moment(it.created_date).format(
                            'h:mm A [on] MM/DD/YY',
                          )}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.woCustNameandstatusView}>
                      <View style={styles.wocustNameView}>
                        <Text style={styles.customerTextHeading(fontSize)}>
                          <Text style={styles.customerText(fontSize)}>
                            {it?.description}
                          </Text>
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
              <View
                pointerEvents={
                  jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
                }>
                <View style={WorkFlowStyles.bottomView} />
              </View>
            </View>
          ) : (
            <View style={WorkFlowStyles.noWorkFlowsView}>
              <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
                <Text>No Work Orders</Text>
              </View>
            </View>
          )}
          <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
            serviceId={serviceId}
            equipmentId={equipmentId}
            workflowId={workflowId}
            work_order_workflow_id={workorderwfId}
            onNewTagPush={handleNewTagPush}
            workorderworkflowId={workorderworkflowId}
            onNewTagPushWorkFlow={handleNewTagPush}
            handleClearAction={handleClearAction}
          />
          <CompleteWoModal
            handleCompleteWoModal={() => setCompleteWoModalVisible(false)}
            handleWoCloseModal={CompleteWoModalVisible}
            navigation={navigation}
            completeData={workflowData}
          />
          <DeleteWorkFlowModal
            handleDeleteWorkFlowModal={() =>
              SetDeleteWorkFlowModalVisible(false)
            }
            handleDeleteWorkflowCloseModal={DeleteWorkFlowModalVisible}
            DeleteWorkFlowsFun={DeleteWorkFlows}
            navigation={navigation}
            workflow={delworkflowId}
            delobject={deleteobj}
            route={route}
          />
          <WorkflowErrorModal
            handleAddWorkFlowModal={() => setRequiredStepsVisibleVisible(false)}
            handleAddWorkFlowCloseModal={requiredStepsVisible}
            requiredSteps={requiredSteps}
          />
          <TagNameModal
            handleTagNameModal={() => setTagNameModalVisible(false)}
            handleTagNameCloseModal={TagNameModalVisible}
            navigation={navigation}
            tagfullname={TagFullName}
          />
          <DeleteTagModal
            handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
            handleDeleteTagCloseModal={DeleteTagModalVisible}
            navigation={navigation}
            tagname={DeleteTag}
            onHandleTagDeletePush={handleTagDeletePush}
            action={EquipmentWorkFlows_Values.workflow}
          />
          <ErrorMsgModal
            props={() => setErrorMsgVisible(false)}
            props3={ErrorMsgVisible}
            message={ErrorMsg}
          />
        </View>
      )}
    </ScrollView>
  );
};

export default EquipmentWorkFlows;

const styles = StyleSheet.create({
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingVertical: 4,
  },

  woNameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    color: Colors.black2,
    letterSpacing: LettersSpacing.NORMAL,
    marginLeft: 5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    width: (WINDOWWIDTH * 30) / 100,
  }),
  woNameTextmain: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    color: Colors.black2,
    letterSpacing: LettersSpacing.NORMAL,
    marginLeft: 5,
    // width: 'auto',
    width: '100%',
    fontFamily: FontsFamily.SOFIAPROBOLD,
    backgroundColor: 'orange',
  }),
  woNameTextsubmain: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    color: Colors.black2,
    letterSpacing: LettersSpacing.NORMAL,
    marginLeft: 5,
    // width: 'auto',
    width: '100%',
    fontFamily: FontsFamily.SOFIAPROBOLD,
    backgroundColor: 'orange',
  }),
  woCustNameandstatusView: {
    paddingHorizontal: 5,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  wocustNameView: {flexDirection: FlexProps.DIRECTIONROW, marginLeft: 3},
  customerTextHeading: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  }),
  customerText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    width: 170,
    // marginLeft: 5,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPRO,
  }),

  bordertextView: orientation => ({
    // height:
    //   orientation === Varaitions.LANDSCAPE
    //     ? (WINDOWWIDTH * 70) / 100
    //     : (WINDOWHEIGHT * 80) / 100,
    width: orientation === Varaitions.LANDSCAPE ? '97%' : '97%',
    height: 'auto',
    // width: 'auto',
    borderWidth: 1,
    borderColor: 'gray',
    marginTop: 10,
    borderRadius: 4,
    padding: 8,
    // paddingHorizontal: 10,
    alignSelf: 'center',
  }),
  nameanddate: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginRight: 5,
    // backgroundColor: 'green',
    width: '100%',
  },
  dateView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    marginTop: 4,
  }),
});
