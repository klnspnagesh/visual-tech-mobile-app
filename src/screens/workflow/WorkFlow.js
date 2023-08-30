import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Button,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowStyles} from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {IconNames, IconSizes} from '../../utils/Values';
import Strings from '../../utils/Strings';
import ColorModal from '../workorderdetails/ColorModal';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import {
  getWorkFlowsAsync,
  deleteWorkFlowAsync,
} from '../../services/WorkFlowService';
import {Status, WINDOWHEIGHT} from '../../utils/constants';
import WorkFlowSteps from './WorkFlowSteps';
import Loader from '../../utils/Loader';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import {useIsFocused} from '@react-navigation/native';

import ImagePicker from 'react-native-image-crop-picker';
// import TextRecognition from 'react-native-text-recognition';
import Clipboard from '@react-native-clipboard/clipboard';

const DEFAULT_HEIGHT = 500;
const DEFAULT_WITH = 600;
const defaultPickerOptions = {
  cropping: true,
  height: DEFAULT_HEIGHT,
  width: DEFAULT_WITH,
};

const WorkFlow = ({route, navigation}) => {
  const sono = route.params.sono;
  const customerNum = route.params.custNo;
  const JobStatusValue = route.params.jobStatus;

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
  const [workorderwfId, setworkorderwfId] = React.useState('');
  const [workorderworkflowId, setWorkorderworkflowId] = React.useState('');
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagFullName, SetTagFullName] = React.useState({});
  const [workflowData, setWorkflowData] = React.useState({steps: []});

  const [isLoading, setIsLoading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [imgSrc, setImgSrc] = React.useState(null);
  const [text, setText] = React.useState('');

  //the above workflowdata is required

  React.useEffect(() => {
    getUpdatedWF();
  }, [getUpdatedWF]);

  React.useEffect(() => {}, [route.params]);

  const getUpdatedWF = React.useCallback(async () => {
    if (route.params?.screenName) {
      setLoading(true);
      const res = await getWorkFlowsAsync(sono);
      setworkflows(res.data.workorder_workflow);
      setworkorderwfId(res.data.workorder_workflow);
      setLoading(false);
    }
  }, [route.params?.screenName, sono]);

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    setWorkorderworkflowId('');
  };

  // const recognizeTextFromImage = async path => {
  //   setIsLoading(true);

  //   try {
  //     const recognizedText = await TextRecognition.recognize(path);
  //     navigation.navigate('OcrDetail', {resultText: recognizedText});
  //     setText(recognizedText);
  //   } catch (err) {
  //     console.error(err);
  //     setText('');
  //   }

  //   setIsLoading(false);
  //   setProgress(0);
  // };

  // const recognizeFromCamera = async (options = defaultPickerOptions) => {
  //   try {
  //     const image = await ImagePicker.openCamera(options);
  //     setImgSrc({uri: image.path});
  //     await recognizeTextFromImage(image.path);
  //   } catch (err) {
  //     if (err.message !== 'User cancelled image selection') {
  //       console.error(err);
  //     }
  //   }
  // };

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
  // const handleWorkflowData = (stepName, data, workorderstepId, sono) => {
  //   setWorkflowData(prevData => ({
  //     ...prevData,
  //     steps: [
  //       ...prevData.steps,
  //       {
  //         work_order_id: sono,
  //         work_order_step_id: workorderstepId,
  //         content_note: data,
  //       },
  //     ],
  //   }));
  // };

  // const handleWorkflowData = (stepName, data, workorderstepId) => {
  //   setWorkflowData(prevData => ({
  //     steps: [
  //       ...prevData.steps,
  //       {
  //         work_order_id: 1744, // Replace with the actual work order ID
  //         work_order_step_id: workorderstepId,
  //         content_note: data,
  //       },
  //     ],
  //   }));
  // };

  // const handleWorkflowData = (data, workorderstepId, sono) => {
  //   setWorkflowData(prevData => ({
  //     ...prevData,
  //     steps: [
  //       ...prevData.steps,
  //       {
  //         content_note: data,
  //         work_order_step_id: workorderstepId,
  //         work_order_id: sono,
  //       },
  //     ],
  //   }));
  // };

  // const handleWorkflowData = (data, workorderstepId) => {
  //   setWorkflowData(prevData => ({
  //     ...prevData,
  //     steps: [
  //       ...prevData.steps,
  //       {
  //         work_order_id: 1744, // Replace with the actual work order ID
  //         work_order_step_id: workorderstepId,
  //         content_note: data,
  //       },
  //     ],
  //   }));
  // };

  // const handleWorkflowData = (data, workorderstepId) => {
  //   setWorkflowData(prevData => ({
  //     ...prevData,
  //     content_note: data,
  //     work_order_step_id: workorderstepId,
  //   }));
  // };

  const toggleIconExpand = item => {
    let data = [...expandedLabel];
    if (data.includes(item.work_order_workflow_id)) {
      data = data.filter(it => it !== item.work_order_workflow_id);
    } else {
      data.push(item.work_order_workflow_id);
    }
    setExpandedLabel(data);
  };

  const handleDeleteWorkflow = it => {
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

  const getWorkFlows = React.useCallback(async () => {
    setLoading(true);
    const res = await getWorkFlowsAsync(sono);
    setworkflows(res?.data?.workorder_workflow);
    setLoading(false);
  }, [sono]);

  const DeleteWorkFlows = React.useCallback(async () => {
    const res = await deleteWorkFlowAsync(
      delworkflowId,
      delworkordWrkflowId,
      sono,
    );
    if (res.success) {
      Alert.alert(Strings.DELETESUCCESS);
      const deletedWFArr = workflows.filter(
        item => item.work_order_workflow_id !== delworkordWrkflowId,
      );
      setworkflows(deletedWFArr);
      SetDeleteWorkFlowModalVisible(false);
    }
  }, [delworkflowId, delworkordWrkflowId, sono, workflows]);

  React.useEffect(() => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    getWorkFlows();
  }, [getWorkFlows]);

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

  const getWorkflowStepLength = workflow => {
    return workflow.Workflows_steps.length;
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

  return (
    <ScrollView style={WorkFlowStyles.mainView}>
      {loading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View>
          {console.log(workflowData, 'Nageshhhhhh')}
          {workflows.length > 0 ? (
            <View>
              {workflows.map((it, index) => (
                <View
                  key={it.workflow_id}
                  style={
                    workflows.length - 1 === index
                      ? WorkFlowStyles.highlightedWorkflow
                      : null
                  }>
                  <TouchableOpacity onPress={() => toggleIconExpand(it)}>
                    <View>
                      <View style={WorkFlowStyles.iconView}>
                        <View style={WorkFlowStyles.nameStyle}>
                          <Icon
                            name={
                              !expandedLabel.includes(
                                it.work_order_workflow_id,
                              ) === false
                                ? Strings.ARROWDOWN
                                : Strings.FORWARDARROW
                            }
                            size={IconSizes.LARGE}
                            color={Colors.shadow}
                            style={WorkFlowStyles.iconStyle}
                          />
                          <View>
                            <Text style={WorkFlowStyles.workflownameView}>
                              {it.workflow_name}
                            </Text>
                          </View>

                          <View>
                            <Text style={WorkFlowStyles.stepsCount}>
                              ({getWorkflowStepLength(it)})
                            </Text>
                          </View>
                        </View>
                        <View
                          pointerEvents={
                            JobStatusValue === Status.COMPLETED
                              ? Status.NONE
                              : Status.AUTO
                          }>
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
                                  style={WorkFlowStyles.delIconView}
                                />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                  <View style={WorkFlowStyles.workorderLabelView}>
                    <View>
                      <Text style={WorkFlowStyles.labelText}>
                        {it.work_order_label}
                      </Text>
                    </View>
                  </View>
                  <View
                    pointerEvents={
                      JobStatusValue === Status.COMPLETED
                        ? Status.NONE
                        : Status.AUTO
                    }>
                    <View style={WorkFlowStyles.tagsView}>
                      {it.tags.slice(0, 4).map(tagnames => (
                        <TouchableOpacity
                          onLongPress={() => {
                            handlerLongClick(tagnames);
                            setWorkorderworkflowId(it?.work_order_workflow_id);
                          }}
                          onPress={() => handlerClick(tagnames)}>
                          <View
                            style={WoDetailsStyles.tagNameView}
                            key={tagnames.id}>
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
                      {it.tags.length > 4 &&
                        !tagViewExpanded[it.workflow_id] && (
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
                      {it.Workflows_steps.map(item => (
                        <View key={item?.name}>
                          <WorkFlowSteps
                            key={item}
                            item={item}
                            route={route}
                            customerNum={customerNum}
                            onChange={handleWorkflowData}
                            navigation={navigation}
                            workorder_workflow_step_notes={
                              item.notes.workorder_workflow_step_notes
                            } // Pass the updated notes as a prop
                            sono={sono}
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
                  JobStatusValue === Status.COMPLETED
                    ? Status.NONE
                    : Status.AUTO
                }>
                <TouchableOpacity
                  onPress={() => setCompleteWoModalVisible(true)}>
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
          {/* commented text will be used later  */}
          {/* <Text>Entered Data:</Text>
          <Text>{JSON.stringify(workflowData)}</Text> */}
        </View>
      )}
    </ScrollView>
  );
};

export default WorkFlow;
