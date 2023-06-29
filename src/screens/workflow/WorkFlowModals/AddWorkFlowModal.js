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
} from 'react-native';
import CustomText from '../../../components/atoms/CustomText';
import CustomButton from '../../../components/atoms/CustomButton';
import Strings from '../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {WINDOWWIDTH} from '../../../utils/constants';
import Colors from '../../../utils/Colors';

import {PostWorkFlowsAsync,getWorkFlowsAsync} from '../../../services/WorkFlowService';
const AddWorkFlowModal = ({
  handleAddWorkFlowModal,
  handleAddWorkFlowCloseModal,
  handleWorkFlowHeaderModal,
  route,
}) => {
  const {sono} = route.params;
  const [selectedOption, setSelectedOption] = React.useState(null);
  const [selectednote, setSelectednote] = React.useState(null);
  const [selectedlabel, setSelectedlabel] = React.useState(null);
  const [reloadPage, setReloadPage] = React.useState(false);
  const options = [
    {
      value: 'option1',
      label: 'General WorkFlow',
      id: 1,
      note: 'Add the General WorkFlow',
    },
    {
      value: 'option2',
      label: 'Initial WorkFlow',
      id: 2,
      note: 'Add the Initial WorkFlow',
    },
    {
      value: 'option3',
      label: 'Closing WorkFlow',
      id: 3,
      note: 'Add the Closing WorkFlow',
    },
  ];
  const PostWorkFlows = React.useCallback(async () => {
    const inpObj = {
      workorder: sono,
      workflow: selectedOption,
      note: selectednote,
      label: selectedlabel,
    };
    console.log(inpObj, 'InputObject');

    const res = await PostWorkFlowsAsync(inpObj);
    console.log(res, 'output');
  }, [selectedOption, selectedlabel, selectednote, sono]);

  const handleButtonClick = () => {
    PostWorkFlows();
    handleAddWorkFlowModal();
    handleWorkFlowHeaderModal();
  };

  const handleOptionSelect = option => {
    console.log(option.id, 'sud');
    console.log(option.note, 'sud');
    console.log(option.label, 'sud');
    setSelectedOption(option.id);
    setSelectednote(option.note);
    setSelectedlabel(option.label);
  };
  return (
    <View>
      <Modal
        animationType="fade"
        transparent={true}
        propagateSwipe={true}
        visible={handleAddWorkFlowCloseModal}>
        <TouchableOpacity
          onPress={handleAddWorkFlowModal}
          style={WorkFlowModalStyles.wfHeadermodalfirst}>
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
              <Text style={{fontSize: 12}}>
                Please Select Which WorkFlow you would like to use
              </Text>
              <Icon name={'chevron-down'} size={18} />
            </View>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.addworkflowHeadermodalView}>
              <View style={WorkFlowModalStyles.addworkflowHeadermodalView}>
                <View style={{justifyContent: 'center', alignItems: 'center'}}>
                  <View
                    style={{
                      paddingHorizontal: 10,
                      flexDirection: 'row',
                      marginTop: 10,
                      height: 30,
                      borderWidth: 1,
                      borderColor: Colors.searchbgColor,
                      width: (WINDOWWIDTH * 80) / 100,
                      borderRadius: 5,
                      // justifyContent:'center'
                    }}>
                    <Image
                      source={require('../../../assets/Images/SortAtoZ.png')}
                      style={{marginTop: 1}}
                    />
                    <Text style={{marginLeft: 10, marginTop: 2}}>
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
                    }}>
                    <Image
                      source={require('../../../assets/Images/SortZtoA.png')}
                      style={{marginTop: 1}}
                    />
                    <Text style={{marginLeft: 10, marginTop: 2}}>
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
                    <Icon name={'search'} size={20} style={{marginTop: 3}} />
                    <Text style={{marginLeft: 10, marginTop: 3}}>Search</Text>
                  </View>
                </View>

                <View style={{flex: 1}}>
                  <ScrollView
                    contentContainerStyle={{
                      paddingHorizontal: 10,
                      // marginTop: 5,
                    }}>
                    {options.map(option => (
                      <TouchableOpacity
                        key={option.value}
                        style={styles.radioButton}
                        onPress={() => handleOptionSelect(option)}>
                        <View
                          style={[
                            styles.radioOuter,
                            selectedOption === option.value &&
                              styles.radioOuterSelected,
                          ]}>
                          {selectedOption === option.id && (
                            <View style={styles.radioInner} />
                          )}
                        </View>
                        <Text style={styles.radioLabel}>{option.label}</Text>
                      </TouchableOpacity>
                    ))}

                    <TouchableOpacity onPress={handleButtonClick}>
                      <View style={{marginTop: 10, paddingHorizontal: 20}}>
                        <Text>Add</Text>
                      </View>
                    </TouchableOpacity>
                    <View style={{marginBottom: 100}}></View>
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
  radioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'grey',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    backgroundColor: 'grey',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'grey', // Fill color of the selected radio button
  },
  radioLabel: {
    marginLeft: 10,
  },
});

export default AddWorkFlowModal;
