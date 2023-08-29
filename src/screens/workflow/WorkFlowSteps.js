import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  FlatList,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Strings from '../../utils/Strings';
import {IconSizes} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import AttachPickerModal from './WorkFlowModals/AttachPickerModal';
import ToggleSwitch from './ToggleSwitch';
import Colors from '../../utils/Colors';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Search from '../workorder/search/Search';
import NotesItem from '../workorderdetails/NotesItem';
import {ContentTypes, Status, WINDOWWIDTH, NOTES} from '../../utils/constants';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import WorkFlowAttachments from './WorkFlowAttachments';
import AddNoteModal from './WorkFlowModals/AddNoteModal';
import AttachMediaModal from './WorkFlowModals/AttachMediaModal';
import {PESDK} from 'react-native-photoeditorsdk';
import CameraModal from './CameraModal';
import VideoModal from './VideoModal';
import {SubNavigation} from '../../navigation/SubNavigation';
import {VESDK} from 'react-native-videoeditorsdk';
import RNFS from 'react-native-fs';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import { getWorkFlowsAsync } from '../../services/WorkFlowService';

const WorkFlowSteps = ({
  item,
  checked: defaultChecked,
  onChange,
  navigation,
  custNo,
  route,
  workorder_workflow_step_notes,
  onAddNote,
  sono,
}) => {
  console.log(item, 'test');
  const JobStatusValue = route.params.jobStatus;

  const [workflownotes, setworkflownotes] = React.useState(
    workorder_workflow_step_notes,
  );
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [isToggleOn, setIsToggleOn] = React.useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = React.useState(null);
  const [checked, setChecked] = React.useState(defaultChecked || false);
  const [isDatePickerVisible, setDatePickerVisibility] = React.useState(false);
  const [isDropDownExpanded, setDropDownExpanded] = React.useState(false);
  const [selectedOption, setSelectedOption] = React.useState('');
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [handleAddNoteModalVisible, sethandleAddNoteModalVisible] =
    React.useState(false);
  const [handleAttachMediaModalVisible, sethandleAttachMediaModalVisible] =
    React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState(
    item.attachment_list,
  );
  const [imageget, setimageget] = React.useState('');
  const [textInputValues, setTextInputValues] = React.useState({});
  const [photoObj, setPhotoObj] = React.useState({});
  const [selectedDate, setSelectedDate] = React.useState(new Date());
  const [enteredData, setEnteredData] = React.useState({});
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [videoModalVisible, setvideoModalVisible] = React.useState(false);
  const [RecVideo, setRecVideo] = React.useState(false);
  const [StepnotesViewExpanded, setstepNotesViewExpanded] =
    React.useState(true);

  const isFocused = useIsFocused();
  const handleTextInputChange = (key, text, stepId) => {
    setTextInputValues(prevValues => ({...prevValues, [key]: text}));
    setIsToggleOn(text !== '');
    setEnteredData(prevData => ({...prevData, [stepId]: text}));
    if (onChange) {
      onChange(item.name, text, stepId);
    }
  };

  const getWorkOrdersDetails = React.useCallback(async () => {
    const responseWorkFlows = await getWorkFlowsAsync(sono);
    const source =
      responseWorkFlows?.data?.workorder_workflow
        .find(
          workflow =>
            workflow?.work_order_workflow_id ===
            item?.work_order_workflow_id,
        )
        ?.Workflows_steps.find(
          step => step?.workorder_step_id === item?.workorder_step_id,
        )?.notes?.workorder_workflow_step_notes || [];

        setworkflownotes(source);
  }, [item?.work_order_workflow_id, item?.workorder_step_id,sono]);

  const NoteSuccess = val => {
    let x = [...workflownotes, val];
    setworkflownotes(x);
  };

  const takePicture = async function (camera) {
    const options = {quality: 0.2, base64: true};
    const data = await camera.takePictureAsync(options);

    PESDK.openEditor(data.uri)
      .then(result => {
        setPhotoObj(result);
        setcameraModalVisible(false);
      })
      .catch(() => {
        setPhotoObj({});
        setcameraModalVisible(false);
      });
  };

  const Submit = async camera => {
    if (camera) {
      setRecVideo(!RecVideo);
      const {uri} = await camera.current.recordAsync();

      VESDK.openEditor(uri).then(
        result => {
          const fileUri = photoObj.video;
          RNFS.readFile(fileUri, 'base64')
            .then(res => {
              setPhotoObj(result);
              setvideoModalVisible(false);
            })
            .catch(() => {});

          // setVideoUrl(uri);
        },
        error => {},
      );
    }
  };
  const Stop = camera => {
    setRecVideo(!RecVideo);
    camera.current.stopRecording();
  };
  const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
  const handleAttachModal = () => {
    sethandleAttachMediaModalVisible(!handleAttachMediaModalVisible);
    item;
  };
  const getEnteredDataForStepId = stepId => {
    return enteredData[stepId] || '';
  };

  const handleDateChange = date => {
    setSelectedDate(date);
  };

  const handleimgChange = img => {
    item = [...item.attachment_list, img];
    setimageget(img);
    setIsToggleOn(true);
  };
  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
  };
  const handleTakeaVideo = () => {
    setvideoModalVisible(!videoModalVisible);
  };
  const handleToggle = () => {
    const hasAttachments = item.attachment_list.length > 1;
    if (hasAttachments) {
      setIsToggleOn(prevState => !prevState);
    }
  };

  const contentNoteToggle = () => {
    const contentNote = item.attachment_list.length > 0;
    if (contentNote) {
      setIsToggleOn(true);
    }
  };
  // const handleNoteOnlyToggle = () => {
  //   const Notepresent = workflownotes.length > 1;
  //   if (Notepresent) {
  //     setIsToggleOn(prevState => !prevState);
  //   }
  // };
  const handleNoteOnlyToggle = () => {
    const hasAttachments = workflownotes.length > 0;
    if (hasAttachments) {
      setIsToggleOn(prevState => !prevState);
    }
  };
  const handleCheckbox = () => {
    const newChecked = !checked;
    setChecked(newChecked);
    if (onChange) {
      onChange(newChecked);
    }
    setIsToggleOn(newChecked);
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
    handleDateChange(date);
  };

  const NavigateToImage = it => {
    setImageModalVisible(true);
    SetWoImage(it);
    setWorkOrderAttachments(item.attachment_list);
  };

  const handlenoteImageFun = img => {
    item = [...item.attachment_list, img];
    setimageget(img);
    setIsToggleOn(true);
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

  React.useEffect(() => {
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails, isFocused]);

  return (
    <View
      key={item.name}
      pointerEvents={JobStatusValue === 'Completed' ? 'none' : 'auto'}>
      <View key={item.name}>
        {item.type === ContentTypes.CONTENT_TYPE ? (
          <View>
            <View style={WorkFlowStyles.mainItemView}>
              <View>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedDocPickerModalVisible(true, item);
                  }}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Image
                      source={require('../../assets/Images/AttachImg.png')}
                      style={WorkFlowStyles.titleAttachImgView}
                    />
                    <View style={WorkFlowStyles.nameStyle}>
                      <Text style={WorkFlowStyles.titleofStep}>
                        {item.name}
                      </Text>
                    </View>
                    <View style={WorkFlowStyles.nameStyle}>
                      <Text style={WorkFlowStyles.required}>*</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={WorkFlowStyles.nameStyle}>
                <ToggleSwitch
                  disabled={false}
                  isOn={item.attachment_list.length > 1}
                  onColor={Colors.ToggleonColor}
                  offColor={Colors.ToggleOFFColor}
                  size={Strings.SMALL}
                  icon={
                    <Icon
                      name={Strings.CIRCLEOUTLINE}
                      size={IconSizes.MEDIUMSMALLLARGE}
                    />
                  }
                  onToggle={contentNoteToggle}
                />
              </View>
            </View>
            <ScrollView>
              <View style={WorkFlowStyles.attachmentView}>
                <View key={item.attachment_list}>
                  <WorkFlowAttachments
                    key={item.attachment_list}
                    media={item.attachment_list}
                    route={route}
                    data={imageget}
                  />
                </View>
              </View>
              {imageViewExpanded && item.attachment_list.length > 1 && (
                <View style={Workorderstyles.expandimagetagView}>
                  {chunkArray(item.attachment_list.slice(5), 5).map(
                    (chunk, rowIndex) => (
                      <View
                        key={rowIndex}
                        style={Workorderstyles.secondimgExpanded}>
                        {chunk.map(it => (
                          <View style={Workorderstyles.specificImg} key={it.ID}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(it)}>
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
            </ScrollView>
          </View>
        ) : item.type === ContentTypes.NUMERIC ? (
          <View>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkFlowStyles.iconTxtView}>
                <View>
                  <Image
                    source={require('../../assets/Images/InputData.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                </View>
                <View style={WorkFlowStyles.nameStyle}>
                  <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                </View>
                <View style={WorkFlowStyles.starView}>
                  <Text style={WorkFlowStyles.required}>*</Text>
                </View>
              </View>

              <View style={WorkFlowStyles.nameStyle}>
                <ToggleSwitch
                  disabled={false}
                  isOn={isToggleOn}
                  onColor={Colors.ToggleonColor}
                  offColor={Colors.ToggleOFFColor}
                  size={Strings.SMALL}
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
                  onChangeText={text =>
                    handleTextInputChange(
                      item.name,
                      text,
                      item.workorder_step_id,
                    )
                  }
                  value={getEnteredDataForStepId(item.workorder_step_id)}
                  width={(WINDOWWIDTH * 60) / 100}
                  height={30}
                  borderWidth={1}
                  borderColor={Colors.searchbgColor}
                  placeholder={Strings.ENTERDISTANCE}
                  inputStyle={WorkFlowStyles.searchinptStyle}
                  borderBottomWidth={1}
                  placeholderTextColor={Colors.detailsSearch}
                />
                <View style={WorkFlowStyles.customtxtinptView}>
                  <TouchableOpacity>
                    <View style={WorkFlowStyles.customTextInput}>
                      <Text style={WorkFlowStyles.customText}>
                        {Strings.MILES}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        ) : item.type === ContentTypes.COMPLETEFORM ? (
          <View style={WorkFlowStyles.mainItemView}>
            <View style={WorkFlowStyles.titleSubView}>
              <Image
                source={require('../../assets/Images/FormMaster.png')}
                style={WorkFlowStyles.titleImgView}
              />
              <View style={WorkFlowStyles.nameStyle}>
                <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
              </View>
              <View style={WorkFlowStyles.starView}>
                <Text style={WorkFlowStyles.required}>*</Text>
              </View>
            </View>
            <View style={WorkFlowStyles.nameStyle}>
              <ToggleSwitch
                disabled={false}
                isOn={isToggleOn}
                onColor={Colors.ToggleonColor}
                offColor={Colors.ToggleOFFColor}
                size={Strings.SMALL}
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
        ) : item.type === ContentTypes.DATE ? (
          <View style={WorkFlowStyles.mainItemView}>
            <TouchableOpacity onPress={showDatePicker}>
              <View style={WorkFlowStyles.titleSubView}>
                <Image
                  source={require('../../assets/Images/InputData.png')}
                  style={WorkFlowStyles.titleImgView}
                />
                <View style={WorkFlowStyles.nameStyle}>
                  <Text style={WorkFlowStyles.titleofStep}>{item.name}</Text>
                </View>
                <View style={WorkFlowStyles.starView}>
                  <Text style={WorkFlowStyles.required}>*</Text>
                </View>
              </View>
            </TouchableOpacity>
            <View style={WorkFlowStyles.nameStyle}>
              <ToggleSwitch
                disabled={false}
                isOn={isToggleOn}
                onColor={Colors.ToggleonColor}
                offColor={Colors.ToggleOFFColor}
                size={Strings.SMALL}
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
        ) : item.type === ContentTypes.CONTENTANDNOTE ? (
          <View>
            <View style={WorkFlowStyles.mainItemView}>
              <View>
                <TouchableOpacity onPress={handleAttachModal}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Image
                      source={require('../../assets/Images/contentnote.png')}
                      style={WorkFlowStyles.titleAttachImgView}
                    />
                    <View style={WorkFlowStyles.nameStyle}>
                      <Text style={WorkFlowStyles.titleofStep}>
                        {item.name}
                      </Text>
                    </View>
                    <View style={WorkFlowStyles.nameStyle}>
                      <Text style={WorkFlowStyles.required}>*</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={WorkFlowStyles.nameStyle}>
                <ToggleSwitch
                  disabled={false}
                  isOn={item.attachment_list.length > 0}
                  onColor={Colors.ToggleonColor}
                  offColor={Colors.ToggleOFFColor}
                  size={Strings.SMALL}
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
            <ScrollView>
              <View style={WorkFlowStyles.attachmentView}>
                <View key={item.attachment_list}>
                  <WorkFlowAttachments
                    key={item.attachment_list}
                    media={item.attachment_list}
                    route={route}
                    data={imageget}
                  />
                </View>
              </View>
              {imageViewExpanded && item.attachment_list.length > 1 && (
                <View style={Workorderstyles.expandimagetagView}>
                  {chunkArray(item.attachment_list.slice(5), 5).map(
                    (chunk, rowIndex) => (
                      <View
                        key={rowIndex}
                        style={Workorderstyles.secondimgExpanded}>
                        {chunk.map(it => (
                          <View style={Workorderstyles.specificImg} key={it.ID}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(it)}>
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
            </ScrollView>

            <View style={WorkFlowStyles.OnlyNotesView}>
              <Text style={WorkFlowStyles.NOTESTEXT}>
                Notes ({workflownotes.length})
              </Text>
              <TouchableOpacity
                onPress={() => {
                  SubNavigation({
                    to: NOTES,
                    params: {
                      sono: route.params.sono,
                      jobStatus: route.params.jobStatus,
                      custNo: route.params.custNo,
                      customerName: route.params.customerName,
                      work_order_workflow_id: item.work_order_workflow_id,
                      workorder_step_id: item.workorder_step_id,
                      action: 'WORKFLOW_SETP_NOTE',
                    },
                    navigation: navigation,
                  });
                }}>
                <Image
                  source={require('../../assets/Images/ForwardArrow.png')}
                  style={WorkFlowStyles.NotesForwardArrow}
                />
              </TouchableOpacity>
            </View>
            {workflownotes && workflownotes.length > 0 ? (
              <View style={WorkFlowStyles.NotesFlatListView}>
                <View>
                  <FlatList
                    data={workflownotes
                      ?.sort((a, b) => b.id - a.id)
                      .slice(0, 3)}
                    extraData={workflownotes}
                    keyExtractor={workflownotes.id}
                    initialNumToRender={workflownotes.noteslength}
                    // eslint-disable-next-line no-shadow
                    renderItem={({item}) => (
                      <NotesItem
                        item={item}
                        params={route.params}
                        action={false}
                        selectedNoteId={selectedNoteId2}
                      />
                    )}
                  />
                </View>
              </View>
            ) : (
              ''
            )}
          </View>
        ) : item.type === ContentTypes.MULTIPLECHOICE ? (
          <View>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkFlowStyles.titleSubView}>
                <Image
                  source={require('../../assets/Images/statusList.png')}
                  style={WorkFlowStyles.titleImgViewdropdown}
                />
                <View>
                  <Text style={WorkFlowStyles.titleofStepDropdown}>
                    {item.name}
                  </Text>
                </View>
                <View style={WorkFlowStyles.starView}>
                  <Text style={WorkFlowStyles.required}>*</Text>
                </View>
              </View>
              <View style={WorkFlowStyles.nameStyle}>
                <ToggleSwitch
                  disabled={false}
                  isOn={isToggleOn}
                  onColor={Colors.ToggleonColor}
                  offColor={Colors.ToggleOFFColor}
                  size={Strings.SMALL}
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
        ) : item.type === ContentTypes.YESNO ? (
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
              <View style={WorkFlowStyles.starView}>
                <Text style={WorkFlowStyles.required}>*</Text>
              </View>
            </View>
            <View style={WorkFlowStyles.nameStyle}>
              <ToggleSwitch
                disabled={false}
                isOn={isToggleOn}
                onColor={Colors.ToggleonColor}
                offColor={Colors.ToggleOFFColor}
                size={Strings.SMALL}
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
        ) : item.type === ContentTypes.NOTEONLY ? (
          <View>
            <View style={WorkFlowStyles.mainItemView}>
              <View>
                <TouchableOpacity
                  onPress={() => {
                    sethandleAddNoteModalVisible(true, item);
                  }}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Icon
                      name={'pencil'}
                      style={WorkFlowStyles.editIconView}
                      size={20}
                    />
                    <View>
                      <Text style={WorkFlowStyles.titleofStepDropdown}>
                        {item.name}
                      </Text>
                    </View>
                    <View style={WorkFlowStyles.starView}>
                      <Text style={WorkFlowStyles.required}>*</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
              <View style={WorkFlowStyles.nameStyle}>
                <ToggleSwitch
                  disabled={false}
                  isOn={isToggleOn}
                  onColor={Colors.ToggleonColor}
                  offColor={Colors.ToggleOFFColor}
                  size={Strings.SMALL}
                  icon={
                    <Icon
                      name={Strings.CIRCLEOUTLINE}
                      size={IconSizes.MEDIUMSMALLLARGE}
                    />
                  }
                  onToggle={handleNoteOnlyToggle}
                />
              </View>
            </View>
            <View>
              <View style={WorkFlowStyles.noteonlyView}>
                <TouchableOpacity
                  onPress={() =>
                    setstepNotesViewExpanded(!StepnotesViewExpanded)
                  }>
                  <View style={WorkFlowStyles.iconViews}>
                    {StepnotesViewExpanded === true ? (
                      <Icon
                        name={Strings.CHEVRONDOWNOUTLINE}
                        size={IconSizes.SMALL}
                        color={Colors.black2}
                        style={WoDetailsStyles.itemExpandingView}
                      />
                    ) : (
                      <Icon
                        name={Strings.CHEVRONFORWARDOUTLINE}
                        size={IconSizes.SMALL}
                        color={Colors.black2}
                        style={WoDetailsStyles.itemExpandingView}
                      />
                    )}
                    <Text style={WorkFlowStyles.NOTESTEXT}>
                      Notes ({workflownotes.length})
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    SubNavigation({
                      to: NOTES,
                      params: {
                        sono: route.params.sono,
                        jobStatus: route.params.jobStatus,
                        custNo: route.params.custNo,
                        customerName: route.params.customerName,
                        work_order_workflow_id: item.work_order_workflow_id,
                        workorder_step_id: item.workorder_step_id,
                        action: 'WORKFLOW_SETP_NOTE',
                        isFocused: isFocused,
                      },
                      navigation: navigation,
                    });
                  }}>
                  <Image
                    source={require('../../assets/Images/ForwardArrow.png')}
                    style={WorkFlowStyles.NotesForwardArrow}
                  />
                </TouchableOpacity>
              </View>
              {StepnotesViewExpanded === true ? (
                <View>
                  {workflownotes && workflownotes.length > 0 ? (
                    <View>
                      <View style={WorkFlowStyles.NotesFlatListView}>
                        <FlatList
                          data={workflownotes
                            ?.sort((a, b) => b.id - a.id)
                            .slice(0, 3)}
                          extraData={workflownotes}
                          keyExtractor={workflownotes.id}
                          initialNumToRender={workflownotes.noteslength}
                          // eslint-disable-next-line no-shadow
                          renderItem={({item}) => (
                            <NotesItem
                              item={item}
                              params={route.params}
                              action={false}
                              // refresh={isFocused}
                              selectedNoteId={selectedNoteId2}
                              // id={id}
                            />
                          )}
                        />
                      </View>
                    </View>
                  ) : (
                    ''
                  )}
                </View>
              ) : (
                ''
              )}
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
        handleimg={handleimgChange}
      />
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        onConfirm={handleConfirm}
        onCancel={hideDatePicker}
        // date={selectedDate}
      />

      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        customerNum={custNo}
        workOrderAttachments={workOrderAttachments}
        SetActiveObject={SetWoImage}
      />
      <AddNoteModal
        handleAddNoteModal={() => sethandleAddNoteModalVisible(false)}
        handleNoteCloseModal={handleAddNoteModalVisible}
        navigation={navigation}
        route={route}
        Item={item}
        workorder_workflow_step_notes={workflownotes}
        handleAddedNote={NoteSuccess}
      />

      <AttachMediaModal
        handleAttachMediaModal={() => sethandleAttachMediaModalVisible(false)}
        handleAttachMediaCloseModal={handleAttachMediaModalVisible}
        navigation={navigation}
        route={route}
        Item={item}
        isVisible={handleAttachMediaModalVisible}
        handleNextPageNavigation={handleTakeaPhoto}
        handleVideoPageNavigation={handleTakeaVideo}
        photoObj={photoObj}
        onaddednote={onAddNote}
        handleWorkflowAddedNote={NoteSuccess}
        handlenoteimg={handlenoteImageFun}
        // selectedStep={item}
        // handleimg={handleimgChange}
      />
      <CameraModal
        handleCameraModal={() => setcameraModalVisible(false)}
        handleCameraCloseModal={cameraModalVisible}
        navigation={navigation}
        route={route}
        takePicture={takePicture}
        switchCameraFun={switchCameraFun}
        cameraFlip={cameraSwitch}
      />
      <VideoModal
        handleVideoModal={() => setvideoModalVisible(false)}
        handleVideoCloseModal={videoModalVisible}
        navigation={navigation}
        route={route}
        takeVideo={RecVideo === true ? Stop : Submit}
        RecVideo={RecVideo}
      />
    </View>
  );
};

export default WorkFlowSteps;
