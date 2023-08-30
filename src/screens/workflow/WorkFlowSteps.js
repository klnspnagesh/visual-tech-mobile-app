import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  FlatList,
  Button,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Strings from '../../utils/Strings';
import {FontsFamily, IconSizes} from '../../utils/Values';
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
import Voice from '@react-native-voice/voice';
import ImagePicker from 'react-native-image-crop-picker';
// import TextRecognition from 'react-native-text-recognition';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import DocumentPicker from 'react-native-document-picker';
// Import the function that handles content URIs

const DEFAULT_HEIGHT = 500;
const DEFAULT_WITH = 600;
const defaultPickerOptions = {
  cropping: true,
  height: DEFAULT_HEIGHT,
  width: DEFAULT_WITH,
};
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
  console.log(item, 'jiii');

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
  const [videoObj, setVideoObj] = React.useState({});
  const [selectedDate, setSelectedDate] = React.useState(new Date());
  const [enteredData, setEnteredData] = React.useState({});
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [videoModalVisible, setvideoModalVisible] = React.useState(false);
  const [RecVideo, setRecVideo] = React.useState(false);
  const [StepnotesViewExpanded, setstepNotesViewExpanded] =
    React.useState(true);
  const [isListening, setIsListening] = React.useState(false);
  const [recognizedText, setRecognizedText] = React.useState('');
  const [imgSrc, setImgSrc] = React.useState(null);
  const [pickimgSrc, setpickImgSrc] = React.useState(null);
  const [text, setText] = React.useState('');
  const [progress, setProgress] = React.useState(0);

  const isFocused = useIsFocused();
  const handleTextInputChange = (key, text, stepId) => {
    setTextInputValues(prevValues => ({...prevValues, [key]: text}));
    setIsToggleOn(text !== '');
    setEnteredData(prevData => ({...prevData, [stepId]: text}));
    if (onChange) {
      onChange(item.name, text, stepId, route?.params?.sono);
    }
  };

  // React.useEffect(() => {}, [isFocused]);

  const getContentUriFilePath = async contentUri => {
    try {
      const doc = await DocumentPicker.getDocumentDetailsAsync({
        uri: contentUri,
      });

      if (doc.type === 'success') {
        const filePath = doc.fileCopyUri;
        return filePath;
      } else {
        console.log('Failed to get document details');
        return null;
      }
    } catch (error) {
      console.error('Error getting document details:', error);
      return null;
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
      try {
        setRecVideo(!RecVideo);
        const {uri} = await camera.current.recordAsync();
        console.log(uri, 'line 114');

        VESDK.openEditor(uri)
          .then(async result => {
            try {
              setPhotoObj(result);
              // setVideoObj(fileData);
              setvideoModalVisible(false);
            } catch (error) {
              console.error('Error reading file:', error);
              setPhotoObj({});
              // setVideoObj({});
              setcameraModalVisible(false);
            }
          })
          .catch(error => {
            console.error('VESDK error:', error);
          });
      } catch (error) {
        console.error('Recording error:', error);
      }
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
    // Set up voice recognition events when the component mounts
    Voice.onSpeechStart = onSpeechStartHandler;
    Voice.onSpeechRecognized = onSpeechRecognizedHandler;
    Voice.onSpeechResults = onSpeechResultsHandler;
    Voice.onSpeechError = onSpeechErrorHandler;

    return () => {
      // Clean up the voice recognition events when the component unmounts
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  // Event handlers for voice recognition
  const onSpeechStartHandler = e => {
    setIsListening(true);
  };

  const onSpeechRecognizedHandler = e => {
    // Handle recognition started event
  };

  const onSpeechResultsHandler = e => {
    const recognizedSpeech = e.value[0]; // Get the first recognized result
    setRecognizedText(recognizedSpeech);
    setIsListening(false);
  };

  const onSpeechErrorHandler = e => {
    setIsListening(false);
  };

  const startListening = async () => {
    try {
      await Voice.start('en-US'); // Start voice recognition with the specified locale
    } catch (e) {}
  };

  const recognizeTextFromImage = async path => {
    console.log(path, 'path');
    try {
      const recognizedText = await TextRecognition.recognize(path);
      console.log(recognizedText, '307');
      setText(recognizedText.text);
    } catch (err) {
      console.error(err, '310');
      setText('');
    }
    setProgress(0);
  };

  const recognizeFromCamera = async (options = defaultPickerOptions) => {
    try {
      const image = await ImagePicker.openCamera(options);
      console.log(image, 'testingcameraimg');
      setImgSrc({uri: image.path});
      await recognizeTextFromImage(image.path);
    } catch (err) {
      if (err.message !== 'User cancelled image selection') {
        console.error(err);
      }
    }
  };

  const openDocumentPicker = async type => {
    try {
      let res;
      switch (type) {
        case 'DocumentPickerTabs.PICKIMAGE':
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.images],
            allowMultiSelection: false, // Allow single image selection for text recognition
          });

          if (res) {
            console.log(res, 'Selected image');

            // Convert content URI to file path
            const filePath = await getContentUriFilePath(res.uri);
            if (filePath) {
              console.log('File path:', filePath);

              // Set the picked image source and process it
              setpickImgSrc({uri: filePath});
              // await recognizeTextFromImage(filePath);
              // processImage(filePath);
            } else {
              console.log('Failed to convert content URI to file path');
            }
          }

          break;
        default:
          break;
      }
    } catch (err) {
      console.log(err);
    }
  };

  const processImage = async imageUri => {
    try {
      const base64Data = await convertUriToBase64(imageUri);
      const recognizedText = await TextRecognition.recognizeFromBase64(
        base64Data,
      );
      console.log(recognizedText);
    } catch (error) {
      console.error('Error recognizing text:', error);
    }
  };

  const convertUriToBase64 = async uri => {
    const response = await fetch(uri);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(reader.result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };
  React.useEffect(() => {
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails, isFocused]);

  return (
    <View
      key={item.name}
      pointerEvents={JobStatusValue === 'Completed' ? 'none' : 'auto'}>
      {console.log(textInputValues, 'textValues')}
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
                  placeholder={item.workorder_step_content_note}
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

            <View style={{marginTop: 4}}>
              <View>
                <View style={WorkFlowStyles.titleSubView}>
                  <View
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}>
                    <View style={{flexDirection: 'row'}}>
                      <Icon
                        name={'mic-outline'}
                        style={WorkFlowStyles.editIconView}
                        size={28}
                      />
                      <View style={{marginTop: 5}}>
                        <Text style={WorkFlowStyles.titleofStepDropdown}>
                          Speech To Text
                        </Text>
                      </View>
                      <View style={WorkFlowStyles.starView}>
                        <Text style={WorkFlowStyles.required}>*</Text>
                      </View>
                    </View>
                    <View>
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
                  </View>
                </View>

                {/* <Button
                  title={isListening ? 'Stop...' : 'Start Speaking'}
                  onPress={startListening}
                  disabled={isListening}
                /> */}
                <TouchableOpacity
                  onPress={startListening}
                  style={{alignSelf: 'center'}}>
                  <View
                    style={{
                      height: 27,
                      width: (WINDOWWIDTH * 90) / 100,
                      backgroundColor: '#1A60A3',
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderRadius: 5,
                    }}>
                    <Text
                      style={{
                        color: 'white',
                        letterSpacing: 0.5,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      }}>
                      {isListening ? 'Stop...' : 'Start  Speaking'}
                    </Text>
                  </View>
                </TouchableOpacity>

                {recognizedText ? (
                  <View>
                    <Text
                      style={{
                        marginTop: 5,
                        fontWeight: 'bold',
                        fontSize: 14,
                        letterSpacing: 0.5,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      }}>
                      Recognized Text :
                    </Text>
                    <Text
                      style={{
                        marginTop: 4,
                        paddingHorizontal: 12,
                        fontSize: 14,
                        letterSpacing: 0.5,
                        borderWidth: 1,
                        borderColor: 'grey',
                        borderRadius: 4,
                      }}>
                      {recognizedText}
                    </Text>
                  </View>
                ) : (
                  ''
                )}
              </View>
            </View>

            <View style={{marginTop: 5}}>
              <View>
                <View style={WorkFlowStyles.titleSubView}>
                  <Icon
                    name={'scan-outline'}
                    style={WorkFlowStyles.editIconView}
                    size={28}
                  />
                  <View style={{marginTop: 5}}>
                    <Text style={WorkFlowStyles.titleofStepDropdown}>
                      Scan Data from Image
                    </Text>
                  </View>
                  <View style={WorkFlowStyles.starView}>
                    <Text style={WorkFlowStyles.required}>*</Text>
                  </View>
                </View>
              </View>

              {/* <Button
                title="Take a Picture"
                onPress={() => {
                  recognizeFromCamera();
                }}
              /> */}
              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}>
                <TouchableOpacity
                  onPress={() => {
                    recognizeFromCamera();
                  }}>
                  <View
                    style={{
                      height: 27,
                      width: (WINDOWWIDTH * 40) / 100,
                      backgroundColor: '#1A60A3',
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderRadius: 5,
                    }}>
                    <Text
                      style={{
                        color: 'white',
                        letterSpacing: 0.5,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      }}>
                      Camera
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    openDocumentPicker('DocumentPickerTabs.PICKIMAGE');
                  }}>
                  <View
                    style={{
                      height: 27,
                      width: (WINDOWWIDTH * 40) / 100,
                      backgroundColor: '#1A60A3',
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderRadius: 5,
                    }}>
                    <Text
                      style={{
                        color: 'white',
                        letterSpacing: 0.5,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      }}>
                      Gallery
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
              {text ? (
                <View>
                  <Text
                    style={{
                      marginTop: 5,
                      fontWeight: 'bold',
                      fontSize: 14,
                      letterSpacing: 0.5,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    }}>
                    Recognized Data :
                  </Text>
                  <Text
                    style={{
                      marginTop: 4,
                      paddingHorizontal: 12,
                      fontSize: 14,
                      letterSpacing: 0.5,
                      borderWidth: 1,
                      borderColor: 'grey',
                      borderRadius: 4,
                    }}>
                    {text}
                  </Text>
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
        videoObj={videoObj}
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
