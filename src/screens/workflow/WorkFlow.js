import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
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
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
import WorkFlowSteps from './WorkFlowSteps';
import Loader from '../../utils/Loader';

const WorkFlow = ({route, navigation}) => {
  const sono = route.params.sono;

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

  const toggleExpand = item => {
    console.log(item.workflow_id, 'hi');
    let data = [...expandedLabel];
    if (data.includes(item.workflow_id)) {
      data = expandedLabel.filter(it => it !== item.workflow_id);
    } else {
      data = [...data, item.workflow_id];
    }
    setExpandedLabel(data);
  };

  const getWorkFlows = React.useCallback(async () => {
    console.log(sono);
    setLoading(true);
    const res = await getWorkFlowsAsync(sono);
    console.log(res, 'response');
    setworkflows(res.data.workorder_workflow);
    setLoading(false);
    // console.log(res.data.workorder_workflow, 'testtttttt');
  }, [sono]);

  React.useEffect(() => {
    getWorkFlows();
  }, [getWorkFlows]);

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
                <View
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    marginTop: 5,
                    paddingHorizontal: 5,
                  }}>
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
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: 'bold',
                      color: '#050709',
                      fontFamily: 'SofiaProBold',
                      marginTop: 3,
                    }}>
                    {it.workflow_name}
                  </Text>
                </View>
              </TouchableOpacity>
              <View
                style={{
                  paddingHorizontal: 20,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}>
                <View>
                  <Text
                    style={{
                      color: 'grey',
                      width: (WINDOWWIDTH * 75) / 100,
                    }}>
                    {it.work_order_label}
                  </Text>
                </View>
                <View>
                  <TouchableOpacity onPress={() => setColorModalVisible(true)}>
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
              {expandedLabel.includes(it.workflow_id) === false && (
                <View style={{paddingHorizontal: 18}}>
                  {it.Workflows_steps.map(item => (
                    <View key={item.name}>
                      <WorkFlowSteps key={item} item={item} />
                      <View style={{marginTop: 5}}/>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
          <View>
            <TouchableOpacity onPress={() => setCompleteWoModalVisible(true)}>
              <View style={WorkFlowStyles.cmpltBtnMainView}>
                <View style={WorkFlowStyles.cmpltBtnSubView}>
                  <Icon name={'clipboard'} size={22}/>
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
        <View style={{justifyContent: 'center', alignItems: 'center'}}>
          <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
            <Text>No WorkFlows.</Text>
          </View>
        </View>
      )}
      </View>
          )}
    </ScrollView>
  );
};

export default WorkFlow;
