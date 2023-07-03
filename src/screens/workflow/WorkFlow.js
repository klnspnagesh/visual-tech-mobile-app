import React from 'react';
import {View, Text, ScrollView, TouchableOpacity, Image} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowStyles} from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {IconSizes} from '../../utils/Values';
import Strings from '../../utils/Strings';
import ColorModal from '../workorderdetails/ColorModal';
import AddNoteModal from '../workflow/WorkFlowModals/AddNoteModal';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import AttachMediaModal from './WorkFlowModals/AttachMediaModal';
import AttachPickerModal from './WorkFlowModals/AttachPickerModal';
import {getWorkFlowsAsync} from '../../services/WorkFlowService';
import {WINDOWHEIGHT} from '../../utils/constants';
import WorkFlowSteps from './WorkFlowSteps';
import Loader from '../../utils/Loader';
import {useIsFocused} from '@react-navigation/native';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';

const WorkFlow = ({route, navigation}) => {
  console.log(route,'jjjjjjjjjj')
  const sono = route.params.sono;
  const customerNum = route.params.custNo


  const isFocused = useIsFocused();
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [AddNoteModalVisible, setAddNoteModalVisible] = React.useState(false);
  const [AttachMediaModalVisible, setAttachMediaModalVisible] =
    React.useState(false);
  const [tagViewExpanded, setTagViewExpanded] = React.useState({});
  const [CompleteWoModalVisible, setCompleteWoModalVisible] =
    React.useState(false);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [workflows, setworkflows] = React.useState([]);
  const [expandedLabel, setExpandedLabel] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workflowId, setWorkflowId] = React.useState('');
  const [reloadFlag, setReloadFlag] = React.useState(false);

  React.useEffect(() => {
    if (route.params && route.params.reload) {
      // Set the reload flag to true
      setReloadFlag(true);
    }
  }, [route.params]);

  React.useEffect(() => {
    if (reloadFlag) {
      // Perform the reloading logic here
      console.log('Workflow screen is reloading');

      // Reset the reload flag to false
      setReloadFlag(false);
    }
  }, [reloadFlag]);

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };

  const toggleIconExpand = item => {
    let data = [...expandedLabel];
    if (data.includes(item.workflow_id)) {
      data = data.filter(it => it !== item.workflow_id);
    } else {
      data.push(item.workflow_id);
    }
    setExpandedLabel(data);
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
    console.log(res,'india')
    console.log(res.data.workorder_workflow
      ,'hiiii')
    setworkflows(res.data.workorder_workflow);
    setLoading(false);
  }, [sono]);
  React.useEffect(() => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    getWorkFlows();
  }, [getWorkFlows, isFocused]);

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
                    <View style={WorkFlowStyles.headerView}>
                      <Icon
                        name={
                          expandedLabel.includes(it.workflow_id) === false
                            ? Strings.ARROWDOWN
                            : Strings.FORWARDARROW
                        }
                        size={IconSizes.LARGE}
                        color={Colors.shadow}
                        style={WorkFlowStyles.iconStyle}
                      />
                      <Text style={WorkFlowStyles.workflownameView}>
                        {it.workflow_name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <View style={WorkFlowStyles.workorderLabelView}>
                    <View>
                      <Text style={WorkFlowStyles.labelText}>
                        {it.work_order_label}
                      </Text>
                    </View>
                    <View>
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
                              ? it.name.substring(0, 8) + '...'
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
                      <View style={{paddingHorizontal:13}}>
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
                                      ? it.name.substring(0, 8) + '...'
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
                  {!expandedLabel.includes(it.workflow_id) && (
                    <View style={WorkFlowStyles.labelStyle}>
                      {it.Workflows_steps.map(item => (
                        <View key={item.name}>
                          <WorkFlowSteps key={item} item={item} route={route} customerNum={customerNum}/>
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
            onNewTagPush={''}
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
        </View>
      )}
    </ScrollView>
  );
};

export default WorkFlow;
