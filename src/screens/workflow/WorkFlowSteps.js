import React from 'react';
import {View, Text, TouchableOpacity, Image} from 'react-native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Strings from '../../utils/Strings';
import {IconSizes} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import AttachPickerModal from './WorkFlowModals/AttachPickerModal';
import ToggleSwitch from './ToggleSwitch';
import Colors from '../../utils/Colors';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Search from '../workorder/search/Search';
import {SearchDimensions} from '../../utils/Values';
import {Status, WINDOWWIDTH} from '../../utils/constants';

const WorkFlowSteps = ({
  item,
  label,
  checked: defaultChecked,
  onChange,
  navigation,
}) => {
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [isToggleOn, setIsToggleOn] = React.useState(false);
  const [checked, setChecked] = React.useState(defaultChecked || false);
  const [isDatePickerVisible, setDatePickerVisibility] = React.useState(false);
  const [textInputValue, setTextInputValue] = React.useState('');
  const [isDropDownExpanded, setDropDownExpanded] = React.useState(false);
  const [selectedOption, setSelectedOption] = React.useState('');

  const handleToggle = () => {
    setIsToggleOn(prevState => !prevState);
  };

  const handleCheckbox = () => {
    const newChecked = !checked;
    setChecked(newChecked);
    if (onChange) {
      onChange(newChecked);
    }
    setIsToggleOn(newChecked);
  };

  const handleTextInputChange = text => {
    setTextInputValue(text);
    if (text !== '') {
      setIsToggleOn(true);
    } else {
      setIsToggleOn(false);
    }
  };

  const showDatePicker = () => {
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = date => {
    console.warn('A date has been picked: ', date);
    hideDatePicker();
    setIsToggleOn(true);
  };

  return (
    <View key={item.name}>
      <View key={item.name}>
        {item.type === 'Content Only' ? (
          <View style={WorkFlowStyles.mainItemView}>
            <View>
              <TouchableOpacity
                onPress={() => setSelectedDocPickerModalVisible(true)}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/AttachImg.png')}
                    style={WorkFlowStyles.titleAttachImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
            <View>
              <ToggleSwitch
                disabled={false}
                isOn={isToggleOn}
                onColor={Colors.ToggleonColor}
                offColor={Colors.ToggleOFFColor}
                size="small"
                icon={
                  <Icon
                    name={Strings.CIRCLEOUTLINE}
                    size={IconSizes.MEDIUMSMALLLARGE}
                  />
                }
                onToggle={handleToggle}
              />
            </View>
          </View>
        ) : item.type === 'Numeric ' ? (
          <View>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkFlowStyles.iconTxtView}>
                <View>
                  <Image
                    source={require('../../assets/Images/InputData.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                </View>
                <View>
                  <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                  <Text style={WorkFlowStyles.required}>
                    {Strings.REQUIRED}
                  </Text>
                </View>
              </View>
              <View>
                <ToggleSwitch
                  disabled={false}
                  isOn={isToggleOn}
                  onColor={Colors.ToggleonColor}
                  offColor={Colors.ToggleOFFColor}
                  size="small"
                  icon={
                    <Icon
                      name={Strings.CIRCLEOUTLINE}
                      size={IconSizes.MEDIUMSMALLLARGE}
                    />
                  }
                  onToggle={handleToggle}
                />
              </View>
            </View>
            <View style={WorkFlowStyles.textInptStyle}>
              <View style={WorkFlowStyles.searchandtextView}>
                <Search
                  onChangeText={handleTextInputChange}
                  // onChangeText={text => setTextInputValue(text)}
                  //   value={search}
                  value={textInputValue}
                  // onBlur={handleToggle}
                  width={(WINDOWWIDTH * 60) / 100}
                  height={SearchDimensions.HEIGHT}
                  borderWidth={1}
                  borderColor={Colors.searchbgColor}
                  placeholder={'Enter Distance  '}
                  inputStyle={WorkFlowStyles.searchinptStyle}
                  borderBottomWidth={1}
                  iconColor={Colors.iconColor}
                  placeholderTextColor={Colors.detailsSearch}
                />
                <View style={WorkFlowStyles.customtxtinptView}>
                  <View
                    style={WorkFlowStyles.customTextInput}>
                    <Text
                      style={WorkFlowStyles.customText}>
                      Miles
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        ) : item.type === 'Complete a Form' ? (
          <View style={WorkFlowStyles.mainItemView}>
            <View style={WorkFlowStyles.titleSubView}>
              <Image
                source={require('../../assets/Images/FormMaster.png')}
                style={WorkFlowStyles.titleImgView}
              />
              <View>
                <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                <Text style={WorkFlowStyles.required}>{Strings.REQUIRED}</Text>
              </View>
            </View>
            <View>
              <ToggleSwitch
                disabled={false}
                isOn={isToggleOn}
                onColor={Colors.ToggleonColor}
                offColor={Colors.ToggleOFFColor}
                size="small"
                icon={
                  <Icon
                    name={Strings.CIRCLEOUTLINE}
                    size={IconSizes.MEDIUMSMALLLARGE}
                  />
                }
                onToggle={handleToggle}
              />
            </View>
          </View>
        ) : item.type === 'Date' ? (
          <View style={WorkFlowStyles.mainItemView}>
            <TouchableOpacity onPress={showDatePicker}>
              <View style={WorkFlowStyles.titleSubView}>
                <Image
                  source={require('../../assets/Images/InputData.png')}
                  style={WorkFlowStyles.titleImgView}
                />
                <View>
                  <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                  <Text style={WorkFlowStyles.required}>
                    {Strings.REQUIRED}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
            <View>
              <ToggleSwitch
                disabled={false}
                isOn={isToggleOn}
                onColor={Colors.ToggleonColor}
                offColor={Colors.ToggleOFFColor}
                size="small"
                icon={
                  <Icon
                    name={Strings.CIRCLEOUTLINE}
                    size={IconSizes.MEDIUMSMALLLARGE}
                  />
                }
                onToggle={handleToggle}
              />
            </View>
          </View>
        ) : item.type === 'Numeric ' ? (
          <View>
            <View style={WorkFlowStyles.titleSubView}>
              <Image
                source={require('../../assets/Images/InputData.png')}
                style={WorkFlowStyles.titleImgView}
              />
              <View>
                <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                <Text style={WorkFlowStyles.required}>{Strings.REQUIRED}</Text>
              </View>
            </View>
          </View>
        ) : item.type === 'Numeric ' ? (
          <View>
            <View style={WorkFlowStyles.titleSubView}>
              <Image
                source={require('../../assets/Images/InputData.png')}
                style={WorkFlowStyles.titleImgView}
              />
              <View>
                <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                <Text style={WorkFlowStyles.required}>{Strings.REQUIRED}</Text>
              </View>
            </View>
          </View>
        ) : item.type === 'Multiple Choice' ? (
          <View>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkFlowStyles.titleSubView}>
                <Image
                  source={require('../../assets/Images/statusList.png')}
                  style={WorkFlowStyles.titleImgView}
                />
                <View>
                  <Text style={WorkFlowStyles.titleofStepDropdown}>
                    {item.name}
                  </Text>
                </View>
              </View>
              <View>
                <ToggleSwitch
                  disabled={false}
                  isOn={isToggleOn}
                  onColor={Colors.ToggleonColor}
                  offColor={Colors.ToggleOFFColor}
                  size="small"
                  icon={
                    <Icon
                      name={Strings.CIRCLEOUTLINE}
                      size={IconSizes.MEDIUMSMALLLARGE}
                    />
                  }
                  onToggle={handleToggle}
                />
              </View>
            </View>
            <TouchableOpacity
              onPress={() => setDropDownExpanded(!isDropDownExpanded)}>
              <View style={WorkFlowStyles.dropDownMainView}>
                <View style={WorkFlowStyles.dropDownSubView}>
                  <Text style={WorkFlowStyles.dropdownStatusTxt}>
                    {selectedOption || 'Select Here to Open Drop Down'}
                  </Text>
                  {isDropDownExpanded ? (
                    <Icon
                      name={Strings.ARROWDOWN}
                      style={WorkFlowStyles.arrowstyle}
                      size={IconSizes.MEDIUM}
                    />
                  ) : (
                    <Icon
                      style={WorkFlowStyles.arrowstyle}
                      name={'chevron-back-outline'}
                      size={IconSizes.MEDIUM}
                    />
                  )}
                </View>
              </View>
            </TouchableOpacity>

            {isDropDownExpanded && (
              <View>
                <TouchableOpacity
                  style={WorkFlowStyles.dropDownMainViewSub}
                  onPress={() => {
                    setSelectedOption(Status.IN_PROGRESS);
                    setIsToggleOn(true);
                    setDropDownExpanded(false);
                  }}>
                  <View style={WorkFlowStyles.dropDownSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>
                     {Status.IN_PROGRESS}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={WorkFlowStyles.dropDownMainViewSub}
                  onPress={() => {
                    setSelectedOption(Status.TO_DO);
                    setIsToggleOn(true);
                    setDropDownExpanded(false);
                  }}>
                  <View style={WorkFlowStyles.dropDownSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>{Status.TO_DO}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={WorkFlowStyles.dropDownMainViewSub}
                  onPress={() => {
                    setSelectedOption(Status.HOLD);
                    setIsToggleOn(true);
                    setDropDownExpanded(false);
                  }}>
                  <View style={WorkFlowStyles.dropDownSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>{Status.HOLD}</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={WorkFlowStyles.dropDownMainViewSub}
                  onPress={() => {
                    setSelectedOption(Status.COMPLETED);
                    setIsToggleOn(true);
                    setDropDownExpanded(false);
                  }}>
                  <View style={WorkFlowStyles.dropDownSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>
               {Status.COMPLETED}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : item.type === 'Yes/No' ? (
          <View style={WorkFlowStyles.mainItemView}>
            <View style={WorkFlowStyles.titleSubView}>
              <TouchableOpacity onPress={handleCheckbox} activeOpacity={0.8}>
                <View
                  style={WorkFlowStyles.checkmarkView}>
                  {checked ? (
                    <Icon
                      name="checkmark"
                      size={24}
                      style={WorkFlowStyles.checkMark}
                    />
                  ) : (
                    <Icon
                      name="stop"
                      size={24}
                      color={Colors.white}
                      style={WorkFlowStyles.checkMark}
                    />
                  )}
                </View>
              </TouchableOpacity>
              <View style={WorkFlowStyles.woname}>
                <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                <Text style={WorkFlowStyles.required}>{Strings.REQUIRED}</Text>
              </View>
            </View>
            <View>
              <ToggleSwitch
                disabled={false}
                isOn={isToggleOn}
                onColor={Colors.ToggleonColor}
                offColor={Colors.ToggleOFFColor}
                size="small"
                icon={
                  <Icon
                    name={Strings.CIRCLEOUTLINE}
                    size={IconSizes.MEDIUMSMALLLARGE}
                  />
                }
                onToggle={handleToggle}
              />
            </View>
          </View>
        ) : (
          <View>
            <Text>{Strings.NORELATEDSTEPS}</Text>
          </View>
        )}
      </View>

      <AttachPickerModal
        handleAttachPickerModal={() => setSelectedDocPickerModalVisible(false)}
        handleAttachPickerCloseModal={selectedDocPickerModalVisible}
        navigation={navigation}
      />
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        onConfirm={handleConfirm}
        onCancel={hideDatePicker}
      />
    </View>
  );
};

export default WorkFlowSteps;
