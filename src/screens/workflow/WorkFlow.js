import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowStyles} from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {FlexProps, IconNames, IconSizes} from '../../utils/Values';
import Strings from '../../utils/Strings';
import ColorModal from '../workorderdetails/ColorModal';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import {
  // getWorkFlowsAsync,
  deleteWorkFlowAsync,
  getWorkFlowsAsync,
} from '../../services/WorkFlowService';
import {Status, WINDOWHEIGHT} from '../../utils/constants';
import WorkFlowSteps from './WorkFlowSteps';
import Loader from '../../utils/Loader';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import {useFocusEffect} from '@react-navigation/native';
import ErrorMsgModal from './WorkFlowModals/ErrorMsgModal';
import {checkStepRules} from './CheckStepRules';
import {wostatusasync} from '../../services/WorkOrderService';
import {deleteWorkorderWorkflows} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import WorkflowErrorModal from './WorkFlowModals/WorkflowErrorModal';
import {EventRegister} from 'react-native-event-listeners';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
import EquipmentCard from '../equipment/components/EquipmentCard';

const WorkFlow = ({
  route,
  navigation,
  title,
  handleWoStatusFun,
  jobStatus,
  handleNewStatusPush,
}) => {
  const sono = route?.params?.sono;
  const customerNum = route?.params?.custNo;
  // const [JobStatusValue, setJobStatusValue] = React.useState(jobStatus);

  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [tagViewExpanded, setTagViewExpanded] = React.useState({});
  const [CompleteWoModalVisible, setCompleteWoModalVisible] =
    React.useState(false);
  const [workflows, setworkflows] = React.useState([]);
  const [expandedLabel, setExpandedLabel] = React.useState([]);

  const [loading, setLoading] = React.useState(true);
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workflowId, setWorkflowId] = React.useState('');
  const [delworkflowId, setdelWorkflowId] = React.useState('');
  const [delworkordWrkflowId, setworkordWrkflowId] = React.useState('');
  const [deleteobj, setdeleteobj] = React.useState('');
  const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] =
    React.useState(false);
  // const [workorderwfId, setworkorderwfId] = React.useState('');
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

  const handleCheckbox = item => {
    console.log(item, 'line78');
    let AttachContentRules = [];
    if (item.notes.workorder_workflow_step_notes.length === 0) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Note Required');
    }
    if (item.attachment_list.length === 0) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Attachment Required');
    }
    // if (item.required === true && item.resallowCustomerView === false) {
    //   setErrorMsgVisible(!ErrorMsgVisible);
    //   AttachContentRules.push('Customer Share Required');
    // }
    // if (item.required === true || item.required === false) {
    if (item.type === 'Add Input Field' && item.content_note === '') {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Value Required');
    } else if (item.type === 'Create Equipment' && item.content_note === '') {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Value Required');
    } else if (
      item.type === 'Create Drop Down' &&
      (item.choice_result === '' || item.choice_result === null)
    ) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Choice Required');
    } else if (item.type === 'Yes/No Selection' && !item.choice_result) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Choice Required');
    }
    // }

    setErrorMsg(AttachContentRules);
    console.log(ErrorMsg, 'line109');
  };

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    setWorkorderworkflowId('');
  };
  const handleNewTagPush = tag => {
    const updatedWorkflows = workflows?.map(workflow => {
      if (workflow.work_order_workflow_id === workorderworkflowId) {
        const updatedTags = [tag, ...workflow.tags]; // Add the new tag to the front
        return {...workflow, tags: updatedTags};
      }
      return workflow;
    });
    setworkflows(updatedWorkflows);
    setWorkorderworkflowId('');
  };

  // const handleNewTagPush = tag => {
  //   const updatedWorkflows = workflows?.map(workflow => {
  //     if (workflow.work_order_workflow_id === workorderworkflowId) {
  //       const updatedTags = [...workflow.tags, tag];
  //       return {...workflow, tags: updatedTags};
  //     }
  //     return workflow;
  //   });
  //   setworkflows(updatedWorkflows);
  //   setWorkorderworkflowId('');
  // };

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
          'ExpandedLabel',
        );
        setExpandedLabel(LocalExpandedLabel || []); // Set to an empty array if LocalExpandedLabel is undefined or null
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

    await saveUserInLocalStorageAsync(data, 'ExpandedLabel');

    const LocalExpandedLabel = await getUserFromStorageAsync('ExpandedLabel');
    setExpandedLabel(LocalExpandedLabel || data);
  };

  const handleDeleteWorkflow = async it => {
    // const res = await deleteWorkorderWorkflows(it);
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

  //commented code required
  // const getWorkFlows = React.useCallback(async () => {
  //   setLoading(true);
  //   const res = await getWorkFlowsAsync(sono);
  //   // const res = await woresponse(sono);
  //   setworkflows(res?.data?.workorder_workflow);
  //   setLoading(false);
  // }, [sono]);

  const DeleteWorkFlows = React.useCallback(async () => {
    const response = await deleteWorkFlowAsync(
      delworkflowId,
      delworkordWrkflowId,
      sono,
    );

    if (response.success) {
      const res = await deleteWorkorderWorkflows(delworkordWrkflowId);
      if (res) {
        Alert.alert(Strings.DELETESUCCESS);
        const deletedWFArr = workflows.filter(
          item => item.work_order_workflow_id !== delworkordWrkflowId,
        );
        setworkflows(deletedWFArr);
        SetDeleteWorkFlowModalVisible(false);
      }
    }
  }, [delworkflowId, delworkordWrkflowId, sono, workflows]);

  const getWorkFlows = React.useCallback(async () => {
    getWorkFlowsAsync(sono)
      .then(woresult => {
        setworkflows(woresult?.data?.workorder_workflow);
        setLoading(false);
      })
      .catch(error => {});
  }, [sono]);

  //This will be used for Offline functionality in future
  // const getWoResponse = React.useCallback(async () => {
  //   await woresponse(sono)
  //     .then(woresult => {
  //       setworkflows(woresult[0]);
  //       setLoading(false);
  //     })
  //     .catch(error => {});
  // }, [sono]);
  useFocusEffect(
    React.useCallback(() => {
      setServiceId('');
      setEquipmentId('');
      setWorkflowId('');
      // getWoResponse();
      //commented code is required
      getWorkFlows();
      // woworkflowstep();
      // internetConnection ? getWorkFlows() : localdbWorkFlows();
      // localdbWorkFlows();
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

  // const statusFun = React.useCallback(
  //   async jobStatus => {
  //     console.log(jobStatus, 'line295');
  //     if (jobStatus === 'Completed') {
  //       const res = await wostatusasync(sono, jobStatus);
  //       if (res?.success) {
  //         handleNewStatusPush(res);
  //         // handleModal(!modalVisible);
  //         // handleWorkFlowHeaderModal();
  //       }
  //     }
  //   },
  //   [handleNewStatusPush, sono],
  // );

  const setCompleteWoFun = React.useCallback(
    async newJobStatus => {
      console.log(newJobStatus, 'line296');
      console.log('clicked');

      if (!workflows && newJobStatus) {
        console.log(sono, 'line298');
        const res = await wostatusasync(sono, Status.COMPLETED);
        console.log(res, 'line299');
        if (res?.success) {
          console.log(res, 'line300');
          Alert.alert('Workorder completed successfully');
          // setJobStatusValue(jobStatus);
          handleWoStatusFun(res);
        }
      }
      const result = workflows.map(workflow => {
        const stepsMissing = workflow.Workflows_steps.filter(
          step => step.step_required && !checkStepRules(step),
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
          Alert.alert('Workorder completed successfully');
          // setJobStatusValue(jobStatus);
          handleWoStatusFun(res);
        }
      }
    },
    [handleWoStatusFun, sono, workflows],
  );

  React.useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      'EventListener for work order status change',
      newStatus => {
        setCompleteWoFun('Completed');
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, [setCompleteWoFun]);
  return (
    <ScrollView style={WorkFlowStyles.mainView}>
      {loading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View>
          {workflows?.length > 0 ? (
            <View>
              {workflows.map((it, index) => (
                <View
                  key={it.workflow_id}
                  style={
                    workflows.length - 1 === index
                      ? 'white'
                      : // ? WorkFlowStyles.highlightedWorkflow
                        null
                  }>
                  <TouchableOpacity onPress={() => toggleIconExpand(it)}>
                    <View style={WorkFlowStyles.wfnameStyle}>
                      <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                        <View>
                          <Text style={WorkFlowStyles.workflownameView}>
                            {it.workflow_name}
                          </Text>
                        </View>
                        <View>
                          <Text style={WorkFlowStyles.stepsCount}>
                            ({it.work_order_steps?.length})
                          </Text>
                        </View>
                      </View>
                      <View>
                        <Icon
                          name={
                            !expandedLabel.includes(
                              it.work_order_workflow_id,
                            ) === false
                              ? Strings.ARROWUP
                              : Strings.ARROWDOWN
                          }
                          size={IconSizes.LARGE}
                          color={Colors.shadow}
                          style={WorkFlowStyles.iconStyle}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                  <View style={WorkFlowStyles.workorderLabelView}>
                    <View style={WorkFlowStyles.wflabel}>
                      <View>
                        <Text style={WorkFlowStyles.labelText}>
                          {it.work_order_label}
                        </Text>
                      </View>
                      <View style={WorkFlowStyles.addTagView}>
                        <View style={WorkFlowStyles.addTagsecondView}>
                          <TouchableOpacity
                            onPress={() => {
                              setColorModalVisible(true);
                              setWorkflowId(it?.workflow_id);
                              setServiceId(sono);
                              setWorkorderworkflowId(
                                it?.work_order_workflow_id,
                              );
                            }}>
                            <View style={WorkFlowStyles.descTag}>
                              <Text style={WorkFlowStyles.descTagTxt}>
                                {Strings.TAGS}
                              </Text>
                              <Image
                                source={require('../../assets/Images/addround.png')}
                                style={WorkFlowStyles.tagImg}
                              />
                            </View>
                          </TouchableOpacity>
                        </View>

                        <View>
                          <TouchableOpacity
                            onPress={() => handleDeleteWorkflow(it)}>
                            <Icon
                              name={IconNames.TRASH}
                              size={IconSizes.SEMISMALL}
                              color={Colors.red}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                  <View
                    pointerEvents={
                      jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
                    }>
                    <View style={WorkFlowStyles.tagsView}>
                      {it?.tags?.slice(0, 4).map(tagnames => (
                        <TouchableOpacity
                          onLongPress={() => {
                            handlerLongClick(tagnames);
                            setWorkorderworkflowId(it?.work_order_workflow_id);
                          }}
                          onPress={() => handlerClick(tagnames)}>
                          <View
                            style={WoDetailsStyles.tagNameView}
                            key={tagnames?.id}>
                            <Text
                              style={[
                                WoDetailsStyles.tagnameColorStyle,
                                {backgroundColor: tagnames.color},
                              ]}>
                              {tagnames.name && tagnames.name.length > 8
                                ? tagnames.name.substring(0, 8)
                                : tagnames.name || Strings.TAGEMPTY}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                      {it?.tags?.length > 4 &&
                        !tagViewExpanded[it?.workflow_id] && (
                          <TouchableOpacity onPress={() => toggleExpands(it)}>
                            <Image
                              source={require('../../assets/Images/elipsehorizontal.png')}
                              style={WoDetailsStyles.threedots}
                            />
                          </TouchableOpacity>
                        )}
                    </View>

                    {tagViewExpanded[it.workflow_id] && it.tags.length > 4 && (
                      <View style={WorkFlowStyles.tagsexpand}>
                        {chunkArray(it.tags.slice(4), 4).map(
                          (chunk, rowIndex) => (
                            <View
                              key={rowIndex}
                              style={WoDetailsStyles.detailsTags}>
                              {chunk.map(tg => (
                                <TouchableOpacity
                                  onLongPress={() => {
                                    handlerLongClick(tg);
                                    setWorkorderworkflowId(
                                      it?.work_order_workflow_id,
                                    );
                                  }}
                                  onPress={() => handlerClick(tg)}>
                                  <View
                                    style={WoDetailsStyles.tagNameView}
                                    key={tg.id}>
                                    <Text
                                      style={[
                                        WoDetailsStyles.tagnameColorStyle,
                                        {backgroundColor: tg.color},
                                      ]}>
                                      {tg.name && tg.name.length > 8
                                        ? tg.name.substring(0, 8)
                                        : tg.name || Strings.TAGEMPTY}
                                    </Text>
                                  </View>
                                </TouchableOpacity>
                              ))}
                              {rowIndex ===
                                chunkArray(it.tags.slice(4), 4).length - 1 && (
                                <TouchableOpacity
                                  onPress={() => toggleExpands(it)}>
                                  <Icon
                                    name={Strings.CHEVRONUPOUTLINE}
                                    size={IconSizes.MEDIUM}
                                    color={Colors.black2}
                                    style={WoDetailsStyles.chevronUpIcon}
                                  />
                                </TouchableOpacity>
                              )}
                            </View>
                          ),
                        )}
                      </View>
                    )}
                  </View>

                  {expandedLabel.includes(it?.work_order_workflow_id) && (
                    <View style={WorkFlowStyles.labelStyle}>
                      <View>
                        {it?.Equipments?.map((item, eindex) => (
                          <EquipmentCard
                            key={eindex}
                            item={item}
                            index={eindex}
                            navigation={navigation}
                            route={route}
                          />
                        ))}
                      </View>
                      {it.Workflows_steps.map(item => (
                        <View key={item?.name}>
                          <WorkFlowSteps
                            key={item}
                            item={item}
                            route={route}
                            customerNum={customerNum}
                            onChange={handleWorkflowData}
                            handleCheckbox={handleCheckbox}
                            navigation={navigation}
                            workorder_workflow_step_notes={
                              item.notes.workorder_workflow_step_notes
                            }
                            itemEquipmets={it?.Equipments}
                            sono={sono}
                            jobStatus={jobStatus}
                          />

                          <View style={WorkFlowStyles.labelGap} />
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ))}
              <View
                pointerEvents={
                  jobStatus === Status.COMPLETED ? Status.NONE : Status.AUTO
                }>
                <TouchableOpacity onPress={setCompleteWoFun}>
                  <View style={WorkFlowStyles.cmpltBtnMainView}>
                    <View style={WorkFlowStyles.cmpltBtnSubView}>
                      <Icon name={IconNames.CLIPBORD} size={IconSizes.MEDIUM} />
                      <Text style={WorkFlowStyles.dropdownStatusTxt}>
                        {Strings.COMPLETEWORKORDER}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
                <View style={WorkFlowStyles.bottomView} />
              </View>
            </View>
          ) : (
            <View style={WorkFlowStyles.noWorkFlowsView}>
              <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
                <Text>{Strings.NOWORKFLOWS}</Text>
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
            // work_order_workflow_id={workorderwfId}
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
            action={'workflow'}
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

export default WorkFlow;
