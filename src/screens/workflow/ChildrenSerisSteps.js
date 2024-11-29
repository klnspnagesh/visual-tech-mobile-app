import React, {useCallback, useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  FlatList,
  TextInput,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {ChildrenworkflowStyles} from './ChildrenworkflowStyles';
import Strings from '../../utils/Strings';
import {Dropdown} from 'react-native-element-dropdown';
import {encode} from 'base64-arraybuffer';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';

import {
  FlexProps,
  FontWeight,
  FontsFamily,
  FontsValues,
  IconNames,
  IconSizes,
  JustifyContentProps,
  increaseFontSize,
  increaseIconSize,
  newFigmaScreens,
} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import AttachPickerModal from './WorkFlowModals/AttachPickerModal';
import Colors from '../../utils/Colors';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
// import StepNotes from '../workflow/StepNotes';
import {checkStepRules} from './CheckStepRules';
import {
  ContentTypes,
  NOTES,
  DocumentPickerTabs,
  CREATEEQUIPMENT,
  Varaitions,
  ADDEDITNOTE,
  WINDOWWIDTH,
  mappingsMeasurement,
  notesTagsTypes,
  PDFVIEW,
} from '../../utils/constants';
import {OriginalandCompressedModal} from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import WorkFlowAttachments from './WorkFlowAttachments';
import AddNoteModal from './WorkFlowModals/AddNoteModal';
import CameraModal from './CameraModal';
import VideoModal from './VideoModal';
import {SubNavigation} from '../../navigation/SubNavigation';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import Voice from '@react-native-voice/voice';
import ImagePicker from 'react-native-image-crop-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';
// import DocumentPicker from 'react-native-document-picker';
import {ChildSerisStepsStyles} from './ChildSerisStepsStyles';
import RNFS from 'react-native-fs';
import db from '../../sqlDatabase/SqliteMainDb';
import {UpdateWorkorderstep} from '../../services/WorkFlowService';
import {Video} from 'react-native-compressor';
import FileViewer from 'react-native-file-viewer';
import useIsConnected from '../../components/atoms/useIsConnected';
import {Buffer} from 'buffer';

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
import RadioForm, {
  RadioButton,
  RadioButtonInput,
  RadioButtonLabel,
} from 'react-native-simple-radio-button';
import {
  ReadFilesFromLocalStorage,
  storeLocalDeviceAttachments,
} from '../../services/LocalDeviceStorage';
import NetInfo from '@react-native-community/netinfo';
import insertattachmentlistFn from '../../sqlDatabase/LocalDbComponents/DbAttachments';
// import RNFetchBlob from 'rn-fetch-blob';
import {compressImagefun} from '../../components/organisms/CompressFunction';
import {RNCamera} from 'react-native-camera';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useFontSize} from '../../components/FontSizeContext';
// import NotesItem from '../workorderdetails/NotesItem';
import WorkflowNoteItem from './WorkflowNoteItem';
import {
  addNoteByIdsInLocal,
  updateNoteByIdsInLocal,
  updateStepComplete,
} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {NonRequiredStepRules} from './NonRequiredStepRules';
import CreateWoUiStyles from '../workorder/workorder/createWo/CreateWoUiStyles';
import moment from 'moment';
import EquipmentInfoStyles from '../equipment/info/EquipmentInfoStyles';
import {Uuid} from '../../services/Uuid';
import {PDFDocument} from 'pdf-lib';
import {getWorkorderPDF} from '../../services/WorkOrderService';

const USER_ICON = require('../../assets/Images/image_add_overlay.png');
const GALLERY = require('../../assets/Images/gallery.png');
const REQ_IMG = require('../../assets/Images/Req_Img.png');
const REQ_IMAGE = require('../../assets/Images/gallery.png');
const PENCIL = require('../../assets/Images/pencil_filled_add.png');
const EDIT_ICON = require('../../assets/Images/EditIcon.png');
const REDADDPENCIL = require('../../assets/Images/red-add-pencil.png');
const REDEDITPENCIL = require('../../assets/Images/EditIcon.png');

