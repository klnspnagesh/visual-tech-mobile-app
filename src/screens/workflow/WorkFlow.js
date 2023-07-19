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
import {IconNames, IconSizes} from '../../utils/Values';
import Strings from '../../utils/Strings';
import ColorModal from '../workorderdetails/ColorModal';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import {
  getWorkFlowsAsync,
  deleteWorkFlowAsync,
} from '../../services/WorkFlowService';
import {WINDOWHEIGHT} from '../../utils/constants';
import WorkFlowSteps from './WorkFlowSteps';
import Loader from '../../utils/Loader';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';

const WorkFlow = ({route, navigation, mediaUpdate}) => {
  const sono = route.params.sono;
  const customerNum = route.params.custNo;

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
  const [delWorkflowname, setdelWorkflowname] = React.useState('');
  const [workorderworkflowId, setWorkorderworkflowId] = React.useState('');
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagFullName, SetTagFullName] = React.useState({});
  // const [tagsArr, setTagsArr] = React.useState(item.tags);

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
  // const tagUpdated = value => {
  //   const updateTagArr = tagsArr.filter(it => it.id !== value.id);
  //   setTagsArr(updateTagArr);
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
    setdelWorkflowname(it.workflow_name);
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
    if (res.success === true) {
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
    //handler for Long Click
    setTagNameModalVisible(true);
    SetTagFullName(tag);

    // alert('Button Pressed');
  };

  return (
    <ScrollView style={WorkFlowStyles.mainView}>
      {loading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View>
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
                                style={WorkFlowStyles.delIconView}
                              />
                            </TouchableOpacity>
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
                  <View>
                    <View style={WorkFlowStyles.tagsView}>
                      {it.tags.slice(0, 4).map(tagnames => (
                        <TouchableOpacity
                          onLongPress={() => handlerLongClick(tagnames)}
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
                  {expandedLabel.includes(it.work_order_workflow_id) && (
                    <View style={WorkFlowStyles.labelStyle}>
                      {it.Workflows_steps.map(item => (
                        <View key={item.name}>
                          <WorkFlowSteps
                            key={item}
                            item={item}
                            route={route}
                            customerNum={customerNum}
                          />
                          <View style={WorkFlowStyles.labelGap} />
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ))}
              <View>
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
            // tagupdate={value => tagUpdated(value)}
          />
          <DeleteTagModal
            handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
            handleDeleteTagCloseModal={DeleteTagModalVisible}
            navigation={navigation}
            tagname={DeleteTag}
            // tagupdate={value => tagUpdated(value)}
          />
        </View>
      )}
    </ScrollView>
  );
};

export default WorkFlow;
