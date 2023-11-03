import React, {useCallback} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  FlatList,
  TextInput,
  StyleSheet,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Strings from '../../utils/Strings';
import {FontsValues, IconNames, IconSizes} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import AttachPickerModal from './WorkFlowModals/AttachPickerModal';
import Colors from '../../utils/Colors';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import StepNotes from '../workflow/StepNotes';

import {
  ContentTypes,
  Status,
  WINDOWWIDTH,
  NOTES,
  DocumentPickerTabs,
  PDFVIEW,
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
import db from '../../sqlDatabase/SqliteMainDb';
import {SelectList} from 'react-native-dropdown-select-list';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import {UpdateWorkorderstep} from '../../services/WorkFlowService';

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
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getWorkorderAttachments} from '../../services/WorkOrderService';
import RadioForm, {
  RadioButton,
  RadioButtonInput,
  RadioButtonLabel,
} from 'react-native-simple-radio-button';
import RNFetchBlob from 'rn-fetch-blob';
import {getnotesDetails} from '../../sqlDatabase/LocalDbComponents/DbNotes';
import {storeLocalDeviceAttachments} from '../../services/LocalDeviceStorage';
import NetInfo from '@react-native-community/netinfo';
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
  AttachContentCheckbox,
  CompleteFormCheckbox,
  NumericCheckbox,
  YesNoCheckbox,
  DropdownCheckbox,
  TableCheckbox,
  CreateEqptCheckbox,
  // checkbox1,
  // checkbox2,
  // checkbox3,
  // checkbox4,
  // checkbox5,
  // checkbox6,
}) => {
  const JobStatusValue = route.params.jobStatus;
  console.log(item, custNo, route, 'page');
  const [workflownotes, setworkflownotes] = React.useState(
    workorder_workflow_step_notes,
  );
  const [localdbnotes, setlocaldbnotes] = React.useState(item.notes);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [isToggleOn, setIsToggleOn] = React.useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = React.useState(null);
  const [checked, setChecked] = React.useState(defaultChecked || false);
  const [selectedResponse, setSelectedResponse] = React.useState(null);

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
    item?.attachment_list,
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
  const [updatedData, setUpdatedData] = React.useState('');
  const [progress, setProgress] = React.useState(0);
  const [showNotes, setShowNotes] = React.useState(false);
  const [option1, setOption1] = React.useState(false);
  const [option2, setOption2] = React.useState(false);
  const [addInput, setaddinput] = React.useState('');
  const [noteState, setNoteState] = React.useState(false);
  const [contentState, setContentState] = React.useState(
    item?.attachment_list.length > 0 ? true : false,
  );
  const [selectedRadioOption, setSelectedRadioOption] = React.useState(null);
  const [selected, setSelected] = React.useState('');
  const [selectedId, setSelectedId] = React.useState();
  const [selectedChoiceId, setSelectedChoiceId] = React.useState(
    Number(item.content_note),
  );
  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] = React.useState(
    Number(item.content_note),
  );
  const [internetConnection, setinternetConnection] = React.useState(false);

  NetInfo.fetch().then(state => {
    console.log('line47?', state.isConnected);
    setinternetConnection(state.isConnected);
  });

  const handleOptionChange = (item, addInput) => {
    setSelectedRadioOption(addInput);
    addinputFunction(item, addInput);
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
    const attachmentDirectory = `${RNFS.DocumentDirectoryPath}/attachments`;

    // Check if the directory exists, and create it if not
    RNFS.exists(attachmentDirectory)
      .then(exists => {
        if (!exists) {
          return RNFS.mkdir(attachmentDirectory);
        }
      })
      .then(() => {
        const attachmentFileName = 'example.txt'; // Provide a file name
        const attachmentPath = `${attachmentDirectory}/${attachmentFileName}`;
        const attachmentData = contentUri;

        // Write the attachment data to the file
        RNFS.writeFile(attachmentPath, attachmentData, 'utf8').then(success => {
          if (success) {
            console.log('Attachment saved successfully:', attachmentPath);
          } else {
            console.error('Failed to save attachment.');
          }
        });
        RNFS.readFile(attachmentPath, 'base64')
          .then(fileContent => {
            console.log('File content:', fileContent);
          })
          .catch(error => {
            console.error('Failed to read the file:', error);
          });
      });

    // try {
    //   const response = await RNFetchBlob.config({
    //     fileCache: true,
    //   }).fetch('GET', contentUri);
    //   console.log(response, 'response');
    //   if (response.info().status === 200) {
    //     // Get the file path from the response
    //     const filePath = response.path();

    //     return filePath;
    //   } else {
    //     console.error('Failed to fetch the file.');
    //     return null;
    //   }
    // } catch (error) {
    //   console.error('Error converting content URI to file path:', error);
    //   return null;
    // }
  };

  //steps usage:
  const stepRules = {
    work_order_step_id: item?.workorder_step_id,
    workflow_id: item?.workflow_id,
    work_order_workflow_id: item?.work_order_workflow_id,

    required: 'true',
    allowNote: item?.note_required === 1 ? 'true' : 'false',
    allowAttachment: item?.image_required === 1 ? 'true' : 'false',
    allowCustomerView: 'true',
  };

  const stepRequest = {
    work_order_step_id: item?.workorder_step_id,
    workflow_id: item?.workflow_id,
    work_order_workflow_id: item?.work_order_workflow_id,

    required: 'true',
    allowNote: localdbnotes?.length !== 0 ? 'true' : 'false',
    allowAttachment: imageget ? 'true' : 'false',
    allowCustomerView: 'true',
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

  const NoteSuccess = (val, Item) => {
    console.log(val, Item, 'line209');
    let x = [...localdbnotes];
    x[0] = val;
    // Item.notes.content = val.content;
    // console.log(Item.notes.content, 'line212');
    console.log(x, 'line212');
    // setShowNotes(true);
    setlocaldbnotes(x);
  };

  // const notesArr = await insertnotestoDb(item);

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

  const showPdfFun = async data => {
    console.log(data, 'item for pdf');
    const res = await getWorkorderAttachments(
      data.id,
      data.workorder_step_id,
      data.workorder_workflow_id,
      data.customer_id,
      data.workorder_id,
      data.equipment_id,
      data.created_by,
    );
    console.log(res, 'resolution');
    if (res.success) {
      SubNavigation({
        to: PDFVIEW,
        params: {
          uri: res.data.attachment,
        },
        navigation: navigation,
      });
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

  const scandata = (item, text) => {
    // console.log(text, item, 'line370');
    addinputFunction(item, text, '');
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
    setContentState(true);
    setimageget(img);
    //storeLocalDeviceAttachments(img?.filename, img?.thumbnail);
    console.log('storeLocalDeviceAttachments', img); // Calling to store in local device folder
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

  const localstorageFun = async (item, addInput) => {
    // console.log(item, addInput, 'local');
    const value = await AsyncStorage.setItem('text', 'user');
    // const value2 = await AsyncStorage.getItem('user');
    console.log(value, 'japan');
  };

  const handleTextChange = (text, item) => {
    item.content_note = text;
    console.log(text, 'line408');
    setText(text);
  };

  const getstorageFun = async item => {
    console.log(item, 'flowitem');
    const value = await AsyncStorage.getItem('text');
    console.log(value, 'line399');
    // if (value !== null) {
    //   // We have data!!
    //   console.log(value, 'testing');
    setaddinput(value);
    return value;
    // }
  };
  // React.useEffect(() => {
  //   localstorageFun();
  //   getstorageFun();
  // }, []);

  const getdropdownData = choices => {
    // let returnchoices = [{id: '1', label: 'Option 1', value: 'option1'}];

    const returnchoices = [
      {label: 'Option 1', value: 'option1'},
      {label: 'Option 2', value: 'option2'},
      {label: 'Option 3', value: 'option3'},
    ];

    // for (let i = 0; i < choices.length; i++) {
    //   returnchoices.push({
    //     // key: choices.choice_id,
    //     label: choices[i].response,
    //     value: choices[i].choice_id,
    //   });
    // }
    return returnchoices;

    // choices.map(it => {
    //   returnchoices.push({
    //     key: it.choice_id,
    //     value: it.response,
    //     label: it.response,
    //   });
    // });
  };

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

  // eslint-disable-next-line react-hooks/exhaustive-deps
  // const dbnotes = async item => {
  //   console.log(item, 'line512');
  //   try {
  //     await getnotesDetails(item);
  //   } catch (e) {}
  // };

  // const recognizeTextFromImage = async (path, item) => {
  //   setUpdatedData('');
  //   console.log(item, 'line507');

  //   try {
  //     const recognizedText2 = await TextRecognition.recognize(path);
  //     console.log(recognizedText2.text, 'line510');
  //     setUpdatedData(recognizedText2.text);

  //     const updatedData = recognizedText2.text;

  //     console.log(updatedData, 'line512');

  //     item.content_note = updatedData;

  //     console.log(updatedData, 'line515');
  //     addinputFunction(item, text, '');

  //     setProgress(0);
  //   } catch (err) {
  //     setText('');
  //   }
  // };

  const recognizeTextFromImage = async (path, item) => {
    console.log(item, 'line532');
    try {
      const recognizedText2 = await TextRecognition.recognize(path);
      setText(recognizedText2.text);
      item.content_note = recognizedText2.text;
      console.log(item.content_note, 'line537');
      addinputFunction(item, item.content_note, '');
    } catch (err) {
      setText('');
    }
    setProgress(0);
    progress;
  };

  const recognizeFromCamera = async (item, options = defaultPickerOptions) => {
    console.log(item, 'line530');
    try {
      const image = await ImagePicker.openCamera(options);
      console.log(image, 'nageshkumar');
      await recognizeTextFromImage(image.path, item);
      setImgSrc({uri: image.path});
      imgSrc;
    } catch (err) {
      if (err.message !== Strings.USERCALLEDIMGSECTION) {
        console.error(err);
      }
    }
  };

  // const handleInputTextChange = newText => {
  //   console.log(handleInputTextChange, 'handle');
  //   setaddinput(newText);
  // };

  const handleDropDowndata = it => {
    const data = [];
    it.map(item => {
      data.push({key: item.response, value: item.response});
    });

    // Call testingFunction here after data is created
    // addinputFunction(item, addInput);

    return data;
  };

  // const getdropdowndata = data => {
  //   setaddinput(data);
  //   setisArray([]);
  // };

  // onChangeText={text => {
  //   setaddinput(text);
  //   setisArray([]);
  // }} // Changed from {text} to text
  // value={isArray?.length > 0 && isArray[0].content_note}
  // defaultValue={() => testingFunction(item)}

  const [isArray, setisArray] = React.useState([]);
  const handleGetData = useCallback(() => {
    const DataArray = [];
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * from work_order_step',
        [], // Replace with the correct value
        (_tx, res) => {
          console.log(res, 'outputData');
          for (let i = 0; i < res.rows.length; i++) {
            console.log('getData' + i + ':', res.rows.item(i));
            DataArray.push(res.rows.item(i));
          }
          console.log(DataArray, 'line465');
          setisArray(DataArray);
          // resolve(); // Resolve this inner promise after inserting and selecting the tag
        },
        error => {
          console.log('Error selecting tags', error);
          // reject(error);
        },
      );
    });
  }, []);

  const testingFunction = async (item, incomingkey) => {
    db.transaction(tx => {
      // console.log(addInput, results, 'line455');
      tx.executeSql(
        // 'SELECT * from work_order_step',
        // [],
        'SELECT * from work_order_step  WHERE  work_order_step_id = ?',
        [item.workorder_step_id], // Replace with the correct value

        (_tx, res) => {
          console.log(res, 'line458');

          // setaddinput(res)

          for (let i = 0; i < res.rows.length; i++) {
            console.log('selecting' + i + ':', res.rows.item(i));
          }

          const GlobalTextInput = res.rows.item(0).content_note;

          console.log(GlobalTextInput, 'vijay');
          setisArray(GlobalTextInput);
          return GlobalTextInput;
          // if (incomingkey === 'option') {
          //   const response = {key: GlobalTextInput, value: GlobalTextInput};

          //   console.log('option', response, 'line526');
          //   return response;
          // } else {
          //   setisArray(GlobalTextInput);
          //   return GlobalTextInput;
          // }
          // resolve(); // Resolve this inner promise after inserting and selecting the tag
        },
        error => {
          console.log('Error selecting tags', error);
          // reject(error);
        },
      );
    });
  };

  const handleResponseSelection = response => {
    setSelectedResponse(response);
  };

  const addinputFunction = async (item, addInput, inputFrom) => {
    console.log(
      addInput,
      item.work_order_workflow_id,
      item.workflow_step_id,
      sono,
      'insertfunc before',
    );
    try {
      if (inputFrom === 'dropdown') {
        item.content_note = addInput;
      }
      await new Promise(async (resolve, reject) => {
        console.log(item.workorder_step_id, 'idline490');
        if (internetConnection) {
          const UpdateStepresponse = await UpdateWorkorderstep({
            workorder_step_id: item.workorder_step_id,
            workorder_id: sono,
            workorder_workflow_id: item.work_order_workflow_id,
            content_note: addInput,
            // work_order_id: sono,
            // workflow_id: workflowstepitem.workflow_id,
            // step_id: workflowstepitem.step_id,
            // attachment_list: 0,
            // content_note: '',
            // workorder_workflow_id: workorder_workflow_id,
          });
          console.log(UpdateStepresponse, 'line765');

          // if (response.success) {
          //   workorder_step_id =
          //     response.data.woworkflowstepId;
          //   console.log(
          //     workorder_step_id,
          //     'workorder_step_idline347',
          //   );
          //   }
          // UpdateWorkorderstep(
          //   // 'work_order_step',
          //   // 'add',
          //   // workorder_step_id,
          //   // true,
          //   // workorder_step_id,
          // );
        }
        db.transaction(tx => {
          tx.executeSql(
            'UPDATE work_order_step set content_note= ? WHERE work_order_step_id = ?',
            [addInput, item.workorder_step_id],
            (tx, res) => {
              console.log(res, 'updated');

              // tx.executeSql(
              //   'INSERT INTO Transactions(table_name, index_id, server_sync, server_id) VALUES(?,?,?,?)',
              //   ['work_order_step', 0, 0, 0],
              //   (tx, res) => {
              //     console.log(res, 'transac');
              //   },
              // );

              tx.executeSql(
                'SELECT * from work_order_step',
                [], // Replace with the correct value
                (_tx, res) => {
                  console.log(res, 'updateline556');
                  for (let i = 0; i < res.rows.length; i++) {
                    console.log('line608' + i + ':', res.rows.item(i));
                  }
                  resolve(); // Resolve this inner promise after inserting and selecting the tag
                },
                error => {
                  console.log('Error selecting tags', error);
                  reject(error);
                },
              );
            },
            error => {
              console.log('Error inserting work_order_step', error);
              reject(error);
            },
          );
        });

        // const InsertIntoTransactionTable = lastrecord => {
        //   console.log('lastrecord', lastrecord);
        //   db.transaction(tx => {
        //     tx.executeSql(
        //       'INSERT INTO Transactions(table_name, index_id, server_sync, server_id) VALUES(?,?,?,?)',
        //       ['notes', lastrecord.id, false, 0],
        //       (tx, res) => {
        //         console.log(res, 'line0000');
        //       },
        //     );
        //   });
        // };
        //     }
      });
    } catch (error) {
      console.log(error);
    }
  };

  const openDocumentPicker = async (type, item) => {
    try {
      let res;
      switch (type) {
        case Strings.DOCPICKERTABS:
          res = await DocumentPicker.pickSingle({
            type: [DocumentPicker.types.images],
            allowMultiSelection: false,
            copyTo: 'documentDirectory',
          });
          if (res) {
            // const filePath = await getContentUriFilePath(res.fileCopyUri);
            // console.log(filePath, 'filePath');
            if (res?.fileCopyUri) {
              await recognizeTextFromImage(res?.fileCopyUri, item);
              setpickImgSrc({uri: res?.fileCopyUri});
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

  const handleRadioButtonPress = choiceId => {
    if (selectedChoiceId === choiceId) {
      setSelectedChoiceId(null);
      addinputFunction(item, choiceId, 'dropdown');
    } else {
      setSelectedChoiceId(choiceId);
      addinputFunction(item, choiceId, 'dropdown');
    }
  };
  const handleRadioYesNoButtonPress = choiceId => {
    if (selectedYesNoChoiceId === choiceId) {
      setSelectedYesNoChoiceId(null);
      addinputFunction(item, choiceId, 'dropdown');
    } else {
      setSelectedYesNoChoiceId(choiceId);
      addinputFunction(item, choiceId, 'dropdown');
    }
  };

  React.useEffect(() => {
    handleGetData();
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails, handleGetData]);

  return (
    console.log(isArray, 'hhh'),
    (
      <View
        key={item.name}
        pointerEvents={JobStatusValue === 'Completed' ? 'none' : 'auto'}>
        <View key={item.name}>
          {ContentTypes.CONTENT_TYPE === item.type ? (
            <View style={WorkflowLatestStyles.mainBorderView}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <TouchableOpacity onPress={handleAttachModal}>
                      <Image
                        source={require('../../assets/Images/AttachImg.png')}
                        style={WorkFlowStyles.titleAttachImgView}
                      />
                    </TouchableOpacity>
                    <View>
                      <View>
                        <View style={{flexDirection: 'row'}}>
                          <Text style={WorkflowLatestStyles.StepName}>
                            {item.name}
                          </Text>
                          <Text style={WorkFlowStyles.required}>*</Text>
                        </View>
                        {/* <Text style={WorkflowLatestStyles.CustHeading}>
                        Customer View Allowed
                      </Text> */}
                        {/* <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text> */}
                      </View>
                    </View>
                  </View>

                  <View style={WorkFlowStyles.nameStyle}>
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

                    <View>
                      {localdbnotes?.length === 0 ? (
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

                    <TouchableOpacity
                      onPress={() =>
                        handleCheckbox(
                          'AttachContentCheckbox',
                          stepRules,
                          stepRequest,
                        )
                      }
                      disabled={AttachContentCheckbox === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {AttachContentCheckbox ? (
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

              {item?.step_instructions && (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Instructions:
                  </Text>
                  <Text style={WorkflowLatestStyles.descTxt}>
                    {item.step_instructions}
                  </Text>
                </View>
              )}

              {contentState ? (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Content :
                  </Text>
                </View>
              ) : (
                ''
              )}

              <ScrollView>
                <View style={WorkFlowStyles.attachmentView}>
                  <View key={item.attachment_list}>
                    <WorkFlowAttachments
                      key={item.attachment_list}
                      media={item.attachment_list}
                      route={route}
                      data={imageget}
                      showPdfFun={showPdfFun}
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
                            <View
                              style={Workorderstyles.specificImg}
                              key={it.ID}>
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

              {localdbnotes?.length > 0 ? (
                <View>
                  <View>
                    <FlatList
                      data={localdbnotes}
                      extraData={localdbnotes}
                      keyExtractor={localdbnotes.id}
                      initialNumToRender={localdbnotes.noteslength}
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
          ) : ContentTypes.NUMERIC === item.type ? (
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
                            {item.name}
                          </Text>
                          <Text style={WorkFlowStyles.required}>*</Text>
                        </View>
                        {/* <Text style={WorkflowLatestStyles.CustHeading}>
                      Customer View Allowed
                    </Text> */}
                        {/* <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text> */}
                      </View>
                    </View>
                  </View>

                  <View style={WorkFlowStyles.nameStyle}>
                    {/* {item.image_required === true ? ( */}
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{height: 23, width: 23, marginTop: 4}}
                        />
                      </View>
                    </TouchableOpacity>
                    {/* ) : (
                    ''
                  )} */}

                    {/* {item.note_required === true ? ( */}
                    <View>
                      {localdbnotes?.length === 0 ? (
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
                    {/* ) : (
                    ''
                  )} */}

                    <TouchableOpacity
                      onPress={() =>
                        handleCheckbox(
                          'NumericCheckbox',
                          stepRules,
                          stepRequest,
                        )
                      }
                      disabled={NumericCheckbox === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {NumericCheckbox ? (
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

              {item?.step_instructions && (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Instructions:
                  </Text>
                  <Text style={WorkflowLatestStyles.descTxt}>
                    {item.step_instructions}
                  </Text>
                </View>
              )}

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
                    editable={true}
                    onChangeText={text => handleTextChange(text, item)}
                    //  onChangeText={setText(item)}
                    value={item.content_note}
                    onBlur={() => addinputFunction(item, text, '')}
                    placeholder="Input Mileage Amount"
                    placeholderTextColor="#CCCCCC"
                  />
                  {/* // onChangeText={text => {
                    //   setaddinput(text);
                    //   // setisArray([]);
                    // }} // Changed from {text} to text
                    // value={item.content_note} */}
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

              {contentState ? (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Content :
                  </Text>
                </View>
              ) : (
                ''
              )}
              <ScrollView>
                <View style={WorkFlowStyles.attachmentView}>
                  <View key={item.attachment_list}>
                    <WorkFlowAttachments
                      key={item.attachment_list}
                      media={item.attachment_list}
                      route={route}
                      data={imageget}
                      showPdfFun={showPdfFun}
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
                            <View
                              style={Workorderstyles.specificImg}
                              key={it.ID}>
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

              {localdbnotes?.length > 0 ? (
                <View>
                  <View>
                    <FlatList
                      data={localdbnotes}
                      extraData={localdbnotes}
                      keyExtractor={localdbnotes.id}
                      initialNumToRender={localdbnotes.noteslength}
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
          ) : ContentTypes.COMPLETEFORM === item.type ? (
            <View style={WorkflowLatestStyles.mainBorderView}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <TouchableOpacity>
                      <Image
                        source={require('../../assets/Images/FormMaster.png')}
                        style={WorkFlowStyles.titleAttachImgView}
                      />
                    </TouchableOpacity>
                    <View>
                      <View>
                        <View style={{flexDirection: 'row'}}>
                          <Text style={WorkflowLatestStyles.StepName}>
                            {item.name}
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
                        {/* <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text> */}
                      </View>
                    </View>
                  </View>

                  <View style={WorkFlowStyles.nameStyle}>
                    {/* {item.image_required === true ? ( */}
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{height: 23, width: 23, marginTop: 4}}
                        />
                      </View>
                    </TouchableOpacity>
                    {/* ) : (
                    ''
                  )} */}
                    {/* {item.note_required === true ? ( */}
                    <View>
                      {localdbnotes?.length === 0 ? (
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
                    {/* ) : (
                    ''
                  )} */}

                    <TouchableOpacity
                      onPress={() =>
                        handleCheckbox(
                          'CompleteFormCheckbox',
                          stepRules,
                          stepRequest,
                        )
                      }
                      disabled={CompleteFormCheckbox === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {CompleteFormCheckbox ? (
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
              {item?.step_instructions && (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Instructions:
                  </Text>
                  <Text style={WorkflowLatestStyles.descTxt}>
                    {item.step_instructions}
                  </Text>
                </View>
              )}

              {contentState ? (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Content :
                  </Text>
                </View>
              ) : (
                ''
              )}

              <ScrollView>
                <View style={WorkFlowStyles.attachmentView}>
                  <View key={item.attachment_list}>
                    <WorkFlowAttachments
                      key={item.attachment_list}
                      media={item.attachment_list}
                      route={route}
                      data={imageget}
                      showPdfFun={showPdfFun}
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
                            <View
                              style={Workorderstyles.specificImg}
                              key={it.ID}>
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
              {localdbnotes?.length > 0 ? (
                <View>
                  <View>
                    <FlatList
                      data={localdbnotes}
                      extraData={localdbnotes}
                      keyExtractor={localdbnotes.id}
                      initialNumToRender={localdbnotes.noteslength}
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
          ) : ContentTypes.TABLE === item.type ? (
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
                            {item.name}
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
                    {/* {item.image_required === true ? ( */}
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
                    {/* ) : (
                    ''
                  )} */}
                    {/* {item.note_required === true ? ( */}
                    <View>
                      {localdbnotes.length === 0 ? (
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
                    {/* ) : (
                    ''
                  )} */}
                    <TouchableOpacity
                      onPress={() =>
                        handleCheckbox('TableCheckbox', stepRules, stepRequest)
                      }
                      disabled={TableCheckbox === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {TableCheckbox ? (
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

              {item?.step_instructions && (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Instructions:
                  </Text>
                  <Text style={WorkflowLatestStyles.descTxt}>
                    {item.step_instructions}
                  </Text>
                </View>
              )}
              {contentState ? (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Content :
                  </Text>
                </View>
              ) : (
                ''
              )}

              <ScrollView>
                <View style={WorkFlowStyles.attachmentView}>
                  <View key={item.attachment_list}>
                    <WorkFlowAttachments
                      key={item.attachment_list}
                      media={item.attachment_list}
                      route={route}
                      data={imageget}
                      showPdfFun={showPdfFun}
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
                            <View
                              style={Workorderstyles.specificImg}
                              key={it.ID}>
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

              {localdbnotes?.length > 0 ? (
                <View>
                  <View>
                    <FlatList
                      data={localdbnotes}
                      extraData={localdbnotes}
                      keyExtractor={localdbnotes.id}
                      initialNumToRender={localdbnotes.noteslength}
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
          ) : ContentTypes.MULTIPLECHOICE === item.type ? (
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
                            {item.name}
                          </Text>
                          <Text style={WorkFlowStyles.required}>*</Text>
                        </View>
                        {/* <Text style={WorkflowLatestStyles.CustHeading}>
                      Customer View Allowed
                    </Text> */}
                        {/* <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text> */}
                      </View>
                    </View>
                  </View>

                  <View style={WorkFlowStyles.nameStyle}>
                    {/* {item.image_required === true ? ( */}
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{height: 23, width: 23, marginTop: 4}}
                        />
                      </View>
                    </TouchableOpacity>
                    {/* ) : (
                    ''
                  )} */}
                    {/* {item.note_required === true ? ( */}
                    <View>
                      {localdbnotes?.length === 0 ? (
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
                    {/* ) : (
                    ''
                  )} */}

                    <TouchableOpacity
                      onPress={() =>
                        handleCheckbox(
                          'DropdownCheckbox',
                          stepRules,
                          stepRequest,
                        )
                      }
                      disabled={DropdownCheckbox === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {DropdownCheckbox ? (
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

              {item?.step_instructions && (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Instructions:
                  </Text>
                  <Text style={WorkflowLatestStyles.descTxt}>
                    {item.step_instructions}
                  </Text>
                </View>
              )}

              <RadioForm
                formHorizontal={false}
                animation={true}
                style={{marginTop: 5}}>
                {item.step_choice.map((obj, i) => (
                  <RadioButton labelVertical={true} key={i}>
                    <RadioButtonInput
                      obj={obj}
                      index={i}
                      isSelected={obj.choice_id === Number(item.content_note)}
                      // onPress={() =>
                      //   addinputFunction(item, obj.choice_id, 'dropdown')
                      // }
                      onPress={() => handleRadioButtonPress(obj.choice_id)}
                      borderWidth={1}
                      buttonInnerColor={'black'}
                      buttonOuterColor={
                        obj.choice_id === Number(item.content_note)
                          ? 'black'
                          : 'black'
                      }
                      buttonSize={10}
                      buttonOuterSize={15}
                      buttonStyle={{marginTop: 3}}
                      buttonWrapStyle={{marginLeft: 10}}
                    />
                    <RadioButtonLabel
                      obj={obj}
                      index={i}
                      labelStyle={{fontSize: 20, color: '#2ecc71'}}
                      labelWrapStyle={{}}
                    />
                    <Text style={{paddingHorizontal: 8, marginTop: 1}}>
                      {obj.response}
                    </Text>
                  </RadioButton>
                ))}
              </RadioForm>

              {contentState ? (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Content :
                  </Text>
                </View>
              ) : (
                ''
              )}

              <ScrollView>
                <View style={WorkFlowStyles.attachmentView}>
                  <View key={item.attachment_list}>
                    <WorkFlowAttachments
                      key={item.attachment_list}
                      media={item.attachment_list}
                      route={route}
                      data={imageget}
                      showPdfFun={showPdfFun}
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
                            <View
                              style={Workorderstyles.specificImg}
                              key={it.ID}>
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

              {/* 
              <SelectList 
      onSelect={() => alert(selected)}
      setSelected={setSelected} 
      fontFamily='lato'
      data={item.step_choice}  
      // arrowicon={<FontAwesome name="chevron-down" size={12} color={'black'} />} 
      // searchicon={<FontAwesome name="search" size={12} color={'black'} />} 
      search={false} 
      boxStyles={{borderRadius:0}} //override default styles
      defaultOption={{ key:'1', value:'Jammu & Kashmir' }}   //default selected option
    /> */}

              {/* <SelectList
                // setSelected={val => setSelected(val)}
                onSelect={() => addinputFunction(item, selected)}
                setSelected={setSelected}
                data={handleDropDowndata(item.step_choice)}
                save="testingFunction(item)"
                defaultOption={() => testingFunction(item, 'option')}
                // defaultOption={{
                //   key: 'Closing Workflow',
                //   value: 'Closing Workflow',
                // }}

                // value={isArray?.length > 0 && isArray[0].content_note}
                // defaultValue={() => testingFunction(item)}
              /> */}

              {/* onChangeText={text => {
                      setaddinput(text);
                      setisArray([]);
                    }} // Changed from {text} to text
                    value={isArray?.length > 0 && isArray[0].content_note}
                    defaultValue={() => testingFunction(item)} */}

              {/* <TouchableOpacity
                style={{marginTop: 5}}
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
              </TouchableOpacity> */}

              {/* {item.step_choice.map(it => (
                <View>
                  {isDropDownExpanded && (
                    <SelectDropdown
                      style={{backgroundColor: 'red'}}
                      data={it.response}
                      onSelect={(selectedItem, index) => {
                        console.log(selectedItem, index);
                      }}
                      buttonTextAfterSelection={(selectedItem, index) => {
                        // text represented after item is selected
                        // if data array is an array of objects then return selectedItem.property to render after item is selected
                        return selectedItem.response;
                      }}
                      rowTextForSelection={(item, index) => {
                        // text represented for each item in dropdown
                        // if data array is an array of objects then return item.property to represent item in dropdown
                        return item;
                      }}
                    />
                    // <View>
                    //   {item.step_choice
                    //     .filter(it => it.response !== selectedOption) // Filter out the selected response
                    //     .map(it => (
                    //       <TouchableOpacity
                    //         style={WorkFlowStyles.dropDownMainViewSub}
                    //         onPress={() => {
                    //           setSelectedOption(it.response);
                    //           setIsToggleOn(true);
                    //           setDropDownExpanded(false);
                    //         }}
                    //         key={it.choice_id}>
                    //         <View style={WorkFlowStyles.dropDownSubView}>
                    //           <TouchableOpacity
                    //             onPress={() =>
                    //               addinputFunction(item, it.choice_id)
                    //             }>
                    //             <Text style={WorkFlowStyles.dropdownStatusTxt}>
                    //               {it.response}
                    //             </Text>
                    //           </TouchableOpacity>
                    //         </View>
                    //       </TouchableOpacity>
                    //     ))}
                    // </View>
                  )}
                </View>
              ))} */}
              {/* {item.step_choice.map(it => (
                <SelectDropdown
                  buttonTextStyle={{color: 'red'}}
                  data={it.response}
                  onSelect={(selectedItem, index) => {
                    console.log(selectedItem, index);
                  }}
                  buttonTextAfterSelection={(selectedItem, index) => {
                    // text represented after item is selected
                    // if data array is an array of objects then return selectedItem.property to render after item is selected
                    return selectedItem;
                  }}
                  rowTextForSelection={(item, index) => {
                    // text represented for each item in dropdown
                    // if data array is an array of objects then return item.property to represent item in dropdown
                    return item;
                  }}
                />
              ))} */}

              {localdbnotes?.length > 0 ? (
                <View>
                  <View>
                    <FlatList
                      data={localdbnotes}
                      extraData={localdbnotes}
                      keyExtractor={localdbnotes.id}
                      initialNumToRender={localdbnotes.noteslength}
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
          ) : ContentTypes.YESNO === item.type ? (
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
                            {item.name}
                          </Text>
                          <Text style={WorkFlowStyles.required}>*</Text>
                        </View>
                        {/* <Text style={WorkflowLatestStyles.CustHeading}>
                      Customer View Allowed
                    </Text> */}
                        {/* <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text> */}
                      </View>
                    </View>
                  </View>

                  <View style={WorkFlowStyles.nameStyle}>
                    {/* {item.image_required === true ? ( */}
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{height: 23, width: 23, marginTop: 4}}
                        />
                      </View>
                    </TouchableOpacity>
                    {/* ) : (
                    ''
                  )} */}
                    {/* {item.note_required === true ? ( */}
                    <View>
                      {localdbnotes?.length === 0 ? (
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
                    {/* ) : (
                    ''
                  )} */}

                    <TouchableOpacity
                      onPress={() =>
                        handleCheckbox('YesNoCheckbox', stepRules, stepRequest)
                      }
                      disabled={YesNoCheckbox === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {YesNoCheckbox ? (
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

              {item?.step_instructions && (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Instructions:
                  </Text>
                  <Text style={WorkflowLatestStyles.descTxt}>
                    {item.step_instructions}
                  </Text>
                </View>
              )}
              <RadioForm
                formHorizontal={false}
                animation={true}
                style={{marginTop: 8}}>
                {item.step_choice.map((obj, i) => (
                  <RadioButton labelVertical={true} key={i}>
                    <RadioButtonInput
                      obj={obj}
                      index={i}
                      isSelected={obj.choice_id === Number(item.content_note)}
                      onPress={() => handleRadioYesNoButtonPress(obj.choice_id)}
                      borderWidth={1}
                      buttonInnerColor={'black'}
                      buttonOuterColor={
                        obj.choice_id === Number(item.content_note)
                          ? 'black'
                          : 'black'
                      }
                      buttonSize={10}
                      buttonOuterSize={15}
                      buttonStyle={{marginTop: 3}}
                      buttonWrapStyle={{marginLeft: 10}}
                    />
                    <RadioButtonLabel
                      obj={obj}
                      index={i}
                      labelStyle={{fontSize: 20, color: '#2ecc71'}}
                      labelWrapStyle={{}}
                      label="testing"
                    />

                    <Text style={{paddingHorizontal: 8, marginTop: 1}}>
                      {i === 0 ? 'Yes' : 'No'}
                    </Text>
                  </RadioButton>
                ))}
              </RadioForm>

              {contentState ? (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Content :
                  </Text>
                </View>
              ) : (
                ''
              )}

              <ScrollView>
                <View style={WorkFlowStyles.attachmentView}>
                  <View key={item.attachment_list}>
                    <WorkFlowAttachments
                      key={item.attachment_list}
                      media={item.attachment_list}
                      route={route}
                      data={imageget}
                      showPdfFun={showPdfFun}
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
                            <View
                              style={Workorderstyles.specificImg}
                              key={it.ID}>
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

              {localdbnotes?.length > 0 ? (
                <View>
                  <View>
                    <FlatList
                      data={localdbnotes}
                      extraData={localdbnotes}
                      keyExtractor={localdbnotes.id}
                      initialNumToRender={localdbnotes.noteslength}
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
          ) : ContentTypes.CREATEEQUIPMENT === item.type ? (
            <View style={WorkflowLatestStyles.mainBorderView}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Image
                      source={require('../../assets/Images/Vector.png')}
                      style={WorkFlowStyles.titleAttachEqptView}
                    />
                    <View>
                      <View>
                        <View style={{flexDirection: 'row'}}>
                          <Text style={WorkflowLatestStyles.StepName}>
                            {item.name}
                          </Text>
                          <Text style={WorkFlowStyles.required}>*</Text>
                        </View>
                        {/* <Text style={WorkflowLatestStyles.CustHeading}>
                      Customer View Allowed
                    </Text> */}
                        {/* <Text style={WorkflowLatestStyles.NotifHeading}>
                        {item.name}
                      </Text> */}
                      </View>
                    </View>
                  </View>

                  <View style={WorkFlowStyles.nameStyle}>
                    {/* {item.image_required === true ? ( */}
                    <TouchableOpacity onPress={handleAttachModal}>
                      <View style={{marginLeft: 4, marginTop: 3}}>
                        <Image
                          source={require('../../assets/Images/image_add_overlay.png')}
                          style={{height: 23, width: 23, marginTop: 4}}
                        />
                      </View>
                    </TouchableOpacity>
                    {/* ) : (
                    ''
                  )} */}

                    {/* {item.note_required === true ? ( */}
                    <View>
                      {localdbnotes?.length === 0 ? (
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
                    {/* ) : (
                    ''
                  )} */}

                    <TouchableOpacity
                      onPress={() =>
                        handleCheckbox(
                          'CreateEqptCheckbox',
                          stepRules,
                          stepRequest,
                        )
                      }
                      disabled={CreateEqptCheckbox === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {CreateEqptCheckbox ? (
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

              {item?.step_instructions && (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Instructions:
                  </Text>
                  <Text style={WorkflowLatestStyles.descTxt}>
                    {item.step_instructions}
                  </Text>
                </View>
              )}

              {contentState ? (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle}>
                    Content :
                  </Text>
                </View>
              ) : (
                ''
              )}
              <ScrollView>
                <View style={WorkFlowStyles.attachmentView}>
                  <View key={item.attachment_list}>
                    <WorkFlowAttachments
                      key={item.attachment_list}
                      media={item.attachment_list}
                      route={route}
                      data={imageget}
                      showPdfFun={showPdfFun}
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
                            <View
                              style={Workorderstyles.specificImg}
                              key={it.ID}>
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

              <View style={WorkFlowStyles.textInptStyle}>
                <View style={WorkFlowStyles.searchandtextView}>
                  {/* // onChangeText={text => {
                    //   setaddinput(text);
                    //   // setisArray([]);
                    // }} // Changed from {text} to text
                    // value={item.content_note} */}
                </View>
              </View>
              {localdbnotes?.length > 0 ? (
                <View>
                  <View>
                    <FlatList
                      data={localdbnotes}
                      extraData={localdbnotes}
                      keyExtractor={localdbnotes.id}
                      initialNumToRender={localdbnotes.noteslength}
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
                      <Text style={WorkFlowStyles.required}>*</Text>
                    </View>
                  </View>
                </View>

                <View style={WorkFlowStyles.reconizeFromCamView}>
                  <TouchableOpacity
                    onPress={() => {
                      recognizeFromCamera(item);
                    }}>
                    <View style={WorkFlowStyles.camMainView}>
                      <Text style={WorkFlowStyles.camText}>Camera</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      openDocumentPicker(Strings.DOCPICKERTABS, item);
                    }}>
                    <View style={WorkFlowStyles.galleryView}>
                      <Text style={WorkFlowStyles.galleryText}>Gallery</Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {item.content_note ? (
                  <View>
                    <Text style={WorkFlowStyles.recognizedData}>
                      {Strings.RECOGNIZDATA}
                    </Text>
                    <Text style={WorkFlowStyles.emptyText}>
                      {item.content_note}
                    </Text>
                  </View>
                ) : (
                  ''
                )}
              </View>
            </View>
          ) : ContentTypes.NOTEONLY === item.type ? (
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
                        Notes ({workflownotes?.length})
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
                        {isListening
                          ? Strings.STOPDOTDOTDOT
                          : Strings.STARTSPEAK}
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
              </View>
            </View>
          ) : (
            <View>
              <Text>{Strings.NORELATEDSTEPS}</Text>
            </View>
          )}
        </View>

        <AttachPickerModal
          handleAttachPickerModal={() =>
            setSelectedDocPickerModalVisible(false)
          }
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
    )
  );
};

export default WorkFlowSteps;
const styles = StyleSheet.create({
  radioButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'transparent',
  },
  radioButtonSelected: {
    backgroundColor: '#000',
  },
  label: {
    marginLeft: 8,
  },
});