const ChildrenSerisSteps = ({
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
  itemEquipmets,
  it,
  replaceWorkflowStep,
  showOpenSteps,
  EsLintIssues,
  forciblyCompletesFalse,
  wWfId,
  forwardworkflowfun,
}) => {
  // console.timeLog(item, 'line14444');
  const [startTimeModalIsVisible, setStartTimeModalIsVisible] =
    React.useState(false);
  const [endTimeModalIsVisible, setEndTimeModalIsVisible] =
    React.useState(false);
  const [startDateModalIsVisible, setStartDateModalIsVisible] =
    React.useState(false);
  const [endDateModalIsVisible, setEndDateModalIsVisible] =
    React.useState(false);

  const [serisStepsToggle, setserisStepsToggle] = React.useState(false);
  const [localDateAndTime, setLocalDateAndTime] = React.useState(
    (item?.numeric_type === 'Date/Time' || item?.numeric_type === 'Date') &&
      item?.numeric_unit !== 'Day of the week selection' &&
      item?.numeric_unit !== 'Month' &&
      item?.numeric_unit !== 'Day' &&
      item?.content_note,
    // &&
    // JSON.parse(item?.content_note),
  );
  const [selectedDay, setSelectedDay] = useState(
    (item?.numeric_type === 'Date/Time' || item?.numeric_type === 'Date') &&
      item?.numeric_unit === 'Day of the week selection' &&
      item?.content_note &&
      item?.content_note,
  );
  const [selectedMonth, setSelectedMonth] = useState(
    (item?.numeric_type === 'Date/Time' || item?.numeric_type === 'Date') &&
      item?.numeric_unit === 'Month' &&
      item?.content_note &&
      item?.content_note,
  );

  const [selectedDaysOfMonth, setSelectedDaysOfMonth] = useState(
    (item?.numeric_type === 'Date/Time' || item?.numeric_type === 'Date') &&
      item?.numeric_unit === 'Day' &&
      item?.content_note &&
      item?.content_note,
  );
  const [selectedNoteId2, setSelectedNoteId2] = React.useState(null);
  const [userId, setUserId] = React.useState('');
  const [softRelaodCheck, setSoftRelaodCheck] = React.useState(false);
  const {fontSize, iconSize} = useFontSize();
  const [selectedDateField, setSelectedDateField] = useState(null);
  const [formData, setFormData] = useState({});
  const [fields, setFields] = useState([]);
  const [mapping, setMapping] = useState('');

  EsLintIssues && iconSize;
  const noteStateTriggerEditPush = newState => {
    setworkflownotes(newState?.notes?.workorder_workflow_step_notes);
    setlocaldbnotes(newState?.notes?.workorder_workflow_step_notes);
  };
  const [workflownotes, setworkflownotes] = React.useState(
    item?.notes?.workorder_workflow_step_notes,
  );
  const [localdbnotes, setlocaldbnotes] = React.useState(
    item?.notes?.workorder_workflow_step_notes,
  );
  const [isNoteDeleteState, setIsNoteDeleteState] = React.useState(false);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  // const [loading, setLoading] = React.useState(true);
  // const [selectedNoteId2, setSelectedNoteId2] = React.useState(null);
  const [checked] = React.useState(defaultChecked || false);
  let orientation = HandleModeChange();
  const [isDatePickerVisible, setDatePickerVisibility] = React.useState(false);
  const [
    OriginalAndCompressedModalVisible,
    setOriginalAndCompressedModalVisible,
  ] = React.useState(false);
  const [isLocalDateTimeVisible, setIsLocalDateTimeVisible] =
    React.useState(false);

  const [handleAddNoteModalVisible, sethandleAddNoteModalVisible] =
    React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState(
    item?.attachment_list,
  );
  // const [imageget, setimageget] = React.useState('');
  const [selectedDate, setSelectedDate] = React.useState(new Date());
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
  // const [pickimgSrc, setpickImgSrc] = React.useState(null);
  const [text, setText] = React.useState('');
  const [addedEquipment, setaddedEquipment] = React.useState(
    itemEquipmets !== undefined ? itemEquipmets[0] : {},
  );
  const [progress, setProgress] = React.useState(0);
  const [noteState, setNoteState] = React.useState(false);
  const [contentState, setContentState] = React.useState(
    item?.attachment_list?.length > 0 ? true : false,
  );

  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] = React.useState(
    Number(item.choice_result),
  );
  const [internetConnection, setinternetConnection] = React.useState(false);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = useState(false);
  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  const isFocused = useIsFocused();
  const uuid_id = Uuid();
  const isConnected = useIsConnected();

  const getWorkOrdersDetails = React.useCallback(async () => {
    const responseWorkFlows = await getWorkFlowsAsync(sono);
    const source =
      responseWorkFlows?.data?.workorder_workflow
        ?.find(
          workflow =>
            workflow?.work_order_workflow_id === item?.work_order_workflow_id,
        )
        ?.Workflows_steps.find(
          step => step?.workorder_step_id === item?.workorder_step_id,
        )?.notes?.workorder_workflow_step_notes || [];

    setworkflownotes(source);
  }, [item?.work_order_workflow_id, item?.workorder_step_id, sono]);

  const NoteSuccess = (val, Item) => {
    // Item.notes.workorder_workflow_step_notes.push(val);
    // let x = [...localdbnotes];
    // x[0] = val;
    // Item.notes.content = val.content;
    Item.resallowNote = true;
    // setShowNotes(true);
    setlocaldbnotes(Item.notes.workorder_workflow_step_notes);
  };

  const executeInBackground = async (
    item,
    inpObj,
    localfileattachmentscompressed,
    localfileattachmentsoriginal,
    conpanyId,
  ) => {
    try {
      // let localAttachFun = await insertattachmentlistFn(
      //   item,
      //   inpObj,
      //   localfileattachmentscompressed,
      //   localfileattachmentsoriginal,
      //   conpanyId,
      // );

      const res = await PostAttachMediaAsync(inpObj);

      if (checkStepRules(item)) {
        updateStepComplete(item?.workorder_step_id, false);
        item.step_complete = 1;
      }

      if (res.success) {
        // Inside attachmentData called base64forpathUrl base64forOriginalpathUrl for offline
        // const base64forpathUrl = await ReadFilesFromLocalStorage(
        //   localAttachFun.path_url,
        // );
        // const base64forOriginalpathUrl = await ReadFilesFromLocalStorage(
        //   localAttachFun.original_path_url,
        // );

        return true;
      } else {
        return false;
      }
    } catch (error) {
      return false;
    }
  };

  const PostAttachmentMedia = async (data, type) => {
    // const user = await getUserFromStorageAsync(Strings.EMPID);

    const conpanyId = await getUserFromStorageAsync('companyId');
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
      work_order_id: sono,
      reference_id: item?.workorder_step_id,
      reference_type: notesTagsTypes.work_order_step,
      uuid_uuid: uuid_id,
      id: uuid_id,
      isConnected: isConnected,
    };

    const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
      'original_' + inpObj.filename,
      inpObj.content,
    );
    const localfileattachmentscompressed = await storeLocalDeviceAttachments(
      inpObj.filename,
      data.base64Compressed,
    );
    let attachmentData = {
      ...inpObj,
      thumbnail: `data:${inpObj.file_type};base64,${data.base64Compressed}`,
      'thumbnail-name': inpObj.filename,
      thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
      attachment_name: inpObj.filename,
      file_path: localfileattachmentscompressed,
      original_file_path: localfileattachmentsoriginal,
    };

    handlenoteImageFun(
      attachmentData,
      item,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId,
    );
    // Execute in background
  };

  const takePicture = async function (camera) {
    // setLoading(true);
    const options = {quality: 0.1, base64: true};
    const data = await camera.takePictureAsync(options);
    // const metaDataaa = await RNFetchBlob.fs.stat(data.uri);
    //  let metaDataaa = await getImageMetaData(data.uri);

    const base64Compressed = await compressImagefun(data.uri);

    const reqBody = {
      ...data,
      base64Original: data.base64,
      base64Compressed: base64Compressed?.base64,
      uri: data.uri,
    };
    const res = await PostAttachmentMedia(reqBody, DocumentPickerTabs.IMAGE);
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
          Alert.alert(
            'File Size Exceeded',
            'Video file size exceeds the limit. Please record a shorter video.',
            [{text: 'OK', onPress: () => setRecVideo(false)}],
          );
          return;
        }

        const base64Original = await RNFS.readFile(uri, 'base64');
        const compressedUri = await Video.compress(uri, {
          compressionMethod: 'manual',
          // maxSize: 1080,
        });
        const base64Compressed = await RNFS.readFile(compressedUri, 'base64');

        const data = {
          base64Original: base64Original,
          base64Compressed: base64Compressed,
          base64: base64Original,
          uri: uri,
        };

        const res = await PostAttachmentMedia(data, DocumentPickerTabs.VIDEO);
        // if (res) {
        //   setvideoModalVisible(false);
        // }
        //Commented code required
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
    FileViewer.open(data.original_file_path)
      .then(() => {})
      .catch(error => {});
  };

  // const showPdfFun = async data => {
  //   /** the below code is required for document viewer API its necessary*/
  //   // const res = await getWorkorderAttachments(
  //   //   data.id,
  //   //   data.workorder_step_id,
  //   //   data.workorder_workflow_id,
  //   //   data.customer_id,
  //   //   data.workorder_id,
  //   //   data.equipment_id,
  //   //   data.created_by,
  //   // );
  //   // if (res.success) {
  //   //   if (data.file_type.includes('pdf')) {
  //   //     SubNavigation({
  //   //       to: PDFVIEW,
  //   //       params: {
  //   //         uri: res.data?.attachment,
  //   //         file_type: res.data?.file_type,
  //   //       },
  //   //       navigation: navigation,
  //   //     });
  //   //   } else {
  //   //     FileViewer.open(res.data.attachment)
  //   //       .then(() => {})
  //   //       .catch(error => {});
  //   //   }
  //   // }
  //   if (data.file_type.includes(PDF)) {
  //     //   SubNavigation({
  //     //     to: PDFVIEW,
  //     //     params: {
  //     //       uri: data?.thumbnail,
  //     //       file_type: data?.file_type,
  //     //     },
  //     //     navigation: navigation,
  //     //   });
  //     // } else {
  //     FileViewer.open(data.original_file_path)
  //       .then(() => {})
  //       .catch(error => {});
  //   }
  // };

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
    item;
  };

  const handleDateChange = date => {
    setSelectedDate(date);
    selectedDate;
  };

  const handleimgChange = async (
    img,
    inpObj,
    selectedStep,
    localinpObj,
    companyId,
  ) => {
    const newObj = {
      ...inpObj,
      created_by: localinpObj?.technician,
      modified_by: localinpObj?.technician,
      created_date: '',
      modified_date: '',
    };
    item.resallowAttachment = true;
    item?.attachment_list?.push(img);
    setContentState(true);
    setWorkOrderAttachments(item?.attachment_list);
    setSelectedDocPickerModalVisible(false);
    // await insertattachmentlistFn(
    //   selectedStep,
    //   newObj,
    //   localinpObj.file_path,
    //   localinpObj.compressed_uri,
    //   companyId,
    // );
    await PostAttachMediaAsync(inpObj);
    if (checkStepRules(item, true, replaceWorkflowStep, it)) {
      updateStepComplete(item?.workorder_step_id, false);
      item.step_complete = 1;
    }
  };

  const handleTakeaPhoto = () => {
    setcameraModalVisible(!cameraModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };
  const handleTakeaVideo = () => {
    setvideoModalVisible(!videoModalVisible);
    setSelectedDocPickerModalVisible(!selectedDocPickerModalVisible);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = date => {
    hideDatePicker();
    handleDateChange(date);
  };

  const NavigateToImage = it => {
    setOriginalAndCompressedModalVisible(true);
    SetWoImage(it);
    setWorkOrderAttachments(item.attachment_list);
  };

  const handlenoteImageFun = (
    img,
    item,
    localfileattachmentscompressed,
    localfileattachmentsoriginal,
    conpanyId,
  ) => {
    item?.attachment_list?.push(img);
    setWorkOrderAttachments(item?.attachment_list);
    item.resallowAttachment = true;
    setContentState(true);
    setcameraModalVisible(false);
    setvideoModalVisible(false);
    executeInBackground(
      item,
      img,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId,
    );

    setcameraModalVisible(false);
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

  // const handleTextChange = (inpttext, newitem) => {
  //   newitem.content_note = inpttext;

  //   setText(inpttext);
  // };

  const handleTextChange = (inpttext, newitem, inputType) => {
    newitem.content_note = inpttext;
    setText(inpttext);

    if (inputType === 'Enter Email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (inpttext.trim() !== '' && !emailRegex.test(inpttext)) {
        setError('Please enter a valid email address');
      } else {
        setError('');
      }
    }
    if (inputType === 'Enter Phone') {
      const phoneRegex =
        /^(?:\+\d{1,2}\s?)?(?:\d{1,3}[-\s]?)?(?:\(\d{3}\)|\d{3})[-\s]?\d{3}[-\s]?\d{4}$/;

      if (inpttext.trim() !== '' && !phoneRegex.test(inpttext)) {
        setError('Please enter a valid phone number');
      } else {
        setError('');
      }
    }
  };

  React.useEffect(() => {
    Voice.onSpeechStart = onSpeechStartHandler;
    Voice.onSpeechRecognized = onSpeechRecognizedHandler;
    Voice.onSpeechResults = onSpeechResultsHandler;
    Voice.onSpeechError = onSpeechErrorHandler;

    const fetchData = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      setUserId(user);
    };

    fetchData();
    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  const onSpeechStartHandler = e => {
    setIsListening(true);
  };

  const onSpeechRecognizedHandler = e => {
    // Handle recognition started event
  };

  const onSpeechResultsHandler = e => {
    const recognizedSpeech = e.value[0];
    setRecognizedText(recognizedSpeech);
    setIsListening(false);
  };

  const onSpeechErrorHandler = e => {
    setIsListening(false);
  };

  const refreshnewEquipment = equipment => {
    setaddedEquipment(equipment?.data);
  };
  const startListening = async () => {
    try {
      await Voice.start('en-US');
    } catch (e) {}
  };

  const recognizeTextFromImage = async (path, item2) => {
    try {
      const recognizedText2 = await TextRecognition.recognize(path);
      setText(recognizedText2.text);
      item2.content_note = recognizedText2.text;
      addinputFunction(item2, item2.content_note, '');
    } catch (err) {
      setText('');
    }
    setProgress(0);
    progress;
  };

  const recognizeFromCamera = async (item3, options = defaultPickerOptions) => {
    try {
      const image = await ImagePicker.openCamera(options);
      await recognizeTextFromImage(image.path, item3);
      setImgSrc({uri: image.path});
      imgSrc;
    } catch (err) {
      if (err.message !== Strings.USERCALLEDIMGSECTION) {
      }
    }
  };

  // const [isArray, setisArray] = React.useState([]);
  const handleGetData = useCallback(() => {
    const DataArray = [];
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * from work_order_workflow_step',
        [], // Replace with the correct value
        (_tx, res) => {
          for (let i = 0; i < res.rows.length; i++) {
            DataArray.push(res.rows.item(i));
          }
          // setisArray(DataArray);
        },
        error => {},
      );
    });
  }, []);

  const addinputFunction = async (inputitem, addInput, inputFrom) => {
    try {
      if (inputFrom === 'dropdown') {
        inputitem.choice_result = addInput;
      }
      await new Promise(async (resolve, reject) => {
        if (internetConnection) {
          await UpdateWorkorderstep({
            workorder_step_id: inputitem.workorder_step_id,
            workorder_id: sono,
            workorder_workflow_id: inputitem.work_order_workflow_id,
            content_note: inputFrom === 'dropdown' ? '' : addInput,
            choice_result: inputFrom === 'dropdown' ? addInput : '',
          });
        }
        db.transaction(tx => {
          tx.executeSql(
            'UPDATE work_order_workflow_step set content_note= ? , choice_result=? WHERE work_order_workflow_step_id = ?',
            [addInput, addInput, inputitem.workorder_step_id],
            (_tx, res2) => {
              tx.executeSql(
                'SELECT * from work_order_workflow_step',
                [],
                (_tx2, res) => {
                  for (let i = 0; i < res.rows.length; i++) {}
                  resolve();
                },
                error => {
                  reject(error);
                },
              );
            },
            error => {
              reject(error);
            },
          );
        });

        if (NonRequiredStepRules(item)) {
          updateStepComplete(item?.workorder_step_id, false);
          item.step_complete = 1;
          setSoftRelaodCheck(!softRelaodCheck);
        } else {
          updateStepComplete(item?.workorder_step_id, true);
          item.step_complete = 0;
          setSoftRelaodCheck(!softRelaodCheck);
        }
      });
    } catch (error) {}
  };

  //commented code may required for future
  // const openDocumentPicker = async (type, pickeritem) => {
  //   try {
  //     let res;
  //     switch (type) {
  //       case Strings.DOCPICKERTABS:
  //         res = await DocumentPicker.pickSingle({
  //           type: [DocumentPicker.types.images],
  //           allowMultiSelection: false,
  //           copyTo: 'documentDirectory',
  //         });
  //         if (res) {
  //           if (res?.fileCopyUri) {
  //             await recognizeTextFromImage(res?.fileCopyUri, pickeritem);
  //             setpickImgSrc({uri: res?.fileCopyUri});
  //             pickimgSrc;
  //           } else {
  //           }
  //         }

  //         break;
  //       default:
  //         break;
  //     }
  //   } catch (err) {}
  // };

  const handleRadioButtonPress = choiceId => {
    const isAlreadySelected = selectedYesNoChoiceId === choiceId;
    setSelectedYesNoChoiceId(isAlreadySelected ? '' : choiceId);
    addinputFunction(item, isAlreadySelected ? '' : choiceId, 'dropdown');
  };

  const handleRadioYesNoButtonPress = choiceId => {
    const isAlreadySelected = selectedYesNoChoiceId === choiceId;
    setSelectedYesNoChoiceId(isAlreadySelected ? '' : choiceId);
    addinputFunction(item, isAlreadySelected ? '' : choiceId, 'dropdown');
  };

  const removeNoteForStep = (noteId, WorkOrderWorkflowId, workOrderStepId) => {
    const afterDeleteNote = localdbnotes.filter(note => {
      const condition = !(
        note.workorder_workflow_id === WorkOrderWorkflowId &&
        note.workorder_step_id === workOrderStepId
      );
      return condition;
    });

    const updatedNotes = item?.notes?.workorder_workflow_step_notes.filter(
      note =>
        !(
          note.note_id === noteId &&
          note.workorder_workflow_id === WorkOrderWorkflowId &&
          note.workorder_step_id === workOrderStepId
        ),
    );
    item.notes.workorder_workflow_step_notes = updatedNotes;
    updateStepComplete(item?.workorder_step_id, true);
    item.step_complete = 0;
    setlocaldbnotes(afterDeleteNote);
    setIsNoteDeleteState(true);
    forwardworkflowfun(it);
  };

  const editNoteForStepSoftReload = async (
    noteId,
    reference_id,
    reference_type,
    newContent,
  ) => {
    // item.notes.workorder_workflow_step_notes =
    item.notes.workorder_workflow_step_notes[0] = newContent;

    await updateNoteByIdsInLocal(
      noteId,
      reference_id,
      reference_type,
      newContent?.notes,
    );
    setSelectedNoteId2(noteId);
  };

  const addNoteForStepSoftReload = async res => {
    if (!internetConnection) {
      setSelectedNoteId2(res?.id);
    } else {
      setSelectedNoteId2(res?.id);
    }
    // Replace the first element of workorder_workflow_step_notes with res
    item.notes.workorder_workflow_step_notes[0] = res;
    // Set localdbnotes to the updated value

    setlocaldbnotes(item.notes.workorder_workflow_step_notes);

    if (checkStepRules(item, true, replaceWorkflowStep, it)) {
      updateStepComplete(item?.workorder_step_id, false);
      item.step_complete = 1;
    }
    // await addNoteByIdsInLocal(res);
  };

  // React.useEffect(() => {
  //   const fetchData = async () => {
  //     const user = await getUserFromStorageAsync(Strings.EMPID);
  //     setUserId(user);
  //   };

  //   fetchData();
  // }, []);

  function getShorterForm(inputField, unit) {
    if (
      mappingsMeasurement.hasOwnProperty(inputField) &&
      mappingsMeasurement[inputField].hasOwnProperty(unit)
    ) {
      return mappingsMeasurement[inputField][unit];
    } else {
      return 'N/A';
    }
  }

  const handleDateConfirm = date => {
    // Alert.alert('dateselected');
    // setSelectedDateField(date);
    item.content_note = date.toLocaleDateString();
    setText(date.toLocaleDateString());
    addinputFunction(item, date.toLocaleDateString(), '');
    setIsLocalDateTimeVisible(false); // Close the date picker modal
  };

  const handleDateClear = () => {
    // Alert.alert('cancellerd');

    item.content_note = '';
    setText('');
    addinputFunction(item, '', '');
    // setSelectedDateField(null); // Reset the selected date to null
    setIsLocalDateTimeVisible(false); // Hide the date picker
  };
  const createworkorderUI_keys = {
    Date: 'Select Date', // Example text for the Date label
    customer_Placeholder: 'Select Date', // Example placeholder text for the TextInput
  };

  function determineInputType(input) {
    const keywords = input.toLowerCase().split(' ');

    if (keywords.includes('numeric')) {
      return 'Enter Numeric';
    } else if (keywords.includes('email')) {
      return 'Enter Email';
    } else if (keywords.includes('phone')) {
      return 'Enter Phone';
    } else if (keywords.includes('text')) {
      return 'Enter Text';
    } else {
      return 'Enter Value';
    }
  }

  const selectedStartTimeFun = date => {
    const formattedTime = moment(date).format('hh:mm A');
    setLocalDateAndTime({
      ...localDateAndTime,
      selectedStartTime: formattedTime.split(' '),
    });
    const stringify = JSON.stringify({
      ...localDateAndTime,
      selectedStartTime: formattedTime.split(' '),
    });
    item.content_note = stringify;
    addinputFunction(item, stringify, '');
    setStartTimeModalIsVisible(false);
  };
  const selectedEndTimeFun = date => {
    const formattedTime = moment(date).format('hh:mm A').split(' ');
    setLocalDateAndTime({
      ...localDateAndTime,
      selectedEndTime: formattedTime,
    });
    const stringify = JSON.stringify({
      ...localDateAndTime,
      selectedEndTime: formattedTime,
    });
    item.content_note = stringify;
    addinputFunction(item, stringify, '');
    setEndTimeModalIsVisible(false);
  };

  const selectedStartDateFun = date => {
    const formattedDate = moment(date).format('M/D/Y');
    setLocalDateAndTime({
      ...localDateAndTime,
      selectedStartDate: formattedDate,
    });
    const stringify = JSON.stringify({
      ...localDateAndTime,
      selectedStartDate: formattedDate,
    });
    item.content_note = stringify;
    addinputFunction(item, stringify, '');
    setStartDateModalIsVisible(false);
  };
  const selectedEndDateFun = date => {
    const formattedDate = moment(date).format('M/D/Y');
    setLocalDateAndTime({
      ...localDateAndTime,
      selectedEndDate: formattedDate,
    });
    const stringify = JSON.stringify({
      ...localDateAndTime,
      selectedEndDate: formattedDate,
    });
    item.content_note = stringify;
    addinputFunction(item, stringify, '');
    setEndDateModalIsVisible(false);
  };

  const removeLocalDateAndTimeKey = keyToRemove => {
    const {[keyToRemove]: _, ...updatedLocalDateAndTime} = localDateAndTime;
    setLocalDateAndTime(updatedLocalDateAndTime);
    const stringify = JSON.stringify(updatedLocalDateAndTime);
    item.content_note = stringify;
    addinputFunction(item, stringify, '');
  };
  function formatDateUnit(numeric_unit) {
    if (numeric_unit === 'Month/Day/Year') {
      return 'MM/DD/YYYY';
    } else if (numeric_unit === 'Day/Month/Year') {
      return 'DD/MM/YYYY';
    }
  }
  function formatDateUnit2(numeric_unit) {
    if (numeric_unit === 'Month') {
      return 'MMMM';
    } else if (numeric_unit === 'Day') {
      return 'dddd';
    } else if (numeric_unit === 'Year') {
      return 'YYYY';
    } else if (numeric_unit === 'Month/Year') {
      return 'MMMM/YYYY';
    }
  }

  const days = [
    {label: 'Input Date (Weekday)', value: 'Input Date (Weekday)'},
    {label: 'Sunday', value: 'Sunday'},
    {label: 'Monday', value: 'Monday'},
    {label: 'Tuesday', value: 'Tuesday'},
    {label: 'Wednesday', value: 'Wednesday'},
    {label: 'Thursday', value: 'Thursday'},
    {label: 'Friday', value: 'Friday'},
    {label: 'Saturday', value: 'Saturday'},
  ];

  const months = [
    {label: 'Select month', value: 'Select month'},
    {label: 'January', value: 'January'},
    {label: 'February', value: 'February'},
    {label: 'March', value: 'March'},
    {label: 'April', value: 'April'},
    {label: 'May', value: 'May'},
    {label: 'June', value: 'June'},
    {label: 'July', value: 'July'},
    {label: 'August', value: 'August'},
    {label: 'September', value: 'September'},
    {label: 'October', value: 'October'},
    {label: 'November', value: 'November'},
    {label: 'December', value: 'December'},
  ];

  const daysOfMonth = [
    {label: 'Select day', value: 'Select day'},
    {label: '1', value: '1'},
    {label: '2', value: '2'},
    {label: '3', value: '3'},
    {label: '4', value: '4'},
    {label: '5', value: '5'},
    {label: '6', value: '6'},
    {label: '7', value: '7'},
    {label: '8', value: '8'},
    {label: '9', value: '9'},
    {label: '10', value: '10'},
    {label: '11', value: '11'},
    {label: '12', value: '12'},
    {label: '13', value: '13'},
    {label: '14', value: '14'},
    {label: '15', value: '15'},
    {label: '16', value: '16'},
    {label: '17', value: '17'},
    {label: '18', value: '18'},
    {label: '19', value: '19'},
    {label: '20', value: '20'},
    {label: '21', value: '21'},
    {label: '22', value: '22'},
    {label: '23', value: '23'},
    {label: '24', value: '24'},
    {label: '25', value: '25'},
    {label: '26', value: '26'},
    {label: '27', value: '27'},
    {label: '28', value: '28'},
    {label: '29', value: '29'},
    {label: '30', value: '30'},
    {label: '31', value: '31'},
  ];

  const renderDay = (i, index) => {
    // item.content_note = i.label;
    // addinputFunction(item, i.label, '');
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text>{i.label}</Text>
      </View>
    );
  };

  const renderDaysOfMonth = (i, index) => {
    // item.content_note = i.label;
    // addinputFunction(item, i.label, '');
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text>{i.label}</Text>
      </View>
    );
  };
  const renderMonth = (i, index) => {
    // item.content_note = i.label;
    // addinputFunction(item, i.label, '');
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text>{i.label}</Text>
      </View>
    );
  };

  async function convertBlobToBase64(pdfBlob) {
    // Check if pdfBlob is a valid Blob
    if (!(pdfBlob instanceof Blob)) {
      throw new TypeError('Expected pdfBlob to be a Blob');
    }

    // Create a Promise that resolves with the ArrayBuffer
    const arrayBuffer = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
      reader.readAsArrayBuffer(pdfBlob);
    });

    // Convert the ArrayBuffer to base64
    const base64Data = Buffer.from(arrayBuffer).toString('base64');

    return base64Data;
  }
  const HandleUpdateFields = (textObj, textName, field_values) => {
    if (!textObj || !field_values) return;

    const isValidField =
      textObj?.constructor?.name === 't' ||
      textObj?.constructor?.name === 'PDFTextField';

    if (!isValidField) return;

    const updatedText = field_values
      ?.find(item => item?.uuid === textName)
      ?.value?.toString();

    if (updatedText) {
      textObj.setText(updatedText);
    }
  };

  const HandleUpdateCheckBox = useCallback((exObj, exName, data) => {
    if (!exObj || !data) return;

    const isValidCheckBox =
      exObj.constructor?.name === 'PDFCheckBox' ||
      exObj.constructor?.name === 't';

    if (!isValidCheckBox) return;

    const matchedItem = data?.find(item => item?.uuid === exName);

    if (matchedItem?.value === 'Checked') {
      exObj.check();
    }
  }, []);

  const onFormSubmit = async (stepId, woworkflowId, workFlowId) => {
    setLoading(true);

    try {
      const response = await getPdfmapping_fields(
        sono,
        stepId,
        woworkflowId,
        workFlowId,
      );

      if (!response?.success || !response?.data?.length) {
        console.error('PDF mapping fields fetch failed or no data available.');
        return;
      }

      const folderName = 'ninepack';
      const fileName = 'original_' + response.data[0].name;

      const externalDir = RNFS.ExternalDirectoryPath;
      const folderPath = `${externalDir}/${folderName}`;
      const filePath = `${folderPath}/${fileName}`;

      // Check if the file exists
      const fileExists = await RNFS.exists(filePath);
      if (!fileExists) {
        console.error('File not found at path:', filePath);
        return;
      }

      // Load the existing PDF from file system
      const existingPdfDoc = await PDFDocument.load(
        await RNFS.readFile(filePath, 'base64'),
      );
      const form = existingPdfDoc.getForm();

      // Loop through the fields and update them with the new values
      for (const item of response.data) {
        form.getFields().forEach(field => {
          const fieldName = field.getName();
          const fieldType = field.constructor.name;

          try {
            if (fieldType === 'PDFTextField') {
              HandleUpdateFields(
                form.getTextField(fieldName),
                fieldName,
                item?.field_values,
              );
            } else if (fieldType === 'PDFCheckBox') {
              HandleUpdateCheckBox(
                form.getCheckBox(fieldName),
                fieldName,
                item?.field_values,
              );
            }
            const acroField = field.getAcroField();
            acroField.setFlag('ReadOnly', false); // Make sure it's editable
          } catch (error) {
            console.error(`Error updating field "${fieldName}":`, error);
          }
        });
      }

      // Save the modified PDF
      const updatedPdfBytes = await existingPdfDoc.save({
        useObjectStreams: false,
        defaultUpdateAppearances: true,
      });

      // Convert the updated PDF bytes to base64
      const updatedPdfBase64 = Buffer.from(updatedPdfBytes).toString('base64');

      // Save the updated PDF back to the same path
      await RNFetchBlob.fs.writeFile(filePath, updatedPdfBase64, 'base64');

      // Open the updated PDF with the "Open with" dialog
      await FileViewer.open(filePath);
    } catch (error) {
      console.error('Error processing the PDF:', error);
    } finally {
      setLoading(false);
    }
  };

  async function getPdfmapping_fields(
    workorderId,
    step,
    workorder_workflow_id,
    workflow_id,
  ) {
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
    const techCode = await getUserFromStorageAsync(Strings.TECH_ID);

    try {
      // Execute main database fetches in parallel
      const [
        workOrder,
        workflowSteps,
        workOrderWorkflowStep,
        workflowStepDetails,
        assignmentData,
        sponsorData,
      ] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM work_order WHERE work_order_id = ?',
              [workorderId],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step WHERE workflow_id = ?',
              [workflow_id],
              (_, results) => resolve(results.rows.raw()),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
              [workorderId, workorder_workflow_id],
              (_, results) => resolve(results.rows.raw()),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step WHERE workflow_step_id = ?',
              [step],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM assignment WHERE technician_code = ?',
              [techCode],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM sponsor WHERE sponsor_id = ?',
              [sponsor_id],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
      ]);

      // Fetch customer and contact data in parallel
      const [customerData, contactData] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM customer WHERE customer_id = ?',
              [workOrder.customer_id],
              (_, result) =>
                result.rows.length > 0
                  ? resolve(result.rows.item(0))
                  : reject('No customer found'),
              error => reject(error),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM contact WHERE contact_id = ?',
              [workOrder.contact_id],
              (_, result) =>
                result.rows.length > 0
                  ? resolve(result.rows.item(0))
                  : reject('No contact found'),
              error => reject(error),
            );
          });
        }),
      ]);

      // Fetch choices and notes data in parallel
      const [choicesRes, noteSummary] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step_choice WHERE workflow_id = ?',
              [workflow_id],
              (_, results) => {
                const rows = [];
                for (let i = 0; i < results.rows.length; i++) {
                  rows.push(results.rows.item(i));
                }
                resolve(rows);
              },
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM note WHERE work_order_id = ?',
              [workorderId],
              (_, results) => {
                const rows = [];
                for (let i = 0; i < results.rows.length; i++) {
                  rows.push(results.rows.item(i));
                }
                resolve(rows);
              },
              (_, err) => reject(err),
            );
          });
        }),
      ]);

      let stepp = workflowSteps.find(item => item.workflow_step_id === step);
      let master_form = stepp['master_form'];
      let masterformArr = JSON.parse(master_form);
      const mappingsFields = [];
      for (let master_form_id of masterformArr) {
        //   const mappings = await this.masterFormModel.findOne({
        //     where: {
        //       master_form_id: master_form_id['master_form_id'],
        //       sponsor_id: token['sponsor'],
        //     },
        //     attributes: ['pdf_mapping_fields', 'pdf'],
        //   });
        // Fetch mapping fields data
        const mappings = await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT pdf_mapping_fields, original_path_url,name FROM master_form WHERE master_form_id = ?',
              [master_form_id.master_form_id],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0));
                } else {
                  reject('No mapping found for the provided master_form_id');
                }
              },
              error => reject(error),
            );
          });
        });

        if (!mappings) {
          return {
            success: false,
            data: {},
            reason: `Mapping for sponsor ${sponsor_id} not found`,
          };
        }

        let pdfMappingFields;
        try {
          pdfMappingFields =
            typeof mappings.pdf_mapping_fields === 'string'
              ? JSON.parse(mappings.pdf_mapping_fields)
              : mappings.pdf_mapping_fields;
        } catch (error) {
          return {
            success: false,
            data: {},
            reason: 'Invalid JSON format in pdf_mapping_fields.',
          };
        }

        if (!Array.isArray(pdfMappingFields)) {
          return {
            success: false,
            data: {},
            reason: 'pdf_mapping_fields must be an array.',
          };
        }

        for (const field of pdfMappingFields) {
          let fieldValue = '';
          const fieldName = field?.name || field;

          switch (field?.table_name) {
            case 'customer':
              fieldValue = customerData?.[field.field_name] ?? null;
              break;
            case 'work_order':
              fieldValue = workOrder?.[field.field_name] ?? null;
              break;
            case 'contact':
              fieldValue = contactData?.[field.field_name] ?? null;
              break;
            case 'assignment':
              fieldValue = assignmentData?.[field.field_name] ?? null;
              break;
            case 'sponsor':
              fieldValue = sponsorData?.[field.field_name] ?? null;
              break;
            case 'workflow':
              let masterFieldName =
                field.step_type_field !== 'Input Value'
                  ? field.name.replace(/_[^_]*$/, '')
                  : field.name;

              const matchedStep = workflowSteps.find(
                step => step.master_form_field === masterFieldName,
              );
              const stepId = matchedStep ? matchedStep.workflow_step_id : null;

              const woStep = workOrderWorkflowStep.find(
                step => step.workflow_step_id === stepId,
              );
              if (
                field.step_type_field === 'Input Value' &&
                woStep?.content_note
              ) {
                fieldValue = woStep.content_note;
              } else if (field.step_type_field === 'Comment') {
                let note;
                if (woStep) {
                  note = noteSummary?.find(
                    note =>
                      String(note.reference_id) ===
                      String(woStep?.work_order_workflow_step_id),
                  );
                }
                fieldValue = note?.notes;
              } else if (
                ['Yes', 'No', 'Selections Only'].includes(field.step_type_field)
              ) {
                let choices;
                if (['Yes', 'No'].includes(field?.step_type_field)) {
                  choices = choicesRes.find(
                    choic =>
                      choic.workflow_step_id === stepId &&
                      choic.response === field?.step_type_field,
                  );
                } else {
                  const parts = field.name.split('_');
                  const optionPart = parts.pop();
                  choices = choicesRes.find(
                    choic =>
                      choic.workflow_step_id === stepId &&
                      choic.response === optionPart,
                  );
                }

                if (woStep && choices) {
                  const choiceId = Number(woStep.choice_result);
                  fieldValue =
                    choices.workflow_step_choice_id === choiceId
                      ? 'Checked'
                      : '';
                }
              }
              break;
          }

          field.value = fieldValue;
        }

        try {
          const pdfContent = mappings.original_path_url
            ? await ReadFilesFromLocalStorage(mappings.original_path_url)
            : null;

          mappingsFields.push({
            workflows: workflowStepDetails,
            name: mappings.name,
            pdf: pdfContent
              ? pdfContent.toString()
              : mappings.pdf
              ? mappings.pdf.toString()
              : null,
            field_values: pdfMappingFields,
          });
        } catch (error) {
          console.error('Error reading file from local storage:', error);
        }
      }

      return {success: true, data: mappingsFields};
    } catch (error) {
      return {success: false, data: {}, reason: error.message};
    }
  }

  // const onFormSubmit = async (stepId, woworkflowId, workFlowId) => {
  //   setLoading(true);

  //   try {
  //     // Fetch PDF mapping fields
  //     const response = await getPdfmapping_fields(
  //       sono,
  //       stepId,
  //       woworkflowId,
  //       workFlowId,
  //     );
  //     if (!response?.success || !response?.data?.length) {
  //       console.error('PDF mapping fields fetch failed or no data available.');
  //       return;
  //     }

  //     // Create a new merged PDF document
  //     const mergedPdfDoc = await PDFDocument.create();

  //     for (const item of response.data) {
  //       const pdfDoc = await PDFDocument.load(item?.pdf);
  //       const form = pdfDoc.getForm();

  //       form.getFields().forEach(field => {
  //         const fieldName = field.getName();
  //         const fieldType = field.constructor.name;

  //         try {
  //           if (fieldType === 'PDFTextField') {
  //             HandleUpdateFields(
  //               form.getTextField(fieldName),
  //               fieldName,
  //               item?.field_values,
  //             );
  //           } else if (fieldType === 'PDFCheckBox') {
  //             HandleUpdateCheckBox(
  //               form.getCheckBox(fieldName),
  //               fieldName,
  //               item?.field_values,
  //             );
  //           }
  //         } catch (error) {
  //           console.error(`Error updating field "${fieldName}":`, error);
  //         }
  //       });

  //       // Merge the updated PDF into the final document
  //       const updatedPdfBytes = await pdfDoc.save();
  //       const updatedPdfDoc = await PDFDocument.load(updatedPdfBytes);

  //       const copiedPages = await mergedPdfDoc.copyPages(
  //         updatedPdfDoc,
  //         updatedPdfDoc.getPageIndices(),
  //       );
  //       copiedPages.forEach(page => mergedPdfDoc.addPage(page));
  //     }

  //     // Define the generated PDF file path
  //     const generatedPdfPath = `${RNFS.DocumentDirectoryPath}/${sono}_${stepId}_pdfFile.pdf`;

  //     // Delete existing file if it exists
  //     if (await RNFS.exists(generatedPdfPath)) {
  //       await RNFS.unlink(generatedPdfPath);
  //     }

  //     // Save the merged PDF document
  //     const mergedPdfBytes = await mergedPdfDoc.save();
  //     const pdfBytesBase64 = Buffer.from(mergedPdfBytes).toString('base64');
  //     await RNFS.writeFile(generatedPdfPath, pdfBytesBase64, 'base64');

  //     // Open the saved PDF file and set the PDF path
  //     await FileViewer.open(generatedPdfPath);
  //     // setPdfPath(generatedPdfPath);
  //   } catch (error) {
  //     console.error('Error processing the PDF:', error);
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  // async function getPdfmapping_fields(
  //   workorderId,
  //   step,
  //   workorder_workflow_id,
  //   workflow_id,
  // ) {
  //   const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
  //   const techCode = await getUserFromStorageAsync(Strings.TECH_ID);

  //   try {
  //     // Execute main database fetches in parallel
  //     const [
  //       workOrder,
  //       workflowSteps,
  //       workOrderWorkflowStep,
  //       workflowStepDetails,
  //       assignmentData,
  //       sponsorData,
  //     ] = await Promise.all([
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM work_order WHERE work_order_id = ?',
  //             [workorderId],
  //             (_, results) => resolve(results.rows.item(0)),
  //             (_, err) => reject(err),
  //           );
  //         });
  //       }),
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM workflow_step WHERE workflow_id = ?',
  //             [workflow_id],
  //             (_, results) => resolve(results.rows.raw()),
  //             (_, err) => reject(err),
  //           );
  //         });
  //       }),
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
  //             [workorderId, workorder_workflow_id],
  //             (_, results) => resolve(results.rows.raw()),
  //             (_, err) => reject(err),
  //           );
  //         });
  //       }),
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM workflow_step WHERE workflow_step_id = ?',
  //             [step],
  //             (_, results) => resolve(results.rows.item(0)),
  //             (_, err) => reject(err),
  //           );
  //         });
  //       }),
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM assignment WHERE technician_code = ?',
  //             [techCode],
  //             (_, results) => resolve(results.rows.item(0)),
  //             (_, err) => reject(err),
  //           );
  //         });
  //       }),
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM sponsor WHERE sponsor_id = ?',
  //             [sponsor_id],
  //             (_, results) => resolve(results.rows.item(0)),
  //             (_, err) => reject(err),
  //           );
  //         });
  //       }),
  //     ]);

  //     // Fetch customer and contact data in parallel
  //     const [customerData, contactData] = await Promise.all([
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM customer WHERE customer_id = ?',
  //             [workOrder.customer_id],
  //             (_, result) =>
  //               result.rows.length > 0
  //                 ? resolve(result.rows.item(0))
  //                 : reject('No customer found'),
  //             error => reject(error),
  //           );
  //         });
  //       }),
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM contact WHERE contact_id = ?',
  //             [workOrder.contact_id],
  //             (_, result) =>
  //               result.rows.length > 0
  //                 ? resolve(result.rows.item(0))
  //                 : reject('No contact found'),
  //             error => reject(error),
  //           );
  //         });
  //       }),
  //     ]);

  //     // Fetch choices and notes data in parallel
  //     const [choicesRes, noteSummary] = await Promise.all([
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM workflow_step_choice WHERE workflow_id = ?',
  //             [workflow_id],
  //             (_, results) => {
  //               const rows = [];
  //               for (let i = 0; i < results.rows.length; i++) {
  //                 rows.push(results.rows.item(i));
  //               }
  //               resolve(rows);
  //             },
  //             (_, err) => reject(err),
  //           );
  //         });
  //       }),
  //       new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT * FROM note WHERE work_order_id = ?',
  //             [workorderId],
  //             (_, results) => {
  //               const rows = [];
  //               for (let i = 0; i < results.rows.length; i++) {
  //                 rows.push(results.rows.item(i));
  //               }
  //               resolve(rows);
  //             },
  //             (_, err) => reject(err),
  //           );
  //         });
  //       }),
  //     ]);

  //     let stepp = workflowSteps.find(item => item.workflow_step_id === step);
  //     let master_form = stepp['master_form'];
  //     let masterformArr = JSON.parse(master_form);
  //     const mappingsFields = [];
  //     for (let master_form_id of masterformArr) {
  //       //   const mappings = await this.masterFormModel.findOne({
  //       //     where: {
  //       //       master_form_id: master_form_id['master_form_id'],
  //       //       sponsor_id: token['sponsor'],
  //       //     },
  //       //     attributes: ['pdf_mapping_fields', 'pdf'],
  //       //   });
  //       // Fetch mapping fields data
  //       const mappings = await new Promise((resolve, reject) => {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'SELECT pdf_mapping_fields, original_path_url FROM master_form WHERE master_form_id = ?',
  //             [master_form_id.master_form_id],
  //             (_, result) => {
  //               if (result.rows.length > 0) {
  //                 resolve(result.rows.item(0));
  //               } else {
  //                 reject('No mapping found for the provided master_form_id');
  //               }
  //             },
  //             error => reject(error),
  //           );
  //         });
  //       });

  //       if (!mappings) {
  //         return {
  //           success: false,
  //           data: {},
  //           reason: `Mapping for sponsor ${sponsor_id} not found`,
  //         };
  //       }

  //       let pdfMappingFields;
  //       try {
  //         pdfMappingFields =
  //           typeof mappings.pdf_mapping_fields === 'string'
  //             ? JSON.parse(mappings.pdf_mapping_fields)
  //             : mappings.pdf_mapping_fields;
  //       } catch (error) {
  //         return {
  //           success: false,
  //           data: {},
  //           reason: 'Invalid JSON format in pdf_mapping_fields.',
  //         };
  //       }

  //       if (!Array.isArray(pdfMappingFields)) {
  //         return {
  //           success: false,
  //           data: {},
  //           reason: 'pdf_mapping_fields must be an array.',
  //         };
  //       }

  //       for (const field of pdfMappingFields) {
  //         let fieldValue = '';
  //         const fieldName = field?.name || field;

  //         switch (field?.table_name) {
  //           case 'customer':
  //             fieldValue = customerData?.[field.field_name] ?? null;
  //             break;
  //           case 'work_order':
  //             fieldValue = workOrder?.[field.field_name] ?? null;
  //             break;
  //           case 'contact':
  //             fieldValue = contactData?.[field.field_name] ?? null;
  //             break;
  //           case 'assignment':
  //             fieldValue = assignmentData?.[field.field_name] ?? null;
  //             break;
  //           case 'sponsor':
  //             fieldValue = sponsorData?.[field.field_name] ?? null;
  //             break;
  //           case 'workflow':
  //             let masterFieldName =
  //               field.step_type_field !== 'Input Value'
  //                 ? field.name.replace(/_[^_]*$/, '')
  //                 : field.name;

  //             const matchedStep = workflowSteps.find(
  //               step => step.master_form_field === masterFieldName,
  //             );
  //             const stepId = matchedStep ? matchedStep.workflow_step_id : null;

  //             const woStep = workOrderWorkflowStep.find(
  //               step => step.workflow_step_id === stepId,
  //             );
  //             if (
  //               field.step_type_field === 'Input Value' &&
  //               woStep?.content_note
  //             ) {
  //               fieldValue = woStep.content_note;
  //             } else if (field.step_type_field === 'Comment') {
  //               let note;
  //               if (woStep) {
  //                 note = noteSummary?.find(
  //                   note =>
  //                     String(note.reference_id) ===
  //                     String(woStep?.work_order_workflow_step_id),
  //                 );
  //               }
  //               fieldValue = note?.notes;
  //             } else if (
  //               ['Yes', 'No', 'Selections Only'].includes(field.step_type_field)
  //             ) {
  //               let choices;
  //               if (['Yes', 'No'].includes(field?.step_type_field)) {
  //                 choices = choicesRes.find(
  //                   choic =>
  //                     choic.workflow_step_id === stepId &&
  //                     choic.response === field?.step_type_field,
  //                 );
  //               } else {
  //                 const parts = field.name.split('_');
  //                 const optionPart = parts.pop();
  //                 choices = choicesRes.find(
  //                   choic =>
  //                     choic.workflow_step_id === stepId &&
  //                     choic.response === optionPart,
  //                 );
  //               }

  //               if (woStep && choices) {
  //                 const choiceId = Number(woStep.choice_result);
  //                 fieldValue =
  //                   choices.workflow_step_choice_id === choiceId
  //                     ? 'Checked'
  //                     : '';
  //               }
  //             }
  //             break;
  //         }

  //         field.value = fieldValue;
  //       }

  //       try {
  //         const pdfContent = mappings.original_path_url
  //           ? await ReadFilesFromLocalStorage(mappings.original_path_url)
  //           : null;

  //         mappingsFields.push({
  //           workflows: workflowStepDetails,
  //           name: 'ranson',
  //           pdf: pdfContent
  //             ? pdfContent.toString()
  //             : mappings.pdf
  //             ? mappings.pdf.toString()
  //             : null,
  //           field_values: pdfMappingFields,
  //         });
  //       } catch (error) {
  //         console.error('Error reading file from local storage:', error);
  //       }
  //     }
  //     return {success: true, data: mappingsFields};
  //   } catch (error) {
  //     return {success: false, data: {}, reason: error.message};
  //   }
  // }

  return (
    <View
      key={item.name}
      pointerEvents={jobStatus === 'Completed' ? 'none' : 'auto'}
      style={{
        width: '100%',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
      }}>
      <View
        key={item.name}
        style={{
          // flex: 1,
          width: '95%',
          // alignSelf: 'flex-end',
          // backgroundColor: 'red',
          // justifyContent: 'flex-end',
          // alignItems: 'center',
        }}>
        {ContentTypes.CONTENT_TYPE === item.type ||
        ContentTypes.CREATESERIES === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/AttachImg.png')}
                    style={ChildrenworkflowStyles.titleAttachImgView(iconSize)}
                  />
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: FlexProps.DIRECTIONROW,
                          width: (WINDOWWIDTH * 50) / 100,
                        }}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.children?.length > 0 &&
                            `(${item.children.length})`}
                        </Text>
                        {item?.step_required && (
                          <Text
                            style={ChildrenworkflowStyles.required(fontSize)}>
                            *
                          </Text>
                        )}
                      </View>
                      <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={ChildrenworkflowStyles.nameStyle}>
                  {item?.image_required ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMG}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMAGE}
                            style={
                              item.attachment_list.length > 0
                                ? ChildrenworkflowStyles.usericonadd(iconSize)
                                : ChildrenworkflowStyles.usericon(iconSize)
                            }
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={USER_ICON}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <View style={ChildrenworkflowStyles.userIconView}>
                            <Image
                              source={GALLERY}
                              style={ChildrenworkflowStyles.usericonadd(
                                iconSize,
                              )}
                            />
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}

                  <View>
                    {localdbnotes?.length === 0 ? (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: localdbnotes,
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              isWorkflowsAdd: true,
                              sono: sono,
                              i: item,
                              customerName: 'WorkflowStep',
                              addNoteForStepSoftReload:
                                addNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(false);
                        }}>
                        <View style={ChildrenworkflowStyles.pencilView}>
                          <Image
                            source={item?.note_required ? REDADDPENCIL : PENCIL}
                            style={ChildrenworkflowStyles.pencilImgstyle(
                              iconSize,
                            )}
                          />
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              sono: item?.notes
                                ?.workorder_workflow_step_notes[0]?.wrk_ord_nbr,
                              customerName: 'WorkflowStep',
                              editNoteForStepSoftReload:
                                editNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(true);
                        }}>
                        <View style={ChildrenworkflowStyles.editIconView2}>
                          <Image
                            source={
                              item?.note_required ? REDEDITPENCIL : EDIT_ICON
                            }
                            style={ChildrenworkflowStyles.editimgstyle(
                              iconSize,
                            )}
                          />
                        </View>
                      </TouchableOpacity>
                    )}
                  </View>

                  <TouchableOpacity
                    onPress={() => handleCheckbox(item)}
                    disabled={checkStepRules(item) === true ? true : false}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {checkStepRules(
                        item,
                        true,
                        replaceWorkflowStep,
                        it,
                        forciblyCompletesFalse,
                        wWfId,
                        softRelaodCheck,
                      ) ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          color={Colors.white}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {item?.step_instructions && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Instructions:
                </Text>
                <Text style={ChildSerisStepsStyles.descTxt(fontSize)}>
                  {item.step_instructions}
                </Text>
              </View>
            )}

            <View>
              <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                Content :
              </Text>
            </View>
            <TouchableOpacity onPress={handleAttachModal}>
              <View style={styles.attachContentMain}>
                <View style={styles.attachContentSub}>
                  <View style={styles.attachContentFlex}>
                    <Text
                      style={{
                        fontFamily: FontsFamily.ROBOTO,
                        fontWeight: FontWeight.WEIGHT_300,
                      }}>
                      Attach Content
                    </Text>

                    <Image
                      source={require('../../assets/Images/new-plus.png')}
                      style={styles.newplusImg(iconSize)}
                    />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
            {localdbnotes?.length > 0 && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Notes :
                </Text>
              </View>
            )}
            {localdbnotes?.length > 0 ? (
              <View>
                <View>
                  <FlatList
                    data={localdbnotes}
                    extraData={localdbnotes}
                    keyExtractor={localdbnotes.id}
                    initialNumToRender={localdbnotes?.notes?.length}
                    // eslint-disable-next-line no-shadow
                    renderItem={({item}) => (
                      // <StepNotes
                      //   item={item}
                      //   params={route.params}
                      //   action={false}
                      // />
                      <WorkflowNoteItem
                        item={item}
                        // params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={del => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        numberOfLinesTwo={true}
                        removeNoteForStep={removeNoteForStep}
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                      />
                    )}
                  />
                </View>
              </View>
            ) : (
              ''
            )}

            <ScrollView>
              <View style={ChildrenworkflowStyles.attachmentView}>
                <View key={workOrderAttachments}>
                  <WorkFlowAttachments
                    key={workOrderAttachments}
                    media={workOrderAttachments}
                    route={route}
                    // data={imageget}
                    showPdfFun={showPdfFun}
                  />
                </View>
              </View>
              {/* <TouchableOpacity onPress={() => NavigateToImage(it)}>
                <Image
                  source={{
                    uri: `file:///storage/emulated/0/Android/data/com.vtmapp/files/ninepack/12790_kasjhdaksj.PNG}`,
                  }}
                  style={Workorderstyles.imageStyle(iconSize)}
                />
              </TouchableOpacity> */}

              {imageViewExpanded && workOrderAttachments.length > 1 && (
                <View style={Workorderstyles.mainexpandimagetagView}>
                  {chunkArray(workOrderAttachments.slice(5), 5).map(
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
                                style={Workorderstyles.imageStyle(iconSize)}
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
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>
          </View>
        ) : ContentTypes.NUMERIC === item.type ||
          ContentTypes.CREATESERIES === item.type ? (
          <View style={ChildrenworkflowStyles.addInpt}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Chield_alt_fill_Step.png')}
                    style={ChildrenworkflowStyles.titleAttachImgView(iconSize)}
                  />
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: FlexProps.DIRECTIONROW,

                          width: (WINDOWWIDTH * 50) / 100,
                        }}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.children?.length > 0 &&
                            `(${item.children.length})`}
                        </Text>

                        {item?.step_required && (
                          <Text
                            style={ChildrenworkflowStyles.required(fontSize)}>
                            *
                          </Text>
                        )}
                      </View>
                      <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={ChildrenworkflowStyles.nameStyle}>
                  {item?.image_required ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMG}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMAGE}
                            style={
                              item.attachment_list.length > 0
                                ? ChildrenworkflowStyles.usericonadd(iconSize)
                                : ChildrenworkflowStyles.usericon(iconSize)
                            }
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {(item.attachment_list.length, '')}
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={USER_ICON}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <View style={ChildrenworkflowStyles.userIconView}>
                            <Image
                              source={GALLERY}
                              style={ChildrenworkflowStyles.usericonadd(
                                iconSize,
                              )}
                            />
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}

                  {/* {item.note_required === true ? ( */}
                  <View>
                    {localdbnotes?.length === 0 ? (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              isWorkflowsAdd: true,
                              sono: sono,
                              i: item,
                              customerName: 'WorkflowStep',
                              addNoteForStepSoftReload:
                                addNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(false);
                        }}>
                        <View style={ChildrenworkflowStyles.pencilView}>
                          <Image
                            source={item?.note_required ? REDADDPENCIL : PENCIL}
                            style={ChildrenworkflowStyles.pencilImgstyle(
                              iconSize,
                            )}
                          />
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              sono: item?.notes
                                ?.workorder_workflow_step_notes[0]?.wrk_ord_nbr,
                              customerName: 'WorkflowStep',
                              editNoteForStepSoftReload:
                                editNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(true);
                        }}>
                        <View style={ChildrenworkflowStyles.editIconView2}>
                          <Image
                            source={
                              item?.note_required ? REDEDITPENCIL : EDIT_ICON
                            }
                            style={ChildrenworkflowStyles.editimgstyle(
                              iconSize,
                            )}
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
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {checkStepRules(
                        item,
                        true,
                        replaceWorkflowStep,
                        it,
                        forciblyCompletesFalse,
                        wWfId,
                        softRelaodCheck,
                      ) ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          color={Colors.white}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {item?.step_instructions && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Instructions:
                </Text>
                <Text style={ChildSerisStepsStyles.descTxt(fontSize)}>
                  {item.step_instructions}
                </Text>
              </View>
            )}

            <View>
              <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                Content :
              </Text>
              {(item?.numeric_type === 'Date/Time' ||
                item?.numeric_type === 'Date') &&
                (item?.numeric_unit === 'Month/Day/Year' ||
                  item?.numeric_unit === 'Day/Month/Year') && (
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: 'row',

                          // justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 3,
                        }}>
                        <TouchableOpacity
                          onPress={() => setStartDateModalIsVisible(true)}>
                          <View
                            style={{
                              height: 37,
                              width: (WINDOWWIDTH * 90) / 100,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              borderColor: Colors.bgColor,

                              // alignItems: 'center',

                              borderRadius: 8,
                            }}>
                            {localDateAndTime?.selectedStartDate ? (
                              <Text
                                style={{
                                  marginHorizontal: 10,
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                {moment(
                                  localDateAndTime?.selectedStartDate,
                                  'M/D/Y',
                                ).format(formatDateUnit(item?.numeric_unit))}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  marginHorizontal: 10,
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                Input Date ({item?.numeric_unit})
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      </View>
                      {/* Second Line */}

                      {/* Third Line */}
                    </View>
                  </View>
                )}

              {(item?.numeric_type === 'Date/Time' ||
                item?.numeric_type === 'Date') &&
                item?.numeric_unit === 'Day of the week selection' && (
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          // marginTop: 3,
                        }}></View>

                      <Dropdown
                        data={days}
                        labelField="label"
                        valueField="value"
                        placeholder="Input Date (Weekday)"
                        value={selectedDay}
                        onChange={i => {
                          setSelectedDay(i.value);
                          addinputFunction(item, i.value, '');
                        }}
                        style={{
                          width: (WINDOWWIDTH * 90) / 100,
                          borderWidth: 1,
                          borderColor: Colors.bgColor,
                          borderRadius: 8,
                          // backgroundColor: 'red',
                          // marginTop: 5,
                        }}
                        placeholderStyle={{
                          marginHorizontal: 10,
                          fontSize: 15,
                          letterSpacing: 0.5,
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        }}
                        selectedTextStyle={{
                          marginHorizontal: 10,
                          fontSize: 15,
                          letterSpacing: 0.5,
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        }}
                        renderItem={renderDay}
                      />
                    </View>
                  </View>
                )}

              {(item?.numeric_type === 'Date/Time' ||
                item?.numeric_type === 'Date') &&
                item?.numeric_unit === 'Month' && (
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          // marginTop: 3,
                        }}></View>

                      <Dropdown
                        data={months}
                        labelField="label"
                        valueField="value"
                        placeholder="Select month"
                        value={selectedMonth}
                        onChange={i => {
                          setSelectedMonth(i.value);
                          addinputFunction(item, i.value, '');
                        }}
                        style={{
                          width: (WINDOWWIDTH * 90) / 100,
                          borderWidth: 1,
                          borderColor: Colors.bgColor,
                          borderRadius: 8,
                          // backgroundColor: 'red',
                          // marginTop: 5,
                        }}
                        placeholderStyle={{
                          marginHorizontal: 10,
                          fontSize: 15,
                          letterSpacing: 0.5,
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        }}
                        selectedTextStyle={{
                          marginHorizontal: 10,
                          fontSize: 15,
                          letterSpacing: 0.5,
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        }}
                        renderItem={renderMonth}
                      />
                    </View>
                  </View>
                )}
              {(item?.numeric_type === 'Date/Time' ||
                item?.numeric_type === 'Date') &&
                (item?.numeric_unit === 'Year' ||
                  item?.numeric_unit === 'Month/Year') && (
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: 'row',

                          // justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 3,
                        }}>
                        <TouchableOpacity
                          onPress={() => setStartDateModalIsVisible(true)}>
                          <View
                            style={{
                              height: 37,
                              width: (WINDOWWIDTH * 90) / 100,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              borderColor: Colors.bgColor,
                              // alignItems: 'center',

                              borderRadius: 8,
                            }}>
                            {localDateAndTime?.selectedStartDate ? (
                              <Text
                                style={{
                                  marginHorizontal: 10,
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                {moment(
                                  localDateAndTime?.selectedStartDate,
                                  'M/D/Y',
                                ).format(formatDateUnit2(item?.numeric_unit))}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  marginHorizontal: 10,
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                Input Date ({item?.numeric_unit})
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      </View>
                      {/* Second Line */}

                      {/* Third Line */}
                    </View>
                  </View>
                )}

              {(item?.numeric_type === 'Date/Time' ||
                item?.numeric_type === 'Date') &&
                item?.numeric_unit === 'Day' && (
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          // marginTop: 3,
                        }}></View>

                      <Dropdown
                        data={daysOfMonth}
                        labelField="label"
                        valueField="value"
                        placeholder="Select day"
                        value={selectedDaysOfMonth}
                        onChange={i => {
                          setSelectedDaysOfMonth(i.value);
                          addinputFunction(item, i.value, '');
                        }}
                        style={{
                          width: (WINDOWWIDTH * 90) / 100,
                          borderWidth: 1,
                          borderColor: Colors.bgColor,
                          borderRadius: 8,
                          // backgroundColor: 'red',
                          // marginTop: 5,
                        }}
                        placeholderStyle={{
                          marginHorizontal: 10,
                          fontSize: 15,
                          letterSpacing: 0.5,
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        }}
                        selectedTextStyle={{
                          marginHorizontal: 10,
                          fontSize: 15,
                          letterSpacing: 0.5,
                          fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        }}
                        renderItem={renderDaysOfMonth}
                      />
                    </View>
                  </View>
                )}
              {item?.numeric_type === 'Date/Time' &&
                item?.numeric_unit === 'Long/Short' && (
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: 'row',
                          // paddingHorizontal: 10,
                          // justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 3,
                        }}>
                        <TouchableOpacity
                          onPress={() => setStartTimeModalIsVisible(true)}>
                          <View
                            style={{
                              height: 40,
                              width: 90,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 8,
                              borderColor: Colors.bgColor,
                            }}>
                            {localDateAndTime?.selectedStartTime &&
                            localDateAndTime?.selectedStartTime.length === 2 ? (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                {localDateAndTime?.selectedStartTime[0]}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                Input Time
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                        <View
                          style={{
                            marginLeft: 10,
                            height: 40,
                            width: 80,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
                          }}>
                          {localDateAndTime?.selectedStartTime &&
                          localDateAndTime?.selectedStartTime.length === 2 ? (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              {localDateAndTime?.selectedStartTime[1]}
                            </Text>
                          ) : (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              AM/PM
                            </Text>
                          )}
                        </View>
                        <View
                          style={{
                            marginLeft: 8,
                            // height: 36,
                            // width: 80,
                            // borderWidth: 1,
                            // backgroundColor: 'red',
                            justifyContent: 'center',
                            alignItems: 'center',
                            // borderRadius: 8,
                          }}>
                          <Text
                            style={{
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            On
                          </Text>
                        </View>

                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'center',
                            alignItems: 'center',
                            marginLeft: 8,
                          }}>
                          <TouchableOpacity
                            onPress={() => setStartDateModalIsVisible(true)}>
                            <View
                              style={{
                                height: 40,
                                width: 148,
                                borderWidth: 1,
                                backgroundColor: 'white',
                                justifyContent: 'center',
                                alignItems: 'center',
                                borderRadius: 10,
                                borderColor: Colors.bgColor,
                              }}>
                              {localDateAndTime?.selectedStartDate ? (
                                <Text
                                  style={{
                                    fontSize: 15,
                                    letterSpacing: 0.5,
                                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                  }}>
                                  {localDateAndTime?.selectedStartDate}
                                </Text>
                              ) : (
                                <Text
                                  style={{
                                    fontSize: 15,
                                    letterSpacing: 0.5,
                                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                  }}>
                                  Input Date (M/D/Y)
                                </Text>
                              )}
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                      {/* Second Line */}

                      {/* Third Line */}
                    </View>
                  </View>
                )}
              {item?.numeric_type === 'Date/Time' &&
                item?.numeric_unit === 'Select multiple Dates' && (
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: 'row',
                          paddingHorizontal: 10,
                          // justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 3,
                        }}>
                        <TouchableOpacity
                          onPress={() => setStartTimeModalIsVisible(true)}>
                          <View
                            style={{
                              height: 45,
                              width: 90,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 8,
                            }}>
                            {localDateAndTime?.selectedStartTime &&
                            localDateAndTime?.selectedStartTime.length === 2 ? (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                {localDateAndTime?.selectedStartTime[0]}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                Input Time
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                        <View
                          style={{
                            marginLeft: 10,
                            height: 45,
                            width: 90,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
                          }}>
                          {localDateAndTime?.selectedStartTime &&
                          localDateAndTime?.selectedStartTime.length === 2 ? (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              {localDateAndTime?.selectedStartTime[1]}
                            </Text>
                          ) : (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              AM/PM
                            </Text>
                          )}
                        </View>
                        <View
                          style={{
                            marginLeft: 10,
                            // height: 36,
                            // width: 80,
                            // borderWidth: 1,
                            // backgroundColor: 'red',
                            justifyContent: 'center',
                            alignItems: 'center',
                            // borderRadius: 8,
                          }}>
                          <Text
                            style={{
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            Between
                          </Text>
                        </View>
                      </View>
                      {/* Second Line */}
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginTop: 8,
                        }}>
                        <TouchableOpacity
                          onPress={() => setStartDateModalIsVisible(true)}>
                          <View
                            style={{
                              height: 45,
                              width: 155,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 10,
                              borderColor: Colors.bgColor,
                            }}>
                            {localDateAndTime?.selectedStartDate ? (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                {localDateAndTime?.selectedStartDate}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                Input Date (M/D/Y)
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                        <View
                          style={{
                            marginLeft: 10,
                            // height: 36,
                            // width: 80,
                            // borderWidth: 1,
                            // backgroundColor: 'red',
                            justifyContent: 'center',
                            alignItems: 'center',
                            // borderRadius: 8,
                          }}>
                          <Text
                            style={{
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            And
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => setEndDateModalIsVisible(true)}>
                          <View
                            style={{
                              marginLeft: 10,
                              height: 45,
                              width: 155,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 10,
                              borderColor: Colors.bgColor,
                            }}>
                            {localDateAndTime?.selectedEndDate ? (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                {localDateAndTime?.selectedEndDate}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                }}>
                                Input Date (M/D/Y)
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      </View>
                      {/* Third Line */}
                    </View>
                  </View>
                )}
              {item?.numeric_type === 'Date/Time' &&
                item?.numeric_unit === 'Date Range' && (
                  <View>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginTop: 3,
                      }}>
                      <TouchableOpacity
                        onPress={() => setStartTimeModalIsVisible(true)}>
                        <View
                          style={{
                            height: 45,
                            width: 90,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 8,
                          }}>
                          {localDateAndTime?.selectedStartTime &&
                          localDateAndTime?.selectedStartTime.length === 2 ? (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              {localDateAndTime?.selectedStartTime[0]}
                            </Text>
                          ) : (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              Input Time
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                      <View
                        style={{
                          marginLeft: 10,
                          height: 45,
                          width: 90,
                          borderWidth: 1,
                          backgroundColor: 'white',
                          justifyContent: 'center',
                          alignItems: 'center',
                          borderRadius: 10,
                        }}>
                        {localDateAndTime?.selectedStartTime &&
                        localDateAndTime?.selectedStartTime.length === 2 ? (
                          <Text
                            style={{
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            {localDateAndTime?.selectedStartTime[1]}
                          </Text>
                        ) : (
                          <Text
                            style={{
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            AM/PM
                          </Text>
                        )}
                      </View>
                      <View
                        style={{
                          marginLeft: 10,
                          // height: 36,
                          // width: 80,
                          // borderWidth: 1,
                          // backgroundColor: 'red',
                          justifyContent: 'center',
                          alignItems: 'center',
                          // borderRadius: 8,
                        }}>
                        <Text
                          style={{
                            fontSize: 15,
                            letterSpacing: 0.5,
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                          }}>
                          Between
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => setEndTimeModalIsVisible(true)}>
                        <View
                          style={{
                            marginLeft: 10,
                            height: 45,
                            width: 90,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
                          }}>
                          {localDateAndTime?.selectedEndTime &&
                          localDateAndTime?.selectedEndTime.length === 2 ? (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              {localDateAndTime?.selectedEndTime[0]}
                            </Text>
                          ) : (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              Input Time
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    </View>
                    {/* Second Line */}
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginTop: 8,
                      }}>
                      <View
                        style={{
                          marginLeft: 10,
                          height: 45,
                          width: 90,
                          borderWidth: 1,
                          backgroundColor: 'white',
                          justifyContent: 'center',
                          alignItems: 'center',
                          borderRadius: 10,
                        }}>
                        {localDateAndTime?.selectedEndTime &&
                        localDateAndTime?.selectedEndTime.length === 2 ? (
                          <Text
                            style={{
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            {localDateAndTime?.selectedEndTime[1]}
                          </Text>
                        ) : (
                          <Text
                            style={{
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            AM/PM
                          </Text>
                        )}
                      </View>

                      <View
                        style={{
                          marginLeft: 10,
                          // height: 36,
                          // width: 80,
                          // borderWidth: 1,
                          // backgroundColor: 'red',
                          justifyContent: 'center',
                          alignItems: 'center',
                          // borderRadius: 8,
                        }}>
                        <Text
                          style={{
                            fontSize: 15,
                            letterSpacing: 0.5,
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                          }}>
                          On
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => setStartDateModalIsVisible(true)}>
                        <View
                          style={{
                            marginLeft: 10,
                            height: 45,
                            width: 155,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
                            // borderColor: Colors.bgColor,
                          }}>
                          {localDateAndTime?.selectedStartDate ? (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              {localDateAndTime?.selectedStartDate}
                            </Text>
                          ) : (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              Input Date (M/D/Y)
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                      <View
                        style={{
                          marginLeft: 10,
                          // height: 36,
                          // width: 80,
                          // borderWidth: 1,
                          // backgroundColor: 'red',
                          justifyContent: 'center',
                          alignItems: 'center',
                          // borderRadius: 8,
                        }}>
                        <Text
                          style={{
                            fontSize: 15,
                            letterSpacing: 0.5,
                            fontFamily: FontsFamily.SOFIAPROMEDIUM,
                          }}>
                          And
                        </Text>
                      </View>
                    </View>
                    {/* Third Line */}

                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginTop: 8,
                      }}>
                      <TouchableOpacity
                        onPress={() => setEndDateModalIsVisible(true)}>
                        <View
                          style={{
                            marginLeft: 10,
                            height: 45,
                            width: 155,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
                            // borderColor: Colors.bgColor,
                          }}>
                          {localDateAndTime?.selectedEndDate ? (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              {localDateAndTime?.selectedEndDate}
                            </Text>
                          ) : (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              Input Date (M/D/Y)
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
            </View>

            {error ? <Text style={{color: 'red'}}>{error}</Text> : null}

            {(item?.numeric_type !== 'Date' ||
              item?.numeric_type !== 'Date/Time') && (
              <View
                style={[
                  ChildrenworkflowStyles.textInptStyle,
                  {
                    display:
                      item?.numeric_type === 'Date' ||
                      item?.numeric_type === 'Date/Time'
                        ? 'none'
                        : 'flex',
                  },
                ]}>
                <View style={ChildrenworkflowStyles.searchandtextView}>
                  <View>
                    <TextInput
                      style={ChildrenworkflowStyles.txtInptStyle3(
                        item?.numeric_type === 'Text Field',
                      )}
                      editable={true}
                      onChangeText={Inpttext =>
                        handleTextChange(
                          Inpttext,
                          item,
                          getShorterForm(
                            item?.numeric_type,
                            item?.numeric_unit,
                          ),
                        )
                      }
                      value={item.content_note}
                      onBlur={() => addinputFunction(item, text, '')}
                      placeholder="Enter value"
                      placeholderTextColor="#CCCCCC"
                    />
                  </View>
                  {/* <View style={ChildrenworkflowStyles.customtxtinptView}> */}
                  {(item?.numeric_type === 'Area' ||
                    item?.numeric_type === 'Volume') && (
                    <TouchableOpacity>
                      <View style={ChildrenworkflowStyles.customTextInput}>
                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SEMISMALL,
                              fontSize,
                            ),
                            textAlign: 'center',
                          }}>
                          {item?.numeric_type}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}

                  {(item?.numeric_type === 'Area' ||
                    item?.numeric_type === 'Volume') && (
                    <View style={{marginLeft: 4}}>
                      <Text
                        style={ChildrenworkflowStyles.customTextPer(fontSize)}>
                        Per
                      </Text>
                    </View>
                  )}

                  <View style={ChildrenworkflowStyles.customtxtinptView}>
                    <TouchableOpacity
                      style={{
                        marginLeft: item?.numeric_type === 'Text Field' ? 5 : 0,
                      }}>
                      {item?.numeric_type === 'Area' ||
                      item?.numeric_type === 'Volume' ? (
                        <View
                          style={{
                            height: 30,
                            // width: (WINDOWWIDTH * 27) / 100,
                            width: 'auto',
                            paddingHorizontal: 8,
                            // padding: 8,
                            borderWidth: 1,
                            borderColor: Colors.bgColor,
                            borderRadius: 8,
                            // marginLeft: 1,
                            justifyContent: JustifyContentProps.CONTENTCENTER,
                          }}>
                          <Text
                            style={{
                              textAlign: 'center',
                              fontSize: increaseFontSize(
                                FontsValues.SEMISMALL,
                                fontSize,
                              ),
                            }}>
                            {item.numeric_unit}
                          </Text>
                        </View>
                      ) : (
                        <View
                          style={
                            ChildrenworkflowStyles.customTextInputsecsound
                          }>
                          <Text
                            style={{
                              textAlign: 'center',
                              letterSpacing: 0.5,
                              fontSize: increaseFontSize(
                                FontsValues.SEMISMALL,
                                fontSize,
                              ),
                            }}>
                            {item.numeric_unit}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {localdbnotes?.length > 0 && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Notes :
                </Text>
              </View>
            )}
            {localdbnotes?.length > 0 && (
              <View>
                <View>
                  <FlatList
                    data={localdbnotes}
                    extraData={localdbnotes}
                    keyExtractor={localdbnotes.id}
                    initialNumToRender={localdbnotes.noteslength}
                    // eslint-disable-next-line no-shadow
                    renderItem={({item}) => (
                      // <StepNotes
                      //   item={item}
                      //   params={route.params}
                      //   action={false}
                      //   // selectedNoteId={selectedNoteId2}
                      // />
                      <WorkflowNoteItem
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                        item={item}
                        // params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={() => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        numberOfLinesTwo={true}
                        removeNoteForStep={removeNoteForStep}
                      />
                    )}
                  />
                </View>
              </View>
            )}

            <View>
              <ScrollView>
                <View style={ChildrenworkflowStyles.attachmentView}>
                  <View key={workOrderAttachments}>
                    <WorkFlowAttachments
                      key={workOrderAttachments}
                      media={workOrderAttachments}
                      route={route}
                      // data={imageget}
                      showPdfFun={showPdfFun}
                      navigation={navigation}
                    />
                  </View>
                </View>
                {imageViewExpanded && workOrderAttachments.length > 1 && (
                  <View style={Workorderstyles.mainexpandimagetagView}>
                    {chunkArray(workOrderAttachments.slice(5), 5).map(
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
                                  style={Workorderstyles.imageStyle(iconSize)}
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
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        ) : ContentTypes.COMPLETEFORM === item.type ||
          ContentTypes.CREATESERIES === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <TouchableOpacity>
                    <Image
                      source={require('../../assets/Images/FormMaster.png')}
                      style={ChildrenworkflowStyles.titleAttachImgView(
                        iconSize,
                      )}
                    />
                  </TouchableOpacity>
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: FlexProps.DIRECTIONROW,
                          width: (WINDOWWIDTH * 58) / 100,
                        }}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.children?.length > 0 &&
                            `(${item.children.length})`}
                        </Text>

                        {item?.step_required && (
                          <Text
                            style={ChildrenworkflowStyles.required(fontSize)}>
                            *
                          </Text>
                        )}

                        <TouchableOpacity>
                          <Image
                            source={require('../../assets/Images/eye_main.png')}
                            style={ChildrenworkflowStyles.eyeImg(iconSize)}
                          />
                        </TouchableOpacity>
                      </View>
                      <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={ChildrenworkflowStyles.nameStyle}>
                  {item?.image_required ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMG}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMAGE}
                            style={
                              item.attachment_list.length > 0
                                ? ChildrenworkflowStyles.usericonadd(iconSize)
                                : ChildrenworkflowStyles.usericon(iconSize)
                            }
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={USER_ICON}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <View style={ChildrenworkflowStyles.userIconView}>
                            <Image
                              source={GALLERY}
                              style={ChildrenworkflowStyles.usericonadd(
                                iconSize,
                              )}
                            />
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}

                  {/* )} */}
                  <View>
                    {localdbnotes?.length === 0 ? (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              isWorkflowsAdd: true,
                              sono: sono,
                              i: item,
                              customerName: 'WorkflowStep',
                              addNoteForStepSoftReload:
                                addNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(false);
                        }}>
                        <View style={ChildrenworkflowStyles.pencilView}>
                          <Image
                            source={item?.note_required ? REDADDPENCIL : PENCIL}
                            style={ChildrenworkflowStyles.pencilImgstyle(
                              iconSize,
                            )}
                          />
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              sono: item?.notes
                                ?.workorder_workflow_step_notes[0]?.wrk_ord_nbr,
                              customerName: 'WorkflowStep',
                              editNoteForStepSoftReload:
                                editNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(true);
                        }}>
                        <View style={ChildrenworkflowStyles.editIconView2}>
                          <Image
                            source={
                              item?.note_required ? REDEDITPENCIL : EDIT_ICON
                            }
                            style={ChildrenworkflowStyles.editimgstyle(
                              iconSize,
                            )}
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
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {checkStepRules(
                        item,
                        true,
                        replaceWorkflowStep,
                        it,
                        forciblyCompletesFalse,
                        wWfId,
                        softRelaodCheck,
                      ) ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          color={Colors.white}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            {item?.step_instructions && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Instructions:
                </Text>
                <Text style={ChildSerisStepsStyles.descTxt(fontSize)}>
                  {item.step_instructions}
                </Text>
              </View>
            )}

            {contentState ? (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>
            ) : (
              ''
            )}

            <ScrollView>
              <View style={ChildrenworkflowStyles.attachmentView}>
                <View key={workOrderAttachments}>
                  <WorkFlowAttachments
                    key={workOrderAttachments}
                    media={workOrderAttachments}
                    route={route}
                    // data={imageget}
                    showPdfFun={showPdfFun}
                  />
                </View>
              </View>
              {imageViewExpanded && workOrderAttachments.length > 1 && (
                <View style={Workorderstyles.mainexpandimagetagView}>
                  {chunkArray(workOrderAttachments.slice(5), 5).map(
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
                                style={Workorderstyles.imageStyle(iconSize)}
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
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>
            {localdbnotes?.length > 0 && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Notes :
                </Text>
              </View>
            )}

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
                      // <StepNotes
                      //   item={item}
                      //   params={route.params}
                      //   action={false}
                      //   // selectedNoteId={selectedNoteId2}
                      // />
                      <WorkflowNoteItem
                        item={item}
                        // params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={del => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        numberOfLinesTwo={true}
                        removeNoteForStep={removeNoteForStep}
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                      />
                    )}
                  />
                </View>
              </View>
            ) : (
              ''
            )}

            {loading ? (
              <TouchableOpacity>
                <View
                  style={{
                    flex: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginBottom: 6,
                  }}>
                  <View
                    style={{
                      flex: 1,
                      height: 30,
                      width: 100,
                      backgroundColor: '#E9EBEC',
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderRadius: 6,
                    }}>
                    <ActivityIndicator size="small" color={Colors.blue7} />
                  </View>
                </View>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() =>
                  onFormSubmit(
                    item?.workflow_step_id,
                    item?.work_order_workflow_id,
                    item?.workflow_id,
                  )
                }>
                <View
                  style={{
                    flex: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginBottom: 6,
                  }}>
                  <View
                    style={{
                      flex: 1,
                      height: 30,
                      width: 100,
                      backgroundColor: '#E9EBEC',
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderRadius: 6,
                      borderColor: 'black',
                      borderWidth: 1,
                    }}>
                    <Text style={{color: 'black', letterSpacing: 0.5}}>
                      View Form
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}
          </View>
        ) : ContentTypes.TABLE === item.type ||
          ContentTypes.CREATESERIES === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Table_light.png')}
                    style={ChildrenworkflowStyles.titleAttachImgView(iconSize)}
                  />
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: FlexProps.DIRECTIONROW,
                          width: (WINDOWWIDTH * 58) / 100,
                        }}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.children?.length > 0 &&
                            `(${item.children.length})`}
                        </Text>

                        {item?.step_required && (
                          <Text
                            style={ChildrenworkflowStyles.required(fontSize)}>
                            *
                          </Text>
                        )}
                        <TouchableOpacity>
                          <Image
                            source={require('../../assets/Images/eye_main.png')}
                            style={ChildrenworkflowStyles.eyeImg(iconSize)}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={{marginBottom: 4}}>
                      <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                        {item.type}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={ChildrenworkflowStyles.nameStyle}>
                  {item?.image_required ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMG}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMAGE}
                            style={
                              item.attachment_list.length > 0
                                ? ChildrenworkflowStyles.usericonadd(iconSize)
                                : ChildrenworkflowStyles.usericon(iconSize)
                            }
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={USER_ICON}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <View style={ChildrenworkflowStyles.userIconView}>
                            <Image
                              source={GALLERY}
                              style={ChildrenworkflowStyles.usericonadd(
                                iconSize,
                              )}
                            />
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}
                  <View>
                    {localdbnotes.length === 0 ? (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              isWorkflowsAdd: true,
                              sono: sono,
                              i: item,
                              customerName: 'WorkflowStep',
                              addNoteForStepSoftReload:
                                addNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(false);
                        }}>
                        <View style={ChildrenworkflowStyles.pencilView}>
                          <Image
                            source={item?.note_required ? REDADDPENCIL : PENCIL}
                            style={ChildrenworkflowStyles.pencilImgstyle(
                              iconSize,
                            )}
                          />
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              sono: item?.notes
                                ?.workorder_workflow_step_notes[0]?.wrk_ord_nbr,
                              customerName: 'WorkflowStep',
                              editNoteForStepSoftReload:
                                editNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(true);
                        }}>
                        <View style={ChildrenworkflowStyles.editIconView2}>
                          <Image
                            source={
                              item?.note_required ? REDEDITPENCIL : EDIT_ICON
                            }
                            style={ChildrenworkflowStyles.editimgstyle(
                              iconSize,
                            )}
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
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {checkStepRules(
                        item,
                        true,
                        replaceWorkflowStep,
                        it,
                        forciblyCompletesFalse,
                        wWfId,
                        softRelaodCheck,
                      ) ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          color={Colors.white}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {item?.step_instructions && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Instructions:
                </Text>
                <Text style={ChildSerisStepsStyles.descTxt(fontSize)}>
                  {item.step_instructions}
                </Text>
              </View>
            )}
            {contentState ? (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>
            ) : (
              ''
            )}

            <ScrollView>
              <View style={ChildrenworkflowStyles.attachmentView}>
                <View key={workOrderAttachments}>
                  <WorkFlowAttachments
                    key={workOrderAttachments}
                    media={workOrderAttachments}
                    route={route}
                    // data={imageget}
                    showPdfFun={showPdfFun}
                  />
                </View>
              </View>
              {imageViewExpanded && workOrderAttachments.length > 1 && (
                <View style={Workorderstyles.expandimagetagView}>
                  {chunkArray(workOrderAttachments.slice(5), 5).map(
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
                                style={Workorderstyles.imageStyle(iconSize)}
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
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>
            {localdbnotes?.length > 0 && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Notes :
                </Text>
              </View>
            )}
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
                      // <StepNotes
                      //   item={item}
                      //   params={route.params}
                      //   action={false}
                      //   // selectedNoteId={selectedNoteId2}
                      // />
                      <WorkflowNoteItem
                        item={item}
                        // params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={del => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        numberOfLinesTwo={true}
                        removeNoteForStep={removeNoteForStep}
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                      />
                    )}
                  />
                </View>
              </View>
            ) : (
              ''
            )}
          </View>
        ) : ContentTypes.MULTIPLECHOICE === item.type ||
          ContentTypes.CREATESERIES === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/statusimg.png')}
                    style={ChildrenworkflowStyles.titleAttachImgView(iconSize)}
                  />
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: FlexProps.DIRECTIONROW,
                          width: (WINDOWWIDTH * 58) / 100,
                        }}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.children?.length > 0 &&
                            `(${item.children.length})`}
                        </Text>
                        {item?.step_required && (
                          <Text
                            style={ChildrenworkflowStyles.required(fontSize)}>
                            *
                          </Text>
                        )}
                      </View>
                      <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={ChildrenworkflowStyles.nameStyle}>
                  {item?.image_required ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMG}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMAGE}
                            style={
                              item.attachment_list.length > 0
                                ? ChildrenworkflowStyles.usericonadd(iconSize)
                                : ChildrenworkflowStyles.usericon(iconSize)
                            }
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={USER_ICON}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <View style={ChildrenworkflowStyles.userIconView}>
                            <Image
                              source={GALLERY}
                              style={ChildrenworkflowStyles.usericonadd(
                                iconSize,
                              )}
                            />
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}

                  <View>
                    {localdbnotes?.length === 0 ? (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              isWorkflowsAdd: true,
                              sono: sono,
                              i: item,
                              customerName: 'WorkflowStep',
                              addNoteForStepSoftReload:
                                addNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(false);
                        }}>
                        <View style={ChildrenworkflowStyles.pencilView}>
                          <Image
                            source={item?.note_required ? REDADDPENCIL : PENCIL}
                            style={ChildrenworkflowStyles.pencilImgstyle(
                              iconSize,
                            )}
                          />
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              sono: item?.notes
                                ?.workorder_workflow_step_notes[0]?.wrk_ord_nbr,
                              customerName: 'WorkflowStep',
                              editNoteForStepSoftReload:
                                editNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(true);
                        }}>
                        <View style={ChildrenworkflowStyles.editIconView2}>
                          <Image
                            source={
                              item?.note_required ? REDEDITPENCIL : EDIT_ICON
                            }
                            style={ChildrenworkflowStyles.editimgstyle(
                              iconSize,
                            )}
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
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {checkStepRules(
                        item,
                        true,
                        replaceWorkflowStep,
                        it,
                        forciblyCompletesFalse,
                        wWfId,
                        softRelaodCheck,
                      ) ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          color={Colors.white}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {item?.step_instructions && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Instructions:
                </Text>
                <Text style={ChildSerisStepsStyles.descTxt(fontSize)}>
                  {item.step_instructions}
                </Text>
              </View>
            )}

            <View>
              <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                Content :
              </Text>
            </View>

            <RadioForm
              formHorizontal={false}
              animation={true}
              style={ChildrenworkflowStyles.topview}>
              {item.step_choice.map((obj, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => handleRadioButtonPress(obj.choice_id)}>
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
                      buttonInnerColor={Colors.black3}
                      buttonOuterColor={
                        obj.choice_id === Number(item.choice_result)
                          ? Colors.black3
                          : Colors.black3
                      }
                      buttonSize={20}
                      buttonOuterSize={25}
                      buttonStyle={ChildrenworkflowStyles.btnstyle2}
                      buttonWrapStyle={ChildrenworkflowStyles.btnWrap}
                    />
                    <RadioButtonLabel
                      obj={obj}
                      index={i}
                      labelStyle={ChildrenworkflowStyles.labelview}
                      labelWrapStyle={{}}
                    />
                    <Text style={ChildrenworkflowStyles.res(fontSize)}>
                      {obj.response}
                    </Text>
                  </RadioButton>
                </TouchableOpacity>
              ))}
            </RadioForm>
            {localdbnotes?.length > 0 && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Notes :
                </Text>
              </View>
            )}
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
                      // <StepNotes
                      //   item={item}
                      //   params={route.params}
                      //   action={false}
                      //   // selectedNoteId={selectedNoteId2}
                      // />
                      <WorkflowNoteItem
                        item={item}
                        // params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={del => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        removeNoteForStep={removeNoteForStep}
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                      />
                    )}
                  />
                </View>
              </View>
            ) : (
              ''
            )}

            <View>
              <ScrollView>
                <View style={ChildrenworkflowStyles.attachmentView}>
                  <View key={workOrderAttachments}>
                    <WorkFlowAttachments
                      key={workOrderAttachments}
                      media={workOrderAttachments}
                      route={route}
                      // data={imageget}
                      showPdfFun={showPdfFun}
                    />
                  </View>
                </View>
                {imageViewExpanded && workOrderAttachments.length > 1 && (
                  <View style={Workorderstyles.mainexpandimagetagView}>
                    {chunkArray(workOrderAttachments.slice(5), 5).map(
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
                                  style={Workorderstyles.imageStyle(iconSize)}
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
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        ) : ContentTypes.YESNO === item.type ||
          ContentTypes.CREATESERIES === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/yesnoimg.png')}
                    style={ChildrenworkflowStyles.titleAttachImgView(iconSize)}
                  />
                  <View>
                    <View
                      style={{
                        paddingHorizontal: 5,
                        // justifyContent: 'center',
                        // alignItems: 'center',
                      }}>
                      <View
                        style={{
                          flexDirection: FlexProps.DIRECTIONROW,
                          // width: '75%',
                          // width: (WINDOWWIDTH * 50) / 100,
                          width:
                            orientation === Varaitions.LANDSCAPE
                              ? '80%'
                              : '75%',
                          // maxWidth: '100%',
                          // paddingHorizontal: 4,
                        }}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.children?.length > 0 &&
                            `(${item.children.length})`}
                        </Text>
                        {item?.step_required && (
                          <Text
                            style={ChildrenworkflowStyles.required(fontSize)}>
                            *
                          </Text>
                        )}
                      </View>
                      <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View>
                      {/* <Text style={ChildSerisStepsStyles.CustHeading}>
                      Customer View Allowed
                    </Text> */}
                      {/* <Text style={ChildSerisStepsStyles.NotifHeading(fontSize)}>
                        {item.name}
                      </Text> */}
                    </View>
                  </View>
                </View>

                <View style={ChildrenworkflowStyles.nameStyle}>
                  {item?.image_required ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMG}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMAGE}
                            style={
                              item.attachment_list.length > 0
                                ? ChildrenworkflowStyles.usericonadd(iconSize)
                                : ChildrenworkflowStyles.usericon(iconSize)
                            }
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={USER_ICON}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <View style={ChildrenworkflowStyles.userIconView}>
                            <Image
                              source={GALLERY}
                              style={ChildrenworkflowStyles.usericonadd(
                                iconSize,
                              )}
                            />
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}

                  <View>
                    {localdbnotes?.length === 0 ? (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              isWorkflowsAdd: true,
                              sono: sono,
                              i: item,
                              customerName: 'WorkflowStep',
                              addNoteForStepSoftReload:
                                addNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(false);
                        }}>
                        <View style={ChildrenworkflowStyles.pencilView}>
                          <Image
                            source={item?.note_required ? REDADDPENCIL : PENCIL}
                            style={ChildrenworkflowStyles.pencilImgstyle(
                              iconSize,
                            )}
                          />
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              sono: item?.notes
                                ?.workorder_workflow_step_notes[0]?.wrk_ord_nbr,
                              customerName: 'WorkflowStep',
                              editNoteForStepSoftReload:
                                editNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(true);
                        }}>
                        <View style={ChildrenworkflowStyles.editIconView2}>
                          <Image
                            source={
                              item?.note_required ? REDEDITPENCIL : EDIT_ICON
                            }
                            style={ChildrenworkflowStyles.editimgstyle(
                              iconSize,
                            )}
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
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {checkStepRules(
                        item,
                        true,
                        replaceWorkflowStep,
                        it,
                        forciblyCompletesFalse,
                        wWfId,
                        softRelaodCheck,
                      ) ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          color={Colors.white}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {item?.step_instructions && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Instructions:
                </Text>
                <Text style={ChildSerisStepsStyles.descTxt(fontSize)}>
                  {item.step_instructions}
                </Text>
              </View>
            )}

            {/* {contentState ? ( */}
            <View>
              <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                Content :
              </Text>
            </View>
            {/* ) : (
              ''
            )} */}

            <RadioForm
              formHorizontal={true}
              animation={true}
              style={ChildrenworkflowStyles.topradio}>
              {item.step_choice
                .sort((a, b) => (a.response === 'Yes' ? -1 : 1))
                .map((obj, i) => (
                  <TouchableOpacity
                    key={i}
                    onPress={() => handleRadioYesNoButtonPress(obj.choice_id)}>
                    <View
                      style={ChildrenworkflowStyles.yesRadiobtn(orientation)}>
                      <RadioButton labelVertical={true} key={i}>
                        <RadioButtonInput
                          obj={obj}
                          index={i}
                          isSelected={
                            obj.choice_id === Number(item.choice_result)
                          }
                          onPress={() =>
                            handleRadioYesNoButtonPress(obj.choice_id)
                          }
                          borderWidth={1}
                          buttonInnerColor={Colors.black3}
                          buttonOuterColor={
                            obj.choice_id === Number(item.choice_id)
                              ? Colors.black3
                              : Colors.black3
                          }
                          buttonSize={20}
                          buttonOuterSize={25}
                          buttonStyle={ChildrenworkflowStyles.btnstyle}
                          buttonWrapStyle={ChildrenworkflowStyles.btnWrapStyle}
                        />

                        <RadioButtonLabel
                          obj={obj}
                          index={i}
                          labelStyle={ChildrenworkflowStyles.yesnobtn}
                          labelWrapStyle={{}}
                          label="testing"
                        />

                        {obj.response === 'Yes' ? (
                          orientation === Varaitions.LANDSCAPE ? (
                            <Text
                              style={ChildrenworkflowStyles.onelineText(
                                fontSize,
                              )}>
                              {' '}
                              Yes
                            </Text>
                          ) : (
                            <View style={ChildrenworkflowStyles.selectedView}>
                              <Text
                                style={ChildrenworkflowStyles.yesSelected(
                                  fontSize,
                                )}>
                                Yes
                              </Text>
                              {/* <Text style={ChildrenworkflowStyles.selected(fontSize)}>
                                selected
                              </Text> */}
                            </View>
                          )
                        ) : orientation === Varaitions.LANDSCAPE ? (
                          <Text
                            style={ChildrenworkflowStyles.onelineText(
                              fontSize,
                            )}>
                            {' '}
                            No
                          </Text>
                        ) : (
                          <View style={ChildrenworkflowStyles.selectedView}>
                            <Text
                              style={ChildrenworkflowStyles.yesSelected(
                                fontSize,
                              )}>
                              No
                            </Text>
                            {/* <Text style={ChildrenworkflowStyles.selected(fontSize)}>
                              selected
                            </Text> */}
                          </View>
                        )}
                      </RadioButton>
                    </View>
                  </TouchableOpacity>
                ))}
            </RadioForm>
            {localdbnotes?.length > 0 && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Notes :
                </Text>
              </View>
            )}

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
                      // <StepNotes
                      //   item={item}
                      //   params={route.params}
                      //   action={false}
                      //   // selectedNoteId={selectedNoteId2}
                      // />
                      <WorkflowNoteItem
                        item={item}
                        // params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={del => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        removeNoteForStep={removeNoteForStep}
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                      />
                    )}
                  />
                </View>
              </View>
            ) : (
              ''
            )}
            <ScrollView>
              <View style={ChildrenworkflowStyles.attachmentView}>
                <View key={workOrderAttachments}>
                  <WorkFlowAttachments
                    key={workOrderAttachments}
                    media={workOrderAttachments}
                    route={route}
                    // data={imageget}
                    showPdfFun={showPdfFun}
                  />
                </View>
              </View>
              {imageViewExpanded && workOrderAttachments.length > 1 && (
                <View style={Workorderstyles.mainexpandimagetagView}>
                  {chunkArray(workOrderAttachments.slice(5), 5).map(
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
                                style={Workorderstyles.imageStyle(iconSize)}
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
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>
          </View>
        ) : ContentTypes.CREATEEQUIPMENT === item.type ||
          ContentTypes.CREATESERIES === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <TouchableOpacity
                    onPress={() =>
                      SubNavigation({
                        to: CREATEEQUIPMENT,
                        navigation: navigation,
                        params: {
                          sono: route.params.sono,
                          jobStatus: route.params.jobStatus,
                          custNo: route.params.custNo,
                          customerName: route.params.customerName,
                          work_order_workflow_id: item.work_order_workflow_id,
                          workorder_step_id: item.workorder_step_id,
                          type: 'Add',
                          refreshnewEquipment: refreshnewEquipment,
                        },
                      })
                    }>
                    <Image
                      source={require('../../assets/Images/Vector.png')}
                      style={ChildrenworkflowStyles.titleAttachEqptView(
                        iconSize,
                      )}
                    />
                  </TouchableOpacity>
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: FlexProps.DIRECTIONROW,
                          width: (WINDOWWIDTH * 58) / 100,
                        }}>
                        <View style={{marginLeft: 4}}>
                          <Text
                            style={ChildSerisStepsStyles.StepName(fontSize)}>
                            {item.name}
                            {item?.children?.length > 0 &&
                              `(${item.children.length})`}
                          </Text>
                        </View>
                        {item?.step_required && (
                          <Text
                            style={ChildrenworkflowStyles.required(fontSize)}>
                            *
                          </Text>
                        )}
                      </View>
                      <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View>
                      {/* <Text style={ChildSerisStepsStyles.CustHeading}>
                      Customer View Allowed
                    </Text> */}
                      {/* <Text style={ChildSerisStepsStyles.NotifHeading(fontSize)}>
                        {item.name}
                      </Text> */}
                    </View>
                  </View>
                </View>

                <View style={ChildrenworkflowStyles.nameStyle}>
                  {item?.image_required ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMG}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={REQ_IMAGE}
                            style={
                              item.attachment_list.length > 0
                                ? ChildrenworkflowStyles.usericonadd(iconSize)
                                : ChildrenworkflowStyles.usericon(iconSize)
                            }
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <Image
                            source={USER_ICON}
                            style={ChildrenworkflowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={ChildrenworkflowStyles.userIconView}>
                          <View style={ChildrenworkflowStyles.userIconView}>
                            <Image
                              source={GALLERY}
                              style={ChildrenworkflowStyles.usericonadd(
                                iconSize,
                              )}
                            />
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}
                  {/* {item.note_required === true ? ( */}
                  <View>
                    {localdbnotes?.length === 0 ? (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              isWorkflowsAdd: true,
                              sono: sono,
                              i: item,
                              customerName: 'WorkflowStep',
                              addNoteForStepSoftReload:
                                addNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(false);
                        }}>
                        <View style={ChildrenworkflowStyles.pencilView}>
                          <Image
                            source={item?.note_required ? REDADDPENCIL : PENCIL}
                            style={ChildrenworkflowStyles.pencilImgstyle(
                              iconSize,
                            )}
                          />
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              ...route.params,
                              item: item?.notes
                                ?.workorder_workflow_step_notes[0],
                              flag: false, // Add flag: true to params
                              isDetailsNotes: true,
                              navigateTwoStop: true,
                              handleDetailsSelectedNoteId: null,
                              newFigmaScreens:
                                newFigmaScreens.NotesScreenVersion,
                              when: () => {},
                              isWorkflows: true,
                              sono: item?.notes
                                ?.workorder_workflow_step_notes[0]?.wrk_ord_nbr,
                              customerName: 'WorkflowStep',
                              editNoteForStepSoftReload:
                                editNoteForStepSoftReload,
                            },

                            navigation: navigation,
                          });
                          setNoteState(true);
                        }}>
                        <View style={ChildrenworkflowStyles.editIconView2}>
                          <Image
                            source={
                              item?.note_required ? REDEDITPENCIL : EDIT_ICON
                            }
                            style={ChildrenworkflowStyles.editimgstyle(
                              iconSize,
                            )}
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
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {checkStepRules(
                        item,
                        true,
                        replaceWorkflowStep,
                        it,
                        forciblyCompletesFalse,
                        wWfId,
                        softRelaodCheck,
                      ) ? (
                        <Icon
                          name={IconNames.CHECKMARK}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      ) : (
                        <Icon
                          name={IconNames.STOP}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          color={Colors.white}
                          style={ChildrenworkflowStyles.checkMark}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {item?.step_instructions && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Instructions:
                </Text>
                <Text style={ChildSerisStepsStyles.descTxt(fontSize)}>
                  {item.step_instructions}
                </Text>
              </View>
            )}

            <View style={ChildrenworkflowStyles.textInptStyle}>
              <View style={ChildrenworkflowStyles.searchandtextView}>
                {/* // onChangeText={text => {
                    //   setaddinput(text);
                    //   // setisArray([]);
                    // }} // Changed from {text} to text
                    // value={item.content_note} */}
              </View>
            </View>
            {localdbnotes?.length > 0 && (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Notes :
                </Text>
              </View>
            )}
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
                      // <StepNotes
                      //   item={item}
                      //   params={route.params}
                      //   action={false}
                      //   // selectedNoteId={selectedNoteId2}
                      // />
                      <WorkflowNoteItem
                        item={item}
                        // params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={del => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        numberOfLinesTwo={true}
                        removeNoteForStep={removeNoteForStep}
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                      />
                    )}
                  />
                </View>
              </View>
            ) : (
              ''
            )}
            <ScrollView>
              <View style={ChildrenworkflowStyles.attachmentView}>
                <View key={workOrderAttachments}>
                  <WorkFlowAttachments
                    key={workOrderAttachments}
                    media={workOrderAttachments}
                    route={route}
                    // data={imageget}
                    showPdfFun={showPdfFun}
                  />
                </View>
              </View>
              {imageViewExpanded && workOrderAttachments.length > 1 && (
                <View style={Workorderstyles.mainexpandimagetagView}>
                  {chunkArray(workOrderAttachments.slice(5), 5).map(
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
                                style={Workorderstyles.imageStyle(iconSize)}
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
                        size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>
            <View style={ChildrenworkflowStyles.scanView}>
              {addedEquipment?.equipment_id ? (
                <View style={ChildrenworkflowStyles.addedEquip}>
                  <Text
                    style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                    Added Equipment
                  </Text>
                </View>
              ) : (
                <View>
                  <Text
                    style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                    Content :
                  </Text>

                  <View style={ChildrenworkflowStyles.reconizeFromCamView}>
                    <TouchableOpacity
                      onPress={() =>
                        SubNavigation({
                          to: CREATEEQUIPMENT,
                          navigation: navigation,
                          params: {
                            sono: route.params.sono,
                            jobStatus: route.params.jobStatus,
                            custNo: route.params.custNo,
                            customerName: route.params.customerName,
                            work_order_workflow_id: item.work_order_workflow_id,
                            workorder_step_id: item.workorder_step_id,
                            type: 'Add',
                            refreshnewEquipment: refreshnewEquipment,
                          },
                        })
                      }>
                      <View style={ChildrenworkflowStyles.galleryView}>
                        <Icon
                          name={'add'}
                          size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                          style={ChildrenworkflowStyles.manual}
                        />
                        <Text
                          style={ChildrenworkflowStyles.galleryText(fontSize)}>
                          Manually Create
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        recognizeFromCamera(item);
                      }}>
                      <View style={ChildrenworkflowStyles.galleryView}>
                        <Icon
                          name={'camera'}
                          size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                          style={ChildrenworkflowStyles.manual}
                        />
                        <Text
                          style={ChildrenworkflowStyles.galleryText(fontSize)}>
                          Scan Data Plate
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              {item.content_note ? (
                <View>
                  <Text style={ChildrenworkflowStyles.recognizedData(fontSize)}>
                    {Strings.RECOGNIZDATA}
                  </Text>
                  <Text style={ChildrenworkflowStyles.emptyText(fontSize)}>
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
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View>
                <TouchableOpacity
                  onPress={() => {
                    sethandleAddNoteModalVisible(true, item);
                  }}>
                  <View style={ChildrenworkflowStyles.titleSubView}>
                    <Icon
                      name={IconNames.PENCIL}
                      style={ChildrenworkflowStyles.editIconView}
                      size={increaseIconSize(IconSizes.SMALL, iconSize)}
                    />
                    <View>
                      <Text
                        style={ChildrenworkflowStyles.titleofStepDropdown(
                          fontSize,
                        )}>
                        {item.name}
                      </Text>
                    </View>
                    <View style={ChildrenworkflowStyles.starView}>
                      {/* <Text style={ChildrenworkflowStyles.required}>*</Text> */}
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
              <View style={ChildrenworkflowStyles.nameStyle}>
                <TouchableOpacity activeOpacity={0.8}>
                  <View style={ChildrenworkflowStyles.checkmarkView}>
                    {checked ? (
                      <Icon
                        name={IconNames.CHECKMARK}
                        size={increaseIconSize(IconSizes.LARGE, iconSize)}
                        style={ChildrenworkflowStyles.stepcheckMark}
                      />
                    ) : (
                      <Icon
                        name={IconNames.STOP}
                        size={increaseIconSize(IconSizes.LARGE, iconSize)}
                        color={Colors.white}
                        style={ChildrenworkflowStyles.stepcheckMark}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              </View>
            </View>
            <View>
              <View style={ChildrenworkflowStyles.noteonlyView}>
                <TouchableOpacity
                  onPress={() =>
                    setstepNotesViewExpanded(!StepnotesViewExpanded)
                  }>
                  <View style={ChildrenworkflowStyles.iconViews}>
                    {StepnotesViewExpanded === true ? (
                      <Icon
                        name={Strings.CHEVRONDOWNOUTLINE}
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.black2}
                        style={WoDetailsStyles.itemExpandingView}
                      />
                    ) : (
                      <Icon
                        name={Strings.CHEVRONFORWARDOUTLINE}
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.black2}
                        style={WoDetailsStyles.itemExpandingView}
                      />
                    )}
                    <Text style={ChildrenworkflowStyles.NOTESTEXT(fontSize)}>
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
                    style={ChildrenworkflowStyles.NotesForwardArrow(iconSize)}
                  />
                </TouchableOpacity>
              </View>
              {StepnotesViewExpanded === true ? (
                <View>
                  {workflownotes && workflownotes.length > 0 ? (
                    <View>
                      <View style={ChildrenworkflowStyles.NotesFlatListView}>
                        <FlatList
                          data={workflownotes
                            ?.sort((a, b) => b.id - a.id)
                            .slice(0, 3)}
                          extraData={workflownotes}
                          keyExtractor={workflownotes.id}
                          initialNumToRender={workflownotes.noteslength}
                          renderItem={({obj}) => (
                            // <StepNotes
                            //   item={obj}
                            //   params={route.params}
                            //   action={false}
                            //   // selectedNoteId={selectedNoteId2}
                            // />
                            <WorkflowNoteItem
                              item={obj}
                              // params={route.params}
                              action={false}
                              refresh={isFocused}
                              selectedNoteId={selectedNoteId2}
                              id={userId}
                              when={del => {}}
                              isDetailsNotes={true}
                              handleDetailsSelectedNoteId={() => {}}
                              numberOfLinesTwo={true}
                              removeNoteForStep={removeNoteForStep}
                              editNoteForStepSoftReload={
                                editNoteForStepSoftReload
                              }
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

            <View style={ChildrenworkflowStyles.titleMargin}>
              <View>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <View style={ChildrenworkflowStyles.titleSubView3}>
                    <View style={ChildrenworkflowStyles.titleFlexView}>
                      <Icon
                        name={IconNames.MICOUTLINE}
                        style={ChildrenworkflowStyles.editIconView}
                        size={increaseIconSize(IconSizes.EXTRAL, iconSize)}
                      />
                      <View style={ChildrenworkflowStyles.speechView}>
                        <Text
                          style={ChildrenworkflowStyles.titleofStepDropdown(
                            fontSize,
                          )}>
                          {Strings.SPEECHTOTEXT}
                        </Text>
                      </View>
                      <View style={ChildrenworkflowStyles.starView}>
                        {/* <Text style={ChildrenworkflowStyles.required}>*</Text> */}
                      </View>
                    </View>
                    <View>
                      <View style={ChildrenworkflowStyles.nameStyle}>
                        <TouchableOpacity activeOpacity={0.8}>
                          <View style={ChildrenworkflowStyles.checkmarkView}>
                            {checked ? (
                              <Icon
                                name={IconNames.CHECKMARK}
                                size={increaseIconSize(
                                  IconSizes.LARGE,
                                  iconSize,
                                )}
                                style={ChildrenworkflowStyles.stepcheckMark}
                              />
                            ) : (
                              <Icon
                                name={IconNames.STOP}
                                size={increaseIconSize(
                                  IconSizes.LARGE,
                                  iconSize,
                                )}
                                color={Colors.white}
                                style={ChildrenworkflowStyles.stepcheckMark}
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
                  style={ChildrenworkflowStyles.speechSelf}>
                  <View style={ChildrenworkflowStyles.listionView}>
                    <Text style={ChildrenworkflowStyles.listionText(fontSize)}>
                      {isListening ? Strings.STOPDOTDOTDOT : Strings.STARTSPEAK}
                    </Text>
                  </View>
                </TouchableOpacity>

                {recognizedText ? (
                  <View>
                    <Text style={ChildrenworkflowStyles.reconiseText(fontSize)}>
                      {Strings.RECOGNIZEDOFTEXT}
                    </Text>
                    <Text
                      style={ChildrenworkflowStyles.reconiseText2(fontSize)}>
                      {recognizedText}
                    </Text>
                  </View>
                ) : (
                  ''
                )}
              </View>
            </View>

            <View style={ChildrenworkflowStyles.scanView}>
              <View>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <Icon
                    name={IconNames.SCANOUTLINE}
                    style={ChildrenworkflowStyles.editIconView}
                    size={increaseIconSize(IconSizes.EXTRAL, iconSize)}
                  />
                  <View style={ChildrenworkflowStyles.scanSubView}>
                    <Text
                      style={ChildrenworkflowStyles.titleofStepDropdown(
                        fontSize,
                      )}>
                      {Strings.SCANDATAFROMIMG}
                    </Text>
                  </View>
                  <View style={ChildrenworkflowStyles.starView}>
                    {/* <Text style={ChildrenworkflowStyles.required}>*</Text> */}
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
        Item={item} // Pass the updated item here
        workorder_workflow_step_notes={workflownotes}
        handleAddedNote={NoteSuccess}
        handleAddedNote2={editNoteForStepSoftReload}
        noteState={noteState}
        noteStateTriggerEditPush={noteStateTriggerEditPush}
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
        switchCameraFun={switchVideoFun}
        cameraFlip={videoSwitch}
      />
      <DateTimePickerModal
        isVisible={startTimeModalIsVisible}
        mode={'time'}
        onConfirm={selectedStartTimeFun}
        display="spinner"
        themeVariant="light"
        onCancel={() => {
          removeLocalDateAndTimeKey('selectedStartTime');
          setStartTimeModalIsVisible(false);
        }}
      />
      <DateTimePickerModal
        isVisible={endTimeModalIsVisible}
        mode={'time'}
        onConfirm={selectedEndTimeFun}
        display="spinner"
        themeVariant="light"
        onCancel={() => {
          removeLocalDateAndTimeKey('selectedEndTime');
          setEndTimeModalIsVisible(false);
        }}
      />
      <DateTimePickerModal
        isVisible={startDateModalIsVisible}
        mode={'date'}
        onConfirm={selectedStartDateFun}
        display="spinner"
        themeVariant="light"
        onCancel={() => {
          removeLocalDateAndTimeKey('selectedStartDate');

          setStartDateModalIsVisible(false);
        }}
      />
      <DateTimePickerModal
        isVisible={endDateModalIsVisible}
        mode={'date'}
        onConfirm={selectedEndDateFun}
        display="spinner"
        themeVariant="light"
        onCancel={() => {
          removeLocalDateAndTimeKey('selectedEndDate');

          setEndDateModalIsVisible(false);
        }}
      />
    </View>
  );
};

export default ChildrenSerisSteps;

const styles = StyleSheet.create({
  newplusImg: iconSize => ({
    height: increaseIconSize(15, iconSize),
    width: increaseIconSize(15, iconSize),
    marginTop: 2,
    marginLeft: 12,
    resizeMode: 'contain',
  }),
  attachContentFlex: {flexDirection: 'row'},
  attachContentSub: {
    height: 36,
    width: '40%',
    borderWidth: 1,
    borderColor: '#050709',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#E9EBEC',
  },
  attachContentMain: {justifyContent: 'center', alignItems: 'center'},
  hidden: {
    display: 'none',
  },
  visible: {
    display: 'flex',
  },
});
