import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {TOP_TABS_NAVIGATION} from '../../../utils/constants';

import {
  PostWorkFlowsAsync,
  getSpecificWorkFlowsAsync,
} from '../../../services/WorkFlowService';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {IconSizes, ModalPositions} from '../../../utils/Values';

const AddWorkFlowModal = ({
  handleAddWorkFlowModal,
  handleAddWorkFlowCloseModal,
  handleWorkFlowHeaderModal,
  route,
  navigation,
}) => {
  const {sono} = route;

  const [selectedOptions, setSelectedOptions] = React.useState([]);
  const [specificWorkFlow, setspecificWorkFlow] = React.useState([]);
  const [specificoption, setspecificoption] = React.useState([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filteredWorkflows, setFilteredWorkflows] = React.useState([]);

  const getSpecificWorkFlows = React.useCallback(async () => {
    const res = await getSpecificWorkFlowsAsync();
    setspecificWorkFlow(res.data.workflow);
  }, []);

  React.useEffect(() => {
    getSpecificWorkFlows();
  }, [getSpecificWorkFlows]);

  const sortWorkflows = React.useCallback(
    order => {
      let sortedWorkflows = [...specificWorkFlow];
      if (order === 'asc') {
        sortedWorkflows = sortedWorkflows.sort((a, b) =>
          a.workflow_name.localeCompare(b.workflow_name),
        );
      } else {
        sortedWorkflows = sortedWorkflows.sort((a, b) =>
          b.workflow_name.localeCompare(a.workflow_name),
        );
      }
      setspecificWorkFlow(sortedWorkflows);
    },
    [specificWorkFlow],
  );

  const PostWorkFlows = React.useCallback(async () => {
    let workFlowArr = [];
    selectedOptions.forEach(async option => {
      const workflowObj = {
        workflow: option.workflow_id,
        note: option.workflow_name,
        label: option.workflow_name,
      };
      workFlowArr = [...workFlowArr, workflowObj];
    });
    const inpObj = {
      workorder_id: sono,
      workflows: [...workFlowArr],
    };

    const res = await PostWorkFlowsAsync(inpObj);
    console.log(res, 'page');
    if (res.success) {
      navigation.navigate(TOP_TABS_NAVIGATION, {
        sono: route.sono,
        custNo: route.custNo,
        customerName: route.customerName,
        jobStatus: route.jobStatus,
        screenName: Strings.WORKFLOW,
        // addedWorkflow: option,
      });
    }
    setSelectedOptions([]);
    handleAddWorkFlowModal();
    handleWorkFlowHeaderModal();
  }, [
    handleAddWorkFlowModal,
    handleWorkFlowHeaderModal,
    navigation,
    route.custNo,
    route.customerName,
    route.jobStatus,
    route.sono,
    selectedOptions,
    sono,
  ]);

  const handleButtonClick = () => {
    if (selectedOptions.length === 0) {
      Alert.alert(Strings.SELECTWORKFLOW);
      return;
    }
    console.log(selectedOptions, 'selectedcheckbox');
    PostWorkFlows();
  };

  const handleOptionSelect = option => {
    const isSelected = selectedOptions.some(
      selectedOption => selectedOption.workflow_id === option.workflow_id,
    );

    if (isSelected) {
      // If the option is already selected, remove it from the selectedOptions array
      setSelectedOptions(prevOptions =>
        prevOptions.filter(
          selectedOption => selectedOption.workflow_id !== option.workflow_id,
        ),
      );
    } else {
      // If the option is not selected, add it to the selectedOptions array
      setSelectedOptions(prevOptions => [...prevOptions, option]);
    }
  };

  const handleSearchQueryChange = query => {
    setSearchQuery(query);
    const filteredOptions = specificWorkFlow.filter(option =>
      option.workflow_name.toLowerCase().includes(query.toLowerCase()),
    );
    setFilteredWorkflows(filteredOptions);
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleAddWorkFlowCloseModal}>
        <TouchableOpacity
          onPress={handleAddWorkFlowModal}
          style={WorkFlowModalStyles.wfaddHeadermodalfirst}>
          <View style={WorkFlowModalStyles.AddworkflowcenteredView}>
            <View style={WorkFlowModalStyles.smallModalView}>
              <Text style={WorkFlowModalStyles.smallModalTxt}>
                {Strings.ADDWORKFLOWMODALDESC}
              </Text>
              <Icon name={'chevron-down'} size={IconSizes.VERYSMALL} />
            </View>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.addworkflowHeadermodalView}>
              <View style={WorkFlowModalStyles.addworkflowHeadermodalView}>
                <View style={WorkFlowModalStyles.sortingViews}>
                  <TouchableOpacity onPress={() => sortWorkflows('asc')}>
                    <View style={WorkFlowModalStyles.sortAtoZView}>
                      <Image
                        source={require('../../../assets/Images/SortAtoZ.png')}
                        style={WorkFlowModalStyles.sortImg}
                      />
                      <Text style={WorkFlowModalStyles.sortTxtView}>
                        {Strings.ATOZ}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => sortWorkflows('desc')}>
                    <View style={WorkFlowModalStyles.sortAtoZView}>
                      <Image
                        source={require('../../../assets/Images/SortZtoA.png')}
                        style={WorkFlowModalStyles.sortImg}
                      />
                      <Text style={WorkFlowModalStyles.sortTxtView}>
                        {Strings.ZTOA}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View style={WorkFlowModalStyles.searchworkflownameView}>
                    <Icon
                      name={'search'}
                      size={IconSizes.SMALL}
                      style={WorkFlowModalStyles.searchIcon}
                    />
                    <TextInput
                      style={WorkFlowModalStyles.searchInput}
                      value={searchQuery}
                      onChangeText={handleSearchQueryChange}
                      placeholder={Strings.ENTERSEARCH}
                      placeholderTextColor={Colors.black}
                    />
                  </View>
                </View>

                <View style={WorkFlowModalStyles.scrollMain}>
                  <ScrollView
                    contentContainerStyle={WorkFlowModalStyles.scrollPadding}>
                    {(searchQuery !== '' ? filteredWorkflows : specificWorkFlow)
                      .length > 0 ? (
                      (searchQuery !== ''
                        ? filteredWorkflows
                        : specificWorkFlow
                      ).map(option => (
                        <TouchableOpacity
                          key={option.workflow_name}
                          style={WorkFlowModalStyles.checkboxContainer}
                          onPress={() => handleOptionSelect(option)}>
                          <View style={WorkFlowModalStyles.nameandcheckBoxView}>
                            <View>
                              <Text style={WorkFlowModalStyles.flowname}>
                                {option?.workflow_name}
                              </Text>
                            </View>

                            <View style={WorkFlowModalStyles.checkboxTop}>
                              <View
                                style={[
                                  WorkFlowModalStyles.checkbox,
                                  selectedOptions.some(
                                    selectedOption =>
                                      selectedOption.workflow_id ===
                                      option.workflow_id,
                                  ) && WorkFlowModalStyles.checkboxSelected,
                                ]}>
                                {selectedOptions.some(
                                  selectedOption =>
                                    selectedOption.workflow_id ===
                                    option.workflow_id,
                                ) && (
                                  <Icon
                                    name={Strings.CHECKMARK}
                                    size={IconSizes.SMALL}
                                    color={Colors.white}
                                    style={WorkFlowModalStyles.tickmark}
                                  />
                                )}
                              </View>
                            </View>
                          </View>
                        </TouchableOpacity>
                      ))
                    ) : (
                      <Text style={WorkFlowModalStyles.noMatchesFoundText}>
                        {Strings.NOMATCHESFOUND}
                      </Text>
                    )}
                    {(searchQuery !== '' ? filteredWorkflows : specificWorkFlow)
                      .length > 0 && (
                      <View>
                        <View style={WorkFlowModalStyles.AddCancelBtnView}>
                          <TouchableOpacity onPress={handleButtonClick}>
                            <View style={WorkFlowModalStyles.AddView}>
                              <Text style={WorkFlowModalStyles.buttonTxt}>
                                {Strings.ADDWORKFLOW}
                              </Text>
                            </View>
                          </TouchableOpacity>

                          <TouchableOpacity onPress={handleAddWorkFlowModal}>
                            <View style={WorkFlowModalStyles.cancelView}>
                              <Text style={WorkFlowModalStyles.buttonTxt}>
                                {Strings.CANCEL}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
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

export default AddWorkFlowModal;
