import React from 'react';
import {View, Text, TouchableOpacity, Image, ScrollView} from 'react-native';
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
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';

const WorkFlowSteps = ({
  item,
  checked: defaultChecked,
  onChange,
  navigation,
  customerNum,
  route,
}) => {
  // console.log(route,'steps')
  console.log(item, customerNum, 'ksjfdhkj');
  // console.log(item,'sudheer')
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [isToggleOn, setIsToggleOn] = React.useState(false);
  const [checked, setChecked] = React.useState(defaultChecked || false);
  const [isDatePickerVisible, setDatePickerVisibility] = React.useState(false);
  const [textInputValue, setTextInputValue] = React.useState('');
  const [isDropDownExpanded, setDropDownExpanded] = React.useState(false);
  const [selectedOption, setSelectedOption] = React.useState('');
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);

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
    setIsToggleOn(text !== '' ? true : false);
  };

  const showDatePicker = () => {
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = date => {
    hideDatePicker();
    setIsToggleOn(true);
  };

  const navToImg = it => {
    setImageModalVisible(true);
    SetWoImage(it);
  };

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
    <View key={item.name}>
      <View key={item.name}>
        {item.type === 'Content Only' ? (
          <View>
            <View style={WorkFlowStyles.mainItemView}>
              <View>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedDocPickerModalVisible(true);
                      console.log(item, 'nagesh');
                  }}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Image
                      source={require('../../assets/Images/AttachImg.png')}
                      style={WorkFlowStyles.titleAttachImgView}
                    />
                    <View style={{flexDirection:'row'}}>
                      <Text style={WorkFlowStyles.titleofStep}>
                        {item.name}
                      </Text>
                     
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={{flexDirection:'row'}}>
              <View style={{flexDirection:'row',marginTop:8,marginRight:4}}>
                {/* <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text> */}
                <Text style={WorkFlowStyles.required}>*</Text>
              </View>
                <ToggleSwitch
                  disabled={false}
                  isOn={item.attachment_list.length > 0}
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
            <ScrollView style={{flex: 1}}>
              <TouchableOpacity>
                <View style={{marginTop: 5, flexDirection: 'row'}}>
                  {item.attachment_list.slice(0, 5).map(it => (
                    <TouchableOpacity onPress={() => navToImg(it)} key={it.id}>
                      <Image
                        source={{uri: it.thumbnail}}
                        style={{height: 48, width: 48, marginLeft: 8}}
                      />
                    </TouchableOpacity>
                  ))}
                  {item.attachment_list.length > 3 && !imageViewExpanded && (
                    <TouchableOpacity
                      onPress={() => setimageViewExpanded(true)}>
                      <Image
                        source={require('../../assets/Images/elipsehorizontal.png')}
                        style={Workorderstyles.imagethreedots}
                      />
                    </TouchableOpacity>
                  )}
                </View>
                {/* {imageViewExpanded && item.attachment_list.length > 1 && (
                  <View style={Workorderstyles.imagetagView}>
                    <View style={Workorderstyles.imgExpanded}>
                    {item.attachment_list.slice(5).map((it, index) => (
  <TouchableOpacity key={index}>
    <Image
      source={{ uri: it.thumbnail }}
      style={{ height: 48, width: 48, marginLeft: 8 }}
    />
  </TouchableOpacity>
))}
                      <TouchableOpacity
                        onPress={() => setimageViewExpanded(false)}>
                        <Icon
                          name="chevron-up-outline"
                          size={22}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                )} */}
                        {imageViewExpanded && item.attachment_list.length > 1 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(item.attachment_list.slice(5), 5).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.secondimgExpanded}>
                          {chunk.map((it, index) => (
                            <View
                              style={Workorderstyles.specificImg}
                              key={it.ID}>
                              <TouchableOpacity onPress={() => navToImg(it)}>
                                <Image
                                  source={{uri: it.thumbnail}}
                                  style={Workorderstyles.imageStyle}
                                />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ),
                    )}
                    {imageViewExpanded === true && (
                      <TouchableOpacity
                        onPress={() => setimageViewExpanded(false)}>
                        <Icon
                          name="chevron-up-outline"
                          size={22}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </TouchableOpacity>
            </ScrollView>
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
                <View style={{flexDirection:'row'}}>
                  <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                
                </View>
              </View>
              <View style={{flexDirection:'row'}}>
              <View style={{flexDirection:'row',marginTop:10,marginRight:4}}>
                {/* <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text> */}
                <Text style={WorkFlowStyles.required}>*</Text>
              </View>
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
                  height={30}
                  borderWidth={1}
                  borderColor={Colors.searchbgColor}
                  placeholder={'Enter Distance  '}
                  inputStyle={WorkFlowStyles.searchinptStyle}
                  borderBottomWidth={1}
                  // iconColor={Colors.iconColor}
                  placeholderTextColor={Colors.detailsSearch}
                />
                <View style={WorkFlowStyles.customtxtinptView}>
                  <View style={WorkFlowStyles.customTextInput}>
                    <Text style={WorkFlowStyles.customText}>Miles</Text>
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
              <View style={{flexDirection:'row'}}>
                <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                {/* <Text style={WorkFlowStyles.required}>*</Text> */}
              </View>
            </View>
            <View style={{flexDirection:'row'}}>
            <View style={{flexDirection:'row',marginTop:10,marginRight:4}}>
                {/* <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text> */}
                <Text style={WorkFlowStyles.required}>*</Text>
              </View>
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
                <View style={{flexDirection:'row'}}>
                  <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                 
                </View>
              </View>
            </TouchableOpacity>
            <View style={{flexDirection:'row'}}>
            <View style={{flexDirection:'row',marginTop:10,marginRight:4}}>
                {/* <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text> */}
                <Text style={WorkFlowStyles.required}>*</Text>
              </View>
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
                  style={WorkFlowStyles.titleImgViewdropdown}
                />
                <View style={{marginRight:6}}>
                 
                  <Text style={WorkFlowStyles.titleofStepDropdown}>
                    {item.name}
                  </Text>
                </View>
              </View>
              <View style={{flexDirection:'row'}}>
              <View style={{flexDirection:'row',marginTop:10,marginRight:4}}>
                {/* <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text> */}
                <Text style={WorkFlowStyles.required}>*</Text>
              </View>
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
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>
                      {Status.TO_DO}
                    </Text>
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
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>
                      {Status.HOLD}
                    </Text>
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
                <View style={WorkFlowStyles.checkmarkView}>
                  {checked ? (
                    <Icon
                      name="checkmark"
                      size={IconSizes.LARGE}
                      style={WorkFlowStyles.checkMark}
                    />
                  ) : (
                    <Icon
                      name="stop"
                      size={IconSizes.LARGE}
                      color={Colors.white}
                      style={WorkFlowStyles.checkMark}
                    />
                  )}
                </View>
              </TouchableOpacity>
              <View style={WorkFlowStyles.woname}>
                <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
       
              </View>
            </View>
            <View style={{flexDirection:'row'}}>
            <View style={{flexDirection:'row',marginTop:10,marginRight:4}}>
                {/* <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text> */}
                <Text style={WorkFlowStyles.required}>*</Text>
              </View>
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
        route={route}
        selectedStep={item}
      />
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        onConfirm={handleConfirm}
        onCancel={hideDatePicker}
      />

      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        img={WoImage}
        customerNum={customerNum}
      />
    </View>
  );
};

export default WorkFlowSteps;
