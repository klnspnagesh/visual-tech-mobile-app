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
  Alert,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Strings from '../../utils/Strings';
import {IconNames, IconSizes} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import AttachPickerModal from './WorkFlowModals/AttachPickerModal';
import Colors from '../../utils/Colors';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import StepNotes from '../workflow/StepNotes';
import {checkStepRules} from './CheckStepRules';
import {
  ContentTypes,
  WINDOWWIDTH,
  NOTES,
  DocumentPickerTabs,
  PDFVIEW,
} from '../../utils/constants';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import {OriginalandCompressedModal} from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import WorkFlowAttachments from './WorkFlowAttachments';
import AddNoteModal from './WorkFlowModals/AddNoteModal';
// import AttachMediaModal from './WorkFlowModals/AttachMediaModal';
// import {PESDK} from 'react-native-photoeditorsdk';
import CameraModal from './CameraModal';
import VideoModal from './VideoModal';
import {SubNavigation} from '../../navigation/SubNavigation';
// import {VESDK} from 'react-native-videoeditorsdk';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import Voice from '@react-native-voice/voice';
import ImagePicker from 'react-native-image-crop-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import DocumentPicker from 'react-native-document-picker';
import {WorkflowLatestStyles} from './WorkflowLatestStyles';
import RNFS from 'react-native-fs';
import db from '../../sqlDatabase/SqliteMainDb';
import {UpdateWorkorderstep} from '../../services/WorkFlowService';
import {
  Video,
  getVideoMetaData,
  getImageMetaData,
} from 'react-native-compressor';
import FileViewer from 'react-native-file-viewer';
import Loader from '../../utils/Loader';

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
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import {getWorkorderAttachments} from '../../services/WorkOrderService';
import RadioForm, {
  RadioButton,
  RadioButtonInput,
  RadioButtonLabel,
} from 'react-native-simple-radio-button';
// import {getnotesDetails} from '../../sqlDatabase/LocalDbComponents/DbNotes';
import {
  ReadFilesFromLocalStorage,
  storeLocalDeviceAttachments,
} from '../../services/LocalDeviceStorage';
import NetInfo from '@react-native-community/netinfo';
import insertattachmentlistFn from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import RNFetchBlob from 'rn-fetch-blob';
import {compressImagefun} from '../../components/organisms/CompressFunction';
import {RNCamera} from 'react-native-camera';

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
  jobStatus,
  AttachContentCheckbox,
  CompleteFormCheckbox,
  NumericCheckbox,
  YesNoCheckbox,
  DropdownCheckbox,
  TableCheckbox,
  CreateEqptCheckbox,
}) => {
  console.log(item, 'value100');
  const [workflownotes, setworkflownotes] = React.useState(
    workorder_workflow_step_notes,
  );
  const [localdbnotes, setlocaldbnotes] = React.useState(item.notes);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [loading, setLoading] = React.useState(true);
  // const [isToggleOn, setIsToggleOn] = React.useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = React.useState(null);
  const [checked, setChecked] = React.useState(defaultChecked || false);
  // const [selectedResponse, setSelectedResponse] = React.useState(null);

  const [isDatePickerVisible, setDatePickerVisibility] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [
    OriginalAndCompressedModalVisible,
    setOriginalAndCompressedModalVisible,
  ] = React.useState(false);

  const [handleAddNoteModalVisible, sethandleAddNoteModalVisible] =
    React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState(
    item?.attachment_list,
  );
  const [imageget, setimageget] = React.useState('');
  // const [textInputValues, setTextInputValues] = React.useState({});
  const [selectedDate, setSelectedDate] = React.useState(new Date());
  // const [enteredData, setEnteredData] = React.useState({});
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [videoSwitch, setVideoSwitch] = React.useState(false);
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
  // const [addInput, setaddinput] = React.useState('');
  const [noteState, setNoteState] = React.useState(false);
  const [contentState, setContentState] = React.useState(
    item?.attachment_list?.length > 0 ? true : false,
  );
  // const [selectedRadioOption, setSelectedRadioOption] = React.useState(null);
  // const [selected, setSelected] = React.useState('');
  // const [selectedId, setSelectedId] = React.useState();
  const [selectedChoiceId, setSelectedChoiceId] = React.useState(
    Number(item.content_note),
  );
  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] = React.useState(
    Number(item.content_note),
  );
  const [internetConnection, setinternetConnection] = React.useState(false);

  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  // const handleOptionChange = (item, addInput) => {
  //   setSelectedRadioOption(addInput);
  //   addinputFunction(item, addInput);
  // };

  const isFocused = useIsFocused();
  // const handleTextInputChange = (key, text2, stepId) => {
  //   setTextInputValues(prevValues => ({...prevValues, [key]: text2}));
  //   textInputValues;
  //   setIsToggleOn(text2 !== '');
  //   setEnteredData(prevData => ({...prevData, [stepId]: text2}));
  //   if (onChange) {
  //     onChange(item.name, text, stepId, route?.params?.sono);
  //   }
  //   setSelectedNoteId2(null);
  // };

  // const getContentUriFilePath = async contentUri => {
  //   const attachmentDirectory = `${RNFS.DocumentDirectoryPath}/attachments`;

  //   // Check if the directory exists, and create it if not
  //   RNFS.exists(attachmentDirectory)
  //     .then(exists => {
  //       if (!exists) {
  //         return RNFS.mkdir(attachmentDirectory);
  //       }
  //     })
  //     .then(() => {
  //       const attachmentFileName = 'example.txt'; // Provide a file name
  //       const attachmentPath = `${attachmentDirectory}/${attachmentFileName}`;
  //       const attachmentData = contentUri;

  //       // Write the attachment data to the file
  //       RNFS.writeFile(attachmentPath, attachmentData, 'utf8').then(success => {
  //         if (success) {
  //           console.log('Attachment saved successfully:', attachmentPath);
  //         } else {
  //           console.error('Failed to save attachment.');
  //         }
  //       });
  //       RNFS.readFile(attachmentPath, 'base64')
  //         .then(fileContent => {
  //           console.log('File content:', fileContent);
  //         })
  //         .catch(error => {
  //           console.error('Failed to read the file:', error);
  //         });
  //     });

  //   // try {
  //   //   const response = await RNFetchBlob.config({
  //   //     fileCache: true,
  //   //   }).fetch('GET', contentUri);
  //   //   console.log(response, 'response');
  //   //   if (response.info().status === 200) {
  //   //     // Get the file path from the response
  //   //     const filePath = response.path();

  //   //     return filePath;
  //   //   } else {
  //   //     console.error('Failed to fetch the file.');
  //   //     return null;
  //   //   }
  //   // } catch (error) {
  //   //   console.error('Error converting content URI to file path:', error);
  //   //   return null;
  //   // }
  // };

  //steps usage:
  // const stepRules = {
  //   work_order_step_id: item?.workorder_step_id,
  //   workflow_id: item?.workflow_id,
  //   work_order_workflow_id: item?.work_order_workflow_id,

  //   required: 'true',
  //   allowNote: item?.note_required === 1 ? 'true' : 'false',
  //   allowAttachment: item?.image_required === 1 ? 'true' : 'false',
  //   allowCustomerView: 'true',
  // };

  // const stepRequest = {
  //   work_order_step_id: item?.workorder_step_id,
  //   workflow_id: item?.workflow_id,
  //   work_order_workflow_id: item?.work_order_workflow_id,

  //   required: 'true',
  //   allowNote: localdbnotes?.length !== 0 ? 'true' : 'false',
  //   allowAttachment: imageget ? 'true' : 'false',
  //   allowCustomerView: 'true',
  // };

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

    item.resallowNote = true;
    // setShowNotes(true);
    setlocaldbnotes(x);
  };

  // const NoteSuccess = (val, Item) => {
  //   console.log(val, Item, 'line269');
  //   let x = [...localdbnotes];
  //   x[0] = val;
  //   // Item.notes.content = val.content;
  //   // console.log(Item.notes.content, 'line212');
  //   console.log(x, 'line212');
  //   // setShowNotes(true);
  //   setlocaldbnotes(x);
  // };

  // const notesArr = await insertnotestoDb(item);

  const PostAttachmentMedia = async (data, type) => {
    console.log(data, 'sudheerTestingondata');
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const conpanyId = await getUserFromStorageAsync('companyId');
    let localAttachFun = {};
    const fileName = data.uri.split('/').pop();
    const mimeType = data.uri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
    const imageObj = {
      base64: data.base64,
      fileType: type === DocumentPickerTabs.IMAGE ? mimeType : 'video/mp4',
      fileName: fileName,
    };
    const inpObj = {
      file_type: imageObj.fileType,
      filename: item.workorder_step_id + '_' + imageObj.fileName,
      content: imageObj.base64,
      technician: JSON.parse(user),
      customer: route.params.custNo,
      workorder: sono,
      equipment: 0,
      workorder_workflow: item?.work_order_workflow_id,
      workorder_step: item?.workorder_step_id,
    };
    // console.log(item, 'line316item');
    const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
      'original_' + inpObj.filename,
      inpObj.content,
    );
    const localfileattachmentscompressed = await storeLocalDeviceAttachments(
      inpObj.filename,
      data.base64Compressed,
    );
    // console.log(item, inpObj, localfileattachments, conpanyId, 'Line3277');
    try {
      localAttachFun = await insertattachmentlistFn(
        item,
        inpObj,
        localfileattachmentscompressed,
        localfileattachmentsoriginal,
        conpanyId,
      );
      console.log(localAttachFun, 'line320');
    } catch (error) {
      console.error(error);
    }
    const res = await PostAttachMediaAsync(inpObj);
    console.log(res, inpObj, 'resolution');
    if (res.success) {
      const base64forpathUrl = await ReadFilesFromLocalStorage(
        localAttachFun.path_url,
      );
      const base64forOriginalpathUrl = await ReadFilesFromLocalStorage(
        localAttachFun.original_path_url,
      );
      let attachmentData = {
        ...res?.data?.attachment,
        thumbnail: `data:${localAttachFun.file_type};base64,${base64forpathUrl}`,
        'thumbnail-name': localAttachFun.filename,
        thumbnail_original: `data:${localAttachFun.file_type};base64,${base64forOriginalpathUrl}`,
      };
      // console.log(res, 'responceofImageAdd');
      handlenoteImageFun(attachmentData);
      return true;
    } else {
      return false;
    }
  };

  const takePicture = async function (camera) {
    setLoading(true);
    const options = {quality: 1, base64: true};
    const data = await camera.takePictureAsync(options);
    console.log(data, 'line340');
    const metaDataaa = await RNFetchBlob.fs.stat(data.uri);
    //  let metaDataaa = await getImageMetaData(data.uri);
    console.log(metaDataaa, 'lineimageaftercompress');
    const base64Compressed = await compressImagefun(data.uri);
    const item = {
      ...data,
      base64Original: data.base64,
      base64Compressed: base64Compressed,
      uri: data.uri,
    };
    console.log(data, 'dataURI');
    // PESDK.openEditor(data.uri)
    //   .then(result => {
    //     console.log(result, 'result');
    // setPhotoObj(data);
    const res = await PostAttachmentMedia(item, DocumentPickerTabs.IMAGE);
    if (res) {
      setcameraModalVisible(false);
      setLoading(false);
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

        const options = {
          maxFileSize: 20 * 1024 * 1024,
          quality: RNCamera.Constants.VideoQuality['480p'],
        };
        const {uri} = await camera.current.recordAsync(options);

        const fileInfo = await RNFS.stat(uri);
        const fileSizeInBytes = fileInfo.size;

        if (fileSizeInBytes > options.maxFileSize) {
          // Display an alert indicating that the file size exceeds the limit
          Alert.alert(
            'File Size Exceeded',
            'Video file size exceeds the limit. Please record a shorter video.',
            [{text: 'OK', onPress: () => setRecVideo(false)}],
          );
          return;
        }
        const base64Original = await RNFS.readFile(uri, 'base64');
        // const mainmetaData = await getVideoMetaData(uri);
        // console.log(mainmetaData, 'line358before');
        // const videoc
        const compressedUri = await Video.compress(
          uri,
          {compressionMethod: 'manual', maxSize: 1080},
          progress => {
            console.log('Compression Progress:', progress);
          },
        );
        const metaData = await getVideoMetaData(compressedUri);
        console.log(metaData, 'line362video');
        const base64Compressed = await RNFS.readFile(compressedUri, 'base64');

        const data = {
          base64Original: base64Original,
          base64Compressed: base64Compressed,
          base64: base64Original,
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
    console.log(data, 'line387');
    if (data.file_path.includes('.pdf')) {
      SubNavigation({
        to: PDFVIEW,
        params: {
          uri: data?.thumbnail,
          file_path: data?.file_path,
          attachment_name: data?.attachment_name,
        },
        navigation: navigation,
      });
    } else {
      FileViewer.open(data.file_path)
        .then(() => {
          console.log('PDF opened successfully');
        })
        .catch(error => {
          console.error('Error opening PDF:', error);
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
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
  };
  const handleAttachModal = () => {
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
    // sethandleAttachMediaModalVisible(!handleAttachMediaModalVisible);
    item;
  };
  // const getEnteredDataForStepId = stepId => {
  //   return enteredData[stepId] || '';
  // };

  const handleDateChange = date => {
    setSelectedDate(date);
    selectedDate;
  };

  const handleimgChange = img => {
    console.log(item, img, 'line421');
    item.resallowAttachment = true;
    item?.attachment_list?.push(img);
    // setimageget(img);
    // setIsToggleOn(true);
  };

  // const handleimgChange = img => {
  //   item = [...item.attachment_list, img];
  //   setimageget(img);
  //   setIsToggleOn(true);
  // };
  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };
  const handleTakeaVideo = () => {
    setvideoModalVisible(!videoModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };
  // const handleToggle = () => {
  //   const hasAttachments = item.attachment_list.length > 1;
  //   if (hasAttachments) {
  //     setIsToggleOn(prevState => !prevState);
  //   }
  // };

  // const contentNoteToggle = () => {
  //   const contentNote = item.attachment_list.length > 0;
  //   if (contentNote) {
  //     setIsToggleOn(true);
  //   }
  // };

  // const handleNoteOnlyToggle = () => {
  //   const hasAttachments = workflownotes.length > 0;
  //   if (hasAttachments) {
  //     setIsToggleOn(prevState => !prevState);
  //   }
  // };

  // const scandata = (item, text) => {
  //   // console.log(text, item, 'line370');
  //   addinputFunction(item, text, '');
  // };

  // const showDatePicker = () => {
  //   setDatePickerVisibility(true);
  // };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = date => {
    hideDatePicker();
    // setIsToggleOn(true);
    handleDateChange(date);
  };

  const NavigateToImage = it => {
    setOriginalAndCompressedModalVisible(true);
    SetWoImage(it);
    setWorkOrderAttachments(item.attachment_list);
  };

  const handlenoteImageFun = img => {
    item.resallowAttachment = true;
    console.log(item, 'Calling to store');
    item?.attachment_list?.push(img);

    // item = [...item.attachment_list, img];
    console.log(item, 'line491');
    setContentState(true);
    setcameraModalVisible(false);
    //setimageget(img);

    // let thumbnail = img?.thumbnail.split(',').pop();
    // let filename = item.workorder_step_id + '_' + img?.filename;
    // storeLocalDeviceAttachments(filename, thumbnail);

    // // storeLocalDeviceAttachments(img?.filename, thumbnail);
    // console.log('storeLocalDeviceAttachments', img); // Calling to store in local device folder
    // // setIsToggleOn(true);
  };

  // const handlenoteImageFun = img => {
  //   item = [...item.attachment_list, img];
  //   setContentState(true);
  //   setimageget(img);
  //   //storeLocalDeviceAttachments(img?.filename, img?.thumbnail);
  //   console.log('storeLocalDeviceAttachments', img); // Calling to store in local device folder
  //   setIsToggleOn(true);
  // };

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

  // const localstorageFun = async (item, addInput) => {
  //   // console.log(item, addInput, 'local');
  //   const value = await AsyncStorage.setItem('text', 'user');
  //   // const value2 = await AsyncStorage.getItem('user');
  //   console.log(value, 'japan');
  // };

  const handleTextChange = (text, item) => {
    item.content_note = text;
    console.log(text, 'line408');
    setText(text);
  };

  // const getstorageFun = async item => {
  //   console.log(item, 'flowitem');
  //   const value = await AsyncStorage.getItem('text');
  //   console.log(value, 'line399');
  //   // if (value !== null) {
  //   //   // We have data!!
  //   //   console.log(value, 'testing');
  //   setaddinput(value);
  //   return value;
  //   // }
  // };
  // React.useEffect(() => {
  //   localstorageFun();
  //   getstorageFun();
  // }, []);

  // const getdropdownData = choices => {
  //   // let returnchoices = [{id: '1', label: 'Option 1', value: 'option1'}];

  //   const returnchoices = [
  //     {label: 'Option 1', value: 'option1'},
  //     {label: 'Option 2', value: 'option2'},
  //     {label: 'Option 3', value: 'option3'},
  //   ];

  //   // for (let i = 0; i < choices.length; i++) {
  //   //   returnchoices.push({
  //   //     // key: choices.choice_id,
  //   //     label: choices[i].response,
  //   //     value: choices[i].choice_id,
  //   //   });
  //   // }
  //   return returnchoices;

  //   // choices.map(it => {
  //   //   returnchoices.push({
  //   //     key: it.choice_id,
  //   //     value: it.response,
  //   //     label: it.response,
  //   //   });
  //   // });
  // };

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

  const recognizeTextFromImage = async (path, item) => {
    // console.log(item, 'line532');
    try {
      const recognizedText2 = await TextRecognition.recognize(path);
      setText(recognizedText2.text);
      item.content_note = recognizedText2.text;
      // console.log(item.content_note, 'line537');
      addinputFunction(item, item.content_note, '');
    } catch (err) {
      setText('');
    }
    setProgress(0);
    progress;
  };

  const recognizeFromCamera = async (item, options = defaultPickerOptions) => {
    // console.log(item, 'line530');
    try {
      const image = await ImagePicker.openCamera(options);
      // console.log(image, 'nageshkumar');
      await recognizeTextFromImage(image.path, item);
      setImgSrc({uri: image.path});
      imgSrc;
    } catch (err) {
      if (err.message !== Strings.USERCALLEDIMGSECTION) {
        // console.error(err);
      }
    }
  };

  // const handleInputTextChange = newText => {
  //   console.log(handleInputTextChange, 'handle');
  //   setaddinput(newText);
  // };

  // const handleDropDowndata = it => {
  //   const data = [];
  //   it.map(item => {
  //     data.push({key: item.response, value: item.response});
  //   });

  //   // Call testingFunction here after data is created
  //   // addinputFunction(item, addInput);

  //   return data;
  // };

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
          // console.log(res, 'outputData');
          for (let i = 0; i < res.rows.length; i++) {
            // console.log('getData' + i + ':', res.rows.item(i));
            DataArray.push(res.rows.item(i));
          }
          // console.log(DataArray, 'line465');
          setisArray(DataArray);
          // resolve(); // Resolve this inner promise after inserting and selecting the tag
        },
        error => {
          // console.log('Error selecting tags', error);
          // reject(error);
        },
      );
    });
  }, []);

  // const testingFunction = async (item, incomingkey) => {
  //   db.transaction(tx => {
  //     // console.log(addInput, results, 'line455');
  //     tx.executeSql(
  //       // 'SELECT * from work_order_step',
  //       // [],
  //       'SELECT * from work_order_step  WHERE  work_order_step_id = ?',
  //       [item.workorder_step_id], // Replace with the correct value

  //       (_tx, res) => {
  //         console.log(res, 'line458');

  //         // setaddinput(res)

  //         for (let i = 0; i < res.rows.length; i++) {
  //           console.log('selecting' + i + ':', res.rows.item(i));
  //         }

  //         const GlobalTextInput = res.rows.item(0).content_note;

  //         console.log(GlobalTextInput, 'vijay');
  //         setisArray(GlobalTextInput);
  //         return GlobalTextInput;
  //         // if (incomingkey === 'option') {
  //         //   const response = {key: GlobalTextInput, value: GlobalTextInput};

  //         //   console.log('option', response, 'line526');
  //         //   return response;
  //         // } else {
  //         //   setisArray(GlobalTextInput);
  //         //   return GlobalTextInput;
  //         // }
  //         // resolve(); // Resolve this inner promise after inserting and selecting the tag
  //       },
  //       error => {
  //         console.log('Error selecting tags', error);
  //         // reject(error);
  //       },
  //     );
  //   });
  // };

  // const handleResponseSelection = response => {
  //   setSelectedResponse(response);
  // };

  const addinputFunction = async (item, addInput, inputFrom) => {
    // console.log(
    //   addInput,
    //   item.work_order_workflow_id,
    //   item.workflow_step_id,
    //   sono,
    //   'insertfunc before',
    // );
    try {
      if (inputFrom === 'dropdown') {
        item.choice_result = addInput;
      }
      await new Promise(async (resolve, reject) => {
        // console.log(item.workorder_step_id, 'idline490');
        if (internetConnection) {
          const UpdateStepresponse = await UpdateWorkorderstep({
            workorder_step_id: item.workorder_step_id,
            workorder_id: sono,
            workorder_workflow_id: item.work_order_workflow_id,
            content_note: inputFrom === 'dropdown' ? '' : addInput,
            choice_result: inputFrom === 'dropdown' ? addInput : '',
          });
          // console.log(UpdateStepresponse, 'line765');
        }
        db.transaction(tx => {
          tx.executeSql(
            'UPDATE work_order_step set content_note= ? , choice_result=? WHERE work_order_step_id = ?',
            [addInput, addInput, item.workorder_step_id],
            (_tx, res) => {
              // console.log(res, 'updated');

              tx.executeSql(
                'SELECT * from work_order_step',
                [],
                (_tx, res) => {
                  // console.log(res, 'updateline556');
                  for (let i = 0; i < res.rows.length; i++) {
                    // console.log('line608' + i + ':', res.rows.item(i));
                  }
                  resolve();
                },
                error => {
                  // console.log('Error selecting tags', error);
                  reject(error);
                },
              );
            },
            error => {
              // console.log('Error inserting work_order_step', error);
              reject(error);
            },
          );
        });
      });
    } catch (error) {
      // console.log(error);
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
        pointerEvents={jobStatus === 'Completed' ? 'none' : 'auto'}>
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
                            style={{
                              padding: 2,
                              marginRight: 4,
                              marginTop: 5,
                            }}>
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
                            style={{
                              padding: 2,
                              marginRight: 8,
                              marginTop: 2,
                            }}>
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
                      onPress={() => handleCheckbox(item)}
                      disabled={checkStepRules(item) === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {checkStepRules(item) ? (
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
            <View
              style={{
                borderWidth: 1,
                // borderColor: checkStepRules(item) ? '#CCCCCC' : 'red',
                borderColor: '#CCCCCC',
                // paddingHorizontal: 5,
                marginTop: 5,
                padding: 5,
                borderRadius: 8,
                backgroundColor: 'white',
              }}>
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
                            style={{
                              padding: 2,
                              marginRight: 4,
                              marginTop: 5,
                            }}>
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
                            style={{
                              padding: 2,
                              marginRight: 8,
                              marginTop: 2,
                            }}>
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
                      onPress={() => handleCheckbox(item)}
                      disabled={checkStepRules(item) === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {checkStepRules(item) ? (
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
                            style={{
                              padding: 2,
                              marginRight: 4,
                              marginTop: 5,
                            }}>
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
                            style={{
                              padding: 2,
                              marginRight: 8,
                              marginTop: 2,
                            }}>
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
                      onPress={() => handleCheckbox(item)}
                      disabled={checkStepRules(item) === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {checkStepRules(item) ? (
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
                            style={{
                              padding: 2,
                              marginRight: 4,
                              marginTop: 5,
                            }}>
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
                            style={{
                              padding: 2,
                              marginRight: 8,
                              marginTop: 2,
                            }}>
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
                      onPress={() => handleCheckbox(item)}
                      disabled={checkStepRules(item) === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {checkStepRules(item) ? (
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
                            style={{
                              padding: 2,
                              marginRight: 4,
                              marginTop: 5,
                            }}>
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
                            style={{
                              padding: 2,
                              marginRight: 8,
                              marginTop: 2,
                            }}>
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
                      onPress={() => handleCheckbox(item)}
                      disabled={checkStepRules(item) === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {checkStepRules(item) ? (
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
                      isSelected={obj.choice_id === Number(item.choice_result)}
                      // onPress={() =>
                      //   addinputFunction(item, obj.choice_id, 'dropdown')
                      // }
                      onPress={() => handleRadioButtonPress(obj.choice_id)}
                      borderWidth={1}
                      buttonInnerColor={'black'}
                      buttonOuterColor={
                        obj.choice_id === Number(item.choice_result)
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
                            style={{
                              padding: 2,
                              marginRight: 4,
                              marginTop: 5,
                            }}>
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
                            style={{
                              padding: 2,
                              marginRight: 8,
                              marginTop: 2,
                            }}>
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
                      onPress={() => handleCheckbox(item)}
                      disabled={checkStepRules(item) === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {checkStepRules(item) ? (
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
                      isSelected={obj.choice_id === Number(item.choice_result)}
                      onPress={() => handleRadioYesNoButtonPress(obj.choice_id)}
                      borderWidth={1}
                      buttonInnerColor={'black'}
                      buttonOuterColor={
                        obj.choice_id === Number(item.choice_id)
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
                            style={{
                              padding: 2,
                              marginRight: 4,
                              marginTop: 5,
                            }}>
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
                            style={{
                              padding: 2,
                              marginRight: 8,
                              marginTop: 2,
                            }}>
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
                      onPress={() => handleCheckbox(item)}
                      disabled={checkStepRules(item) === true ? true : false}
                      activeOpacity={0.8}>
                      <View style={WorkFlowStyles.checkmarkView}>
                        {checkStepRules(item) ? (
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

        {/* <WoListImageModal
          ImageModal={() => setImageModalVisible(false)}
          handleImage={ImageModalVisible}
          activeObject={WoImage}
          customerNum={custNo}
          workOrderAttachments={workOrderAttachments}
          SetActiveObject={SetWoImage}
        /> */}

        <OriginalandCompressedModal
          ImageModal={() => setOriginalAndCompressedModalVisible(false)}
          handleImage={OriginalAndCompressedModalVisible}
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
          switchCameraFun={switchVideoFun}
          cameraFlip={videoSwitch}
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
