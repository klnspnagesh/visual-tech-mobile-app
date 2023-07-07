import React from 'react';
import {View, Text, ScrollView, TouchableOpacity, Image} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowStyles} from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {IconSizes} from '../../utils/Values';
import Strings from '../../utils/Strings';
import ColorModal from '../workorderdetails/ColorModal';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import {getWorkFlowsAsync} from '../../services/WorkFlowService';
import {WINDOWHEIGHT} from '../../utils/constants';
import WorkFlowSteps from './WorkFlowSteps';
import Loader from '../../utils/Loader';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';

const WorkFlow = ({route, navigation}) => {
  const sono = route.params.sono;
  const customerNum = route.params.custNo;
  console.log(route);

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
  const [delworkflowname, setdelWorkflowname] = React.useState('');
  const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] =
    React.useState(false);
  const [workodrDetailsTags, setworkodrDetailsTags] = React.useState([]);

  React.useEffect(() => {
    getUpdatedWF();
  }, [getUpdatedWF]);

  const getUpdatedWF = React.useCallback(async () => {
    if (route.params?.screenName) {
      setLoading(true);
      const res = await getWorkFlowsAsync(sono);
      console.log(res.data.workorder_workflow, 'reloading');
      setworkflows(res.data.workorder_workflow);
      setLoading(false);
    }
  }, [route.params?.screenName, sono,]);

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };

  const handleNewTagPush = tag => {
    setworkodrDetailsTags(prevTags => [...prevTags, tag]);
    setServiceId('');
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

  const handleDeleteWorkflow = (workflow_id, workflow_name) => {
    console.log(workflow_id, workflow_name, 'inside');
    setdelWorkflowId(workflow_id);
    setdelWorkflowname(workflow_name);
    SetDeleteWorkFlowModalVisible(true, workflow_id);
  };

  const toggleExpands = item => {
    console.log(item, 'vijay');
    setTagViewExpanded(prevState => ({
      ...prevState,
      [item.workflow_id]: !prevState[item.workflow_id],
    }));
  };

  const getWorkFlows = React.useCallback(async () => {
    setLoading(true);
    const res = await getWorkFlowsAsync(sono);
    console.log(res, 'india');
    setworkflows(res.data.workorder_workflow);
    setLoading(false);
  }, [sono]);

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

  // {workflows.map(it => {
  //   console.log(it.workflow_id); // Add this line to log the value
  //   return (
  //     <View key={it.workflow_id}>
  //       {/* Rest of the code */}
  //     </View>
  //   );
  // })}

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
              {workflows.map(it => (
                <View key={it.workflow_id}>
                  <TouchableOpacity onPress={() => toggleIconExpand(it)}>
                    <View>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                        <View style={{flexDirection: 'row'}}>
                          <Icon
                            name={
                              expandedLabel.includes(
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

                        <View style={{flexDirection: 'row', marginRight: 10}}>
                          <View style={{marginTop: 8, marginRight: 5}}>
                            <TouchableOpacity
                              onPress={() => {
                                setColorModalVisible(true);
                                setWorkflowId(it?.workflow_id);
                                setServiceId(sono);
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
                              onPress={() =>
                                handleDeleteWorkflow(
                                  it.workflow_id,
                                  it.workflow_name,
                                )
                              }>
                              <Icon
                                name="trash"
                                size={18}
                                color={Colors.red}
                                style={{marginTop: 9}}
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
                    <View style={{flexDirection: 'row', paddingHorizontal: 15}}>
                      {it.tags.slice(0, 4).map(it => (
                        <View style={WoDetailsStyles.tagNameView} key={it.id}>
                          <Text
                            style={[
                              WoDetailsStyles.tagnameColorStyle,
                              {backgroundColor: it.color},
                            ]}>
                            {it.name && it.name.length > 8
                              ? it.name.substring(0, 8) 
                              : it.name || 'Empty'}
                          </Text>
                        </View>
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
                      <View style={{paddingHorizontal: 13}}>
                        {chunkArray(it.tags.slice(4), 4).map(
                          (chunk, rowIndex) => (
                            <View
                              key={rowIndex}
                              style={WoDetailsStyles.detailsTags}>
                              {chunk.map((it, index) => (
                                <View
                                  style={WoDetailsStyles.tagNameView}
                                  key={it.id}>
                                  <Text
                                    style={[
                                      WoDetailsStyles.tagnameColorStyle,
                                      {backgroundColor: it.color},
                                    ]}>
                                    {it.name && it.name.length > 8
                                      ? it.name.substring(0, 8)
                                      : it.name || 'Empty'}
                                  </Text>
                                </View>
                              ))}
                              {/* {!tagViewExpanded[it.workflow_id] && it.tags.length > 4 && ( */}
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
                  {!expandedLabel.includes(it.work_order_workflow_id) && (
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
                      <Icon name={'clipboard'} size={22} />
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
            onNewTagPush={handleNewTagPush}
            handleClearAction={handleClearAction}
          />
          {/* <AddNoteModal
            handleAddNoteModal={() => setAddNoteModalVisible(false)}
            handleNoteCloseModal={AddNoteModalVisible}
            navigation={navigation}
          /> */}
          {/* <AttachMediaModal
            handleAttachMediaModal={() => setAttachMediaModalVisible(false)}
            handleAttachMediaCloseModal={AttachMediaModalVisible}
            navigation={navigation}
          /> */}
          {/* <AttachPickerModal
            handleAttachPickerModal={() =>
              setSelectedDocPickerModalVisible(false)
            }
            handleAttachPickerCloseModal={selectedDocPickerModalVisible}
            navigation={navigation}
          /> */}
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
            navigation={navigation}
            workflow={delworkflowId}
            workflowname={delworkflowname}
            route={route}
          />
        </View>
      )}
    </ScrollView>
  );
};

export default WorkFlow;
