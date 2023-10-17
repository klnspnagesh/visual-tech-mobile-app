import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  FlatList,
  TextInput,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Strings from '../../utils/Strings';
import {FontsValues, IconNames, IconSizes} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import AttachPickerModal from './WorkFlowModals/AttachPickerModal';
import ToggleSwitch from './ToggleSwitch';
import Colors from '../../utils/Colors';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import Search from '../workorder/search/Search';
// import NotesItem from '../workorderdetails/NotesItem';
import StepNotes from '../workflow/StepNotes';
import {
  ContentTypes,
  Status,
  WINDOWWIDTH,
  NOTES,
  DocumentPickerTabs,
} from '../../utils/constants';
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
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import Voice from '@react-native-voice/voice';
import ImagePicker from 'react-native-image-crop-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import DocumentPicker from 'react-native-document-picker';
import {FontsFamily} from '../../utils/Values';
import {WorkflowLatestStyles} from './WorkflowLatestStyles';
import CustomRadioButton from './CustomRadioButon';
import RNFS from 'react-native-fs';

const DEFAULT_HEIGHT = 500;
const DEFAULT_WITH = 600;
const defaultPickerOptions = {
  cropping: true,
  height: DEFAULT_HEIGHT,
  width: DEFAULT_WITH,
};
import {
  PostAttachMediaAsync,
  getWorkFlowsAsync,
} from '../../services/WorkFlowService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';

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
  handleCheckbox,
  checkbox1,
  checkbox2,
  checkbox3,
  checkbox4,
  checkbox5,
  checkbox6,
}) => {
  const JobStatusValue = route.params.jobStatus;
  console.log(item, custNo, route, 'page');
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
  const [showNotes, setShowNotes] = React.useState(true);
  const [option1, setOption1] = React.useState(false);
  const [option2, setOption2] = React.useState(false);
  const [noteState, setNoteState] = React.useState(false);
  const [selectedRadioOption, setSelectedRadioOption] = React.useState(null);

  const handleOptionChange = option => {
    setSelectedRadioOption(option);
  };

  const isFocused = useIsFocused();
  const handleTextInputChange = (key, text2, stepId) => {
    setTextInputValues(prevValues => ({...prevValues, [key]: text2}));
    textInputValues;
    setIsToggleOn(text2 !== '');
    setEnteredData(prevData => ({...prevData, [stepId]: text2}));
    if (onChange) {
      onChange(item.name, text, stepId, route?.params?.sono);
    }
    setSelectedNoteId2(null);
  };

  const getContentUriFilePath = async contentUri => {
    try {
      const doc = await DocumentPicker.getDocumentDetailsAsync({
        uri: contentUri,
      });

      if (doc.type === Strings.SUCCESS) {
        const filePath = doc.fileCopyUri;
        return filePath;
      } else {
        return null;
      }
    } catch (error) {
      return null;
    }
  };

  const getWorkOrdersDetails = React.useCallback(async () => {
    const responseWorkFlows = await getWorkFlowsAsync(sono);
    const source =
      responseWorkFlows?.data?.workorder_workflow
        .find(
          workflow =>
            workflow?.work_order_workflow_id === item?.work_order_workflow_id,
        )
        ?.Workflows_steps.find(
          step => step?.workorder_step_id === item?.workorder_step_id,
        )?.notes?.workorder_workflow_step_notes || [];

    setworkflownotes(source);
  }, [item?.work_order_workflow_id, item?.workorder_step_id, sono]);

  const NoteSuccess = val => {
    let x = [...workflownotes, val];
    setworkflownotes(x);
  };

  const PostAttachmentMedia = async (data, type) => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const fileName = data.uri.split('/').pop();
    const mimeType = data.uri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
    const imageObj = {
      base64: data.base64,
      fileType: type === DocumentPickerTabs.IMAGE ? mimeType : 'video/mp4',
      fileName: fileName,
    };
    const inpObj = {
      file_type: imageObj.fileType,
      filename: imageObj.fileName,
      content: imageObj.base64,
      technician: JSON.parse(user),
      customer: route.params.custNo,
      workorder: sono,
      equipment: 0,
      workorder_workflow: item?.work_order_workflow_id,
      workorder_step: item?.workorder_step_id,
    };
    const res = await PostAttachMediaAsync(inpObj);
    console.log(res, inpObj, 'resolution');
    if (res.success) {
      console.log(res, 'responceofImageAdd');
      handlenoteImageFun(res?.data?.attachment);
      return true;
    } else {
      return false;
    }
  };

  const takePicture = async function (camera) {
    const options = {quality: 0.2, base64: true};
    const data = await camera.takePictureAsync(options);
    console.log(data, 'dataURI');
    // PESDK.openEditor(data.uri)
    //   .then(result => {
    //     console.log(result, 'result');
    // setPhotoObj(data);
    const res = await PostAttachmentMedia(data, DocumentPickerTabs.IMAGE);
    if (res) {
      setcameraModalVisible(false);
    }
    // })
    // .catch(() => {
    //   setPhotoObj({});
    //   setcameraModalVisible(false);
    // });
  };

  const Submit = async camera => {
    if (camera) {
      try {
        setRecVideo(!RecVideo);
        const {uri} = await camera.current.recordAsync();
        const base64 = await RNFS.readFile(uri, 'base64');
        const data = {
          base64: base64,
          uri: uri,
        };
        const res = await PostAttachmentMedia(data, DocumentPickerTabs.VIDEO);
        if (res) {
          setvideoModalVisible(false);
        }
        // VESDK.openEditor(uri)
        //   .then(async result => {
        //     try {
        //       setPhotoObj(result);
        //       setvideoModalVisible(false);
        //     } catch (error) {
        //       setPhotoObj({});
        //       setVideoObj({});
        //       setcameraModalVisible(false);
        //     }
        //   })
        //   .catch(error => {});
      } catch (error) {}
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
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
    // sethandleAttachMediaModalVisible(!handleAttachMediaModalVisible);
    item;
  };
  const getEnteredDataForStepId = stepId => {
    return enteredData[stepId] || '';
  };

  const handleDateChange = date => {
    setSelectedDate(date);
    selectedDate;
  };

  const handleimgChange = img => {
    item = [...item.attachment_list, img];
    setimageget(img);
    setIsToggleOn(true);
  };
  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };
  const handleTakeaVideo = () => {
    setvideoModalVisible(!videoModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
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

  const handleNoteOnlyToggle = () => {
    const hasAttachments = workflownotes.length > 0;
    if (hasAttachments) {
      setIsToggleOn(prevState => !prevState);
    }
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
      await Voice.start('en-US');
    } catch (e) {}
  };

  const recognizeTextFromImage = async path => {
    try {
      const recognizedText2 = await TextRecognition.recognize(path);
      setText(recognizedText2.text);
    } catch (err) {
      setText('');
    }
    setProgress(0);
    progress;
  };

  const recognizeFromCamera = async (options = defaultPickerOptions) => {
    try {
      const image = await ImagePicker.openCamera(options);
      setImgSrc({uri: image.path});
      imgSrc;
      await recognizeTextFromImage(image.path);
    } catch (err) {
      if (err.message !== Strings.USERCALLEDIMGSECTION) {
        console.error(err);
      }
    }
  };

  const openDocumentPicker = async type => {
    try {
      let res;
      switch (type) {
        case Strings.DOCPICKERTABS:
          res = await DocumentPicker.pick({
            type: [DocumentPicker.types.images],
            allowMultiSelection: false,
          });

          if (res) {
            const filePath = await getContentUriFilePath(res.uri);
            if (filePath) {
              setpickImgSrc({uri: filePath});
              pickimgSrc;
            } else {
            }
          }

          break;
        default:
          break;
      }
    } catch (err) {}
  };

  React.useEffect(() => {
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails, isFocused]);

  return (
    <View
      key={item.name}
      pointerEvents={JobStatusValue === 'Completed' ? 'none' : 'auto'}>
      <View key={item.name}>
        {item.category === ContentTypes.CONTENT_TYPE ? (
          <View style={WorkflowLatestStyles.mainBorderView}>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkflowLatestStyles.ImageNameView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/AttachImg.png')}
                    style={WorkFlowStyles.titleAttachImgView}
                  />
                  <View>
                    <View>
                      <View style={{flexDirection: 'row'}}>
                        <Text style={WorkflowLatestStyles.StepName}>
                          {item.category}
                        </Text>
                        <Text style={WorkFlowStyles.required}>*</Text>
                      </View>
                      {/* <Text style={WorkflowLatestStyles.CustHeading}>
                        Customer View Allowed
                      </Text> */}
                      <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={WorkFlowStyles.nameStyle}>
                  {item.image_required === true ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{
                            height: 23,
                            width: 23,
                            marginTop: 4,
                          }}
                        />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    ''
                  )}
                  {item.note_required === true ? (
                    <View>
                      {workflownotes.length === 0 ? (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(false);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 4, marginTop: 5}}>
                            <Image
                              source={require('../../assets/Images/pencil_filled_add.png')}
                              style={{height: 24, width: 24, marginLeft: 5}}
                            />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(true);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 8, marginTop: 2}}>
                            <Image
                              source={require('../../assets/Images/EditIcon.png')}
                              style={{
                                height: 20,
                                width: 20,
                                marginLeft: 5,
                                marginTop: 4,
                              }}
                            />
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    ''
                  )}

                  <TouchableOpacity
                    onPress={() => handleCheckbox('checkbox1')}
                    activeOpacity={0.8}>
                    <View style={WorkFlowStyles.checkmarkView}>
                      {checkbox1 ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={IconSizes.SMALL}
                          style={WorkFlowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={IconSizes.SMALL}
                          color={Colors.white}
                          style={WorkFlowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Instructions :
              </Text>
            </View>

            <View style={WorkflowLatestStyles.descView}>
              <Text style={WorkflowLatestStyles.descTxt}>
                {item?.step_instructions}
              </Text>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Content :
              </Text>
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
                <View style={Workorderstyles.mainexpandimagetagView}>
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
                        name={IconNames.CHEVRONUPOUTLINE}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>

            {/* <View style={WorkFlowStyles.OnlyNotesView}>
              <Text style={WorkFlowStyles.NOTESTEXT}>Notes</Text>
              <TouchableOpacity onPress={() => setShowNotes(!showNotes)}>
                {showNotes ? (
                  <Icon
                    name={Strings.ARROWDOWN} // Icon for true condition
                    size={IconSizes.VERYSMALL}
                    style={{marginTop: 4, marginLeft: 4, color: 'black'}}
                  />
                ) : (
                  <Icon
                    name={Strings.CHEVRONBACK} // Icon for false condition
                    size={IconSizes.VERYSMALL}
                    style={{marginTop: 4, marginLeft: 4, color: 'black'}}
                  />
                )}
              </TouchableOpacity>
            </View> */}
            {showNotes && workflownotes && workflownotes.length > 0 ? (
              <View>
                <View>
                  <FlatList
                    data={workflownotes
                      ?.sort((a, b) => b.id - a.id)
                      .slice(0, 1)}
                    extraData={workflownotes}
                    keyExtractor={workflownotes.id}
                    initialNumToRender={workflownotes.noteslength}
                    // eslint-disable-next-line no-shadow
                    renderItem={({item}) => (
                      <StepNotes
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
        ) : item.category === ContentTypes.NUMERIC ? (
          // <View style={WorkflowLatestStyles.mainBorderView}>
          //   <View style={WorkFlowStyles.mainItemView}>
          //     <View style={WorkflowLatestStyles.ImageNameView}>
          //       {/* <TouchableOpacity onPress={handleAttachModal}> */}
          //       <View style={WorkFlowStyles.titleSubView}>
          //         <Image
          //           source={require('../../assets/Images/contentnote.png')}
          //           style={WorkFlowStyles.titleAttachImgView}
          //         />
          //         <View>
          //           <View>
          //             <Text style={WorkflowLatestStyles.StepName}>
          //               {item.category}
          //             </Text>
          //             {/* <Text style={WorkflowLatestStyles.Required}>
          //               Required
          //             </Text> */}
          //             {/* <Text style={WorkflowLatestStyles.CustHeading}>
          //               Customer View Allowed
          //             </Text> */}
          //             {/* <Text style={WorkflowLatestStyles.NotifHeading}>
          //               Notification : User1,User2,User3
          //             </Text> */}
          //           </View>
          //         </View>
          //       </View>
          //       {/* </TouchableOpacity> */}

          //       <View style={WorkFlowStyles.nameStyle}>
          //         <TouchableOpacity
          //           onPress={() => handleCheckbox('checkbox2')}
          //           activeOpacity={0.8}>
          //           <View style={WorkFlowStyles.checkmarkView}>
          //             {checkbox2 ? (
          //               <Icon
          //                 name={IconNames.CHECKMARK}
          //                 size={IconSizes.LARGE}
          //                 style={WorkFlowStyles.checkMark}
          //               />
          //             ) : (
          //               <Icon
          //                 name={IconNames.STOP}
          //                 size={IconSizes.LARGE}
          //                 color={Colors.white}
          //                 style={WorkFlowStyles.checkMark}
          //               />
          //             )}
          //           </View>
          //         </TouchableOpacity>
          //       </View>
          //     </View>
          //   </View>

          //   <ScrollView>
          //     <View style={WorkFlowStyles.attachmentView}>
          //       <View key={item.attachment_list}>
          //         <WorkFlowAttachments
          //           key={item.attachment_list}
          //           media={item.attachment_list}
          //           route={route}
          //           data={imageget}
          //         />
          //       </View>
          //     </View>
          //     {imageViewExpanded && item.attachment_list.length > 1 && (
          //       <View style={Workorderstyles.expandimagetagView}>
          //         {chunkArray(item.attachment_list.slice(5), 5).map(
          //           (chunk, rowIndex) => (
          //             <View
          //               key={rowIndex}
          //               style={Workorderstyles.secondimgExpanded}>
          //               {chunk.map(it => (
          //                 <View style={Workorderstyles.specificImg} key={it.ID}>
          //                   <TouchableOpacity
          //                     onPress={() => NavigateToImage(it)}>
          //                     <Image
          //                       source={{uri: it.thumbnail}}
          //                       style={Workorderstyles.imageStyle}
          //                     />
          //                   </TouchableOpacity>
          //                 </View>
          //               ))}
          //             </View>
          //           ),
          //         )}
          //         {imageViewExpanded === true && (
          //           <TouchableOpacity
          //             onPress={() => setimageViewExpanded(false)}>
          //             <Icon
          //               name={IconNames.CHEVRONUPOUTLINE}
          //               size={IconSizes.MEDIUM}
          //               color={Colors.black2}
          //               style={Workorderstyles.imgLstIcon}
          //             />
          //           </TouchableOpacity>
          //         )}
          //       </View>
          //     )}
          //   </ScrollView>

          //   <View style={WorkflowLatestStyles.descView}>
          //     <Text style={WorkflowLatestStyles.descTxt}>
          //       The instructions of the step are listed here. This is where you
          //       will follow the step instructions. It will have whatever amount
          //       of data that the user sets up with the step to allow for a step
          //       instruction.
          //     </Text>
          //   </View>

          //   <View style={WorkFlowStyles.textInptStyle}>
          //     <View style={WorkFlowStyles.searchandtextView}>
          //       <TextInput
          //         style={{
          //           marginTop: 1,
          //           height: 28, // Set the desired height
          //           borderColor: Colors.bgColor,
          //           borderWidth: 1,
          //           width: (WINDOWWIDTH * 70) / 100,
          //           borderRadius: 8,
          //           paddingHorizontal: 10,
          //           paddingVertical: 0, // Add some padding for better styling
          //         }}
          //         // onChangeText={text => this.setState({text})}
          //         // value={this.state.text}
          //         placeholder="Type something here"
          //         placeholderTextColor="#CCCCCC"
          //       />
          //       <View style={WorkFlowStyles.customtxtinptView}>
          //         <TouchableOpacity>
          //           <View style={WorkFlowStyles.customTextInput}>
          //             <Text style={WorkFlowStyles.customText}>
          //               {Strings.MILES}
          //             </Text>
          //           </View>
          //         </TouchableOpacity>
          //       </View>
          //     </View>
          //   </View>
          //   {workflownotes && workflownotes.length > 0 ? (
          //     <View>
          //       <View>
          //         <FlatList
          //           data={workflownotes
          //             ?.sort((a, b) => b.id - a.id)
          //             .slice(0, 1)}
          //           extraData={workflownotes}
          //           keyExtractor={workflownotes.id}
          //           initialNumToRender={workflownotes.noteslength}
          //           // eslint-disable-next-line no-shadow
          //           renderItem={({item}) => (
          //             <StepNotes
          //               item={item}
          //               params={route.params}
          //               action={false}
          //               selectedNoteId={selectedNoteId2}
          //             />
          //           )}
          //         />
          //       </View>
          //     </View>
          //   ) : (
          //     ''
          //   )}
          // </View>
          <View style={WorkflowLatestStyles.mainBorderView}>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkflowLatestStyles.ImageNameView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Chield_alt_fill_Step.png')}
                    style={WorkFlowStyles.titleAttachImgView}
                  />
                  <View>
                    <View>
                      <View style={{flexDirection: 'row'}}>
                        <Text style={WorkflowLatestStyles.StepName}>
                          {item.category}
                        </Text>
                        <Text style={WorkFlowStyles.required}>*</Text>
                        <TouchableOpacity>
                          <Image
                            source={require('../../assets/Images/eye_main.png')}
                            style={{
                              height: 15,
                              width: 15,
                              marginLeft: 3,
                              marginTop: 8,
                            }}
                          />
                        </TouchableOpacity>
                      </View>
                      {/* <Text style={WorkflowLatestStyles.CustHeading}>
                      Customer View Allowed
                    </Text> */}
                      <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={WorkFlowStyles.nameStyle}>
                  {item.image_required === true ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{height: 23, width: 23, marginTop: 4}}
                        />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    ''
                  )}

                  {item.note_required === true ? (
                    <View>
                      {workflownotes.length === 0 ? (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(false);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 4, marginTop: 5}}>
                            <Image
                              source={require('../../assets/Images/pencil_filled_add.png')}
                              style={{height: 24, width: 24, marginLeft: 5}}
                            />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(true);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 8, marginTop: 2}}>
                            <Image
                              source={require('../../assets/Images/EditIcon.png')}
                              style={{
                                height: 20,
                                width: 20,
                                marginLeft: 5,
                                marginTop: 4,
                              }}
                            />
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    ''
                  )}

                  <TouchableOpacity
                    onPress={() => handleCheckbox('checkbox1')}
                    activeOpacity={0.8}>
                    <View style={WorkFlowStyles.checkmarkView}>
                      {checkbox1 ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={IconSizes.SMALL}
                          style={WorkFlowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={IconSizes.SMALL}
                          color={Colors.white}
                          style={WorkFlowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Instructions :
              </Text>
            </View>

            <View style={WorkflowLatestStyles.descView}>
              <Text style={WorkflowLatestStyles.descTxt}>
                {item?.step_instructions}
              </Text>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Content :
              </Text>
            </View>
            <View style={WorkFlowStyles.textInptStyle}>
              <View style={WorkFlowStyles.searchandtextView}>
                <TextInput
                  style={{
                    marginTop: 1,
                    height: 28, // Set the desired height
                    borderColor: Colors.bgColor,
                    borderWidth: 1,
                    width: (WINDOWWIDTH * 70) / 100,
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 0, // Add some padding for better styling
                  }}
                  // onChangeText={text => this.setState({text})}
                  // value={this.state.text}
                  placeholder="Input Mileage Amount"
                  placeholderTextColor="#CCCCCC"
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
                <View style={Workorderstyles.mainexpandimagetagView}>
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
                        name={IconNames.CHEVRONUPOUTLINE}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>

            {/* <View style={WorkFlowStyles.OnlyNotesView}>
            <Text style={WorkFlowStyles.NOTESTEXT}>Notes</Text>
            <TouchableOpacity onPress={() => setShowNotes(!showNotes)}>
              {showNotes ? (
                <Icon
                  name={Strings.ARROWDOWN} // Icon for true condition
                  size={IconSizes.VERYSMALL}
                  style={{marginTop: 4, marginLeft: 4, color: 'black'}}
                />
              ) : (
                <Icon
                  name={Strings.CHEVRONBACK} // Icon for false condition
                  size={IconSizes.VERYSMALL}
                  style={{marginTop: 4, marginLeft: 4, color: 'black'}}
                />
              )}
            </TouchableOpacity>
          </View> */}
            {showNotes && workflownotes && workflownotes.length > 0 ? (
              <View>
                <View>
                  <FlatList
                    data={workflownotes
                      ?.sort((a, b) => b.id - a.id)
                      .slice(0, 1)}
                    extraData={workflownotes}
                    keyExtractor={workflownotes.id}
                    initialNumToRender={workflownotes.noteslength}
                    // eslint-disable-next-line no-shadow
                    renderItem={({item}) => (
                      <StepNotes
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
        ) : item.category === ContentTypes.COMPLETEFORM ? (
          <View style={WorkflowLatestStyles.mainBorderView}>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkflowLatestStyles.ImageNameView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/FormMaster.png')}
                    style={WorkFlowStyles.titleAttachImgView}
                  />
                  <View>
                    <View>
                      <View style={{flexDirection: 'row'}}>
                        <Text style={WorkflowLatestStyles.StepName}>
                          {item.category}
                        </Text>
                        <Text style={WorkFlowStyles.required}>*</Text>
                        <TouchableOpacity>
                          <Image
                            source={require('../../assets/Images/eye_main.png')}
                            style={{
                              height: 15,
                              width: 15,
                              marginLeft: 3,
                              marginTop: 8,
                            }}
                          />
                        </TouchableOpacity>
                      </View>
                      {/* <Text style={WorkflowLatestStyles.CustHeading}>
                        Customer View Allowed
                      </Text> */}
                      <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={WorkFlowStyles.nameStyle}>
                  {item.image_required === true ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{height: 23, width: 23, marginTop: 4}}
                        />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    ''
                  )}
                  {item.note_required === true ? (
                    <View>
                      {workflownotes.length === 0 ? (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(false);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 4, marginTop: 5}}>
                            <Image
                              source={require('../../assets/Images/pencil_filled_add.png')}
                              style={{height: 24, width: 24, marginLeft: 5}}
                            />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(true);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 8, marginTop: 2}}>
                            <Image
                              source={require('../../assets/Images/EditIcon.png')}
                              style={{
                                height: 20,
                                width: 20,
                                marginLeft: 5,
                                marginTop: 4,
                              }}
                            />
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    ''
                  )}

                  <TouchableOpacity
                    onPress={() => handleCheckbox('checkbox1')}
                    activeOpacity={0.8}>
                    <View style={WorkFlowStyles.checkmarkView}>
                      {checkbox1 ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={IconSizes.SMALL}
                          style={WorkFlowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={IconSizes.SMALL}
                          color={Colors.white}
                          style={WorkFlowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Instructions :
              </Text>
            </View>

            <View style={WorkflowLatestStyles.descView}>
              <Text style={WorkflowLatestStyles.descTxt}>
                {item?.step_instructions}
              </Text>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Content :
              </Text>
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
                <View style={Workorderstyles.mainexpandimagetagView}>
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
                        name={IconNames.CHEVRONUPOUTLINE}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>

            {/* <View style={WorkFlowStyles.OnlyNotesView}>
              <Text style={WorkFlowStyles.NOTESTEXT}>Notes</Text>
              <TouchableOpacity onPress={() => setShowNotes(!showNotes)}>
                {showNotes ? (
                  <Icon
                    name={Strings.ARROWDOWN} // Icon for true condition
                    size={IconSizes.VERYSMALL}
                    style={{marginTop: 4, marginLeft: 4, color: 'black'}}
                  />
                ) : (
                  <Icon
                    name={Strings.CHEVRONBACK} // Icon for false condition
                    size={IconSizes.VERYSMALL}
                    style={{marginTop: 4, marginLeft: 4, color: 'black'}}
                  />
                )}
              </TouchableOpacity>
            </View> */}
            {showNotes && workflownotes && workflownotes.length > 0 ? (
              <View>
                <View>
                  <FlatList
                    data={workflownotes
                      ?.sort((a, b) => b.id - a.id)
                      .slice(0, 1)}
                    extraData={workflownotes}
                    keyExtractor={workflownotes.id}
                    initialNumToRender={workflownotes.noteslength}
                    // eslint-disable-next-line no-shadow
                    renderItem={({item}) => (
                      <StepNotes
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
        ) : item.category === ContentTypes.DATE ? (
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
                {/* <View style={WorkFlowStyles.starView}>
                  <Text style={WorkFlowStyles.required}>*</Text>
                </View> */}
              </View>
            </TouchableOpacity>
            <View style={WorkFlowStyles.nameStyle}>
              <TouchableOpacity
                onPress={() => handleCheckbox('checkbox4')}
                activeOpacity={0.8}>
                <View style={WorkFlowStyles.checkmarkView}>
                  {checkbox4 ? (
                    <Icon
                      name={IconNames.CHECKMARK}
                      size={IconSizes.SMALL} // Set the desired size for the checkbox icon
                      style={{height: 16, width: 16}} // Adjust the height and width to make it smaller
                    />
                  ) : (
                    <Icon
                      name={IconNames.STOP}
                      size={IconSizes.SMALL} // Set the desired size for the checkbox icon
                      color={Colors.white}
                      style={{height: 16, width: 16}} // Adjust the height and width to make it smaller
                    />
                  )}
                </View>
              </TouchableOpacity>
            </View>
          </View>
        ) : item.category === ContentTypes.TABLE ? (
          <View style={WorkflowLatestStyles.mainBorderView}>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkflowLatestStyles.ImageNameView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Table_light.png')}
                    style={WorkFlowStyles.titleAttachImgView}
                  />
                  <View>
                    <View>
                      <View style={{flexDirection: 'row'}}>
                        <Text style={WorkflowLatestStyles.StepName}>
                          {item.category}
                        </Text>

                        <Text style={WorkFlowStyles.required}>*</Text>
                        <TouchableOpacity>
                          <Image
                            source={require('../../assets/Images/eye_main.png')}
                            style={{
                              height: 15,
                              width: 15,
                              marginLeft: 3,
                              marginTop: 4,
                            }}
                          />
                        </TouchableOpacity>
                      </View>
                      <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={WorkFlowStyles.nameStyle}>
                  {item.image_required === true ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{
                            height: 23,
                            width: 23,
                            marginTop: 4,
                            marginLeft: 4,
                          }}
                        />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    ''
                  )}
                  {item.note_required === true ? (
                    <View>
                      {workflownotes.length === 0 ? (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(false);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 4, marginTop: 5}}>
                            <Image
                              source={require('../../assets/Images/pencil_filled_add.png')}
                              style={{height: 24, width: 24, marginLeft: 5}}
                            />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(true);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 8, marginTop: 2}}>
                            <Image
                              source={require('../../assets/Images/EditIcon.png')}
                              style={{
                                height: 18,
                                width: 18,
                                marginLeft: 5,
                                marginTop: 4,
                              }}
                            />
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    ''
                  )}
                  <TouchableOpacity
                    onPress={() => handleCheckbox('checkbox5')}
                    activeOpacity={0.8}>
                    <View style={WorkFlowStyles.checkmarkView}>
                      {checkbox5 ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={IconSizes.SMALL}
                          style={WorkFlowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={IconSizes.SMALL}
                          color={Colors.white}
                          style={WorkFlowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Instructions :
              </Text>
            </View>

            <View style={WorkflowLatestStyles.descView}>
              <Text style={WorkflowLatestStyles.descTxt}>
                The instructions of the step are listed here. This is where you
                will follow the step instructions. It will have whatever amount
                of data that the user sets up with the step to allow for a step
                instruction.
              </Text>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Content :
              </Text>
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
                        name={IconNames.CHEVRONUPOUTLINE}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>

            {workflownotes && workflownotes.length > 0 ? (
              <View>
                <View>
                  <FlatList
                    data={workflownotes
                      ?.sort((a, b) => b.id - a.id)
                      .slice(0, 1)}
                    extraData={workflownotes}
                    keyExtractor={workflownotes.id}
                    initialNumToRender={workflownotes.noteslength}
                    // eslint-disable-next-line no-shadow
                    renderItem={({item}) => (
                      <StepNotes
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
        ) : item.category === ContentTypes.MULTIPLECHOICE ? (
          // <View style={WorkflowLatestStyles.mainBorderView}>
          //   <View style={WorkFlowStyles.mainItemView}>
          //     <View style={WorkflowLatestStyles.ImageNameView}>
          //       <View style={WorkFlowStyles.titleSubView}>
          //         <Image
          //           source={require('../../assets/Images/statusList.png')}
          //           style={WorkFlowStyles.titleImgViewdropdown}
          //         />

          //         <View>
          //           <View>
          //             <View style={{flexDirection: 'row'}}>
          //               <Text style={WorkflowLatestStyles.StepName}>
          //                 {item.name}
          //               </Text>

          //               <Text style={WorkFlowStyles.required}>*</Text>
          //             </View>
          //             {/* <Text style={WorkflowLatestStyles.Required}>
          //               Required
          //             </Text> */}
          //             {/* <Text style={WorkflowLatestStyles.CustHeading}>
          //               Customer View Allowed
          //             </Text> */}
          //             <Text style={WorkflowLatestStyles.NotifHeading}>
          //               Notification : User1,User2,User3
          //             </Text>
          //           </View>
          //         </View>
          //       </View>
          //     </View>
          //     <View style={WorkFlowStyles.nameStyle}>
          //       <TouchableOpacity
          //         onPress={() => handleCheckbox('checkbox6')}
          //         activeOpacity={0.8}>
          //         <View style={WorkFlowStyles.checkmarkView}>
          //           {checkbox6 ? (
          //             <Icon
          //               name={IconNames.CHECKMARK}
          //               size={IconSizes.LARGE}
          //               style={WorkFlowStyles.checkMark}
          //             />
          //           ) : (
          //             <Icon
          //               name={IconNames.STOP}
          //               size={IconSizes.LARGE}
          //               color={Colors.white}
          //               style={WorkFlowStyles.checkMark}
          //             />
          //           )}
          //         </View>
          //       </TouchableOpacity>
          //     </View>
          //   </View>

          //   <ScrollView>
          //     <View style={WorkFlowStyles.attachmentView}>
          //       <View key={item.attachment_list}>
          //         <WorkFlowAttachments
          //           key={item.attachment_list}
          //           media={item.attachment_list}
          //           route={route}
          //           data={imageget}
          //         />
          //       </View>
          //     </View>
          //     {imageViewExpanded && item.attachment_list.length > 1 && (
          //       <View style={Workorderstyles.expandimagetagView}>
          //         {chunkArray(item.attachment_list.slice(5), 5).map(
          //           (chunk, rowIndex) => (
          //             <View
          //               key={rowIndex}
          //               style={Workorderstyles.secondimgExpanded}>
          //               {chunk.map(it => (
          //                 <View style={Workorderstyles.specificImg} key={it.ID}>
          //                   <TouchableOpacity
          //                     onPress={() => NavigateToImage(it)}>
          //                     <Image
          //                       source={{uri: it.thumbnail}}
          //                       style={Workorderstyles.imageStyle}
          //                     />
          //                   </TouchableOpacity>
          //                 </View>
          //               ))}
          //             </View>
          //           ),
          //         )}
          //         {imageViewExpanded === true && (
          //           <TouchableOpacity
          //             onPress={() => setimageViewExpanded(false)}>
          //             <Icon
          //               name={IconNames.CHEVRONUPOUTLINE}
          //               size={IconSizes.MEDIUM}
          //               color={Colors.black2}
          //               style={Workorderstyles.imgLstIcon}
          //             />
          //           </TouchableOpacity>
          //         )}
          //       </View>
          //     )}
          //   </ScrollView>

          //   <View
          //     style={{
          //       marginTop: 4,
          //       flexDirection: 'row',
          //     }}>
          //     {/* <View>
          //       <Text>Yes or no</Text>
          //     </View> */}

          //     <View style={WorkflowLatestStyles.descView}>
          //       <Text style={WorkflowLatestStyles.descTxt}>
          //         The instructions of the step are listed here. This is where
          //         you will follow the step instructions. It will have whatever
          //         amount of data that the user sets up with the step to allow
          //         for a step instruction.
          //       </Text>
          //     </View>
          //   </View>
          //   {/* <View style={WorkFlowStyles.OnlyNotesView}>
          //     <Text style={WorkFlowStyles.NOTESTEXT}>Notes</Text>
          //     <TouchableOpacity
          //       onPress={() => {
          //         SubNavigation({
          //           to: NOTES,
          //           params: {
          //             sono: route.params.sono,
          //             jobStatus: route.params.jobStatus,
          //             custNo: route.params.custNo,
          //             customerName: route.params.customerName,
          //             work_order_workflow_id: item.work_order_workflow_id,
          //             workorder_step_id: item.workorder_step_id,
          //             action: Strings.WORKFLOWSTEPSNOTE,
          //           },
          //           navigation: navigation,
          //         });
          //       }}>
          //       <Icon
          //         name={Strings.ARROWDOWN}
          //         size={IconSizes.VERYSMALL}
          //         style={{marginTop: 4, marginLeft: 4, color: 'black'}}
          //       />
          //     </TouchableOpacity>
          //   </View> */}
          //   {workflownotes && workflownotes.length > 0 ? (
          //     <View>
          //       <View>
          //         <FlatList
          //           data={workflownotes
          //             ?.sort((a, b) => b.id - a.id)
          //             .slice(0, 3)}
          //           extraData={workflownotes}
          //           keyExtractor={workflownotes.id}
          //           initialNumToRender={workflownotes.noteslength}
          //           // eslint-disable-next-line no-shadow
          //           renderItem={({item}) => (
          //             <StepNotes
          //               item={item}
          //               params={route.params}
          //               action={false}
          //               selectedNoteId={selectedNoteId2}
          //             />
          //           )}
          //         />
          //       </View>
          //     </View>
          //   ) : (
          //     ''
          //   )}

          //   <View style={WorkflowLatestStyles.addnoteMediaView}>
          //     {workflownotes.length === 0 ? (
          //       <TouchableOpacity
          //         onPress={() => {
          //           sethandleAddNoteModalVisible(true, item);
          //         }}>
          //         <View style={WorkflowLatestStyles.AddNoteView}>
          //           <Text style={WorkflowLatestStyles.AddNoteTxt}>
          //             Add Note
          //           </Text>
          //           <Image
          //             source={require('../../assets/Images/Notes.png')}
          //             style={{height: 15, width: 15, marginLeft: 5}}
          //           />
          //         </View>
          //       </TouchableOpacity>
          //     ) : (
          //       ''
          //     )}

          //     <TouchableOpacity onPress={handleAttachModal}>
          //       <View style={WorkflowLatestStyles.AddMediaView}>
          //         <Text style={WorkflowLatestStyles.AddNoteTxt}>Add Media</Text>
          //         <Image
          //           source={require('../../assets/Images/stepMediaImage.png')}
          //           style={{height: 15, width: 15, marginLeft: 5}}
          //         />
          //       </View>
          //     </TouchableOpacity>
          //   </View>
          //   <TouchableOpacity
          //     style={{marginTop: 10}}
          //     onPress={() => setDropDownExpanded(!isDropDownExpanded)}>
          //     <View style={WorkFlowStyles.dropDownMainView}>
          //       <View style={WorkFlowStyles.dropDownSubView}>
          //         <Text style={WorkFlowStyles.dropdownStatusTxt}>
          //           {selectedOption || Strings.SELECTOPENDROPDOWN}
          //         </Text>
          //         {isDropDownExpanded ? (
          //           <Icon
          //             name={Strings.ARROWDOWN}
          //             style={WorkFlowStyles.arrowstyle}
          //             size={IconSizes.MEDIUM}
          //           />
          //         ) : (
          //           <Icon
          //             style={WorkFlowStyles.arrowstyle}
          //             name={IconNames.CHEVRONBACKOUTLINE}
          //             size={IconSizes.MEDIUM}
          //           />
          //         )}
          //       </View>
          //     </View>
          //   </TouchableOpacity>

          //   {isDropDownExpanded && (
          //     <View>
          //       <TouchableOpacity
          //         style={WorkFlowStyles.dropDownMainViewSub}
          //         onPress={() => {
          //           setSelectedOption(Status.IN_PROGRESS);
          //           setIsToggleOn(true);
          //           setDropDownExpanded(false);
          //         }}>
          //         <View style={WorkFlowStyles.dropDownSubView}>
          //           <Text style={WorkFlowStyles.dropdownStatusTxt}>
          //             {Status.IN_PROGRESS}
          //           </Text>
          //         </View>
          //       </TouchableOpacity>
          //       <TouchableOpacity
          //         style={WorkFlowStyles.dropDownMainViewSub}
          //         onPress={() => {
          //           setSelectedOption(Status.TO_DO);
          //           setIsToggleOn(true);
          //           setDropDownExpanded(false);
          //         }}>
          //         <View style={WorkFlowStyles.dropDownSubView}>
          //           <Text style={WorkFlowStyles.dropdownStatusTxt}>
          //             {Status.TO_DO}
          //           </Text>
          //         </View>
          //       </TouchableOpacity>
          //       <TouchableOpacity
          //         style={WorkFlowStyles.dropDownMainViewSub}
          //         onPress={() => {
          //           setSelectedOption(Status.HOLD);
          //           setIsToggleOn(true);
          //           setDropDownExpanded(false);
          //         }}>
          //         <View style={WorkFlowStyles.dropDownSubView}>
          //           <Text style={WorkFlowStyles.dropdownStatusTxt}>
          //             {Status.HOLD}
          //           </Text>
          //         </View>
          //       </TouchableOpacity>
          //       <TouchableOpacity
          //         style={WorkFlowStyles.dropDownMainViewSub}
          //         onPress={() => {
          //           setSelectedOption(Status.COMPLETED);
          //           setIsToggleOn(true);
          //           setDropDownExpanded(false);
          //         }}>
          //         <View style={WorkFlowStyles.dropDownSubView}>
          //           <Text style={WorkFlowStyles.dropdownStatusTxt}>
          //             {Status.COMPLETED}
          //           </Text>
          //         </View>
          //       </TouchableOpacity>
          //     </View>
          //   )}
          // </View>
          <View style={WorkflowLatestStyles.mainBorderView}>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkflowLatestStyles.ImageNameView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/statusList.png')}
                    style={WorkFlowStyles.titleAttachImgView}
                  />
                  <View>
                    <View>
                      <View style={{flexDirection: 'row'}}>
                        <Text style={WorkflowLatestStyles.StepName}>
                          {item.category}
                        </Text>
                        <Text style={WorkFlowStyles.required}>*</Text>
                      </View>
                      {/* <Text style={WorkflowLatestStyles.CustHeading}>
                      Customer View Allowed
                    </Text> */}
                      <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={WorkFlowStyles.nameStyle}>
                  {item.image_required === true ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{height: 23, width: 23, marginTop: 4}}
                        />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    ''
                  )}
                  {item.note_required === true ? (
                    <View>
                      {workflownotes.length === 0 ? (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(false);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 4, marginTop: 5}}>
                            <Image
                              source={require('../../assets/Images/pencil_filled_add.png')}
                              style={{height: 24, width: 24, marginLeft: 5}}
                            />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(true);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 8, marginTop: 2}}>
                            <Image
                              source={require('../../assets/Images/EditIcon.png')}
                              style={{
                                height: 20,
                                width: 20,
                                marginLeft: 5,
                                marginTop: 4,
                              }}
                            />
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    ''
                  )}

                  <TouchableOpacity
                    onPress={() => handleCheckbox('checkbox1')}
                    activeOpacity={0.8}>
                    <View style={WorkFlowStyles.checkmarkView}>
                      {checkbox1 ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={IconSizes.SMALL}
                          style={WorkFlowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={IconSizes.SMALL}
                          color={Colors.white}
                          style={WorkFlowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Instructions :
              </Text>
            </View>

            <View style={WorkflowLatestStyles.descView}>
              <Text style={WorkflowLatestStyles.descTxt}>
                {item?.step_instructions}
              </Text>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Content :
              </Text>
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
                <View style={Workorderstyles.mainexpandimagetagView}>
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
                        name={IconNames.CHEVRONUPOUTLINE}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>

            {/* <TouchableOpacity
              style={{marginTop: 10}}
              onPress={() => setDropDownExpanded(!isDropDownExpanded)}>
              <View style={WorkFlowStyles.dropDownMainView}>
                <View style={WorkFlowStyles.dropDownSubView}>
                  <Text style={WorkFlowStyles.dropdownStatusTxt}>
                    {selectedOption || Strings.SELECTOPENDROPDOWN}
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
                      name={IconNames.CHEVRONBACKOUTLINE}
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
            )} */}

            {showNotes && workflownotes && workflownotes.length > 0 ? (
              <View>
                <View>
                  <FlatList
                    data={workflownotes
                      ?.sort((a, b) => b.id - a.id)
                      .slice(0, 1)}
                    extraData={workflownotes}
                    keyExtractor={workflownotes.id}
                    initialNumToRender={workflownotes.noteslength}
                    // eslint-disable-next-line no-shadow
                    renderItem={({item}) => (
                      <StepNotes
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

            <View style={{marginBottom: 10}} />
          </View>
        ) : item.category === ContentTypes.YESNO ? (
          <View style={WorkflowLatestStyles.mainBorderView}>
            <View style={WorkFlowStyles.mainItemView}>
              <View style={WorkflowLatestStyles.ImageNameView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/No_Step.png')}
                    style={WorkFlowStyles.titleAttachImgView}
                  />
                  <View>
                    <View>
                      <View style={{flexDirection: 'row'}}>
                        <Text style={WorkflowLatestStyles.StepName}>
                          {item.category}
                        </Text>
                        <Text style={WorkFlowStyles.required}>*</Text>
                      </View>
                      {/* <Text style={WorkflowLatestStyles.CustHeading}>
                      Customer View Allowed
                    </Text> */}
                      <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={WorkFlowStyles.nameStyle}>
                  {item.image_required === true ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{height: 23, width: 23, marginTop: 4}}
                        />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    ''
                  )}
                  {item.note_required === true ? (
                    <View>
                      {workflownotes.length === 0 ? (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(false);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 4, marginTop: 5}}>
                            <Image
                              source={require('../../assets/Images/pencil_filled_add.png')}
                              style={{height: 24, width: 24, marginLeft: 5}}
                            />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => {
                            sethandleAddNoteModalVisible(true, item);
                            setNoteState(true);
                          }}>
                          <View
                            style={{padding: 2, marginRight: 8, marginTop: 2}}>
                            <Image
                              source={require('../../assets/Images/EditIcon.png')}
                              style={{
                                height: 18,
                                width: 18,
                                marginLeft: 5,
                                marginTop: 4,
                              }}
                            />
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    ''
                  )}

                  <TouchableOpacity
                    onPress={() => handleCheckbox('checkbox1')}
                    activeOpacity={0.8}>
                    <View style={WorkFlowStyles.checkmarkView}>
                      {checkbox1 ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={IconSizes.SMALL}
                          style={WorkFlowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={IconSizes.SMALL}
                          color={Colors.white}
                          style={WorkFlowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Instructions :
              </Text>
            </View>

            <View style={WorkflowLatestStyles.descView}>
              <Text style={WorkflowLatestStyles.descTxt}>
                {item?.step_instructions}
              </Text>
            </View>

            <View>
              <Text style={WorkflowLatestStyles.instructionStyle}>
                Content :
              </Text>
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
                <View style={Workorderstyles.mainexpandimagetagView}>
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
                        name={IconNames.CHEVRONUPOUTLINE}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>

            <View style={{marginTop: 5}}>
              <CustomRadioButton
                label="Yes the step is Selected"
                selected={selectedRadioOption === 'Option 1'}
                onValueChange={() => handleOptionChange('Option 1')}
              />
              <View style={{marginTop: 4}}>
                <CustomRadioButton
                  label="No the step is not right"
                  selected={selectedRadioOption === 'Option 2'}
                  onValueChange={() => handleOptionChange('Option 2')}
                />
              </View>
            </View>

            {/* <View style={WorkFlowStyles.OnlyNotesView}>
            <Text style={WorkFlowStyles.NOTESTEXT}>Notes</Text>
            <TouchableOpacity onPress={() => setShowNotes(!showNotes)}>
              {showNotes ? (
                <Icon
                  name={Strings.ARROWDOWN} // Icon for true condition
                  size={IconSizes.VERYSMALL}
                  style={{marginTop: 4, marginLeft: 4, color: 'black'}}
                />
              ) : (
                <Icon
                  name={Strings.CHEVRONBACK} // Icon for false condition
                  size={IconSizes.VERYSMALL}
                  style={{marginTop: 4, marginLeft: 4, color: 'black'}}
                />
              )}
            </TouchableOpacity>
          </View> */}
            {showNotes && workflownotes && workflownotes.length > 0 ? (
              <View>
                <View>
                  <FlatList
                    data={workflownotes
                      ?.sort((a, b) => b.id - a.id)
                      .slice(0, 1)}
                    extraData={workflownotes}
                    keyExtractor={workflownotes.id}
                    initialNumToRender={workflownotes.noteslength}
                    // eslint-disable-next-line no-shadow
                    renderItem={({item}) => (
                      <StepNotes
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

            <View style={{marginBottom: 5}}></View>
          </View>
        ) : item.category === ContentTypes.NOTEONLY ? (
          <View>
            <View style={WorkFlowStyles.mainItemView}>
              <View>
                <TouchableOpacity
                  onPress={() => {
                    sethandleAddNoteModalVisible(true, item);
                  }}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Icon
                      name={IconNames.PENCIL}
                      style={WorkFlowStyles.editIconView}
                      size={IconSizes.SMALL}
                    />
                    <View>
                      <Text style={WorkFlowStyles.titleofStepDropdown}>
                        {item.name}
                      </Text>
                    </View>
                    <View style={WorkFlowStyles.starView}>
                      {/* <Text style={WorkFlowStyles.required}>*</Text> */}
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
              <View style={WorkFlowStyles.nameStyle}>
                <TouchableOpacity activeOpacity={0.8}>
                  <View style={WorkFlowStyles.checkmarkView}>
                    {checked ? (
                      <Icon
                        name={IconNames.CHECKMARK}
                        size={IconSizes.LARGE}
                        style={WorkFlowStyles.stepcheckMark}
                      />
                    ) : (
                      <Icon
                        name={IconNames.STOP}
                        size={IconSizes.LARGE}
                        color={Colors.white}
                        style={WorkFlowStyles.stepcheckMark}
                      />
                    )}
                  </View>
                </TouchableOpacity>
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
                        action: Strings.WORKFLOWSTEPSNOTE,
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
                            <StepNotes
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
              ) : (
                ''
              )}
            </View>

            <View style={WorkFlowStyles.titleMargin}>
              <View>
                <View style={WorkFlowStyles.titleSubView}>
                  <View style={WorkFlowStyles.titleSubView3}>
                    <View style={WorkFlowStyles.titleFlexView}>
                      <Icon
                        name={IconNames.MICOUTLINE}
                        style={WorkFlowStyles.editIconView}
                        size={IconSizes.EXTRAL}
                      />
                      <View style={WorkFlowStyles.speechView}>
                        <Text style={WorkFlowStyles.titleofStepDropdown}>
                          {Strings.SPEECHTOTEXT}
                        </Text>
                      </View>
                      <View style={WorkFlowStyles.starView}>
                        {/* <Text style={WorkFlowStyles.required}>*</Text> */}
                      </View>
                    </View>
                    <View>
                      <View style={WorkFlowStyles.nameStyle}>
                        <TouchableOpacity activeOpacity={0.8}>
                          <View style={WorkFlowStyles.checkmarkView}>
                            {checked ? (
                              <Icon
                                name={IconNames.CHECKMARK}
                                size={IconSizes.LARGE}
                                style={WorkFlowStyles.stepcheckMark}
                              />
                            ) : (
                              <Icon
                                name={IconNames.STOP}
                                size={IconSizes.LARGE}
                                color={Colors.white}
                                style={WorkFlowStyles.stepcheckMark}
                              />
                            )}
                          </View>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={startListening}
                  style={WorkFlowStyles.speechSelf}>
                  <View style={WorkFlowStyles.listionView}>
                    <Text style={WorkFlowStyles.listionText}>
                      {isListening ? Strings.STOPDOTDOTDOT : Strings.STARTSPEAK}
                    </Text>
                  </View>
                </TouchableOpacity>

                {recognizedText ? (
                  <View>
                    <Text style={WorkFlowStyles.reconiseText}>
                      {Strings.RECOGNIZEDOFTEXT}
                    </Text>
                    <Text style={WorkFlowStyles.reconiseText2}>
                      {recognizedText}
                    </Text>
                  </View>
                ) : (
                  ''
                )}
              </View>
            </View>

            <View style={WorkFlowStyles.scanView}>
              <View>
                <View style={WorkFlowStyles.titleSubView}>
                  <Icon
                    name={IconNames.SCANOUTLINE}
                    style={WorkFlowStyles.editIconView}
                    size={IconSizes.EXTRAL}
                  />
                  <View style={WorkFlowStyles.scanSubView}>
                    <Text style={WorkFlowStyles.titleofStepDropdown}>
                      {Strings.SCANDATAFROMIMG}
                    </Text>
                  </View>
                  <View style={WorkFlowStyles.starView}>
                    {/* <Text style={WorkFlowStyles.required}>*</Text> */}
                  </View>
                </View>
              </View>

              <View style={WorkFlowStyles.reconizeFromCamView}>
                <TouchableOpacity
                  onPress={() => {
                    recognizeFromCamera();
                  }}>
                  <View style={WorkFlowStyles.camMainView}>
                    <Text style={WorkFlowStyles.camText}>Camera</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    openDocumentPicker(Strings.DOCPICKERTABS);
                  }}>
                  <View style={WorkFlowStyles.galleryView}>
                    <Text style={WorkFlowStyles.galleryText}>Gallery</Text>
                  </View>
                </TouchableOpacity>
              </View>
              {text ? (
                <View>
                  <Text style={WorkFlowStyles.recognizedData}>
                    {Strings.RECOGNIZDATA}
                  </Text>
                  <Text style={WorkFlowStyles.emptyText}>{text}</Text>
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
        handleNextPageNavigation={handleTakeaPhoto}
        handleVideoPageNavigation={handleTakeaVideo}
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
        noteState={noteState}
      />

      {/* <AttachMediaModal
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
      /> */}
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
