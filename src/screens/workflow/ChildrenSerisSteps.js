import React, {useCallback, useState} from 'react';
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
  Keyboard,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {ChildrenworkflowStyles} from './ChildrenworkflowStyles';
import Strings from '../../utils/Strings';
import {Dropdown} from 'react-native-element-dropdown';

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
  WINDOWHEIGHT,
  ADDEQUIPMENT,
  inputErrors,
  PDFCOMVIEW,
} from '../../utils/constants';
import {OriginalandCompressedModal} from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import WorkFlowAttachments from './WorkFlowAttachments';
import AddNoteModal from './WorkFlowModals/AddNoteModal';
import CameraModal from './CameraModal';
import VideoModal from './VideoModal';
import {SubNavigation} from '../../navigation/SubNavigation';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
// import Voice from '@react-native-voice/voice';
import ImagePicker from 'react-native-image-crop-picker';
// import TextRecognition from '@react-native-ml-kit/text-recognition';
import {ChildSerisStepsStyles} from './ChildSerisStepsStyles';
import RNFS from 'react-native-fs';
import db from '../../sqlDatabase/SqliteMainDb';
import {
  deleteWorkFlowAsync,
  insertWorkflowData,
  UpdateWorkorderstep,
  workflowApiCall,
} from '../../services/WorkFlowService';
import {Video} from 'react-native-compressor';
import FileViewer from 'react-native-file-viewer';
import {TouchableWithoutFeedback} from 'react-native-gesture-handler';

import {Buffer} from 'buffer';

const DEFAULT_HEIGHT = 500;
const DEFAULT_WITH = 600;
const defaultPickerOptions = {
  cropping: true,
  height: DEFAULT_HEIGHT,
  width: DEFAULT_WITH,
};
import {PostAttachMediaAsync} from '../../services/WorkFlowService';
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

import {
  compressImagefun,
  originalImageCompressFun,
} from '../../components/organisms/CompressFunction';

import {useFontSize} from '../../components/FontSizeContext';

import WorkflowNoteItem from './WorkflowNoteItem';
import {updateStepComplete} from '../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import {NonRequiredStepRules} from './NonRequiredStepRules';

