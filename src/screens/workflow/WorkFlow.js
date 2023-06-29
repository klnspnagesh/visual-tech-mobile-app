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
import WorkFlowTags from '../workflow/WorkFlowTags';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import {useIsFocused} from '@react-navigation/native';

const WorkFlow = ({route, navigation}) => {
  const sono = route.params.sono;

  
  const isFocused = useIsFocused();
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [AddNoteModalVisible, setAddNoteModalVisible] = React.useState(false);
  const [AttachMediaModalVisible, setAttachMediaModalVisible] =
    React.useState(false);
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

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };


  const toggleExpand = item => {
    let data = [...expandedLabel];
    if (data.includes(item.workflow_id)) {
      data = expandedLabel.filter(it => it !== item.workflow_id);
    } else {
      data = [...data, item.workflow_id];
    }
    setExpandedLabel(data);
  };

  const getWorkFlows = React.useCallback(async () => {
    setLoading(true);
    const res = await getWorkFlowsAsync(sono);
    console.log(res,'hiiii')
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
                <View>
                  <TouchableOpacity onPress={() => toggleExpand(it)}>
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
                  <View style={{flexDirection: 'row', paddingHorizontal: 15}}>
                    {it.tags.slice(0, 2).map((item, index) => (
                      <View>
                        <View key={item.name}>
                          <WorkFlowTags key={item} item={item} route={route} />
                          <View style={WorkFlowStyles.labelGap} />
                        </View>
                      </View>
                    ))}

                    {/* <TouchableOpacity onPress={() => settagViewExpanded(true)}>
                      <Image
                        source={require('../../assets/Images/elipsehorizontal.png')}
                        // style={Workorderstyles.threedots}
                      />
                    </TouchableOpacity> */}
                  </View>
                  {expandedLabel.includes(it.workflow_id) === false && (
                    <View style={WorkFlowStyles.labelStyle}>
                      {it.Workflows_steps.map(item => (
                        <View key={item.name}>
                          <WorkFlowSteps key={item} item={item} route={route} />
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
              <AddNoteModal
                handleAddNoteModal={() => setAddNoteModalVisible(false)}
                handleNoteCloseModal={AddNoteModalVisible}
                navigation={navigation}
              />
              <AttachMediaModal
                handleAttachMediaModal={() => setAttachMediaModalVisible(false)}
                handleAttachMediaCloseModal={AttachMediaModalVisible}
                navigation={navigation}
              />
              <AttachPickerModal
                handleAttachPickerModal={() =>
                  setSelectedDocPickerModalVisible(false)
                }
                handleAttachPickerCloseModal={selectedDocPickerModalVisible}
                navigation={navigation}
              />
              <CompleteWoModal
                handleCompleteWoModal={() => setCompleteWoModalVisible(false)}
                handleWoCloseModal={CompleteWoModalVisible}
                navigation={navigation}
              />
            </View>
          ) : (
            <View style={WorkFlowStyles.noWorkFlowsView}>
              <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
                <Text>{Strings.NOWORKFLOWS}</Text>
              </View>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
};

export default WorkFlow;
