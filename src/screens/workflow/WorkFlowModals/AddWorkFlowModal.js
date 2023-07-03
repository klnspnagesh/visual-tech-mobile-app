import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { WorkFlowModalStyles } from './WorkFlowModalStyles';
import { WINDOWWIDTH } from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {
  Status,
  TOP_TABS_NAVIGATION,
  EQUIPMENT,
  LIBRARY,
  WORK_FLOW,
} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';

import {
  PostWorkFlowsAsync,
  getSpecificWorkFlowsAsync,
  getWorkFlowsAsync
} from '../../../services/WorkFlowService';



const AddWorkFlowModal = ({
  handleAddWorkFlowModal,
  handleAddWorkFlowCloseModal,
  handleWorkFlowHeaderModal,
  route,
  navigation,
}) => {
  const {sono, custNo, customerName, jobStatus} = route.params;

  const [selectedOption, setSelectedOption] = React.useState(null);
  const [selectednote, setSelectednote] = React.useState(null);
  const [selectedlabel, setSelectedlabel] = React.useState(null);
  const [specificWorkFlow, setspecificWorkFlow] = React.useState([]);
  const [specificoption, setspecificoption] = React.useState([]);

  const getSpecificWorkFlows = React.useCallback(async () => {
    const res = await getSpecificWorkFlowsAsync();
    console.log(res, 'sudh');
    setspecificWorkFlow(res.data.workflow);
  }, []);

  React.useEffect(() => {
    getSpecificWorkFlows();
  }, [getSpecificWorkFlows]);

  const PostWorkFlows = React.useCallback(async () => {
    const inpObj = {
      workorder: sono,
      workflow: selectedOption.workflow_id,
      note: specificoption.workflow_name,
      label: specificoption.workflow_name,
    };
    console.log(inpObj, 'InputObject');

    const res = await PostWorkFlowsAsync(inpObj);
    console.log(res, 'output');
  }, [selectedOption, sono,specificoption]);

  const handleButtonClick = () => {
    if (!selectedOption) {
      Alert.alert('Please select a workflow.');
      return; // No option selected, return without performing any actions
    }
    PostWorkFlows();
    handleAddWorkFlowModal();
    handleWorkFlowHeaderModal();
    navigation.replace(TOP_TABS_NAVIGATION, {
      screen: 'WorkFlow',
      params: {
        sono: route.params.sono,
        custNo: route.params.custNo,
        customerName: route.params.customerName,
        jobStatus: route.params.jobStatus,
        reload: true, // Add a reload flag to indicate screen reload
      },
    });
  };

  const handleOptionSelect = option => {
    console.log(option,'sudheer')
    setspecificoption(option)
    
    setSelectedOption(prevOption => {
      if (prevOption?.workflow_id === option.workflow_id) {
        // If the option is already selected, deselect it
        return null;
      } else {
        // If the option is not selected, select it
        return option;
      }
    });
  };

  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleAddWorkFlowCloseModal}
      >
        <TouchableOpacity
          onPress={handleAddWorkFlowModal}
          style={WorkFlowModalStyles.wfaddHeadermodalfirst}>
          <View style={WorkFlowModalStyles.AddworkflowcenteredView}>
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: 'white',
                borderRadius: 5,
                height: 30,
                justifyContent: 'center',
                padding: 5,
              }}>
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: 'Sofia Pro',
                  color: '#3A3D41',
                }}>
                Please select which workflow you would like to use.
              </Text>
              <Icon name={'chevron-down'} size={17} />
            </View>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.addworkflowHeadermodalView}
            >
              <View style={WorkFlowModalStyles.addworkflowHeadermodalView}>
                <View style={{ justifyContent: 'center', alignItems: 'center' }}>
                  <View
                    style={{
                      paddingHorizontal: 10,
                      flexDirection: 'row',
                      marginTop: 10,
                      height: 32,
                      borderWidth: 1,
                      borderColor: Colors.searchbgColor,
                      width: (WINDOWWIDTH * 80) / 100,
                      borderRadius: 5,
                      // justifyContent:'center'
                    }}
                  >
                    <Image
                      source={require('../../../assets/Images/SortAtoZ.png')}
                      style={{ marginTop: 1 }}
                    />
                    <Text
                      style={{
                        marginLeft: 10,
                        marginTop: 5,
                        color: 'black',
                        fontFamily: 'Sofia Pro',
                        letterSpacing: 0.5,
                      }}>
                      Sort A to Z
                    </Text>
                  </View>
                  <View
                    style={{
                      paddingHorizontal: 10,
                      flexDirection: 'row',
                      marginTop: 10,
                      height: 30,
                      borderWidth: 1,
                      width: (WINDOWWIDTH * 80) / 100,
                      borderColor: Colors.searchbgColor,
                      borderRadius: 5,
                      // justifyContent:'center'
                    }}
                  >
                    <Image
                      source={require('../../../assets/Images/SortZtoA.png')}
                      style={{ marginTop: 1 }}
                    />
                    <Text
                      style={{
                        marginLeft: 10,
                        marginTop: 5,
                        color: 'black',
                        fontFamily: 'Sofia Pro',
                        letterSpacing: 0.5,
                      }}>
                      Sort Z to A
                    </Text>
                  </View>

                  <View
                    style={{
                      paddingHorizontal: 10,
                      flexDirection: 'row',
                      marginTop: 10,
                      height: 30,
                      borderRadius: 5,
                      borderWidth: 1,
                      borderColor: Colors.searchbgColor,
                      width: (WINDOWWIDTH * 80) / 100,
                      // justifyContent:'center'
                    }}>
                    <Icon
                      name={'search'}
                      size={20}
                      style={{marginTop: 3, color: 'black'}}
                    />
                    <Text style={{marginLeft: 10, marginTop: 5}}>
                      Enter Search
                    </Text>
                  </View>
                </View>

                <View style={{flex: 1}}>
                  <ScrollView contentContainerStyle={{paddingHorizontal: 10}}>
                    {specificWorkFlow.map(option => (
                      <TouchableOpacity
                        key={option.workflow_name}
                        style={styles.checkboxContainer}
                        onPress={() => handleOptionSelect(option)}>
                        <View
                          style={[
                            styles.checkbox,
                            selectedOption?.workflow_id ===
                              option.workflow_id && styles.checkboxSelected,
                          ]}>
                          {selectedOption?.workflow_id ===
                            option.workflow_id && (
                            <Icon
                              name="checkmark"
                              size={20}
                              color="white"
                              style={styles.tickmark}
                            />
                          )}
                        </View>
                        <Text
                          style={{
                            fontSize: 16,
                            fontFamily: 'Sofia Pro Bold',
                            color: '#050709',
                          }}>
                          {option.workflow_name}
                        </Text>
                      </TouchableOpacity>
                    ))}

                    <View style={{marginTop: 10, paddingHorizontal: 20}}>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-around',
                        }}>
                        <TouchableOpacity onPress={handleButtonClick}>
                          <View
                            style={{
                              height: 30,
                              width: 80,
                              backgroundColor: 'grey',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 8,
                            }}>
                            <Text>Add</Text>
                          </View>
                        </TouchableOpacity>
                        <View
                          style={{
                            height: 30,
                            width: 80,
                            backgroundColor: 'black',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 8,
                          }}>
                          <Text style={{color: 'white'}}>Cancel</Text>
                        </View>
                      </View>
                    </View>
                  </ScrollView>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 5,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderColor: Colors.searchbgColor,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkboxSelected: {
    backgroundColor: Colors.searchbgColor,
  },
  tickmark: {
    alignSelf: 'center',
  },
});

export default AddWorkFlowModal;