import moment from 'moment';
import EquipmentInfoStyles from '../equipment/info/EquipmentInfoStyles';
import {
  generateUuidGlobal,
  generateUuiduuidv4,
  useUuid,
} from '../../services/Uuid';
import {PDFDocument} from 'pdf-lib';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import useIsConnected from '../../components/atoms/useIsConnected';
import RNFetchBlob from 'rn-fetch-blob';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import {useWorkflowContext} from './WorkflowContext';
import {checkWorkOrderAttachmentExists} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import {HandleModeChange} from '../../utils/OrientationChange';
import {WorkFlowStyles} from './WorkFlowStyles';
import generateUuid from '../../services/generateUuid';
import {getTransactionIdFun} from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import {addWorkflowSummaryFromUuid} from '../../services/WorkFlowServicesDemo';
import {woFlowResponse} from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import YesOrNoModal from './WorkFlowModals/YesOrNoModal';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import EquipmentCard from '../equipment/components/EquipmentCard';
import CustomCalendarModal from './WorkFlowModals/CustomCalendarModal';
import RemoveYesNoWorkFlows from './WorkFlowModals/RemoveYesNoWorkFlows';
import {deleteWorkorderWorkflowBasedOnId} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import ShowMessageModal from './WorkFlowModals/ShowMessageModal';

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
  navigation,
  custNo,
  route,
  sono,
  handleCheckbox,
  jobStatus,
  itemEquipmets,
  it,
  replaceWorkflowStep,
  EsLintIssues,
  forwardworkflowfun,
  backwardworkflowfun,
  equipmentUpdate,
}) => {
  const [startTimeModalIsVisible, setStartTimeModalIsVisible] =
    React.useState(false);
  const {setworkflows, workflows} = useTabData();
  const [endTimeModalIsVisible, setEndTimeModalIsVisible] =
    React.useState(false);
  const [startDateModalIsVisible, setStartDateModalIsVisible] =
    React.useState(false);
  const [endDateModalIsVisible, setEndDateModalIsVisible] =
    React.useState(false);
  const [genericFieldError, setGenericFieldError] = React.useState({
    phoneNumber: '',
    email: '',
  });
  const [selectedSepTime, setSelectedSepTime] = React.useState(new Date());
  const [selectedStartTime, setSelectedStartTime] = React.useState(new Date());
  const [selectedEndTime, setSelectedEndTime] = React.useState(new Date());
  const [showYesModal, setShowYesModal] = React.useState(false);
  const isConnected = useIsConnected();
  const [isRemoving, setIsRemoving] = React.useState(false);
  const [localDateAndTime, setLocalDateAndTime] = React.useState(() => {
    const isValid =
      (item?.numeric_type === 'Date/Time' || item?.numeric_type === 'Date') &&
      item?.numeric_unit !== 'Day of the week selection' &&
      item?.numeric_unit !== 'Month' &&
      item?.numeric_unit !== 'Day' &&
      typeof item?.content_note === 'string';

    try {
      return isValid ? JSON.parse(item?.content_note) : {};
    } catch (e) {
      return {};
    }
  });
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
  const [cameraLoading, setcameraLoading] = React.useState(false);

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
  const [selectedYesNoResponse, setSelectedYesNoResponse] = useState(null);

  const [checked] = React.useState(defaultChecked || false);
  const orientation = HandleModeChange();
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

  const [selectedWorkflowstepItem, setselectedWorkflowstepItem] = useState('');
  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);
  const [selectedDate, setSelectedDate] = React.useState(new Date());
  const [wfAddYesNoLoading, setwfAddYesNoLoading] = useState(false);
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

  const [removeUuid, setremoveUuid] = React.useState('');
  const [removeStepChoice, setremoveStepChoice] = React.useState('');

  const [removeautomationWfModal, setremoveautomationWfModal] = useState(false);

  const [text, setText] = React.useState('');
  const [addedEquipment, setaddedEquipment] = React.useState(
    itemEquipmets !== undefined ? itemEquipmets[0] : {},
  );
  const [progress, setProgress] = React.useState(0);
  const [noteState, setNoteState] = React.useState(false);
  const [contentState, setContentState] = React.useState(
    item?.attachment_list?.length > 0,
  );

  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] = React.useState(
    Number(item.choice_result),
  );
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = useState(false);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [seperateTimeModalIsVisible, setSeperateTimeModalIsVisible] =
    React.useState(false);
  const [showwoListModal, setShowWoListModal] = React.useState(false);
  const [activeAttachment, setActiveAttachment] = React.useState('');
  const [calendarModalVisible, setCalendarModalVisible] = useState(false);
  const [showMessage, setShowMessage] = React.useState('');
  const [messageModalVisible, setMessageModalVisible] = React.useState(false);
  const maxInputRef = React.useRef(null);
  const minInputRef = React.useRef(null);
  let debounceTimer;

  NetInfo.fetch().then(state => {
    if (state.isConnected === false) {
      setinternetConnection(state.isConnected);
    }
  });

  const isFocused = useIsFocused();
  const uuid_id = useUuid();

  const NoteSuccess = (_val, Item) => {
    Item.resallowNote = true;
    setlocaldbnotes(Item.notes.workorder_workflow_step_notes);
  };
  const testMobileNumber = number => {
    const content = number === null || number === undefined ? '' : number;
    const phoneRegex =
      /^(?:\+\d{1,2}\s?)?(?:\d{1,3}[-\s]?)?(?:\(\d{3}\)|\d{3})[-\s]?\d{3}[-\s]?\d{4}$/;
    if (content?.trim() !== '' && !phoneRegex.test(content)) {
      return false;
    } else {
      return true;
    }
  };
  const testEmail = email => {
    const content = email === null || email === undefined ? '' : email;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (content?.trim() !== '' && !emailRegex.test(content)) {
      return false;
    } else {
      return true;
    }
  };

  const executeInBackground = async (item, inpObj) => {
    try {
      const res = await PostAttachMediaAsync(inpObj);

      if (
        checkStepRules({
          item: item,
          isConnected: isConnected,
          autoCheck: item?.type === ContentTypes.CHECKBOX ? false : true,
        })
      ) {
        await updateStepComplete(item?.workorder_step_id, false);
        if (item?.numeric_unit === 'Phone number input') {
          const res = testMobileNumber(item?.content_note);
          res === true && (item.step_complete = 1);
        } else if (item?.numeric_unit === 'Email input') {
          const res = testEmail(item?.content_note);
          res === true && (item.step_complete = 1);
        } else {
          item.step_complete = 1;
        }
        // item.step_complete = 1;
      }

      if (res.success) {
        return true;
      } else {
        return false;
      }
    } catch (error) {
      return false;
    }
  };

  React.useEffect(() => {
    setlocaldbnotes(item?.notes?.workorder_workflow_step_notes);
    setWorkOrderAttachments(item?.attachment_list);
  }, [item?.notes?.workorder_workflow_step_notes, item?.attachment_list]);

  const PostAttachmentMedia = async (data, type) => {
    if (!data?.uri) {
      return;
    }
    const conpanyId = await getUserFromStorageAsync('companyId');
    const fileName = data?.uri ? data?.uri.split('/').pop() : '';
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
      isConnected: internetConnection,
    };
    const ifFileExists = await checkWorkOrderAttachmentExists(
      inpObj.reference_id,
      inpObj.filename,
    );
    if (ifFileExists) {
      Alert.alert('File Already Exsits!');
      return;
    } else {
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
        // thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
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
    }
    // Execute in background
  };

  const takePicture = async photo => {
    if (photo) {
      try {
        const uri = photo.path;
        const base64Compressed = await compressImagefun(uri);
        const base64Original = await originalImageCompressFun(uri);
        const reqBody = {
          ...photo,
          base64: base64Original?.base64_original,
          base64Compressed: base64Compressed?.base64,
          uri: photo.path,
        };

        await PostAttachmentMedia(reqBody, DocumentPickerTabs.IMAGE);
        setcameraModalVisible(false);
      } catch (error) {}
    }
  };

  const handleStartRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        setRecVideo(true);
        await cameraRef.current.startRecording({
          flash: 'off',
          onRecordingError: error => {
            setRecVideo(false);
          },
          onRecordingFinished: video => {
            handleMediaCaptured(video, 'video');
            setRecVideo(false);
          },
        });
      } catch (error) {
        setRecVideo(false);
      }
    }
  };

  const handleMediaCaptured = async (video, type) => {
    if (type === 'video') {
      try {
        const uri = video.path;
        const fileInfo = await RNFS.stat(uri);
        const fileSizeInBytes = fileInfo.size;

        const maxFileSize = 20 * 1024 * 1024;
        if (fileSizeInBytes > maxFileSize) {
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
        });
        const base64Compressed = await RNFS.readFile(compressedUri, 'base64');

        const data = {
          base64Original: base64Original,
          base64Compressed: base64Compressed,
          base64: base64Original,
          uri: uri,
        };
        await PostAttachmentMedia(data, DocumentPickerTabs.VIDEO);
      } catch (error) {}
    }
  };

  const stopRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        await cameraRef.current.stopRecording();
        setRecVideo(false);
      } catch (error) {}
    }
  };
  const showPdfFun = async data => {
    FileViewer.open(data.original_file_path)
      .then(() => {})
      .catch(error => {});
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

    if (
      checkStepRules({
        item: item,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: item?.type === ContentTypes.CHECKBOX ? false : true,
        isConnected: isConnected,
      })
    ) {
      await updateStepComplete(item?.workorder_step_id, false);
      if (item?.numeric_unit === 'Phone number input') {
        const res = testMobileNumber(item?.content_note);
        res === true && (item.step_complete = 1);
      } else if (item?.numeric_unit === 'Email input') {
        const res = testEmail(item?.content_note);
        res === true && (item.step_complete = 1);
      } else {
        item.step_complete = 1;
      }
      // item.step_complete = 1;
    }
    setContentState(true);
    setWorkOrderAttachments(item?.attachment_list);
    setSelectedDocPickerModalVisible(false);
    await backwardworkflowfun(item, true);
    await PostAttachMediaAsync(inpObj);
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

  const handlenoteImageFun = async (
    img,
    item,
    localfileattachmentscompressed,
    localfileattachmentsoriginal,
    conpanyId,
  ) => {
    item?.attachment_list?.push(img);
    setWorkOrderAttachments(item?.attachment_list);
    if (
      checkStepRules({
        item: item,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: item?.type === ContentTypes.CHECKBOX ? false : true,
        isConnected: isConnected,
      })
    ) {
      await updateStepComplete(item?.workorder_step_id, false);
      if (item?.numeric_unit === 'Phone number input') {
        const res = testMobileNumber(item?.content_note);
        res === true && (item.step_complete = 1);
      } else if (item?.numeric_unit === 'Email input') {
        const res = testEmail(item?.content_note);
        res === true && (item.step_complete = 1);
      } else {
        item.step_complete = 1;
      }
      // item.step_complete = 1;
    }
    item.resallowAttachment = true;
    setContentState(true);
    setcameraModalVisible(false);
    setvideoModalVisible(false);
    setcameraLoading(false);
    executeInBackground(
      item,
      img,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId,
    );
    await backwardworkflowfun(item, true);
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

  const handleTextChange = (inpttext, newitem, inputType) => {
    console.log(inpttext,"handleTextChange999t")
    console.log(newitem,'handleTextChange999t')
    console.log(inputType,'handleTextChange999t')
    let input = inpttext;
    setGenericFieldError({
      phoneNumber: '',
      email: '',
    });
    if (newitem?.numeric_unit === 'Phone number input') {
      const cleaned = inpttext.replace(/\D/g, '');

      if (cleaned.length <= 3) {
        input = cleaned;
      } else if (cleaned.length <= 6) {
        input = `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
      } else {
        input = `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(
          6,
          cleaned.length,
        )}`;
      }
    }
    if (
      newitem?.numeric_type === 'General Fields' &&
      newitem?.numeric_unit === 'Max/Min input'
    ) {
      const parts = (newitem?.content_note || '').split('-');

      if (inputType === 'min') {
        input = `${input}-${parts[1] || ''}`;
      } else if (inputType === 'max') {
        input = `${parts[0] || ''}-${input}`;
      }
    }

    newitem.content_note = input;
    setText(input);
  };

  const debouncedAddInputFunction = async (item, text, extra) => {
    if (item?.content_note === null) {
      return;
    }
    let errors = false;
    let input = text;

    if (item?.content_note?.trim() === '') {
      item.content_note = '';
      input = '';
    }
    if (
      item?.numeric_type === 'General Fields' &&
      item?.numeric_unit === 'Phone number input'
    ) {
      if (input.length > 12) {
        input = input.slice(0, 12);
        item.content_note = input;
      }
      const phoneRegex =
        /^(?:\+\d{1,2}\s?)?(?:\d{1,3}[-\s]?)?(?:\(\d{3}\)|\d{3})[-\s]?\d{3}[-\s]?\d{4}$/;

      if (input.trim() !== '' && !phoneRegex.test(input)) {
        setGenericFieldError(prev => ({
          ...prev,
          phoneNumber: inputErrors?.phoneNumberInput,
        }));
        errors = false;
        input = '';
      } else {
        setGenericFieldError(prev => ({
          ...prev,
          phoneNumber: '',
        }));
        errors = false;
        // input = formatPhoneNumber(input);
      }
    }
    if (
      item?.numeric_type === 'General Fields' &&
      item?.numeric_unit === 'Email input'
    ) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (input.trim() !== '' && !emailRegex.test(input)) {
        setGenericFieldError(prev => ({
          ...prev,
          email: inputErrors?.emailInput,
        }));
        errors = false;
        input = '';
      } else {
        setGenericFieldError(prev => ({
          ...prev,
          email: '',
        }));
        errors = false;
      }
    }
    if (
      item?.numeric_type === 'General Fields' &&
      item?.numeric_unit === 'Max/Min input'
    ) {
      const parts = (item?.content_note || '').split('-');
      const min = parseFloat(parts[0]);
      const max = parseFloat(parts[1]);

      if (extra === 'min' && parts[1]?.trim()?.length <= 0) {
        maxInputRef.current?.focus();
      }
      if (extra === 'max' && parts[0]?.trim()?.length <= 0) {
        minInputRef.current?.focus();
      }
      if (parts[0]?.trim()?.length > 0 && parts[1]?.trim()?.length > 0) {
        if (max < min) {
          setShowMessage('Max value must be greater than min value.');
          setMessageModalVisible(true);
          return;
        }
      }
    }

    if (errors === false) {
      // const uuidNo = await generateUuidGlobal();
      // await addinputFunction(item, input, extra, uuidNo);
           console.log(debounceTimer, 'debounceTimer999t');
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(async () => {
            const uuidNo = await generateUuidGlobal();
            addinputFunction(item, text, extra, uuidNo);
          }, 5000);
    }
  };

  const refreshnewEquipment = equipment => {
    setaddedEquipment(equipment?.data);
  };
  // const startListening = async () => {
  //   try {
  //     await Voice.start('en-US');
  //   } catch (e) {}
  // };

  // const recognizeTextFromImage = async (path, item2) => {
  //   try {
  //     const recognizedText2 = await TextRecognition.recognize(path);
  //     setText(recognizedText2.text);
  //     item2.content_note = recognizedText2.text;
  //     addinputFunction(item2, item2.content_note, '');
  //   } catch (err) {
  //     setText('');
  //   }
  //   setProgress(0);
  //   progress;
  // };

  // const recognizeFromCamera = async (item3, options = defaultPickerOptions) => {
  //   try {
  //     const image = await ImagePicker.openCamera(options);
  //     await recognizeTextFromImage(image.path, item3);
  //     setImgSrc({uri: image.path});
  //     imgSrc;
  //   } catch (err) {
  //     if (err.message !== Strings.USERCALLEDIMGSECTION) {
  //     }
  //   }
  // };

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
        },
        error => {},
      );
    });
  }, []);

  const addinputFunction = async (inputitem, addInput, inputFrom, uuidNO) => {
    try {
      if (inputFrom === 'dropdown') {
        inputitem.choice_result = addInput;
      }
      await new Promise(async (resolve, reject) => {
        await UpdateWorkorderstep({
          workorder_step_id: inputitem.workorder_step_id,
          workorder_id: sono,
          workorder_workflow_id: inputitem.work_order_workflow_id,
          content_note: inputFrom === 'dropdown' ? '' : addInput,
          choice_result: inputFrom === 'dropdown' ? addInput : '',
          uuid_id: uuidNO,
        });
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

        // const shouldValidate =
        //   inputitem?.numeric_unit !== 'Max/Min input' ||
        //   (inputitem?.numeric_type === 'General Fields' &&
        //     inputitem?.numeric_unit === 'Max/Min input' &&
        //     (() => {
        //       const parts = (inputitem?.content_note || '').split('-');
        //       return (
        //         parts[0]?.trim()?.length > 0 && parts[1]?.trim()?.length > 0
        //       );
        //     })());

        const uuidNo = await generateUuidGlobal();
        let shouldMarkComplete;
        if (
          item?.numeric_unit === 'Phone number input' ||
          item?.numeric_unit === 'Email input'
        ) {
          let isValid = true;

          if (item?.numeric_unit === 'Phone number input') {
            isValid = testMobileNumber(inputitem?.content_note);
          } else if (item?.numeric_unit === 'Email input') {
            isValid = testEmail(inputitem?.content_note);
          }
          const hasContent = item?.content_note?.trim()?.length > 0;

          shouldMarkComplete = hasContent
            ? isValid
              ? NonRequiredStepRules(item)
              : false
            : NonRequiredStepRules(item);
        } else if (
          item?.numeric_type === 'General Fields' &&
          item?.numeric_unit === 'Max/Min input'
        ) {
          const parts = (item?.content_note || '').split('-');
          const hasBothParts =
            parts[0]?.trim()?.length > 0 && parts[1]?.trim()?.length > 0;

          shouldMarkComplete = hasBothParts
            ? NonRequiredStepRules(item)
            : false;
        } else {
          shouldMarkComplete = NonRequiredStepRules(item);
        }

        if (shouldMarkComplete) {
          await updateStepComplete(item?.workorder_step_id, false, uuidNo);
          item.step_complete = 1;
          setSoftRelaodCheck(!softRelaodCheck);
          await backwardworkflowfun(item, true);
        } else {
          await updateStepComplete(item?.workorder_step_id, true, uuidNo);
          item.step_complete = 0;
          setSoftRelaodCheck(!softRelaodCheck);
          await backwardworkflowfun(item, false);
        }

        // if (NonRequiredStepRules(item)) {
        //   updateStepComplete(item?.workorder_step_id, false, uuidNo);
        //   item.step_complete = 1;
        //   setSoftRelaodCheck(!softRelaodCheck);
        //   await backwardworkflowfun(item);
        // } else {
        //   updateStepComplete(item?.workorder_step_id, true, uuidNo);
        //   item.step_complete = 0;
        //   setSoftRelaodCheck(!softRelaodCheck);
        //   await backwardworkflowfun(item);
        // }

        // } else if (!addInput) {
        //   updateStepComplete(item?.workorder_step_id, true, uuidNo);
        //   item.step_complete = 0;
        //   setSoftRelaodCheck(!softRelaodCheck);
        //   await backwardworkflowfun(item);
        // }
      });
    } catch (error) {}
  };

  const selectedSeperateTimeFun = date => {
    const formattedTime = moment(date).format('hh:mm A');

    item.content_note = formattedTime;
    setSelectedSepTime(date);

    addinputFunction(item, formattedTime, '');
    setSeperateTimeModalIsVisible(false);
  };

  const handleRadioButtonPress = async choiceId => {
    const uuidNo = await generateUuidGlobal();
    const isAlreadySelected = selectedYesNoChoiceId === choiceId;
    setSelectedYesNoChoiceId(isAlreadySelected ? '' : choiceId);
    addinputFunction(
      item,
      isAlreadySelected ? '' : choiceId,
      'dropdown',
      uuidNo,
    );
  };

  const handleRadioYesNoButtonPress = async choiceId => {
    const uuidNo = await generateUuidGlobal();
    const isAlreadySelected = selectedYesNoChoiceId === choiceId;
    setSelectedYesNoChoiceId(isAlreadySelected ? '' : choiceId);
    await addinputFunction(
      item,
      isAlreadySelected ? '' : choiceId,
      'dropdown',
      uuidNo,
    );
  };

  const removeNoteForStep = async (
    noteId,
    WorkOrderWorkflowId,
    workOrderStepId,
  ) => {
    const afterDeleteNote = localdbnotes.filter(note => {
      const condition = !(
        (note.id ? note.id.toString() : note.note_id.toString()) ===
          noteId.toString() &&
        note.workorder_workflow_id === WorkOrderWorkflowId &&
        note.workorder_step_id === workOrderStepId
      );
      return condition;
    });

    const updatedNotes = item?.notes?.workorder_workflow_step_notes.filter(
      note =>
        !(
          (note.id ? note.id.toString() : note.note_id.toString()) ===
            noteId.toString() &&
          note.workorder_workflow_id === WorkOrderWorkflowId &&
          note.workorder_step_id === workOrderStepId
        ),
    );
    item.notes.workorder_workflow_step_notes = updatedNotes;

    if (item?.note_required === true) {
      await updateStepComplete(item?.workorder_step_id, true);
      item.step_complete = 0;
    } else {
      item.step_complete = 0;
    }
    setlocaldbnotes(afterDeleteNote);
    setIsNoteDeleteState(true);
    // forwardworkflowfun(it);
    await backwardworkflowfun(item, false);
  };

  const deleteAttachment = useCallback(
    async attachId => {
      const currentIndex = workOrderAttachments.findIndex(
        item =>
          item?.attachment_id?.toString() === attachId.toString() ||
          item?.id?.toString() === attachId.toString(),
      );

      const afterDeleteNote = workOrderAttachments.filter(item =>
        item?.attachment_id
          ? item.attachment_id.toString() !== attachId.toString()
          : item?.id?.toString() !== attachId.toString(),
      );

      const updatedNotes =
        item?.attachment_list.filter(item =>
          item?.attachment_id
            ? item.attachment_id.toString() !== attachId.toString()
            : item?.id?.toString() !== attachId.toString(),
        ) || [];

      item.attachment_list = [...updatedNotes];

      if (item?.image_required === true && item.attachment_list?.length === 0) {
        await updateStepComplete(item?.workorder_step_id, true);
        item.step_complete = 0;
      }

      if (item?.attachment_list?.length === 0) {
        setShowWoListModal(false);
        setActiveAttachment(null);
      } else {
        const nextIndex =
          currentIndex >= afterDeleteNote.length
            ? currentIndex - 1
            : currentIndex;
        setActiveAttachment(nextIndex);
      }

      setWorkOrderAttachments([...afterDeleteNote]);
      // await forwardworkflowfun(it);
      await backwardworkflowfun(item, false);
    },
    [workOrderAttachments],
  );

  const showWoListFun = flag => {
    flag ? setShowWoListModal(true) : setShowWoListModal(false);
  };

  const renderWorkFlowAttachments = () => {
    return (
      <View style={ChildrenworkflowStyles.attachmentView}>
        <View key={workOrderAttachments}>
          <WorkFlowAttachments
            showwoListModal={showwoListModal}
            key={workOrderAttachments}
            media={workOrderAttachments}
            route={route}
            showPdfFun={showPdfFun}
            showWoListFun={showWoListFun}
            deleteAttachment={deleteAttachment}
            activeAttachment={activeAttachment}
          />
        </View>
      </View>
    );
  };

  const editNoteForStepSoftReload = async (
    target,
    reference_id,
    reference_type,
    newContent,
  ) => {
    item.notes.workorder_workflow_step_notes[0] = internetConnection
      ? newContent
      : target;

    setSelectedNoteId2(target?.note_id ? target?.note_id : target);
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

    if (
      checkStepRules({
        item: item,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: item?.type === ContentTypes.CHECKBOX ? false : true,
        isConnected: isConnected,
      })
    ) {
      await updateStepComplete(item?.workorder_step_id, false);
      if (item?.numeric_unit === 'Phone number input') {
        const res = testMobileNumber(item?.content_note);
        res === true && (item.step_complete = 1);
      } else if (item?.numeric_unit === 'Email input') {
        const res = testEmail(item?.content_note);
        res === true && (item.step_complete = 1);
      } else {
        item.step_complete = 1;
      }
      // item.step_complete = 1;
    }
    await backwardworkflowfun(item, true);
  };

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
    item.content_note = date.toLocaleDateString();
    setText(date.toLocaleDateString());
    addinputFunction(item, date.toLocaleDateString(), '');
    setIsLocalDateTimeVisible(false); // Close the date picker modal
  };

  const handleDateClear = () => {
    item.content_note = '';
    setText('');
    addinputFunction(item, '', '');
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
    setSelectedStartTime(date);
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
    setSelectedEndTime(date);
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

  const selectedMonthDayYear = (allDays, day, month, year) => {
    let stringify;

    if (item?.numeric_unit === 'Month/Day/Year') {
      stringify = `${month}/${day}/${year}`;
    } else if (item?.numeric_unit === 'Day/Month/Year') {
      stringify = `${day}/${month}/${year}`;
    } else if (
      item?.numeric_unit === 'Day of the week' ||
      item?.numeric_unit === 'Day of the week selection'
    ) {
      stringify = `${day}`;
    } else if (item?.numeric_unit === 'Month') {
      stringify = `${month}`;
    } else if (item?.numeric_unit === 'Month/Year') {
      stringify = `${month}/${year}`;
    } else if (item?.numeric_unit === 'Year') {
      stringify = `${year}`;
    } else if (item?.numeric_unit === 'Day') {
      stringify = `${allDays}`;
    }

    item.content_note = stringify;
    addinputFunction(item, stringify, '');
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
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text>{i.label}</Text>
      </View>
    );
  };

  const renderDaysOfMonth = (i, index) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text>{i.label}</Text>
      </View>
    );
  };
  const renderMonth = (i, index) => {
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
    const isValidField =
      textObj?.constructor?.name === 'PDFTextField' ||
      textObj?.constructor?.name === 't';

    if (!isValidField) return;

    const updatedText = field_values
      ?.find(item => item?.uuid === textName)
      ?.value?.toString();

    textObj.setText(updatedText); // Update the text field value

    // Ensure the text field remains editable
    textObj.enableEditing();
  };

  const HandleUpdateCheckBox = useCallback(
    (checkBoxObj, checkBoxName, field_values) => {
      if (!checkBoxObj || !field_values) return;

      const isValidCheckBox =
        checkBoxObj.constructor?.name === 'PDFCheckBox' ||
        checkBoxObj.constructor?.name === 't';

      if (!isValidCheckBox) return;

      const matchedItem = field_values?.find(
        item => item?.uuid === checkBoxName,
      );

      if (matchedItem?.value === 'Checked') {
        checkBoxObj.check(); // Check the checkbox
      } else {
        checkBoxObj.uncheck(); // Uncheck if not checked
      }

      // Ensure the checkbox remains editable
      checkBoxObj.enableEditing();
    },
    [],
  );
  const Handledropdown = useCallback(
    (checkBoxObj, checkBoxName, field_values) => {
      if (!checkBoxObj || !field_values) return;

      const isValidCheckBox =
        checkBoxObj.constructor?.name === 'PDFDropdown' ||
        checkBoxObj.constructor?.name === 't';

      if (!isValidCheckBox) return;

      const matchedItem = field_values?.find(
        item => item?.uuid === checkBoxName,
      );

      checkBoxObj.select(matchedItem.value);
    },
    [],
  );

  const onFormSubmit = (
    stepId,
    woworkflowId,
    workFlowId,
    wostepid,
    selectedstep,
  ) => {
    setLoading(true);

    setTimeout(async () => {
      try {
        const response = await getPdfmapping_fields(
          sono,
          stepId,
          woworkflowId,
          workFlowId,
        );

        if (!response?.success || !response?.data?.length) {
          return;
        }

        const folderName = 'ninepack';
        const item = response.data[0];
        const externalDir = RNFS.ExternalDirectoryPath;
        const folderPath = `${externalDir}/${folderName}`;

        const originalFileName = 'original_' + item.name;
        const originalFilePath = `${folderPath}/${originalFileName}`;

        // const newFileName = 'original_' + `${wostepid}_${item.name}`;

        const newFileName = 'original_' + `${wostepid}_${item.name}`;
        const newFilePath = `${folderPath}/${newFileName}`;

        const originalExists = await RNFS.exists(originalFilePath);
        if (!originalExists) {
          console.warn(`Original file does not exist: ${originalFilePath}`);
          return;
        }
        const newFileExists = await RNFS.exists(newFilePath);
        if (!newFileExists) {
          // await RNFS.unlink(newFilePath); // Remove the existing file
          const originalBase64 = await RNFS.readFile(
            originalFilePath,
            'base64',
          );
          await RNFS.writeFile(newFilePath, originalBase64, 'base64');
        }
        const existingPdfDoc = await PDFDocument.load(
          await RNFS.readFile(newFilePath, 'base64'),
        );
        const form = existingPdfDoc.getForm();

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
              } else if (fieldType === 'PDFDropdown') {
                Handledropdown(
                  form.getDropdown(fieldName),
                  fieldName,
                  item?.field_values,
                );
              }

              const acroField = field.getAcroField();
              acroField.setFlag('ReadOnly', false);
            } catch (error) {
              // Handle field errors if needed
            }
          });
        }

        const updatedPdfBytes = await existingPdfDoc.save({
          useObjectStreams: false,
          defaultUpdateAppearances: true,
        });

        const updatedPdfBase64 =
          Buffer.from(updatedPdfBytes).toString('base64');
        await RNFetchBlob.fs.writeFile(newFilePath, updatedPdfBase64, 'base64');

        SubNavigation({
          to: PDFCOMVIEW,
          navigation: navigation,
          params: {
            filePath: newFilePath,
            workorder: sono,
            workflow_step_id: stepId,
            workorder_workflow: woworkflowId,
            workflow_id: workFlowId,
            item: selectedstep,
          },
        });
      } catch (error) {
        console.error('Error in onFormSubmit:', error);
      } finally {
        setLoading(false);
      }
    }, 500);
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
              [
                workorderId ? workorderId : 0,
                workorder_workflow_id ? workorder_workflow_id : 0,
              ],
              (_, results) => resolve(results.rows.raw()),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step WHERE workflow_step_id = ?',
              [step ? step : 0],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM assignment WHERE technician_code = ?',
              [techCode ? techCode : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0)); // Contact found
                } else {
                  resolve(null); // No contact found, resolve with null instead of rejecting
                }
              },
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM sponsor WHERE sponsor_id = ?',
              [sponsor_id ? sponsor_id : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0)); // Contact found
                } else {
                  resolve(null); // No contact found, resolve with null instead of rejecting
                }
              },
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
              [workOrder.customer_id ? workOrder.customer_id : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0)); // Contact found
                } else {
                  resolve(null); // No contact found, resolve with null instead of rejecting
                }
              },
              error => reject(error),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM contact WHERE contact_id = ?',
              [workOrder.contact_id ? workOrder.contact_id : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0));
                } else {
                  resolve(null);
                }
              },
              error => reject(error),
            );
          });
        }),
      ]);

      const [choicesRes, noteSummary] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step_choice WHERE workflow_id = ?',
              [workflow_id ? workflow_id : 0],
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
              [workorderId ? workorderId : 0],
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
      const equipmentData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT e.*
             FROM work_order_workflow wow
             INNER JOIN equipment e ON wow.equipment_id = e.equipment_id
             WHERE wow.work_order_workflow_id = ? 
             LIMIT 1`,
            [workorder_workflow_id],
            (_, result) => {
              if (result.rows.length > 0) {
                resolve(result.rows.item(0));
              } else {
                resolve(null);
              }
            },
            error => reject(error),
          );
        });
      });

      let stepp = workflowSteps.find(item => item.workflow_step_id === step);
      let master_form = stepp['master_form'];
      let masterformArr = JSON.parse(master_form);

      const mappingsFields = [];
      for (let master_form_id of masterformArr) {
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
            case 'equipment':
              fieldValue = equipmentData?.[field.field_name] ?? null;
              break;
            case 'workflow':
              let masterFieldName = '';
              // if (
              //   ['Yes', 'No', 'Selections Only'].includes(field.step_type_field)
              // )
              // {
              //   masterFieldName = field.field_name;
              // } else {
              //   masterFieldName = field.name;
              // }
              masterFieldName = field.name;
              const matchedStep = workflowSteps.find(step => {
                let masterformArr = [];
                try {
                  if (typeof step.master_form_field === 'string') {
                    masterformArr = JSON.parse(step.master_form_field);
                  } else if (Array.isArray(step.master_form_field)) {
                    masterformArr = JSON.parse(step.master_form_field);
                  } else if (
                    typeof step.master_form_field === 'object' &&
                    step.master_form_field !== null
                  ) {
                    // Already an object but not in an array
                    masterformArr = [step.master_form_field];
                  }
                } catch (e) {}
                return (
                  Array.isArray(masterformArr) &&
                  masterformArr.some(f => f.field_name === masterFieldName)
                );
              });

              const stepId = matchedStep ? matchedStep.workflow_step_id : null;
              const woStep = workOrderWorkflowStep.find(
                step => step.workflow_step_id === stepId,
              );
              if (matchedStep) {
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
                  fieldValue = note?.note;
                } else if (field.step_type === 'Check Box') {
                  fieldValue = woStep?.step_complete === 1 ? 'Checked' : '';
                } else if (
                  ['Yes', 'No', 'Selections Only'].includes(
                    field.step_type_field,
                  )
                ) {
                  let choices;
                  // if (['Yes', 'No'].includes(field?.step_type_field)) {
                  //   choices = choicesRes.find(
                  //     choic =>
                  //       choic.workflow_step_id === stepId &&
                  //       choic.response === field?.step_type_field,
                  //   );
                  // } else {
                  choices = choicesRes.find(
                    choic =>
                      choic.workflow_step_id === stepId &&
                      choic.workflow_step_choice_id ===
                        Number(woStep.choice_result),
                  );

                  // }
                  if (woStep && choices) {
                    if (['Yes', 'No'].includes(field.step_type_field)) {
                      if (
                        choices &&
                        field.step_type_field === choices.response
                      ) {
                        fieldValue = 'Checked';
                      } else {
                        fieldValue = '';
                      }
                    } else {
                      fieldValue = choices ? choices.response : '';
                    }
                  }
                }
                break;
              }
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
        } catch (error) {}
      }

      return {success: true, data: mappingsFields};
    } catch (error) {
      return {success: false, data: {}, reason: error.message};
    }
  }

  //adding note common function for navigation
  const handleAddnoteSubNavigation = ({
    route,
    localdbnotes,
    navigation,
    sono,
    item,
    addNoteForStepSoftReload,
    setNoteState,
  }) => {
    SubNavigation({
      to: ADDEDITNOTE,
      params: {
        ...route.params,
        item: localdbnotes,
        flag: false, // Add flag: true to params
        isDetailsNotes: true,
        navigateTwoStop: true,
        handleDetailsSelectedNoteId: null,
        newFigmaScreens: newFigmaScreens.NotesScreenVersion,
        when: () => {},
        isWorkflows: true,
        isWorkflowsAdd: true,
        sono: sono,
        i: item,
        customerName: 'WorkflowStep',
        addNoteForStepSoftReload: addNoteForStepSoftReload,
      },
      navigation: navigation,
    });
    setNoteState(false);
  };

  const handleNoteModalToggle = item => {
    setNoteModalVisible(prev => !prev);
    setselectedWorkflowstepItem(item);
  };

  const handleNoteEditPress = item => {
    setNoteModalVisible(prev => !prev);
    setselectedWorkflowstepItem(item?.notes?.workorder_workflow_step_notes[0]);
    setNoteState(true);
  };

  const HandleAttachmentDeleteModal = item1 => {
    setDeleteModal(true);
    setAttachmentItem(item1);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };

  const getWorkflowById = workflow_id => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM work_flows WHERE workflow_id = ?',
          [workflow_id],
          (txSelect, results) => {
            if (results.rows.length > 0) {
              resolve(results.rows.item(0));
            } else {
              resolve(null);
            }
          },
          (txError, error) => {
            reject(error);
          },
        );
      });
    });
  };

  const getWorkorderworkflowById = workflow_id => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM work_order_workflow WHERE workflow_id = ?',
          [workflow_id],
          (txSelect, results) => {
            if (results.rows.length > 0) {
              const workflowData = results.rows.item(0);

              resolve(workflowData);
            } else {
              resolve(null);
            }
          },
          (txError, error) => {
            console.error(
              `Error executing query for workflow ID: ${workflow_id}`,
              error,
            );
            reject(error); // Reject with error
          },
        );
      });
    });
  };

  const handleYesNoPress = async (obj, item) => {
    const uuidNo = await generateUuiduuidv4();
    handleRadioYesNoButtonPress(obj.choice_id, uuidNo);
    if (obj.response === 'Yes' || obj.response === 'No') {
      setSelectedYesNoResponse(obj.response);
      insertWorkFlowForYes(obj.choice_id);
    } else {
      setremoveUuid(uuidNo);
      setremoveStepChoice(item.step_choice);
      setremoveautomationWfModal(true);
    }
  };

  const removeAutomationWorkFlows = async (removeItem, uuidNo) => {
    setIsRemoving(true);
    const yesOnly = removeItem.filter(item => item.response === 'Yes');

    const removingWorkflowIds = yesOnly
      .map(item => item.response_workflow_id)
      .filter(Boolean) // removes null/undefined/empty strings
      .flatMap(id => id.split(',').map(i => i.trim()));

    if (removingWorkflowIds?.length === 0) {
      Alert.alert('No workflows found to delete.');
      return;
    }

    const woWfRecords = await Promise.all(
      removingWorkflowIds.map(id => getWorkorderworkflowById(id)),
    );

    let updatedWorkflows = [...workflows];

    for (const workflowId of removingWorkflowIds) {
      const matchingRecord = woWfRecords.find(
        record => String(record.workflow_id) === String(workflowId),
      );

      if (matchingRecord) {
        const workOrderWorkflowId = matchingRecord.work_order_workflow_id;

        await deleteWorkFlowAsync(
          workflowId,
          workOrderWorkflowId,
          sono,
          uuidNo,
          isConnected,
        );

        updatedWorkflows = updatedWorkflows.filter(
          item =>
            item.work_order_workflow_id.toString() !==
            workOrderWorkflowId.toString(),
        );

        await deleteWorkorderWorkflowBasedOnId(workOrderWorkflowId, 0, false);
      } else {
      }
    }
    setremoveautomationWfModal(false);
    setIsRemoving(false);
    setworkflows(updatedWorkflows);
  };

  const processWorkflowRecords = (workflowRecords, workflows) => {
    const uniqueRecords = workflowRecords.filter(
      record =>
        !workflows.some(
          workflow => workflow.workflow_id === record.workflow_id,
        ),
    );

    if (uniqueRecords.length === 0) {
      return false;
    }

    uniqueRecords.forEach(record => {});

    return uniqueRecords;
  };
  const insertWorkFlowForYes = async choiceId => {
    setwfAddYesNoLoading(true);
    try {
      let workFlowsString = await getResponseWorkflow(choiceId);
      const workflowIds = workFlowsString
        ? workFlowsString[0].response_workflow_id
            .split(',')
            .map(id => id.trim())
            .filter(id => id)
        : '';
      const workflowRecords = await Promise.all(
        workflowIds.map(id => getWorkflowById(id)),
      );

      const wfFilterRecords = processWorkflowRecords(
        workflowRecords,
        workflows,
      );
      wfFilterRecords && setShowYesModal(true);

      let request_body = {
        device_local_db_id: 2,
        device_id: 12,
        action: 'post',
        uuid: await generateUuid(),
        reference_type: notesTagsTypes.work_order_work_flow,
        data: {
          workorder_id: sono,
          workflows: [],
          line_numbers: [],
        },
      };

      wfFilterRecords.forEach(workflow => {
        request_body.data.workflows.push({
          workflow_id: workflow.workflow_id,
          label: workflow.workflow_name || '',
          note: workflow.note,
          line_number: workflow.line_number,
        });
      });

      const transId = await getTransactionIdFun(request_body?.uuid);

      if (isConnected) {
        const response = await workflowApiCall(
          request_body,
          request_body?.uuid,
          isConnected,
          transId,
        );

        if (response?.success === true) {
          const result = await insertWorkflowData(
            response?.workflow?.workflowData,
            response?.workflow?.workflowData,
          );

          setworkflows(prev => {
            const lastLineNumber =
              prev.length > 0
                ? Math.max(...prev.map(wf => wf?.line_number || 0))
                : 0;

            const updatedNewWorkflows = result?.updatedWorkflows?.map(
              (wf, index) => ({
                ...wf,
                line_number: lastLineNumber + index + 1,
              }),
            );

            return [...prev, ...updatedNewWorkflows];
          });

          setwfAddYesNoLoading(false);
          return result;
        }
      } else {
        const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
        const result = await addWorkflowSummaryFromUuid(
          request_body,
          {id: techcode, sponsor: loggedInSponsor},
          sono,
          selOptions,
        );

        await Promise.all(
          result?.workflowData.map(async workflowData => {
            try {
              const addedWorkflow = await woFlowResponse(
                sono,
                workflowData?.work_order_workflow_id,
              );
              if (addedWorkflow?.length > 0) {
                updatedWorkflows.push(addedWorkflow[0]);
              }
            } catch (err) {
              console.error('Offline workflow error:', err);
            }
          }),
        );

        setwfAddYesNoLoading(false);
        return result;
      }
    } catch (err) {
      setwfAddYesNoLoading(false);
      throw err;
    }
  };

  const getResponseWorkflow = async workflow_step_choice_id => {
    return new Promise((resolve, reject) => {
      try {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT response_workflow_id FROM workflow_step_choice WHERE workflow_step_choice_id = ?',
            [workflow_step_choice_id],
            (txSelect, results) => {
              const data = [];
              for (let i = 0; i < results.rows.length; i++) {
                data.push(results.rows.item(i));
              }

              resolve(data);
            },
            (txError, error) => {
              reject(error);
            },
          );
        });
      } catch (err) {
        reject(err);
      }
    });
  };
  return (
    <View
      key={item?.workorder_step_id}
      pointerEvents={jobStatus === 'Completed' ? 'none' : 'auto'}
      style={{
        width: '100%',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
      }}>
      <View
        key={item?.workorder_step_id}
        style={{
          width: '100%',
        }}>
        {ContentTypes.CONTENT_TYPE === item.type ? (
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
                        style={ChildSerisStepsStyles.nameTextView(orientation)}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.step_required && (
                            <Text
                              style={ChildrenworkflowStyles.required(fontSize)}>
                              {' '}
                              *
                            </Text>
                          )}
                        </Text>
                      </View>
                      {/* <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View> */}
                    </View>
                  </View>
                </View>

                <View style={ChildrenworkflowStyles.nameStyle}>
                  {item?.step_required ? (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {item.attachment_list.length === 0 ? (
                        <View style={WorkFlowStyles.userIconView}>
                          <Image
                            source={REQ_IMG}
                            style={WorkFlowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={WorkFlowStyles.userIconView}>
                          <Image
                            source={REQ_IMAGE}
                            style={
                              item.attachment_list.length > 0
                                ? WorkFlowStyles.usericonadd(iconSize)
                                : WorkFlowStyles.usericon(iconSize)
                            }
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={handleAttachModal}>
                      {(item.attachment_list.length, '')}
                      {item.attachment_list.length === 0 ? (
                        <View style={WorkFlowStyles.userIconView}>
                          <Image
                            source={USER_ICON}
                            style={WorkFlowStyles.usericon(iconSize)}
                          />
                        </View>
                      ) : (
                        <View style={WorkFlowStyles.userIconView}>
                          <View style={WorkFlowStyles.userIconView}>
                            <Image
                              source={GALLERY}
                              style={WorkFlowStyles.usericonadd(iconSize)}
                            />
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  )}
                  <View>
                    {localdbnotes?.length === 0 ? (
                      <TouchableOpacity
                        onPress={() => handleNoteModalToggle(item)}>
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
                        onPress={() => handleNoteEditPress(item)}>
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
                    // disabled={
                    //   checkStepRules({item: item, isConnected: isConnected}) ===
                    //   true
                    //     ? true
                    //     : false
                    // }
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {item?.step_complete === 1 ? (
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
                      <WorkflowNoteItem
                        item={item}
                        params={route.params}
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
                        sono={sono}
                        isEdited={true}
                      />
                    )}
                    keyboardShouldPersistTaps="always"
                  />
                </View>
              </View>
            ) : (
              ''
            )}

            <ScrollView>
              {renderWorkFlowAttachments()}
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
                              onPress={() => NavigateToImage(it)}
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(it)
                              }>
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
        ) : ContentTypes.NUMERIC === item.type ? (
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
                        style={ChildSerisStepsStyles.nameTextView(orientation)}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.step_required && (
                            <Text
                              style={ChildrenworkflowStyles.required(fontSize)}>
                              {' '}
                              *
                            </Text>
                          )}
                        </Text>
                      </View>
                      {/* <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View> */}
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
                  <View>
                    {localdbnotes?.length === 0 ? (
                      <TouchableOpacity
                        onPress={() => handleNoteModalToggle(item)}>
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
                        onPress={() => handleNoteEditPress(item)}>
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
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {item?.step_complete === 1 ? (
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
                Content : {item?.numeric_type} {item?.numeric_unit}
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
                (item?.numeric_unit === 'Day of the week selection' ||
                  item?.numeric_unit === 'Day of the week') && (
                  <View>
                    <View>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                        }}></View>

                      <TouchableOpacity
                        onPress={() => setCalendarModalVisible(true)}>
                        <View
                          style={{
                            height: 37,
                            width: (WINDOWWIDTH * 90) / 100,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            borderColor: '#ccc',
                            borderRadius: 8,
                          }}>
                          <Text
                            style={{
                              marginHorizontal: 10,
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            {item?.content_note
                              ? item?.content_note
                              : 'Input Date (Weekday)'}
                          </Text>
                        </View>
                      </TouchableOpacity>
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
                        }}></View>

                      <TouchableOpacity
                        onPress={() => setCalendarModalVisible(true)}>
                        <View
                          style={{
                            height: 37,
                            width: (WINDOWWIDTH * 90) / 100,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            borderColor: '#ccc',
                            borderRadius: 8,
                          }}>
                          <Text
                            style={{
                              marginHorizontal: 10,
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            {item?.content_note
                              ? item?.content_note
                              : 'Select Month'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              {(item?.numeric_type === 'Date/Time' ||
                item?.numeric_type === 'Date') &&
              item?.numeric_unit === 'Month/Year' ? (
                <View>
                  <View>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginTop: 3,
                      }}>
                      <TouchableOpacity
                        onPress={() => setCalendarModalVisible(true)}>
                        <View
                          style={{
                            height: 37,
                            width: (WINDOWWIDTH * 90) / 100,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            borderColor: '#ccc',
                            borderRadius: 8,
                          }}>
                          <Text
                            style={{
                              marginHorizontal: 10,
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            {item?.content_note
                              ? item?.content_note
                              : `Input Date (${item?.numeric_unit})`}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                    {/* Second Line */}

                    {/* Third Line */}
                  </View>
                </View>
              ) : item?.numeric_unit === 'Year' ? (
                <View>
                  <View>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginTop: 3,
                      }}>
                      <TouchableOpacity
                        onPress={() => setCalendarModalVisible(true)}>
                        <View
                          style={{
                            height: 37,
                            width: (WINDOWWIDTH * 90) / 100,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            borderColor: '#ccc',
                            borderRadius: 8,
                          }}>
                          <Text
                            style={{
                              marginHorizontal: 10,
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            {item?.content_note
                              ? item?.content_note
                              : `Input Date (${item?.numeric_unit})`}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                    {/* Second Line */}

                    {/* Third Line */}
                  </View>
                </View>
              ) : (
                ''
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
                        }}></View>

                      <TouchableOpacity
                        onPress={() => setCalendarModalVisible(true)}>
                        <View
                          style={{
                            height: 37,
                            width: (WINDOWWIDTH * 90) / 100,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            borderColor: '#ccc',
                            borderRadius: 8,
                          }}>
                          <Text
                            style={{
                              marginHorizontal: 10,
                              fontSize: 15,
                              letterSpacing: 0.5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            {item?.content_note
                              ? item?.content_note
                              : 'Select Day'}
                          </Text>
                        </View>
                      </TouchableOpacity>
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
                            justifyContent: 'center',
                            alignItems: 'center',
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
                            justifyContent: 'center',
                            alignItems: 'center',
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
                            justifyContent: 'center',
                            alignItems: 'center',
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
                          justifyContent: 'center',
                          alignItems: 'center',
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
                          justifyContent: 'center',
                          alignItems: 'center',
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
                          justifyContent: 'center',
                          alignItems: 'center',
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
                    {item?.numeric_type === 'Time' ? (
                      <View>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => {
                            if (item?.numeric_type === 'Time') {
                              Keyboard.dismiss();
                              setSeperateTimeModalIsVisible(true);
                            }
                          }}>
                          <TextInput
                            style={WorkFlowStyles.txtInptStyle4(
                              item?.numeric_type === 'Time',
                            )}
                            editable={false}
                            pointerEvents="none"
                            value={item?.content_note || ''}
                            placeholder="Enter Time"
                            placeholderTextColor="#CCCCCC"
                            keyboardType={
                              item?.numeric_type === 'Time'
                                ? 'default'
                                : 'number-pad'
                            }
                            // onBlur={() =>
                            //   debouncedAddInputFunction(item, text, '')
                            // }
                          />
                        </TouchableOpacity>
                      </View>
                    ) : item?.numeric_type === 'General Fields' &&
                      item?.numeric_unit === 'Max/Min input' ? (
                      <View style={{flexDirection: 'row', gap: 12}}>
                        {/* Min Input */}
                        <View
                          style={{flexDirection: 'row', alignItems: 'center'}}>
                          <Text style={{marginRight: 2}}>Min:</Text>
                          <TextInput
                            ref={minInputRef}
                            style={WorkFlowStyles.maxtxtInptStyle(true)}
                            placeholder="Enter Min Value"
                            placeholderTextColor="#CCCCCC"
                            keyboardType="number-pad"
                            onChangeText={text => {
                              const sanitizedText = text?.replace(
                                /[^0-9]/g,
                                '',
                              );
                              handleTextChange(sanitizedText, item, 'min');
                            }}
                            onBlur={() => {
                              const sanitizedText = item?.content_note?.replace(
                                /[^0-9]/g,
                                '',
                              );
                              debouncedAddInputFunction(
                                item,
                                sanitizedText,
                                'min',
                              );
                            }}
                            value={
                              (item?.content_note || '').split('-')[0] || ''
                            }
                            maxLength={50}
                            numberOfLines={1}
                            textAlign="left"
                          />
                        </View>
                        <View
                          style={{flexDirection: 'row', alignItems: 'center'}}>
                          <Text style={{marginRight: 2}}>Max:</Text>
                          <TextInput
                            ref={maxInputRef}
                            style={[WorkFlowStyles.maxtxtInptStyle(true)]}
                            placeholder="Enter Max Value"
                            placeholderTextColor="#CCCCCC"
                            keyboardType="number-pad"
                            onChangeText={text => {
                              const sanitizedText = text?.replace(
                                /[^0-9]/g,
                                '',
                              );
                              handleTextChange(sanitizedText, item, 'max');
                            }}
                            onBlur={() => {
                              const sanitizedText = item?.content_note?.replace(
                                /[^0-9]/g,
                                '',
                              );
                              debouncedAddInputFunction(
                                item,
                                sanitizedText,
                                'max',
                              );
                            }}
                            value={
                              (item?.content_note || '').split('-')[1] || ''
                            }
                            maxLength={50}
                            numberOfLines={1}
                            textAlign="left"
                          />
                        </View>
                      </View>
                    ) : (
                      <View>
                        <TextInput
                          style={[
                            ChildrenworkflowStyles.txtInptStyle3(
                              item?.numeric_type === 'Text Field',
                            ),
                            // {width: '100%', paddingHorizontal: 10},
                            // {color: useColorScheme() === 'dark'? 'white' : Colors.black}
                          ]}
                          disableFullscreenUI={true}
                          editable={true}
                          onChangeText={Inpttext => {
                            const isNumberPad =
                              item?.numeric_type !== 'General Fields' ||
                              (item?.numeric_type === 'General Fields' &&
                                item?.numeric_unit !== 'Text Input' &&
                                item?.numeric_unit !== 'Email input');

                            const sanitizedText = isNumberPad
                              ? Inpttext?.replace(/[^0-9]/g, '')
                              : Inpttext;
                              console.log(Inpttext, 'Inpttext999t');
                            handleTextChange(
                              sanitizedText,
                              item,
                              getShorterForm(
                                item?.numeric_type,
                                item?.numeric_unit,
                              ),
                            );
                            debouncedAddInputFunction(item, Inpttext, '');
                          }}
                          value={item.content_note}
                          // onEndEditing={() => addinputFunction(item, text, '')}
                          placeholder={
                            item?.numeric_type === 'General Fields'
                              ? item?.numeric_unit === 'Email input'
                                ? 'Enter E-mail'
                                : item?.numeric_unit === 'Phone number input'
                                ? 'Enter phone number'
                                : 'Enter value'
                              : 'Enter value'
                          }
                          keyboardType={
                            item?.numeric_type === 'General Fields' &&
                            (item?.numeric_unit === 'Text Input' ||
                              item?.numeric_unit === 'Email input')
                              ? 'default'
                              : 'number-pad'
                          }
                          placeholderTextColor="#CCCCCC"
                          onBlur={() => {
                            const isPhoneInput =
                              item?.numeric_unit === 'Phone number input';
                            const isNumberPad =
                              item?.numeric_type !== 'General Fields' ||
                              (item?.numeric_type === 'General Fields' &&
                                item?.numeric_unit !== 'Text Input' &&
                                item?.numeric_unit !== 'Email input');

                            const sanitizedText = isNumberPad
                              ? isPhoneInput
                                ? item?.content_note?.replace(/[^0-9-]/g, '')
                                : item?.content_note?.replace(/[^0-9]/g, '')
                              : item?.content_note;
                            debouncedAddInputFunction(item, sanitizedText, '');
                          }}
                          maxLength={
                            item?.numeric_unit === 'Phone number input'
                              ? 12
                              : 50
                          }
                        />
                        {genericFieldError.phoneNumber?.length > 0 && (
                          <Text style={{color: 'red'}}>
                            {genericFieldError.phoneNumber}
                          </Text>
                        )}
                        {genericFieldError.email?.length > 0 && (
                          <Text style={{color: 'red'}}>
                            {genericFieldError.email}
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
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
                      {item?.numeric_type !== 'General Fields' &&
                        (item?.numeric_type === 'Area' ||
                        item?.numeric_type === 'Volume' ? (
                          <View
                            style={{
                              height: 30,
                              width: 'auto',
                              paddingHorizontal: 8,
                              borderWidth: 1,
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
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
                        ))}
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
                      <WorkflowNoteItem
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                        item={item}
                        params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={() => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        numberOfLinesTwo={true}
                        removeNoteForStep={removeNoteForStep}
                        sono={sono}
                        isEdited={true}
                      />
                    )}
                    keyboardShouldPersistTaps="always"
                  />
                </View>
              </View>
            )}

            <View>
              <ScrollView>
                {renderWorkFlowAttachments()}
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
                                onPress={() => NavigateToImage(it)}
                                onLongPress={() =>
                                  HandleAttachmentDeleteModal(it)
                                }>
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
        ) : ContentTypes.COMPLETEFORM === item.type ? (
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
                        style={ChildSerisStepsStyles.nameTextView(orientation)}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.step_required && (
                            <Text
                              style={ChildrenworkflowStyles.required(fontSize)}>
                              {' '}
                              *
                            </Text>
                          )}
                        </Text>

                        <TouchableOpacity>
                          <Image
                            source={require('../../assets/Images/eye_main.png')}
                            style={ChildrenworkflowStyles.eyeImg(iconSize)}
                          />
                        </TouchableOpacity>
                      </View>
                      {/* <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View> */}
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
                        onPress={() => handleNoteModalToggle(item)}>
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
                        onPress={() => handleNoteEditPress(item)}>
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
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {item?.step_complete === 1 ? (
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
                    item?.workorder_step_id,
                    item,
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
                      <WorkflowNoteItem
                        item={item}
                        params={route.params}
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
                        sono={sono}
                        isEdited={true}
                      />
                    )}
                    keyboardShouldPersistTaps="always"
                  />
                </View>
              </View>
            ) : (
              ''
            )}

            <ScrollView>
              {renderWorkFlowAttachments()}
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
                              onPress={() => NavigateToImage(it)}
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(it)
                              }>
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
        ) : ContentTypes.TABLE === item.type ? (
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
                        style={ChildSerisStepsStyles.nameTextView(orientation)}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.step_required && (
                            <Text
                              style={ChildrenworkflowStyles.required(fontSize)}>
                              {' '}
                              *
                            </Text>
                          )}
                        </Text>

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
                        onPress={() => handleNoteModalToggle(item)}>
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
                        onPress={() => handleNoteEditPress(item)}>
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
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {item?.step_complete === 1 ? (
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
              {renderWorkFlowAttachments()}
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
                              onPress={() => NavigateToImage(it)}
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(it)
                              }>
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
                      <WorkflowNoteItem
                        item={item}
                        params={route.params}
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
                        sono={sono}
                        isEdited={true}
                      />
                    )}
                    keyboardShouldPersistTaps="always"
                  />
                </View>
              </View>
            ) : (
              ''
            )}
          </View>
        ) : ContentTypes.MULTIPLECHOICE === item.type ? (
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
                        style={ChildSerisStepsStyles.nameTextView(orientation)}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.step_required && (
                            <Text
                              style={ChildrenworkflowStyles.required(fontSize)}>
                              {' '}
                              *
                            </Text>
                          )}
                        </Text>
                      </View>
                      {/* <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View> */}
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
                        onPress={() => handleNoteModalToggle(item)}>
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
                        onPress={() => handleNoteEditPress(item)}>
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
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {item?.step_complete === 1 ? (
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
                  onPress={async () => {
                    handleRadioButtonPress(obj?.choice_id);
                    insertWorkFlowForYes(obj.choice_id);
                  }}>
                  <RadioButton labelVertical={true} key={i}>
                    <RadioButtonInput
                      obj={obj}
                      index={i}
                      isSelected={obj.choice_id === Number(item.choice_result)}
                      onPress={async () => {
                        handleRadioButtonPress(obj?.choice_id);
                        insertWorkFlowForYes(obj.choice_id);
                      }}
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
                      <WorkflowNoteItem
                        item={item}
                        params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={del => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        removeNoteForStep={removeNoteForStep}
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                        sono={sono}
                        isEdited={true}
                      />
                    )}
                    keyboardShouldPersistTaps="always"
                  />
                </View>
              </View>
            ) : (
              ''
            )}

            <View>
              <ScrollView>
                {renderWorkFlowAttachments()}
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
                                onPress={() => NavigateToImage(it)}
                                onLongPress={() =>
                                  HandleAttachmentDeleteModal(it)
                                }>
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
        ) : ContentTypes.YESNO === item.type ? (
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
                      }}>
                      <View
                        style={ChildSerisStepsStyles.nameTextView(orientation)}>
                        <Text style={ChildSerisStepsStyles.StepName(fontSize)}>
                          {item.name}
                          {item?.step_required && (
                            <Text
                              style={ChildrenworkflowStyles.required(fontSize)}>
                              {' '}
                              *
                            </Text>
                          )}
                        </Text>
                      </View>
                      {/* <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View> */}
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
                        onPress={() => handleNoteModalToggle(item)}>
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
                        onPress={() => handleNoteEditPress(item)}>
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
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {item?.step_complete === 1 ? (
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
              formHorizontal={true}
              animation={true}
              style={ChildrenworkflowStyles.topradio}>
              {item.step_choice
                .sort((a, b) => (a.response === 'Yes' ? -1 : 1))
                .map((obj, i) => (
                  <TouchableOpacity
                    key={i}
                    // onPress={async () => {
                    //   handleRadioYesNoButtonPress(obj.choice_id);
                    //   setSelectedYesNoResponse(obj.response);
                    //   insertWorkFlowForYes(obj.choice_id);
                    // }}
                    onPress={() => handleYesNoPress(obj, item)}>
                    <View
                      style={ChildrenworkflowStyles.yesRadiobtn(orientation)}>
                      <RadioButton labelVertical={true} key={i}>
                        <RadioButtonInput
                          obj={obj}
                          index={i}
                          isSelected={
                            obj.choice_id === Number(item.choice_result)
                          }
                          onPress={() => handleYesNoPress(obj, item)}
                          // onPress={async () => {
                          //   handleRadioYesNoButtonPress(obj.choice_id);
                          //   setSelectedYesNoResponse(obj.response);
                          //   insertWorkFlowForYes(obj.choice_id);
                          // }}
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
                        {orientation === Varaitions.LANDSCAPE ? (
                          <Text style={WorkFlowStyles.onelineText(fontSize)}>
                            {obj.response}
                          </Text>
                        ) : (
                          <View style={WorkFlowStyles.selectedView}>
                            <Text style={WorkFlowStyles.yesSelected(fontSize)}>
                              {obj.response}
                            </Text>
                          </View>
                        )}
                        {/* {obj.response === 'Yes' ? (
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
                          </View>
                        )} */}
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
                      <WorkflowNoteItem
                        item={item}
                        params={route.params}
                        action={false}
                        refresh={isFocused}
                        selectedNoteId={selectedNoteId2}
                        id={userId}
                        when={del => {}}
                        isDetailsNotes={true}
                        handleDetailsSelectedNoteId={() => {}}
                        removeNoteForStep={removeNoteForStep}
                        editNoteForStepSoftReload={editNoteForStepSoftReload}
                        sono={sono}
                        isEdited={true}
                      />
                    )}
                    keyboardShouldPersistTaps="always"
                  />
                </View>
              </View>
            ) : (
              ''
            )}
            <ScrollView>
              {renderWorkFlowAttachments()}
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
                              onPress={() => NavigateToImage(it)}
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(it)
                              }>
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
        ) : ContentTypes.CREATEEQUIPMENT === item.type ? (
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
                        style={ChildSerisStepsStyles.nameTextView(orientation)}>
                        <View style={{marginLeft: 4}}>
                          <Text
                            style={ChildSerisStepsStyles.StepName(fontSize)}>
                            {item.name}{' '}
                            {item?.step_required && (
                              <Text
                                style={ChildrenworkflowStyles.required(
                                  fontSize,
                                )}>
                                {' '}
                                *
                              </Text>
                            )}
                          </Text>
                        </View>
                      </View>
                      {/* <View style={{marginBottom: 4}}>
                        <Text style={ChildSerisStepsStyles.StepType(fontSize)}>
                          {item.type}
                        </Text>
                      </View> */}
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
                        onPress={() => handleNoteModalToggle(item)}>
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
                        onPress={() => handleNoteEditPress(item)}>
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
                    onPress={() => handleCheckbox(item, it)}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {item?.step_complete === 1 ? (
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
              <View style={ChildrenworkflowStyles.searchandtextView} />
            </View>

            <View style={ChildrenworkflowStyles.scanView}>
              <Text style={[ChildSerisStepsStyles.instructionStyle(fontSize)]}>
                Content :
              </Text>
              {it?.Equipments.length > 0 ? (
                <View style={ChildrenworkflowStyles.addedEquipCard}>
                  {it?.Equipments?.map((item, eindex) => (
                    <EquipmentCard
                      key={eindex}
                      item={item}
                      index={eindex}
                      navigation={navigation}
                      route={route}
                      equipmentUpdate={equipmentUpdate}
                      referencetype={'workflows'}
                      work_order_workflow_id={it?.work_order_workflow_id}
                    />
                  ))}
                </View>
              ) : (
                <View>
                  <View style={ChildrenworkflowStyles.reconizeFromCamView}>
                    <TouchableOpacity
                      onPress={() =>
                        SubNavigation({
                          to: ADDEQUIPMENT,
                          navigation: navigation,
                          params: {
                            sono: route.params.sono,
                            jobStatus: route.params.jobStatus,
                            custNo: route.params.custNo,
                            customerName: route.params.customerName,
                            work_order_workflow_id: item.work_order_workflow_id,
                            workorder_step_id: item.workorder_step_id,
                            pageName: 'workflows',
                            interfacenumber: route.params.interfacenumber,
                            customerDesc: route.params.customerDesc,
                            type: 'Add',
                            refreshnewEquipment: refreshnewEquipment,
                            backWardItem: item,
                            backwardworkflowfun: backwardworkflowfun,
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
                    {/* <TouchableOpacity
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
                    </TouchableOpacity> */}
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
                      <WorkflowNoteItem
                        item={item}
                        params={route.params}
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
                        sono={sono}
                        isEdited={true}
                      />
                    )}
                    keyboardShouldPersistTaps="always"
                  />
                </View>
              </View>
            ) : (
              ''
            )}
            <ScrollView>
              {renderWorkFlowAttachments()}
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
                              onPress={() => NavigateToImage(it)}
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(it)
                              }>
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
                    <View
                      style={ChildSerisStepsStyles.nameTextView(orientation)}>
                      <Text
                        style={ChildrenworkflowStyles.titleofStepDropdown(
                          fontSize,
                        )}>
                        {item.name}
                      </Text>
                    </View>
                    <View style={ChildrenworkflowStyles.starView}></View>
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
                            <WorkflowNoteItem
                              item={obj}
                              params={route.params}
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
                              sono={sono}
                              isEdited={true}
                            />
                          )}
                          keyboardShouldPersistTaps="always"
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

            {/* <View style={ChildrenworkflowStyles.titleMargin}>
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
                      <View style={ChildrenworkflowStyles.starView}></View>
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
            </View> */}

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
                  <View style={ChildrenworkflowStyles.starView}></View>
                </View>
              </View>
            </View>
          </View>
        ) : ContentTypes.CHECKBOX === item.type ? (
          <View>
            <View style={ChildSerisStepsStyles.mainBorderView}>
              <View style={ChildrenworkflowStyles.mainItemView}>
                <View style={ChildSerisStepsStyles.ImageNameView}>
                  <View style={ChildrenworkflowStyles.titleSubView}>
                    {' '}
                    <Icon
                      name={IconNames.CHECKMARK}
                      size={increaseIconSize(IconSizes.LARGE, iconSize)}
                      style={WorkFlowStyles.titleAttachCheckImgView(iconSize)}
                    />
                    {/* <Image
                      source={require('../../assets/Images/Check_Box_4K.png')}
                      style={WorkFlowStyles.titleAttachCheckImgView(iconSize)}
                    /> */}
                    <View>
                      <View
                        style={{
                          paddingHorizontal: 5,
                        }}>
                        <View
                          style={ChildSerisStepsStyles.nameTextView(
                            orientation,
                          )}>
                          <Text
                            style={ChildSerisStepsStyles.StepName(fontSize)}>
                            {item.name}
                            {item?.step_required && (
                              <Text
                                style={ChildrenworkflowStyles.required(
                                  fontSize,
                                )}>
                                {' '}
                                *
                              </Text>
                            )}
                          </Text>
                        </View>
                        {/* <View style={{marginBottom: 4}}>
                          <Text
                            style={ChildSerisStepsStyles.StepType(fontSize)}>
                            {item.type}
                          </Text>
                        </View> */}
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
                          onPress={() => handleNoteModalToggle(item)}>
                          <View style={ChildrenworkflowStyles.pencilView}>
                            <Image
                              source={
                                item?.note_required ? REDADDPENCIL : PENCIL
                              }
                              style={ChildrenworkflowStyles.pencilImgstyle(
                                iconSize,
                              )}
                            />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => handleNoteEditPress(item)}>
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
                      // disabled={
                      //   checkStepRules({
                      //     item: item,
                      //     isConnected: isConnected,
                      //   }) === true
                      //     ? true
                      //     : false
                      // }
                      activeOpacity={0.8}>
                      <View style={ChildrenworkflowStyles.checkmarkView}>
                        {item?.step_complete === 1 ? (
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
                  <Text
                    style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                    Instructions:
                  </Text>
                  <Text style={ChildSerisStepsStyles.descTxt(fontSize)}>
                    {item.step_instructions}
                  </Text>
                </View>
              )}

              {localdbnotes?.length > 0 && (
                <View>
                  <Text
                    style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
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
                        <WorkflowNoteItem
                          item={item}
                          params={route.params}
                          action={false}
                          refresh={isFocused}
                          selectedNoteId={selectedNoteId2}
                          id={userId}
                          when={del => {}}
                          isDetailsNotes={true}
                          handleDetailsSelectedNoteId={() => {}}
                          removeNoteForStep={removeNoteForStep}
                          editNoteForStepSoftReload={editNoteForStepSoftReload}
                          sono={sono}
                          isEdited={true}
                        />
                      )}
                      keyboardShouldPersistTaps="always"
                    />
                  </View>
                </View>
              ) : (
                ''
              )}
              <ScrollView>
                {renderWorkFlowAttachments()}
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
                                onPress={() => NavigateToImage(it)}
                                onLongPress={() =>
                                  HandleAttachmentDeleteModal(it)
                                }>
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
        ) : ContentTypes.CREATESERIES === item.type ? (
          <View>
            <Text>Series</Text>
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
        reference_id={item?.workorder_step_id}
        reference_type={notesTagsTypes.work_order_step}
      />
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        onConfirm={handleConfirm}
        onCancel={hideDatePicker}
      />

      <RemoveYesNoWorkFlows
        uuidNO={removeUuid}
        removeItem={removeStepChoice}
        RemoveWfModal={removeautomationWfModal}
        onModalClose={() => setremoveautomationWfModal(false)}
        removeAutomationWorkFlows={removeAutomationWorkFlows}
        loading={isRemoving}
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
        setcameraSwitch={setcameraSwitch}
        loading={cameraLoading}
        setloading={setcameraLoading}
      />
      <VideoModal
        handleVideoModal={() => setvideoModalVisible(false)}
        handleVideoCloseModal={videoModalVisible}
        switchCameraFun={switchVideoFun}
        takeVideo={handleStartRecording}
        stopRecording={stopRecording}
        RecVideo={RecVideo}
        cameraFlip={videoSwitch}
      />
      <DateTimePickerModal
        isVisible={startTimeModalIsVisible}
        mode={'time'}
        date={(() => {
          const timeStr = localDateAndTime?.selectedStartTime?.[0];
          if (timeStr) {
            const parsedTime = moment(timeStr, 'hh:mm');
            return parsedTime.isValid() ? parsedTime.toDate() : new Date();
          }
          return new Date();
        })()}
        onConfirm={selectedStartTimeFun}
        themeVariant="light"
        onCancel={() => {
          // setSelectedStartTime(new Date());
          // removeLocalDateAndTimeKey('selectedStartTime');
          setStartTimeModalIsVisible(false);
        }}
        onReset={() => {
          setLocalDateAndTime({
            ...localDateAndTime,
            selectedStartDate: '',
          });
          item.content_note = '';
          addinputFunction(item, '', '');
          setStartDateModalIsVisible(false);
        }} // Your reset function
      />
      <DateTimePickerModal
        isVisible={endTimeModalIsVisible}
        mode={'time'}
        date={(() => {
          const timeStr = localDateAndTime?.selectedEndTime?.[0];
          if (timeStr) {
            const parsedTime = moment(timeStr, 'hh:mm');
            return parsedTime.isValid() ? parsedTime.toDate() : new Date();
          }
          return new Date();
        })()}
        onConfirm={selectedEndTimeFun}
        themeVariant="light"
        onCancel={() => {
          // setSelectedEndTime(new Date());
          // removeLocalDateAndTimeKey('selectedEndTime');
          setEndTimeModalIsVisible(false);
        }}
        onReset={() => {
          setLocalDateAndTime({
            ...localDateAndTime,
            selectedEndDate: '',
          });
          item.content_note = '';
          addinputFunction(item, '', '');
          setEndDateModalIsVisible(false);
        }} // Your reset function
      />
      <DateTimePickerModal
        isVisible={startDateModalIsVisible}
        mode={'date'}
        date={(() => {
          try {
            if (item.content_note && item.content_note !== null) {
              const parsedDate = moment(
                localDateAndTime.selectedStartDate,
                'M/D/Y',
              );
              return parsedDate.isValid() ? parsedDate.toDate() : new Date();
            } else {
              return new Date();
            }
          } catch (e) {
            return new Date();
          }
        })()}
        onConfirm={selectedStartDateFun}
        display="inline"
        themeVariant="light"
        onCancel={() => {
          // removeLocalDateAndTimeKey('selectedStartDate');

          setStartDateModalIsVisible(false);
        }}
        onReset={() => selectedStartDateFun(new Date())}
      />
      <DateTimePickerModal
        isVisible={endDateModalIsVisible}
        mode={'date'}
        date={(() => {
          try {
            if (item.content_note && item.content_note !== null) {
              const parsedDate = moment(
                localDateAndTime.selectedEndDate,
                'M/D/Y',
              );
              return parsedDate.isValid() ? parsedDate.toDate() : new Date();
            } else {
              return new Date();
            }
          } catch (e) {
            return new Date();
          }
        })()}
        onConfirm={selectedEndDateFun}
        display="inline"
        themeVariant="light"
        onCancel={() => {
          // removeLocalDateAndTimeKey('selectedEndDate');

          setEndDateModalIsVisible(false);
        }}
        onReset={() => selectedEndDateFun(new Date())}
      />
      <AddEditNoteNewModal
        isEdited={localdbnotes?.length === 0 ? false : true}
        NoteModalVisible={isNoteModalVisible}
        route={route}
        params={route.params}
        item={selectedWorkflowstepItem}
        flag={false}
        isDetailsNotes={true}
        navigateTwoStop={true}
        handleDetailsSelectedNoteId={null}
        newFigmaScreens={newFigmaScreens.NotesScreenVersion}
        when={() => {}}
        isWorkflows={true}
        isWorkflowsAdd={localdbnotes?.length === 0 ? true : false}
        sono={sono}
        i={item}
        customerName={'WorkflowStep'}
        addNoteForStepSoftReload={addNoteForStepSoftReload}
        selectedWorkflowstepItem={selectedWorkflowstepItem}
        handleNoteModal={() => setNoteModalVisible(false)}
        editNoteForStepSoftReload={editNoteForStepSoftReload}
      />

      <YesOrNoModal
        visible={showYesModal}
        onClose={() => setShowYesModal(false)}
        selectedResponse={selectedYesNoResponse}
        yesNoLoader={wfAddYesNoLoading}
      />
      <DateTimePickerModal
        isVisible={seperateTimeModalIsVisible}
        mode={'time'}
        date={
          item.content_note !== '' && item.content_note !== null
            ? moment(item.content_note, ['hh:mm A']).toDate()
            : selectedSepTime
        }
        onConfirm={selectedSeperateTimeFun}
        display="clock"
        // themeVariant="light"
        onCancel={() => {
          // removeLocalDateAndTimeKey('selectedEndTime');
          // item.content_note = '';
          // setSelectedSepTime(new Date());
          // addinputFunction(item, '', '');
          setSeperateTimeModalIsVisible(false);
        }}
      />

      <AttachmentDeleteModal
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
      />

      <CustomCalendarModal
        visible={calendarModalVisible}
        onClose={() => setCalendarModalVisible(false)}
        onConfirm={(allDays, day, month, year) =>
          selectedMonthDayYear(allDays, day, month, year)
        }
        numericUnit={item?.numeric_unit}
        numericType={item?.numeric_type}
        content={item?.content_note}
      />
      <ShowMessageModal
        handleMessageModal={() => {
          setMessageModalVisible(false);
          setShowMessage('');
        }}
        messageModalVisible={messageModalVisible}
        showMessage={showMessage}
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
