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
import {WINDOWWIDTH} from '../../utils/constants';

const WorkFlowSteps = ({
  item,
  label,
  checked: defaultChecked,
  onChange,
  navigation,
}) => {
  // console.log(item, 'sudheer');
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [DropDownViewExpanded, setDropDownViewExpanded] = React.useState(false);
  const [isToggleOn, setIsToggleOn] = React.useState(false);
  const [checked, setChecked] = React.useState(defaultChecked || false);
  const [isDatePickerVisible, setDatePickerVisibility] = React.useState(false);
  const [textInputValue, setTextInputValue] = React.useState('');
  const [isDropDownExpanded, setDropDownExpanded] = React.useState(false);
  const [selectedOption, setSelectedOption] = React.useState('');

  // const handleToggle = () => {
  //   setIsToggleOn(prevState => !prevState);
  // };

  const handleToggle = () => {
    setIsToggleOn(prevState => !prevState);
  };

  const handleCheckbox = () => {
    const newChecked = !checked;
    setChecked(newChecked);
    if (onChange) {
      onChange(newChecked);
    }
    setIsToggleOn(newChecked); // Set the toggle state based on the newChecked value
  };

  const handleTextInputChange = text => {
    setTextInputValue(text);
    if (text !== '') {
      setIsToggleOn(true); // Turn on the toggle when the text input value is not empty
    } else {
      setIsToggleOn(false); // Turn off the toggle when the text input value is empty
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
                <View style={{marginLeft: 2}}>
                  <View
                    style={{
                      height: 42,
                      width: (WINDOWWIDTH * 25) / 100,
                      borderWidth: 1,
                      borderColor: 'black',
                      borderRadius: 10,
                    }}>
                    <Text
                      style={{
                        textAlign: 'center',
                        marginTop: 10,
                        color: 'black',
                      }}>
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
                    setSelectedOption('Inprogress');
                    setIsToggleOn(true);
                    setDropDownExpanded(false);
                  }}>
                  <View style={WorkFlowStyles.dropDownSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>
                      Inprogress
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={WorkFlowStyles.dropDownMainViewSub}
                  onPress={() => {
                    setSelectedOption('To Do');
                    setIsToggleOn(true);
                    setDropDownExpanded(false);
                  }}>
                  <View style={WorkFlowStyles.dropDownSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>To Do</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={WorkFlowStyles.dropDownMainViewSub}
                  onPress={() => {
                    setSelectedOption('Hold');
                    setIsToggleOn(true);
                    setDropDownExpanded(false);
                  }}>
                  <View style={WorkFlowStyles.dropDownSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>Hold</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={WorkFlowStyles.dropDownMainViewSub}
                  onPress={() => {
                    setSelectedOption('Completed');
                    setIsToggleOn(true);
                    setDropDownExpanded(false);
                  }}>
                  <View style={WorkFlowStyles.dropDownSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>
                      Completed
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
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginTop: 5,
                    marginLeft: 4,
                  }}>
                  {checked ? (
                    <Icon
                      name="checkmark"
                      size={24}
                      style={{
                        height: 24,
                        width: 24,
                        borderWidth: 1,
                        // marginRight: 8,
                      }}
                    />
                  ) : (
                    <Icon
                      name="stop"
                      size={24}
                      color="white"
                      style={{
                        height: 24,
                        width: 24,
                        borderWidth: 1,
                        // borderRadius: 4,
                        // marginRight: 8,
                      }}
                    />
                  )}
                  {/* <Text>{label}</Text> */}
                </View>
              </TouchableOpacity>
              <View style={{marginLeft: 2}}>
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
            <Text>No Steps Related</Text>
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
