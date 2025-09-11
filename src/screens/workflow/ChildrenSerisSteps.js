import React, {useCallback, useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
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
  signTypes,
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
  countryNameToCodeMap,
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
import SignatureScreen from '../../components/signature/signature';
import {
  automationWorkflowsApiCall,
  deleteWorkFlowAsync,
  insertWorkflowData,
  updateLocalDbWorkOrderStep,
  UpdateWorkorderstep,
  workflowApiCall,
} from '../../services/WorkFlowService';
import {Video} from 'react-native-compressor';
import FileViewer from 'react-native-file-viewer';

import {Buffer} from 'buffer';

import AnchorIcon from '../../assets/Images/RedPencil.svg';
import BlackIcon from '../../assets/Images/BlackPencil.svg';
import EditPencilIcon from '../../assets/Images/EditPencil.svg';
import GalleryIcon from '../../assets/Images/ImageGallery.svg';
import GalleryAddIcon from '../../assets/Images/GalleryAdd.svg';
import ReqGalleryAddIcon from '../../assets/Images/ReqGallery.svg';
import AttachContentIcon from '../../assets/Images/AttachContent.svg';
import CheildIcon from '../../assets/Images/Cheild.svg';
import YesNoIcon from '../../assets/Images/YesNo.svg';
import StatusListIcon from '../../assets/Images/StatusList.svg';
import FormIcon from '../../assets/Images/Form.svg';
import EquipmentIcon from '../../assets/Images/EqptOutline.svg';
import EyeIcon from '../../assets/Images/Eye.svg';
import SignatureIcon from '../../assets/Images/signature.svg';

const DEFAULT_HEIGHT = 500;
const DEFAULT_WITH = 600;
const defaultPickerOptions = {
  cropping: true,
  height: DEFAULT_HEIGHT,
  width: DEFAULT_WITH,
};
import {PostAttachMediaAsync} from '../../services/WorkFlowService';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../services/LocalStorage';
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
import {
  bulkUpdateUsers,
  deleteWorkorderWorkflowBasedOnId,
  getAllMasterfields,
} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import ShowMessageModal from './WorkFlowModals/ShowMessageModal';
import {getWoCaliculations} from '../../services/WorkOrderService';
import {
  emailValidation,
  mobileNumberValidation,
} from '../../utils/MobileEmailValidations';
import {cp} from 'fs';
import {MathTruncHandler} from '../../components/MathTruncHandler';
import { WorkOrderUseContext } from '../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import { getSignFormMappings } from './WorkFlowUtils/viewFormUtils';

let debounceTimer;

const ChildrenSerisSteps = ({
  item,
  checked: defaultChecked,
  navigation,
  custNo,
  route,
  sono,
  interfacenumber,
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
  const {
    setworkflows,
    workflows,
    handleRemovedWorkflowData,
    handleYesOrNoModalData,
    yesOrNoModalData,
    setExpandedSteps,
    expandedSteps,
    handleWorkFlowChildrenNoteModal,
    workflowChildrenNoteModal
  } = useTabData();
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

  const {handleAttachmentTable} = WorkOrderUseContext();
  const [localDateAndTime, setLocalDateAndTime] = React.useState(() => {
    const isValid =
      (item?.numeric_type === 'Date/Time' || item?.numeric_type === 'Date' ||
        item?.numeric_unit === 'Timeframe') &&
      item?.numeric_unit !== 'Day of the week selection' &&
      item?.numeric_unit !== 'Month' &&
      item?.numeric_unit !== 'Day' &&
      typeof item?.content_note === 'string';

    try {
      const content = item?.content_note?.split(',');
      return isValid
        ? item?.numeric_unit === 'Timeframe'
          ? {
            selectedStartTime: content[0] ? content[0]?.split('-') : '',
            selectedEndTime: content[1] ? content[1]?.split('-') : '',
          }
          : {
            selectedStartDate: content[0] ? content[0] : '',
            selectedEndDate: content[1] ? content[1] : '',
            selectedStartTime: content[2] ? content[2]?.split('-') : '',
            selectedEndTime: content[3] ? content[3]?.split('-') : '',
          }
        : {};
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
  const [localdbnotes, setlocaldbnotes] = React.useState('');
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

  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] =
    React.useState(null);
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


  const [signatureModalVisible, setSignatureModalVisible] = React.useState(false);
  const [selectedSignatureStep, setSelectedSignatureStep] = React.useState(null);
  const [isSignatureSaving, setIsSignatureSaving] = React.useState(false);

  const maxInputRef = React.useRef(null);
  const minInputRef = React.useRef(null);
  const timeInputRef = React.useRef(null);

  NetInfo.fetch().then(state => {
    if (state.isConnected === false) {
      setinternetConnection(state.isConnected);
    }
  });

  const isFocused = useIsFocused();
  const uuid_id = useUuid();

  React.useEffect(() => {
    if (Number(item?.choice_result)) {
     setSelectedYesNoChoiceId(Number(item?.choice_result));
   } else {
     setSelectedYesNoChoiceId(null);
   }

  }, [item?.choice_result]);

  const NoteSuccess = (_val, Item) => {
    Item.resallowNote = true;
    setlocaldbnotes(Item.notes.workorder_workflow_step_notes);
  };

  const executeInBackground = async (item, inpObj) => {
    try {
      const res = await PostAttachMediaAsync(inpObj);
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
    const notes = item?.notes?.workorder_workflow_step_notes ?? [];
    const attachments = item?.attachment_list ?? [];

    setlocaldbnotes(notes);
    setWorkOrderAttachments(attachments);
  }, [
    item?.notes?.workorder_workflow_step_notes,
    item?.attachment_list,
  ]);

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
      filename:
        MathTruncHandler(item.workorder_step_id) + '_' + imageObj.fileName,
      content: imageObj.base64,
      work_order_id: sono,
      reference_id: MathTruncHandler(item?.workorder_step_id),
      reference_type: notesTagsTypes.work_order_step,
      uuid_uuid: uuid_id,
      id: uuid_id,
      isConnected: internetConnection,
            created_date:`${new Date()}`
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

 const handleSignatureSave = async (signatureData) => {
    try {
      setIsSignatureSaving(true);
      let selectedSignatureStep = item;

      // Generate UUID and get company ID
      const uuidNo = await generateUuidGlobal();
      const companyId = await getUserFromStorageAsync('companyId'); // Note: typo fixed (conpanyId → companyId)

      // Create signature object
      const filename = `signature_${MathTruncHandler(selectedSignatureStep?.workorder_step_id)}.png`;
      const signatureObj = {
        file_type: 'image/png',
        filename,
        content: signatureData.split(',')[1], // Remove base64 prefix
        work_order_id: sono,
        reference_id: MathTruncHandler(selectedSignatureStep?.workorder_step_id),
        reference_type: notesTagsTypes.work_order_step,
        uuid_uuid: uuidNo,
        id: uuidNo,
        isConnected: internetConnection,
      };


      // Save locally
      const localSignaturePath = await storeLocalDeviceAttachments(
        'original_' + signatureObj.filename,
        signatureObj.content
      );

      // Build full attachment with thumbnail
      const signatureAttachment = {
        ...signatureObj,
        thumbnail: signatureData,
        'thumbnail-name': signatureObj.filename,
        attachment_name: signatureObj.filename,
        file_path: localSignaturePath,
        original_file_path: localSignaturePath,
      };

      // Update attachments list: Replace or Add
      const currentAttachments = workOrderAttachments || [];

      const signatureIndex = currentAttachments.findIndex(
        attachment => (attachment?.filename || attachment?.attachment_name) === filename
      );

      let updatedAttachments;
      if (signatureIndex !== -1) {
        // Replace existing signature
        updatedAttachments = [...currentAttachments];
        updatedAttachments[signatureIndex] = signatureAttachment;
      } else {
        // Add new signature
        updatedAttachments = [...currentAttachments, signatureAttachment];
      }
      // Sync both state and item.attachment_list
      // if (item) {
      //   item.attachment_list = updatedAttachments;
      // }
      const stepUpdate = {
        ...selectedSignatureStep,
        resallowAttachment: true,
        attachment_list: updatedAttachments,
      };

      // Save to API
      let apiResult = null;
      try {
        apiResult = await PostAttachMediaAsync(signatureAttachment);
      } catch (apiError) {
        console.error('API call failed (will retry later):', apiError);
        apiResult = { success: false };
      }

      // Check and complete step if needed
      const dataFlag = checkStepRules({
        item: stepUpdate,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: stepUpdate?.type === ContentTypes.CHECKBOX ? false : true,
      });


      if (dataFlag) {
        const updateItem = {
          ...stepUpdate,
          step_complete: 1,
        };
        await backwardworkflowfun(updateItem, false);
        // selectedSignatureStep.step_complete = 1;
        await updateStepComplete(updateItem?.workorder_step_id, false);
      } else {
        await backwardworkflowfun(stepUpdate, false);
      }

      // Mark step as allowing attachments and complete level
      // selectedSignatureStep.resallowAttachment = true;
      setContentState(true);
      // stop the execution if the sign is not for the form
       const signature_attribute = stepUpdate?.signature_attribute;
      if (!signature_attribute.master_form && signature_attribute.workflow) {
        setWorkOrderAttachments(updatedAttachments);
        return;
      }

      let matchedWorkflowStep =
        [...(it?.Workflows_steps ?? []), ...(it?.intial_Workflows_steps ?? [])]
          .find(step => step?.type === 'Complete Form');

      // If this is a sign form step, automatically execute getSignFormMappings
      if (stepUpdate?.workflow_id && stepUpdate?.work_order_workflow_id) {
        try {
          // Extract base64 data from signature (remove data:image/png;base64, prefix if present)
          const signatureBase64 = signatureData.includes('data:image/png;base64,')
            ? signatureData.split('data:image/png;base64,')[1]
            : signatureData;

          const pdfResult = await getSignFormMappings(
            stepUpdate.workflow_id,
            stepUpdate.work_order_workflow_id,
            matchedWorkflowStep?.attachment_list,
            signatureBase64,
            sono,
          );

          // If PDF was successfully updated with signatures, send it to API as attachment
          if (pdfResult && pdfResult.success && pdfResult.filePath && pdfResult.base64Data) {

            try {
              // Generate UUID for the PDF attachment
              const pdfUuid = await generateUuidGlobal();
              const companyId = await getUserFromStorageAsync('companyId');

              // Create PDF attachment object
              const pdfAttachment = {
                file_type: 'application/pdf',
                filename: pdfResult.fileName || 'signed_form.pdf',
                content: pdfResult.base64Data,
                work_order_id: sono,
                reference_id: MathTruncHandler(matchedWorkflowStep?.workorder_step_id),
                reference_type: notesTagsTypes.work_order_step,
                uuid_uuid: pdfUuid,
                id: pdfUuid,
                isConnected: internetConnection,
                attachment_name: pdfResult.fileName || 'signed_form.pdf',
                file_path: pdfResult.filePath,
                original_file_path: pdfResult.filePath,
                thumbnail: `data:application/pdf;base64,${pdfResult.base64Data}`,
              };

               // Add to complete form step attachments list
              const pdfExistsIndex = matchedWorkflowStep?.attachment_list.findIndex(
                attachment => (attachment?.filename || attachment?.attachment_name) === pdfResult.fileName
              );
              let allAttachments;
              allAttachments = matchedWorkflowStep?.attachment_list || [];
              if (pdfExistsIndex !== -1) {
                allAttachments[pdfExistsIndex] = pdfAttachment;
              } else {
                allAttachments = [...allAttachments, pdfAttachment];
              }
              matchedWorkflowStep.attachment_list = allAttachments;

              // Send to API
              const result = await PostAttachMediaAsync(pdfAttachment);

              // Show success message

            } catch (apiError) {
              console.error('Error sending PDF attachment to API:', apiError);
            }
          } else if (pdfResult && !pdfResult.success) {
            console.error('PDF processing failed:', pdfResult.error);
          } else {
            //empty
          }

        } catch (error) {
          console.error('Error executing getSignFormMappings after signature save:', error);
        }
      }


    } catch (error) {
      console.error('Error saving signature:', error);
      Alert.alert(
        'Signature Saved Locally',
        'The signature was saved locally but there was an error. It will be synced when the connection is restored.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSignatureSaving(false);
      setSignatureModalVisible(false);
      setSelectedSignatureStep(null);
      item?.signature_attribute?.master_form && onFormSubmit();
    }
  };


const closeSignatureModal = () => {
  setSignatureModalVisible(false);
  setSelectedSignatureStep(null);
};


 
  const handleSignatureButtonPress = (step) => {
    setSelectedSignatureStep(step);
    setSignatureModalVisible(true);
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
    // item.resallowAttachment = true;
    // item?.attachment_list?.push(img);
    const stepUpdate = {
      ...item,
      resallowAttachment: true,
      attachment_list: [...(item.attachment_list || []), img],
    };
    setWorkOrderAttachments(stepUpdate?.attachment_list);
    if (
      checkStepRules({
        item: stepUpdate,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: stepUpdate?.type === ContentTypes.CHECKBOX ? false : true,
        isConnected: isConnected,
      })
    ) {
      const {numeric_unit, content_note, workorder_step_id} = stepUpdate;
      const trimmedNote = content_note?.trim() || '';
      let isValid = false;

      if (numeric_unit === 'Phone number input') {
        isValid = await mobileNumberValidation(trimmedNote);
      } else if (numeric_unit === 'Email input') {
        isValid = emailValidation(trimmedNote);
      } else {
        isValid = true; // Default case: assume valid
      }

      if (isValid) {
        // item.step_complete = 1;
        const updatedItem = {
          ...stepUpdate, // Spread the updated step
          step_complete: 1,
        };
        await backwardworkflowfun(updatedItem, false);
        await updateStepComplete(workorder_step_id, false);
      }
    } else {
      await backwardworkflowfun(stepUpdate, false);
    }
    setContentState(true);
    setSelectedDocPickerModalVisible(false);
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
    // item?.attachment_list?.push(img);
        const stepUpdate = {
      ...item,
      resallowAttachment: true,
      attachment_list: [...(item.attachment_list || []), img],
    };
    setWorkOrderAttachments(stepUpdate?.attachment_list);
    if (
      checkStepRules({
        item: stepUpdate,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: stepUpdate?.type === ContentTypes.CHECKBOX ? false : true,
        isConnected: isConnected,
      })
    ) {
      const {numeric_unit, content_note, workorder_step_id} = stepUpdate;
      const trimmedNote = content_note?.trim() || '';
      let isValid = false;

      if (numeric_unit === 'Phone number input') {
        isValid = await mobileNumberValidation(trimmedNote);
      } else if (numeric_unit === 'Email input') {
        isValid = emailValidation(trimmedNote);
      } else {
        isValid = true; // Default case: assume valid
      }

      if (isValid) {
        // item.step_complete = 1;
          const updatedItem = {
            ...stepUpdate, // ✅ Spread the updated step
            step_complete: 1,
          };
        await backwardworkflowfun(updatedItem, false);
        await updateStepComplete(workorder_step_id, false);
      }
    }
     else {
        await backwardworkflowfun(stepUpdate, false);
      }
    setContentState(true);
    setcameraModalVisible(false);
    setvideoModalVisible(false);
    setcameraLoading(false);
    setVideoSwitch(false);
    executeInBackground(
      stepUpdate,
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

  const handleTextChange = (inpttext, newitem, inputType) => {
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
      const isValid = await mobileNumberValidation(input);
      if (input.trim() !== '' && !isValid) {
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
      const emailRegex =
        /^[a-zA-Z0-9]+([._+-]?[a-zA-Z0-9]+)*@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.(com|net|org|info|biz|us|uk|ca|de|jp|in|edu|gov|co|io|fr|cn|ru|ae)$/i;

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
      const uuidNo = await generateUuidGlobal();
      await addinputFunction(item, input, extra, uuidNo);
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

  const addinputFunction = async (inputitem, addInput, inputFrom, uuidNO, isSyncApi) => {

      const isDropdown = inputFrom === 'dropdown';
      const contentNote = isDropdown ? '' : addInput;
      const choiceResult = isDropdown ? addInput : null;
    // if (isDropdown) {
    //   inputitem.choice_result = addInput;
    // }
      const stepUpdate = {
        ...inputitem,
        ...(isDropdown && {choice_result: addInput}),
        content_note: contentNote,
      };
    return await new Promise(async (resolve, reject) => {
      try {
        const uuidNo = await generateUuidGlobal();
        let shouldMarkComplete;

        if (
          ['Phone number input', 'Email input'].includes(stepUpdate?.numeric_unit)
        ) {
          const isValid =
            stepUpdate.numeric_unit === 'Phone number input'
              ? await mobileNumberValidation(stepUpdate?.content_note)
              : emailValidation(stepUpdate?.content_note);

          const isChecked = NonRequiredStepRules(stepUpdate);

          const hasContent = stepUpdate?.content_note?.trim()?.length > 0;
          shouldMarkComplete = hasContent && isValid ? (isChecked ? 1 : 0) : 0;
        } else if (
          stepUpdate?.numeric_type === 'General Fields' &&
          stepUpdate?.numeric_unit === 'Max/Min input'
        ) {
          const parts = (stepUpdate?.content_note || '').split('-');
          shouldMarkComplete =
            parts.length === 2 && parts.every(part => part.trim().length > 0)
              ? NonRequiredStepRules(stepUpdate)
              : false;
        } else if (
          item?.numeric_unit === 'Date Range' ||
          (item?.numeric_type === 'Date/Time' && item?.numeric_unit === 'Time') ||
          item?.numeric_unit === 'Timeframe'
        ) {
          const parts = (stepUpdate?.content_note).split(',');
          
          const hasEmptyValue = parts?.some(p => p?.trim() === '');

          shouldMarkComplete =
            hasEmptyValue
              ? false
              : NonRequiredStepRules(stepUpdate);
        }else {
          shouldMarkComplete = NonRequiredStepRules(stepUpdate);
        }
        // stepUpdate.step_complete = shouldMarkComplete ? 1 : 0;
        const resultWfs =  await backwardworkflowfun({...stepUpdate, step_complete: shouldMarkComplete ? 1 : 0}, false);
        await updateStepComplete(stepUpdate?.workorder_step_id, !shouldMarkComplete);
        // ✅ Pass the updated object directly

        // ✅ Update Workorder Step
        const allowStepContent =  stepUpdate?.type == ContentTypes.YESNO ||  stepUpdate?.type ==  ContentTypes.MULTIPLECHOICE;
          
        if (!allowStepContent) {
          UpdateWorkorderstep({
            workorder_step_id: stepUpdate.workorder_step_id,
            workorder_id: sono,
            workorder_workflow_id: stepUpdate.work_order_workflow_id,
            content_note: contentNote,
            choice_result: choiceResult,
            uuid_id: uuidNo,
          });
          await updateLocalDbWorkOrderStep(
          stepUpdate?.workorder_step_id,
          addInput,
          addInput,
        );
        }
        if (
          allowStepContent && isSyncApi &&
          (stepUpdate?.automation_work_flow_ids == null ||
            stepUpdate.automation_work_flow_ids.length === 0)
        ) {
         const choiceObj = await UpdateWorkorderstep({
            workorder_step_id: stepUpdate.workorder_step_id,
            workorder_id: sono,
            workorder_workflow_id: stepUpdate.work_order_workflow_id,
            content_note: contentNote,
            choice_result: choiceResult,
            uuid_id: uuidNo,
          });
        await updateLocalDbWorkOrderStep(
          stepUpdate?.workorder_step_id,
          addInput,
          choiceObj?.data?.choice_result,
        );
        }
        resolve(resultWfs);
      } catch (error) {
        console.error('Error in workflow processing:', error);
        reject(error);
      }
    });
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

  const handleRadioYesNoButtonPress = async (choiceId, uuidNo, isSyncApi) => {
    const isAlreadySelected = selectedYesNoChoiceId === choiceId;
    setSelectedYesNoChoiceId(isAlreadySelected ? '' : choiceId);
     await addinputFunction(
      item,
      isAlreadySelected ? '' : choiceId,
      'dropdown',
      uuidNo,
      isSyncApi
    );
      const updateYesNoStatus = await updateReqStatusForYesOrNo(
      choiceId,
      item,
    );
    return updateYesNoStatus;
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
    // item.notes.workorder_workflow_step_notes = updatedNotes;
    const stepUpdate = {
      ...item,
      notes: {...item.notes, workorder_workflow_step_notes: updatedNotes},
    };
     const choiceId = stepUpdate?.choice_result;
      const matchedChoice = stepUpdate?.step_choice.find(
        choiceObj => choiceObj.choice_id === choiceId,
      );

      const yesNoReqStatus = 
        (stepUpdate?.type === ContentTypes.YESNO || stepUpdate?.type === ContentTypes.MULTIPLECHOICE)
          ? matchedChoice?.note_required ?? stepUpdate?.note_required
          : stepUpdate.note_required === true;

    if (yesNoReqStatus) {
      // item.note_required = matchedChoice?.note_required ?? item?.note_required;
      // item.step_complete = 0;
      const updatedItem = {
        ...stepUpdate,
        step_complete: 0,
        note_required: matchedChoice?.note_required ?? stepUpdate?.note_required,
      };
      await backwardworkflowfun(updatedItem, false);
      await updateStepComplete(updatedItem?.workorder_step_id, true);
    } else{
      await backwardworkflowfun(stepUpdate, false);
    }
    setlocaldbnotes(afterDeleteNote);
    setIsNoteDeleteState(true);
    // forwardworkflowfun(it);
  };

  const deleteAttachment = useCallback(
    async attachName => {
      if (!attachName) return;

      const normalizedId = attachName?.toString();
      const currentIndex = workOrderAttachments.findIndex(
        item =>
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId,
      );

      const afterDeleteNote = workOrderAttachments.filter(
        item =>
          !(
            item?.attachment_name?.toString() === normalizedId ||
            item?.filename?.toString() === normalizedId
          ),
      );

      const updatedNotes =
        item?.attachment_list.filter(
          item =>
            !(
              item?.attachment_name?.toString() === normalizedId ||
              item?.filename?.toString() === normalizedId
            ),
        ) || [];

      // item.attachment_list = [...updatedNotes];
        const stepUpdate = {...item, attachment_list: [...afterDeleteNote]};

        const choiceId = stepUpdate?.choice_result;
        const matchedChoice = stepUpdate?.step_choice.find(
          choiceObj => choiceObj.choice_id === choiceId,
        );
      const needsImageButMissing =
        stepUpdate?.image_required === true && (!stepUpdate?.attachment_list || stepUpdate.attachment_list.length === 0);

      const yesNoReqStatus = 
        (stepUpdate?.type === ContentTypes.YESNO || stepUpdate?.type === ContentTypes.MULTIPLECHOICE)
          ? matchedChoice?.image_required ?? stepUpdate?.image_required
          : stepUpdate.image_required;
      
      const isOptionalContentTypeWithoutImage =
        !stepUpdate?.step_required &&
        stepUpdate.type === ContentTypes.CONTENT_TYPE &&
        !stepUpdate?.image_required;


      if (needsImageButMissing || isOptionalContentTypeWithoutImage || yesNoReqStatus) {
        const shouldBackward = yesNoReqStatus ? false : isOptionalContentTypeWithoutImage;
        // item.step_complete = 0;
        const updatedItem = {
          ...stepUpdate,
          step_complete: 0,
          ...(yesNoReqStatus && {
          image_required:
              matchedChoice?.image_required ?? item?.image_required,
          }),
        };
        // if (yesNoReqStatus) {
        //   item.image_required = matchedChoice?.image_required ?? item?.image_required;
        // }
        await backwardworkflowfun(updatedItem, shouldBackward);
        await updateStepComplete(item?.workorder_step_id, true);
      } else {
        await backwardworkflowfun(stepUpdate, false);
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
    },
    [workOrderAttachments],
  );

  const showWoListFun = flag => {
    flag ? setShowWoListModal(true) : setShowWoListModal(false);
  };

  const renderWorkFlowAttachments = useCallback(() => {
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
  },[workOrderAttachments,showwoListModal]);

  const editNoteForStepSoftReload = async (
    target,
    reference_id,
    reference_type,
    newContent,
  ) => {
    // item.notes.workorder_workflow_step_notes[0] = internetConnection
    //   ? newContent
    //   : target;

    const stepUpdate = {
      ...item,
      notes: {
        ...item.notes,
        workorder_workflow_step_notes: [
          internetConnection ? newContent : target,
          ...item.notes.workorder_workflow_step_notes.slice(1),
        ],
      },
    };
    await backwardworkflowfun(stepUpdate, false);
    setSelectedNoteId2(target?.note_id ? target?.note_id : target);
  };

  const addNoteForStepSoftReload = async res => {
    if (!internetConnection) {
      setSelectedNoteId2(res?.id);
    } else {
      setSelectedNoteId2(res?.id);
    }
    // Replace the first element of workorder_workflow_step_notes with res
    // item.notes.workorder_workflow_step_notes[0] = res;
          const stepUpdate = {
            ...item,
            notes: {
              ...item.notes,
              workorder_workflow_step_notes: [
                res,
                ...item.notes.workorder_workflow_step_notes.slice(1),
              ],
            },
          };
          // Set localdbnotes to the updated value

    setlocaldbnotes(stepUpdate?.notes?.workorder_workflow_step_notes);
    if (
      checkStepRules({
        item: stepUpdate,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: stepUpdate?.type === ContentTypes.CHECKBOX ? false : true,
        isConnected: isConnected,
      })
    ) {
      const {numeric_unit, content_note, workorder_step_id} = stepUpdate;
      const trimmedNote = content_note?.trim() || '';
      let isValid = false;

      if (numeric_unit === 'Phone number input') {
        isValid = await mobileNumberValidation(trimmedNote);
      } else if (numeric_unit === 'Email input') {
        isValid = emailValidation(trimmedNote);
      } else {
        isValid = true; // Default case: assume valid
      }

      if (isValid) {
        // item.step_complete = 1;
          const updatedItem = {
            ...stepUpdate, // ✅ Spread the updated step
            step_complete: 1,
          };
        await backwardworkflowfun(updatedItem, false);
        await updateStepComplete(workorder_step_id, false);
      }
    }
     else {
        await backwardworkflowfun(stepUpdate, false);
      }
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
      return 'Enter E-mail';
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
    const parsedContent = JSON.parse(stringify);
    let contents;
    if (item?.numeric_unit === 'Timeframe') {
      contents =
        (formattedTime.split(' ')[0] + '-' + formattedTime.split(' ')[1]) + ',' +
        (parsedContent?.selectedEndTime
          ? parsedContent?.selectedEndTime[0] + '-' + parsedContent?.selectedEndTime[1]
          : '');
    } else {
      contents =
        (parsedContent?.selectedStartDate || '') + ',' +
        (parsedContent?.selectedEndDate || '') + ',' +
        (formattedTime.split(' ')[0] + '-' + formattedTime.split(' ')[1]) + ',' +
        (parsedContent?.selectedEndTime
          ? parsedContent?.selectedEndTime[0] + '-' + parsedContent?.selectedEndTime[1]
          : '');
      }
    item.content_note = contents;
    setSelectedStartTime(date);
    addinputFunction(item, contents, '');
    setStartTimeModalIsVisible(false);
  };
  const selectedEndTimeFun = date => {
    const formattedTime = moment(date).format('hh:mm A').split(' ');
    if (item?.numeric_unit === 'Timeframe') {
      const maxMoment = moment('11:59 PM', 'hh:mm A');
      const endTimeStr = formattedTime.join(' ');
      const endMoment = moment(endTimeStr, 'hh:mm A')

      // ✅ Condition 1: End must not exceed 11:59 PM today
      console.log(endMoment, maxMoment, 'maxMoment')
      if (endMoment.isAfter(maxMoment)) {
        setShowMessage('End time cannot go past 11:59 PM');
        setMessageModalVisible(true);
        setEndTimeModalIsVisible(false);
        return;
      }

      // ✅ Condition 2: End must be after start (if start exists)
      if (localDateAndTime.selectedStartTime) {
        const startTimeStr = localDateAndTime.selectedStartTime.join(' ');
        const startMoment = moment(startTimeStr, 'hh:mm A');

        if (endMoment.isSameOrBefore(startMoment)) {
          setShowMessage('End time must be later than start time');
          setMessageModalVisible(true);
          setEndTimeModalIsVisible(false);
          return;
        }
      }
    }
    setLocalDateAndTime({
      ...localDateAndTime,
      selectedEndTime: formattedTime,
    });
    const stringify = JSON.stringify({
      ...localDateAndTime,
      selectedEndTime: formattedTime,
    });
    const parsedContent = JSON.parse(stringify);
    let contents;
    if (item?.numeric_unit === 'Timeframe') {
      contents =
        (parsedContent?.selectedStartTime
          ? parsedContent?.selectedStartTime[0] + '-' + parsedContent?.selectedStartTime[1]
          : '') + ',' +
        (formattedTime[0] + '-' + formattedTime[1]);
    } else {
      contents =
        (parsedContent?.selectedStartDate || '') + ',' +
        (parsedContent?.selectedEndDate || '') + ',' +
        (parsedContent?.selectedStartTime
          ? parsedContent?.selectedStartTime[0] + '-' + parsedContent?.selectedStartTime[1]
          : '') + ',' +
        (formattedTime[0] + '-' + formattedTime[1]);
    }
    item.content_note = contents;
    setSelectedEndTime(date);
    addinputFunction(item, contents, '');
    setEndTimeModalIsVisible(false);
  };

  const selectedStartDateFun = date => {
    let formattedDate;
    const numeric_unit = ['Month/Day/Year', 'Day/Month/Year'];
    if (numeric_unit?.includes(item?.numeric_unit)) {
      formattedDate = moment(date).format(formatDateUnit(item?.numeric_unit));
    } else {
      formattedDate = moment(date).format('M/D/Y');
    }
    setLocalDateAndTime({
      ...localDateAndTime,
      selectedStartDate: formattedDate,
    });
    
    const parsedContent = {
      ...localDateAndTime,
      selectedStartDate: formattedDate,
    };
    let contents;
    const numeric_type = ['Date'];
    if(numeric_unit?.includes(item?.numeric_unit)){
     contents = (formattedDate || '');
    }else if((numeric_type?.includes(item?.numeric_type)) && item?.numeric_unit === 'Date Range'){
     contents =
      (formattedDate || '') + ',' + (parsedContent?.selectedEndDate || '');
    }else{
     contents =
      (formattedDate || '') + ',' +
      (parsedContent?.selectedEndDate || '') + ',' +
      (parsedContent?.selectedStartTime
        ? parsedContent?.selectedStartTime[0] + '-' + parsedContent?.selectedStartTime[1]
        : '')  + ',' +
      (parsedContent?.selectedEndTime
        ? parsedContent?.selectedEndTime[0] + '-' + parsedContent?.selectedEndTime[1]
        : '');
    }
    item.content_note = contents;
    addinputFunction(item, contents, '');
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
    const parsedContent = {
      ...localDateAndTime,
      selectedEndDate: formattedDate,
    };
    let contents;
    const numeric_type = ['Date'];
    if((numeric_type?.includes(item?.numeric_type)) && item?.numeric_unit === 'Date Range'){
     contents =
      (parsedContent?.selectedStartDate || '') + ',' + (formattedDate || '');
    }else{
       contents =
      (parsedContent?.selectedStartDate || '') + ',' +
      (formattedDate || '') + ',' +
      (parsedContent?.selectedStartTime
        ? parsedContent?.selectedStartTime[0] + '-' + parsedContent?.selectedStartTime[1]
        : '')  + ',' +
      (parsedContent?.selectedEndTime
        ? parsedContent?.selectedEndTime[0] + '-' + parsedContent?.selectedEndTime[1]
        : '');
    }

    item.content_note = contents;
    addinputFunction(item, contents, '');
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
  const HandleUpdateFields = async (
    textObj,
    woStep,
    field_stepType,
    noteSummary,
    wowfstepId,
  ) => {
    const constructorName = textObj?.constructor?.name;

    const isValidField =
      constructorName === 'PDFTextField' || constructorName === 't';

    if (!isValidField) {
      console.warn('Invalid field type. Skipping update.');
      return;
    }

    // 👇 Use woStep.content_note or fallback to empty string
    const updatedText = woStep?.content_note ?? '';

    if (field_stepType !== 'Note') {
      textObj.setText(updatedText);
    } else {
      const notes_item = noteSummary?.find(
        it => it?.reference_id === wowfstepId,
      );

      if (notes_item) {
        textObj.setText(notes_item?.note);
      }
    }
  };

  const HandleUpdateCheckBox = useCallback((checkBoxObj, value) => {
    if (!checkBoxObj) return;

    const isValidCheckBox =
      checkBoxObj.constructor?.name === 'PDFCheckBox' ||
      checkBoxObj.constructor?.name === 't';

    if (!isValidCheckBox) return;

    // const matchedItem = field_values?.find(
    //   item => item?.uuid === checkBoxName,
    // );

    if (value === true) {
      checkBoxObj.check(); // Check the checkbox
    } else {
      checkBoxObj.uncheck(); // Uncheck if not checked
    }

    // Ensure the checkbox remains editable
    checkBoxObj.enableEditing();
  }, []);
  const Handledropdown = useCallback((dropdown, value) => {
    if (!dropdown) return;

    const isValiddropdown =
      dropdown.constructor?.name === 'PDFDropdown' ||
      dropdown.constructor?.name === 't';

    if (!isValiddropdown) return;

    // const matchedItem = field_values?.find(
    //   item => item?.uuid === checkBoxName,
    // );

    dropdown.select(value);
  }, []);

  const onFormSubmit = async () => {
    setLoading(true);
    const matchedWorkflowStep =
      [...(it?.Workflows_steps ?? []), ...(it?.intial_Workflows_steps ?? [])]
        .find(step => step?.type === 'Complete Form');
    const {
      workflow_step_id: stepId,
      work_order_workflow_id: woworkflowId,
      workflow_id: workFlowId,
      workorder_step_id: wostepid,
    } = matchedWorkflowStep || {};
    let woItem = matchedWorkflowStep;
    const dataFlag = checkStepRules({
      item: woItem,
      flag: true,
      replaceWorkflowStep: replaceWorkflowStep,
      it: it,
      autoCheck: woItem?.type === ContentTypes.CHECKBOX ? false : true,
    });
   
    const masterFieldData = await getAllMasterfields();
    const localFields = masterFieldData?.filter(
      item => String(item?.field_type) === '1',
    );
    const calculationFields = masterFieldData?.filter(
      item =>
        String(item?.field_type) === '2' || String(item?.field_type) === '3',
    );
    const formattedCalculationFields = [
      ...new Map(
        calculationFields.map(item => {
          const field = `[${item?.field_name}]`;
          return [field.toLowerCase(), field]; // key = lowercase, value = original
        })
      ).values()
    ].join(', ');
    setTimeout(async () => {
      try {
        const caliculation_data = await getWoCaliculations(
          Number(interfacenumber),
          formattedCalculationFields,
        );
        const response = await getPdfmapping_fields(
          sono,
          stepId,
          woworkflowId,
          workFlowId,
          wostepid,
          matchedWorkflowStep,
          caliculation_data,
          localFields,
          calculationFields,
        );
      
        if (response?.success) {
          try {
            const uuid = await generateUuiduuidv4();
            const pdfData = response?.data[0];
            const fileName = `${pdfData?.name}`;
            const filedPath = `${pdfData?.path}`;
            const pdfContent = pdfData?.pdf || '';

            const attachmentPayload = {
              file_type: 'application/pdf',
              filename: fileName,
              content: pdfContent,
              work_order_id: sono,
              reference_id: wostepid,
              reference_type: notesTagsTypes.work_order_step,
              content_original: pdfContent,
              uuid_uuid: uuid,
              id: uuid,
              isConnected,
              pdfExists: matchedWorkflowStep?.attachment_list?.some(item =>
                item.file_path.includes(filedPath),
              ),
            };

            const mediaPayload = {
              thumbnail: `data:${attachmentPayload.file_type};base64,${attachmentPayload.content}`,
              // thumbnail_original: `data:${attachmentPayload.file_type};base64,${attachmentPayload.content_original}`,
              'thumbnail-name': attachmentPayload.filename,
              filename: attachmentPayload.filename,
              file_path: `file://${filedPath}`,
              original_file_path: `file://${filedPath}`,
              file_type: attachmentPayload.file_type,
            };
            try {
              await PostAttachMediaAsync({ ...attachmentPayload, ...mediaPayload });
            } catch (err) {
              console.error('Error posting media attachment:', err);
            }
            if (dataFlag && woItem.step_complete === 0) {
              await backwardworkflowfun({...woItem, step_complete: 1}, false);}
              await updateStepComplete(woItem?.workorder_step_id, false);
          } catch (err) {
            console.error('Error in PDF step processing:', err);
          }
        }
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
    wostepid,
    selectedstep,
    caliculation_data,
    localFields,
    calculationFields,
  ) {
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
    const techCode = await getUserFromStorageAsync(Strings.TECH_ID);
    const division_id = await getUserFromStorageAsync(Strings.DIVISION_ID);
    try {
      // Execute main database fetches in parallel
      const [
        workOrder,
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

      const workflowSteps = workOrderWorkflowStep?.map(item => {
        const attribute = JSON.parse(item?.attribute);
        return attribute[0];
      });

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

      const [noteSummary] = await Promise.all([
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
      const choicesRes = workOrderWorkflowStep?.flatMap(item => {
        try {
          const parsed = JSON.parse(item?.choice_attribute || '[]');
          return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
          console.error('Error parsing choice_attribute:', error);
          return [];
        }
      });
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
      const technicianData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM technician WHERE id = ?`,
            [techCode],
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
      const divisionData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM division WHERE division_id = ?`,
            [division_id],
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
      let masterformArr = master_form;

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
                  setShowMessage('No master form is tied to this workflow. Please contact your administrator or check the workflow in Maintenance.');
                  setMessageModalVisible(true);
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

        const folderName = 'ninepack';

        const externalDir = RNFS.ExternalDirectoryPath;
        const folderPath = `${externalDir}/${folderName}`;

        const originalFileName = 'original_' + mappings.name;
        const originalFilePath = `${folderPath}/${originalFileName}`;

        // const newFileName = 'original_' + `${wostepid}_${item.name}`;

        const newFileName = 'original_' + `${wostepid}_${mappings.name}`;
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

        form
          .getFields()
          .filter(field => !field.getName()?.includes('.'))
          .forEach(async field => {
            const fieldName = field.getName();
            const textObj = form.getTextField(fieldName);
            if (!textObj) {
              console.warn(`No text field found for ${fieldName}`);
              return;
            }

            const matchedLocalField = localFields?.find(
              item => item?.pdf_field.toLowerCase() === fieldName.toLowerCase(),
            );
            const matchedCalculationField = calculationFields?.find(
              item => item?.pdf_field.toLowerCase() === fieldName.toLowerCase(),
            );

            // If calculation field matched, use its value
            if (matchedCalculationField) {
              const calcValue =
                caliculation_data?.[matchedCalculationField?.field_name];
              if (calcValue !== undefined) {
                textObj.setText(String(calcValue));
              }
            }

            // If local field matched, get data based on table
            if (matchedLocalField) {
              let fieldValue;
              const sourceFieldName = matchedLocalField.field_name;
              switch (matchedLocalField?.table_name) {
                case 'customer':
                  fieldValue = customerData?.[sourceFieldName];
                  break;
                case 'work_order':
                  fieldValue = workOrder?.[sourceFieldName];
                  break;
                case 'contact':
                  fieldValue = contactData?.[sourceFieldName];
                  break;
                case 'assignment':
                  fieldValue = assignmentData?.[sourceFieldName];
                  break;
                case 'sponsor':
                  fieldValue = sponsorData?.[sourceFieldName];
                  break;
                case 'equipment':
                  fieldValue = equipmentData?.[sourceFieldName];
                  break;
                case 'technician':
                  fieldValue = technicianData?.[sourceFieldName];
                  break;
                case 'division':
                  fieldValue = divisionData?.[sourceFieldName];
                  break;
                default:
                  console.warn(
                    `Unhandled table name: ${matchedLocalField?.table_name} for field: ${fieldName}`,
                  );
                  break;
              }

              if (fieldValue !== undefined) {
                textObj.setText(String(fieldValue));
              }
            }
          });

        form
          .getFields()
          .filter(field => field.getName()?.includes('.'))
          .forEach(async field => {
            const actual_name = field.getName();
            let fieldName = field.getName();
            let field_stepType;

            if (fieldName?.includes('.')) {
              const lastDotIndex = fieldName.lastIndexOf('.');
              const fieldBase = fieldName.substring(0, lastDotIndex);
              const fieldStepType = fieldName.substring(lastDotIndex + 1);

              fieldName = fieldBase;
              field_stepType = fieldStepType;
            } else {
              fieldName = fieldName;
            }
            const matchedStep = workflowSteps?.find(
              step =>
                step?.master_form_field?.trim().toLowerCase() ===
                fieldName?.trim().toLowerCase(),
            );

            if (!matchedStep) {
              console.warn(
                `Skipping field "${actual_name}" because matchedStep not found`,
              );
              return; // skip to next field
            }

            const stepId = matchedStep ? matchedStep?.workflow_step_id : null;

            const woStep = workOrderWorkflowStep.find(
              step => step?.workflow_step_id === stepId,
            );

            if (!woStep) {
              console.warn(
                `Skipping field "${actual_name}" because woStep not found`,
              );
              return;
            }

            const fieldType = field.constructor.name;

            try {
              if (fieldType === 'PDFTextField') {
                const textField = form.getTextField(actual_name);
                if (textField) {
                  await HandleUpdateFields(
                    textField,
                    woStep,
                    field_stepType,
                    noteSummary,
                    woStep?.work_order_workflow_step_id,
                  );
                } else {
                  console.warn(`Missing textField for ${actual_name}`);
                }
              } else if (fieldType === 'PDFCheckBox') {
                const checkBoxObj = form.getCheckBox(actual_name);
                let stepCompl;
                let matched_choice = [];
                if (field_stepType === 'CheckBox') {
                  stepCompl = String(woStep?.step_complete) === '1';
                } else {
                  const parsedChoiceResult = JSON.parse(woStep?.choice_result);
                  matched_choice = choicesRes?.filter(
                    item =>
                      Number(item.workflow_step_choice_id) ===
                        Number(parsedChoiceResult?.choice_result) &&
                      item?.response?.toLowerCase() ===
                        field_stepType?.toLowerCase(),
                  );
                }
                if (checkBoxObj) {
                  await HandleUpdateCheckBox(
                    checkBoxObj,
                    matched_choice.length > 0 || stepCompl,
                    fieldName,
                  );
                } else {
                  console.warn(`Missing checkBoxObj for ${actual_name}`);
                }
              } else if (fieldType === 'PDFDropdown') {
                const dropdown = form.getDropdown(actual_name);
                const parsedChoiceResult = JSON.parse(woStep?.choice_result);
                const matched_choice = choicesRes?.filter(
                  item =>
                    Number(item.workflow_step_choice_id) ===
                    Number(parsedChoiceResult?.choice_result),
                );
                if (
                  dropdown &&
                  matched_choice?.length > 0 &&
                  matched_choice[0].response
                ) {
                  await Handledropdown(dropdown, matched_choice[0].response);
                } else {
                  console.warn(`Missing dropdown for ${actual_name}`);
                }
              }

              if (typeof field.getAcroField === 'function') {
                const acroField = field.getAcroField();
                if (acroField && typeof acroField.setFlag === 'function') {
                  acroField.setFlag('ReadOnly', false);
                } else {
                  console.warn(
                    `AcroField missing or invalid for field ${field.getName()}`,
                  );
                }
              } else {
                console.warn(
                  `field.getAcroField() is not a function for field ${field.getName()}`,
                );
              }
            } catch (error) {
              // Handle field errors if needed
            }
          });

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
            fileName: mappings?.name,
            filePath: newFilePath,
            // pdfMappingFields: pdfMappingFields,
            // mappingPdf: mappings.pdf,
            workorder: sono,
            replaceWorkflowStep: replaceWorkflowStep,
            it: it,
            workflow_step_id: step,
            workorder_workflow: workorder_workflow_id,
            workflow_id: workflow_id,
            item: selectedstep,
            // completeStepLevel,
          },
        });

        // try {
        //   pdfMappingFields =
        //     typeof mappings.pdf_mapping_fields === 'string'
        //       ? JSON.parse(mappings.pdf_mapping_fields)
        //       : mappings.pdf_mapping_fields;
        // } catch (error) {
        //   return {
        //     success: false,
        //     data: {},
        //     reason: 'Invalid JSON format in pdf_mapping_fields.',
        //   };
        // }

        // if (!Array.isArray(pdfMappingFields)) {
        //   return {
        //     success: false,
        //     data: {},
        //     reason: 'pdf_mapping_fields must be an array.',
        //   };
        // }
        // for (const field of pdfMappingFields) {
        //   let fieldValue = '';
        //   const fieldName = field?.name || field;

        //   switch (field?.table_name) {
        //     case 'customer':
        //       fieldValue = customerData?.[field.field_name] ?? null;
        //       break;
        //     case 'work_order':
        //       fieldValue = workOrder?.[field.field_name] ?? null;
        //       break;
        //     case 'contact':
        //       fieldValue = contactData?.[field.field_name] ?? null;
        //       break;
        //     case 'assignment':
        //       fieldValue = assignmentData?.[field.field_name] ?? null;
        //       break;
        //     case 'sponsor':
        //       fieldValue = sponsorData?.[field.field_name] ?? null;
        //       break;
        //     case 'equipment':
        //       fieldValue = equipmentData?.[field.field_name] ?? null;
        //       break;
        //     case 'workflow':
        //       let masterFieldName = '';
        //       // if (
        //       //   ['Yes', 'No', 'Selections Only'].includes(field.step_type_field)
        //       // )
        //       // {
        //       //   masterFieldName = field.field_name;
        //       // } else {
        //       //   masterFieldName = field.name;
        //       // }
        //       masterFieldName = field.name;
        //       const matchedStep = workflowSteps.find(step => {
        //         let masterformArr = [];
        //         try {
        //           if (typeof step.master_form_field === 'string') {
        //             masterformArr = JSON.parse(step.master_form_field);
        //           } else if (Array.isArray(step.master_form_field)) {
        //             masterformArr = JSON.parse(step.master_form_field);
        //           } else if (
        //             typeof step.master_form_field === 'object' &&
        //             step.master_form_field !== null
        //           ) {
        //             // Already an object but not in an array
        //             masterformArr = [step.master_form_field];
        //           }
        //         } catch (e) {}
        //         return (
        //           Array.isArray(masterformArr) &&
        //           masterformArr.some(f => f.field_name === masterFieldName)
        //         );
        //       });

        //       const stepId = matchedStep ? matchedStep.workflow_step_id : null;
        //       const woStep = workOrderWorkflowStep.find(
        //         step => step.workflow_step_id === stepId,
        //       );
        //       if (matchedStep) {
        //         if (
        //           field.step_type_field === 'Input Value' &&
        //           woStep?.content_note
        //         ) {
        //           fieldValue = woStep.content_note;
        //         } else if (field.step_type_field === 'Comment') {
        //           let note;
        //           if (woStep) {
        //             note = noteSummary?.find(
        //               note =>
        //                 String(note.reference_id) ===
        //                 String(woStep?.work_order_workflow_step_id),
        //             );
        //           }
        //           fieldValue = note?.note;
        //         } else if (field.step_type === 'Check Box') {
        //           fieldValue = woStep?.step_complete === 1 ? 'Checked' : '';
        //         } else if (
        //           ['Yes', 'No', 'Selections Only'].includes(
        //             field.step_type_field,
        //           )
        //         ) {
        //           let choices;
        //           // if (['Yes', 'No'].includes(field?.step_type_field)) {
        //           //   choices = choicesRes.find(
        //           //     choic =>
        //           //       choic.workflow_step_id === stepId &&
        //           //       choic.response === field?.step_type_field,
        //           //   );
        //           // } else {
        //           choices = choicesRes.find(
        //             choic =>
        //               choic.workflow_step_id === stepId &&
        //               choic.workflow_step_choice_id ===
        //                 Number(woStep.choice_result),
        //           );

        //           // }
        //           if (woStep && choices) {
        //             if (['Yes', 'No'].includes(field.step_type_field)) {
        //               if (
        //                 choices &&
        //                 field.step_type_field === choices.response
        //               ) {
        //                 fieldValue = 'Checked';
        //               } else {
        //                 fieldValue = '';
        //               }
        //             } else {
        //               fieldValue = choices ? choices.response : '';
        //             }
        //           }
        //         }
        //         break;
        //       }
        //   }

        //   field.value = fieldValue;
        // }

        // try {
        //   const pdfContent = mappings.original_path_url
        //     ? await ReadFilesFromLocalStorage(mappings.original_path_url)
        //     : null;

        //   mappingsFields.push({
        //     workflows: workflowStepDetails,
        //     name: mappings.name,
        //     pdf: pdfContent
        //       ? pdfContent.toString()
        //       : mappings.pdf
        //       ? mappings.pdf.toString()
        //       : null,
        //     field_values: pdfMappingFields,
        //   });
        // } catch (error) {}
      }
return true;
      // return {success: true, data: mappingsFields};
    } catch (error) {
      return false;
      // return {success: false, data: {}, reason: error.message};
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
     handleWorkFlowChildrenNoteModal
            ({isOpen:!workflowChildrenNoteModal.isOpen,AddEditModalDataState: {
            isEdited:localdbnotes?.length === 0 ? false : true,
              route:route,
              params:route.params,
              item:item,
              flag:false,
              isDetailsNotes:true,
              navigateTwoStop:true,
              handleDetailsSelectedNoteId:null,
              newFigmaScreens:newFigmaScreens.NotesScreenVersion,
              when:() => {},
              isWorkflows:true,
              isWorkflowsAdd:localdbnotes?.length === 0 ? true : false,
              sono:sono,
              i:item,
              customerName:'WorkflowStep',
              addNoteForStepSoftReload:addNoteForStepSoftReload,
              selectedWorkflowstepItem:item,
              editNoteForStepSoftReload:editNoteForStepSoftReload
        }})
  };

  const handleNoteEditPress = item => {
    const noteItem = item?.notes?.workorder_workflow_step_notes[0]
     handleWorkFlowChildrenNoteModal({
      isOpen:!workflowChildrenNoteModal.isOpen,
      AddEditModalDataState:
             {
            isEdited:localdbnotes?.length === 0 ? false : true,
              route:route,
              params:route.params,
              item:noteItem,
              flag:false,
              isDetailsNotes:true,
              navigateTwoStop:true,
              handleDetailsSelectedNoteId:null,
              newFigmaScreens:newFigmaScreens.NotesScreenVersion,
              when:() => {},
              isWorkflows:true,
              isWorkflowsAdd:localdbnotes?.length === 0 ? true : false,
              sono:sono,
              i:item,
              customerName:'WorkflowStep',
              addNoteForStepSoftReload:addNoteForStepSoftReload,
              selectedWorkflowstepItem:noteItem,
              editNoteForStepSoftReload:editNoteForStepSoftReload
        }})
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
            MathTruncHandler(item.work_order_workflow_id).toString() !==
            MathTruncHandler(workOrderWorkflowId).toString(),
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
  const insertWorkFlowForYes = async (response, item) => {
    try {
      if (response !== null) {
        if (response?.success === true) {
          handleYesOrNoModalData({isLoadingOrCheck: false});

          await updateLocalDbWorkOrderStep(
            item?.workorder_step_id,
            '',
            response?.data?.choice_result,
          );
          await bulkUpdateUsers(response?.updated_workflows);
          item.automation_work_flow_ids =
            response?.data?.choice_result?.work_order_workflow_ids;
          item.automation_workflows_name =
            response?.data?.choice_result?.workflows_name;
          const result = await insertWorkflowData(
            response?.workflow_response,
            response?.workflow_response[0]?.Steps,
          );
          return {result, updatedWorkflows: response?.updated_workflows};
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
        return result;
      }
    } catch (err) {
      throw err;
    }
  };

    const updateReqStatusForYesOrNo = async (choiceId, item) => {
    try {
      let request_body = {
        workorder_step_id: MathTruncHandler(item?.workorder_step_id),
        workorder_id: MathTruncHandler(sono),
        workorder_workflow_id: MathTruncHandler(item?.work_order_workflow_id),
        content_note: item?.content_note || '',
        choice_result: item?.choice_result || null,
      };
      if (!isConnected) return;
        const response = await automationWorkflowsApiCall(request_body);
        if (response?.success === true) {
        const choiceAttributes = response?.data.choice_attribute || [];
        const matchedChoice = choiceAttributes.find(
          (item) => item.workflow_step_choice_id === choiceId
        );

        item.image_required = matchedChoice?.image_required ?? item?.image_required;
        item.note_required = matchedChoice?.note_required ?? item?.note_required;
        }
      
      return response;
    } catch (err) {
      throw err;
    }
  };

const getResponseWorkflow = async (workflow_step_choice_id) => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT response_workflow_id FROM workflow_step_choice WHERE workflow_step_choice_id = ?',
          [Number(workflow_step_choice_id)],
          (txSelect, results) => {
            const data = [];
            for (let i = 0; i < results.rows.length; i++) {
              const row = results.rows.item(i);
              let parsedRow = { ...row };
              try {
                parsedRow.response_workflow_id = JSON.parse(row.response_workflow_id);
              } catch (parseError) {
                parsedRow.response_workflow_id = []; // fallback if parse fails
              }
              data.push(parsedRow);
            }
            resolve(data);
          },
          (txError, error) => {
            reject(error);
          }
        );
      });
    } catch (err) {
      reject(err);
    }
  });
};

  const handleChangeRadioEventsInAutomation = async (obj, item) => {
        try {
           const isAlreadySelected = selectedYesNoChoiceId === obj.choice_id;
    setSelectedYesNoChoiceId(isAlreadySelected ? '' : obj.choice_id);
    const getResponseWorkflowData = await getResponseWorkflow(obj.choice_id);

    // Set modal text style depending on conditions
    if (getResponseWorkflowData?.[0]?.response_workflow_id?.length > 0) {
      handleYesOrNoModalData({
        isAddOrRemoveText: obj.choice_id === item.choice_result,
      });
    }

    if (
      getResponseWorkflowData?.[0]?.response_workflow_id?.length === 0 &&
      item.automation_work_flow_ids?.length > 0
    ) {
      handleYesOrNoModalData({isAddOrRemoveText: true});
    }

    // If automation workflows exist, open modal with callback stored in ref
    if (item.automation_work_flow_ids?.length > 0) {
      handleRemovedWorkflowData({
        isOpen: true,
        selectedResponse: item.step_choice.find(
          step => step.choice_id === selectedYesNoChoiceId,
        )?.response,
        removedWorkflows: item.automation_workflows_name.join(','),
        proceedButtonCallbackHandler: () =>
          handleRadioEventsOnModalConfirmation(obj, item, getResponseWorkflowData),
      });
    } else {
      // If no automation workflows, trigger action directly
      await handleRadioEventsOnModalConfirmation(obj, item, getResponseWorkflowData);
          }
        } catch (error) {
        }
  };

  const getWorkflowIdByWorkOrderWorkFlowId = work_order_workflow_id => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM work_order_workflow WHERE work_order_workflow_id = ?',
          [work_order_workflow_id],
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

  const handleRadioEventsOnModalConfirmation = async (obj, item, getResponseWorkflowData) => {

    try {
      const uuidNo = await generateUuiduuidv4();
      // const getResponseWorkflowData = await getResponseWorkflow(obj.choice_id);

      if (
        (item.automation_work_flow_ids &&
          item.automation_work_flow_ids.length > 0) ||
        getResponseWorkflowData?.[0]?.response_workflow_id?.length > 0
      ) {
        await handleYesOrNoModalData({isOpen: true, isLoadingOrCheck: true});
        const updateReqStatus = await handleRadioYesNoButtonPress(
          obj.choice_id,
          uuidNo,
          false
        );
        let updatedWorkflows = [...workflows];
        if (
          item.automation_work_flow_ids &&
          item.automation_work_flow_ids.length > 0
        ) {
          for (const id of item.automation_work_flow_ids) {
            // const {workflow_id} = await getWorkflowIdByWorkOrderWorkFlowId(id);
            updatedWorkflows = updatedWorkflows.filter(
              wf =>
                MathTruncHandler(wf.work_order_workflow_id).toString() !==
                MathTruncHandler(id).toString(),
            );
            const resdel = await deleteWorkFlowAsync(
              0,
              MathTruncHandler(id),
              MathTruncHandler(sono),
              uuidNo,
              isConnected,
            );

            deleteWorkorderWorkflowBasedOnId(id, 0, false);
          }
        }

        const insertWorkFlowForYesData = await insertWorkFlowForYes(
          updateReqStatus,
          item,
        );

        const mergedWorkflows = [
          ...updatedWorkflows,
          ...(insertWorkFlowForYesData?.result?.updatedWorkflows || []),
        ];

        const updated = insertWorkFlowForYesData?.updatedWorkflows || [];

        const updatedMap = new Map(
          updated.map(item => [
            Number(item.work_order_workflow_id),
            item.line_number,
          ]),
        );

        const finalWorkflows = mergedWorkflows.map(workflowItem => ({
          ...workflowItem,
          line_number:
            updatedMap.get(Number(workflowItem.work_order_workflow_id)) ??
            workflowItem.line_number,
        }));
        let initialExpandedSteps = {...expandedSteps};
        finalWorkflows?.forEach(workflow => {
          workflow?.Workflows_steps?.forEach(step => {
            if (step?.children?.length > 0) {
              initialExpandedSteps[step.workorder_step_id] = true;
            }
          });
        });
        await saveUserInLocalStorageAsync(
          initialExpandedSteps,
          'expandedSteps',
        );
        setExpandedSteps(initialExpandedSteps);
        setworkflows(finalWorkflows);
        handleYesOrNoModalData({isOpen: false});
      } else {
        // Alert.alert('fff', JSON.stringify(getResponseWorkflowData))
        await handleRadioYesNoButtonPress(obj.choice_id, uuidNo, true);
      }
    } catch (error) {
      handleYesOrNoModalData({isOpen: false});
      // Optionally notify user here
    }
  };


  const renderStepNameView = (item, orientation, fontSize) => (
    <View style={ChildSerisStepsStyles.nameTextView(orientation)}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text style={[ChildSerisStepsStyles.StepName(fontSize), { textAlignVertical: 'center' }]}>
        {item.name}
        {item?.step_required && (
          <Text style={[ChildrenworkflowStyles.required(fontSize),{ textAlignVertical: 'center' }]}> *</Text>
        )}
      </Text>
          {item?.resallowCustomerView && (
            <EyeIcon
              width={20}
              height={20}
              style={{ marginLeft: 5,alignSelf: 'center' }}
            />
          )}
          </View>
    </View>
  );

  const iconSizeValue = increaseIconSize(24, iconSize);

  const renderAttachmentIcon = (item, iconSize, handleAttachModal) => {
    const choiceId = item?.choice_result
    const matchedChoice = item?.step_choice.find(
                          (item) => item.choice_id === choiceId)
    const isRequired =
      item?.type === ContentTypes.CONTENT_TYPE
        ? item?.step_required
        : (item?.type === ContentTypes.YESNO || item?.type === ContentTypes.MULTIPLECHOICE) ? matchedChoice?.image_required ?? item?.image_required : item?.image_required;
    const hasAttachments = item?.attachment_list?.length > 0;

    const getIconComponent = () => {
      if (hasAttachments) {
        return GalleryIcon;
      }
      return isRequired ? ReqGalleryAddIcon : GalleryAddIcon;
    };
    const IconComponent = getIconComponent();

    return (
      <TouchableOpacity onPress={handleAttachModal}>
        <View style={WorkFlowStyles.userIconView}>
          <View style={{marginTop: 2, marginRight: 8}}>
            <IconComponent width={iconSizeValue} height={iconSizeValue} />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderNoteIcon = (item, localdbnotes, iconSize) => {

    const choiceId = item?.choice_result
    const matchedChoice = item?.step_choice.find(
                          (item) => item.choice_id === choiceId)
    const isRequired = item?.step_required ? (item?.type === ContentTypes.YESNO || item?.type === ContentTypes.MULTIPLECHOICE) ? matchedChoice?.note_required ?? item?.note_required : item?.note_required : item?.note_required;
    const hasNotes = localdbnotes?.length > 0 ;

    const onPress = hasNotes
      ? () => handleNoteEditPress(item)
      : () => handleNoteModalToggle(item);

    const ContainerStyle = hasNotes
      ? WorkFlowStyles.editIconView2
      : WorkFlowStyles.pencilView;

    const Icon = hasNotes
      ? EditPencilIcon
      : isRequired
      ? AnchorIcon
      : BlackIcon;

    const iconStyle = hasNotes
      ? WorkFlowStyles.editimgstyle(iconSize)
      : WorkFlowStyles.pencilImgstyle(iconSize);

    return (
      <TouchableOpacity onPress={onPress}>
        <View style={ContainerStyle}>
          <View style={{marginTop: 2, marginRight: 2}}>
            <Icon
              style={iconStyle}
              width={iconSizeValue}
              height={iconSizeValue}
            />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderStepStatusIcon = (item, iconSize) => {
    const isComplete = item?.step_complete === 1;
    return (
      <Icon
        name={isComplete ? IconNames.CHECKMARK : IconNames.STOP}
        size={increaseIconSize(IconSizes.SMALL, iconSize)}
        color={isComplete ? undefined : Colors.white}
        style={ChildrenworkflowStyles.checkMark}
      />
    );
  };

  const renderStepInstructions = (item, fontSize) => {
    if (!item?.step_instructions) return null;
    return (
      <View>
        <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
          Instructions:
        </Text>
        <Text style={ChildSerisStepsStyles.descTxt(fontSize)}>
          {item?.step_instructions}
        </Text>
      </View>
    );
  };

  const renderNotesTitle = () => {
    if (localdbnotes?.length > 0) {
      return (
        <View>
          <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
            Notes :
          </Text>
        </View>
      );
    }
    return null;
  };

  const renderNotesList = () => {
    if (localdbnotes?.length > 0) {
      return (
        <FlatList
          data={localdbnotes}
          extraData={localdbnotes}
          keyExtractor={item => item?.id?.toString()}
          initialNumToRender={localdbnotes.length}
          renderItem={({item}) => (
            <WorkflowNoteItem
              item={item}
              params={route.params}
              action={false}
              refresh={isFocused}
              selectedNoteId={selectedNoteId2}
              id={userId}
              when={() => {}}
              isDetailsNotes={true}
              handleDetailsSelectedNoteId={() => {}}
              numberOfLinesTwo={false}
              removeNoteForStep={removeNoteForStep}
              editNoteForStepSoftReload={editNoteForStepSoftReload}
              sono={sono}
              isEdited={true}
            />
          )}
          keyboardShouldPersistTaps="always"
        />
      );
    }
    return null;
  };

  const ExpandedAttachments = ({
    attachments,
    iconSize,
    NavigateToImage,
    HandleAttachmentDeleteModal,
    setimageViewExpanded,
  }) => {
    return (
      <View style={Workorderstyles.mainexpandimagetagView}>
        {chunkArray(attachments.slice(5), 5).map((chunk, rowIndex) => (
          <View key={rowIndex} style={Workorderstyles.secondimgExpanded}>
            {chunk.map(it => (
              <View key={it.ID} style={Workorderstyles.specificImg}>
                <TouchableOpacity
                  onPress={() => NavigateToImage(it)}
                  onLongPress={() => HandleAttachmentDeleteModal(it)}>
                  <Image
                    source={{uri: it.thumbnail}}
                    style={Workorderstyles.imageStyle(iconSize)}
                  />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ))}

        <TouchableOpacity onPress={() => setimageViewExpanded(false)}>
          <Icon
            name={IconNames.CHEVRONUPOUTLINE}
            size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
            color={Colors.black2}
            style={Workorderstyles.imgLstIcon}
          />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View
      key={MathTruncHandler(item?.workorder_step_id)}
      pointerEvents={jobStatus === 'Completed' ? 'none' : 'auto'}
      style={{
        width: '100%',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
      }}>
      <View
        key={MathTruncHandler(item?.workorder_step_id)}
        style={{
          width: '100%',
        }}>
        {ContentTypes.CONTENT_TYPE === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <View>
                    <AttachContentIcon
                      // width={iconSizeValue}
                      // height={iconSizeValue}
                      width={30}
                      height={30}
                    //  style={{padding: 5}}
                    />
                  </View>

                  <View>{renderStepNameView(item, orientation, fontSize)}</View>
                </View>

                <View style={ChildrenworkflowStyles.stepsIconsContainer}>
                  <View>
                    {renderAttachmentIcon(item, iconSize, handleAttachModal)}
                  </View>
                  <View>{renderNoteIcon(item, localdbnotes, iconSize)}</View>

                  <TouchableOpacity
                    onPress={() => handleCheckbox(item)}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {renderStepStatusIcon(item, iconSize)}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            <View>
              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList()}</View>

              <>
                {renderWorkFlowAttachments()}
                {imageViewExpanded && workOrderAttachments.length > 1 && (
                  <ExpandedAttachments
                    attachments={workOrderAttachments}
                    iconSize={iconSize}
                    NavigateToImage={NavigateToImage}
                    HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
                    setimageViewExpanded={setimageViewExpanded}
                  />
                )}
              </>
            </View>
          </View>
        ) : ContentTypes.NUMERIC === item.type ? (
          <View style={ChildrenworkflowStyles.addInpt}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <View>
                    <CheildIcon width={30} height={30} style={{marginTop: 2}} />
                  </View>

                  <View>{renderStepNameView(item, orientation, fontSize)}</View>
                </View>

                <View style={ChildrenworkflowStyles.stepsIconsContainer}>
                  <View>
                    {renderAttachmentIcon(item, iconSize, handleAttachModal)}
                  </View>
                  <View>{renderNoteIcon(item, localdbnotes, iconSize)}</View>
                  <TouchableOpacity
                    onPress={() => handleCheckbox(item)}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {renderStepStatusIcon(item, iconSize)}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            <View>
              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>
                  <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                    Content : {' '}
                    {item?.numeric_type === 'General Fields'
                      ? item?.numeric_unit
                      : `${item?.numeric_type} ${item?.numeric_unit}`}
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
                            // alignItems: 'center',
                            // justifyContent: 'center',
                            marginTop: 3,
                            // margin:3
                          }}>
                          <TouchableOpacity
                            onPress={() => setStartDateModalIsVisible(true)}>
                            <View
                              style={{
                                height: 28,
                                width:  orientation === Varaitions.LANDSCAPE
                                            ? (WINDOWHEIGHT * 40) / 100
                                            : (WINDOWWIDTH * 90) / 100,
                                borderWidth: 1,
                                justifyContent: 'center',
                                borderColor: Colors.bgColor,
                                borderRadius: 8,
                                margin:5
                              }}>
                              {localDateAndTime?.selectedStartDate ? (
                                <Text
                                  style={{
                                    marginHorizontal: 10,
                                    fontSize: 15,
                                    // letterSpacing: 0.5,
                                    fontFamily: FontsFamily.SOFIAPRO,
                                  }}>
                                  {moment(
                                    localDateAndTime?.selectedStartDate,
                                    formatDateUnit(item?.numeric_unit),
                                  ).format(formatDateUnit(item?.numeric_unit))}
                                </Text>
                              ) : (
                                <Text
                                  style={{
                                    marginHorizontal: 10,
                                    fontSize: 15,
                                    letterSpacing: 0.5,
                                    fontFamily: FontsFamily.SOFIAPRO,
                                    color: item?.content_note
                                      ? 'black'
                                      : '#CCCCCC',
                                  }}>
                                  Input Date ({item?.numeric_unit})
                                </Text>
                              )}
                            </View>
                          </TouchableOpacity>
                        </View>

                      </View>
                    </View>
                  )}

                {(item?.numeric_type === 'Date/Time' ||
                  item?.numeric_type === 'Date') &&
                  (item?.numeric_unit === 'Day of the week selection' ||
                    item?.numeric_unit === 'Day of the week') && (
                    <View>
                      <View
                        style={{
                          // justifyContent: 'center',
                          // alignItems: 'center',
                          margin: 5,
                          //  backgroundColor:'orange'
                        }}>
                        <TouchableOpacity
                          onPress={() => setCalendarModalVisible(true)}>
                          <View
                            style={{
                              height: 28,
                                width:  orientation === Varaitions.LANDSCAPE
                                            ? (WINDOWHEIGHT * 40) / 100
                                            : (WINDOWWIDTH * 90) / 100,
                              borderWidth: 1,
                              justifyContent: 'center',
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 15,
                                letterSpacing: 0.5,
                                color: item?.content_note ? 'black' : '#CCCCCC',

                                fontFamily: item?.content_note
                                  ? FontsFamily.SOFIAPRO
                                  : FontsFamily.SOFIAPRO,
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
                      <View
                        style={{
                          // justifyContent: 'center',
                          // alignItems: 'center',
                          //  backgroundColor:'red',
                          margin: 5
                        }}>
                        <TouchableOpacity
                          onPress={() => setCalendarModalVisible(true)}>
                          <View
                            style={{
                              height: 28,
                                 width:  orientation === Varaitions.LANDSCAPE
                                            ? (WINDOWHEIGHT * 40) / 100
                                            : (WINDOWWIDTH * 90) / 100,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                              // marginBottom:4
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                color: item?.content_note ? 'black' : '#CCCCCC',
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
                          // alignItems: 'center',
                          // justifyContent: 'center',
                          marginTop: 3,
                          margin: 4,

                        }}>
                        <TouchableOpacity
                          onPress={() => setCalendarModalVisible(true)}>
                          <View
                            style={{
                              height: 28,
                                width:  orientation === Varaitions.LANDSCAPE
                                            ? (WINDOWHEIGHT * 40) / 100
                                            : (WINDOWWIDTH * 90) / 100,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                color: item?.content_note ? 'black' : '#CCCCCC',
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
                          // alignItems: 'center',
                          // justifyContent: 'center',
                          marginTop: 3,
                          margin: 4
                        }}>
                        <TouchableOpacity
                          onPress={() => setCalendarModalVisible(true)}>
                          <View
                            style={{
                              height: 28,
                             width:  orientation === Varaitions.LANDSCAPE
                                            ? (WINDOWHEIGHT * 40) / 100
                                            : (WINDOWWIDTH * 90) / 100,
                              borderWidth: 1,
                              justifyContent: 'center',
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                color: item?.content_note ? 'black' : '#CCCCCC',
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
                      <View
                        style={{
                          // alignItems: 'center',
                          // justifyContent: 'center',
                          // margin:4
                        }}>
                        <TouchableOpacity
                          onPress={() => setCalendarModalVisible(true)}>
                          <View
                            style={{
                              height: 28,
                               width:  orientation === Varaitions.LANDSCAPE
                                            ? (WINDOWHEIGHT * 40) / 100
                                            : (WINDOWWIDTH * 90) / 100,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                              margin: 4
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                color: item?.content_note ? 'black' : '#CCCCCC',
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
                              localDateAndTime?.selectedStartTime.length ===
                                2 ? (
                                <Text
                                  style={{
                                    fontSize: 15,
                                    letterSpacing: 0.5,
                                    fontFamily: FontsFamily.SOFIAPRO,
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
                              height: 28,
                              width: 80,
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                }}>
                                {localDateAndTime?.selectedStartTime[1]}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  fontSize: 15,
                                  // letterSpacing: 0.5,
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
                              margin: 4
                            }}>
                            <TouchableOpacity
                              onPress={() => setStartDateModalIsVisible(true)}>
                              <View
                                style={{
                                  height: 28,
                                  width: 148,
                                  borderWidth: 1,
                                  backgroundColor: 'white',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                  borderRadius: 8,
                                  borderColor: Colors.bgColor,
                                }}>
                                {localDateAndTime?.selectedStartDate ? (
                                  <Text
                                    style={{
                                      fontSize: 15,
                                      letterSpacing: 0.5,
                                      fontFamily: FontsFamily.SOFIAPRO,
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
                                height: 28,
                                width: 90,
                                borderWidth: 1,
                                justifyContent: 'center',
                                alignItems: 'center',
                                borderRadius: 8,
                              }}>
                              {localDateAndTime?.selectedStartTime &&
                              localDateAndTime?.selectedStartTime.length ===
                                2 ? (
                                <Text
                                  style={{
                                    fontSize: 15,
                                    letterSpacing: 0.5,
                                    fontFamily: FontsFamily.SOFIAPRO,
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
                              height:28,
                              width: 90,
                              borderWidth: 1,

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
                            margin: 4
                          }}>
                          <TouchableOpacity
                            onPress={() => setStartDateModalIsVisible(true)}>
                            <View
                              style={{
                                height: 28,
                                width: 155,
                                borderWidth: 1,
                                backgroundColor: 'white',
                                justifyContent: 'center',
                                alignItems: 'center',
                                borderRadius: 8,
                                borderColor: Colors.bgColor,
                                margin: 4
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
                                height:28,
                                width: 155,
                                borderWidth: 1,
                                backgroundColor: 'white',
                                justifyContent: 'center',
                                alignItems: 'center',
                                borderRadius: 8,
                                borderColor: Colors.bgColor,
                                margin: 4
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
                              height: 28,
                              width: 90,
                              borderWidth: 1,
                              borderColor: Colors.bgColor,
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                }}>
                                {localDateAndTime?.selectedStartTime[0]}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: '#CCCCCC',
                                }}>
                                Input Time
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                        <View
                          style={{
                            marginLeft: 10,
                            height: 28,
                            width: 90,
                            borderWidth: 1,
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
                                fontFamily: FontsFamily.SOFIAPRO,
                              }}>
                              {localDateAndTime?.selectedStartTime[1]}
                            </Text>
                          ) : (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                color: '#CCCCCC',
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
                              height: 28,
                              width: 90,
                              borderWidth: 1,
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 8,
                              borderColor: Colors.bgColor,
                            }}>
                            {localDateAndTime?.selectedEndTime &&
                            localDateAndTime?.selectedEndTime.length === 2 ? (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPRO,
                                }}>
                                {localDateAndTime?.selectedEndTime[0]}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  color: '#CCCCCC',
                                  fontFamily: FontsFamily.SOFIAPRO,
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
                          // marginTop: 8,
                        }}>
                        <View
                          style={{
                            marginLeft: 10,
                            height: 28,
                            width: 90,
                            borderWidth: 1,
                            borderColor: Colors.bgColor,
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 8,
                          }}>
                          {localDateAndTime?.selectedEndTime &&
                          localDateAndTime?.selectedEndTime.length === 2 ? (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                              }}>
                              {localDateAndTime?.selectedEndTime[1]}
                            </Text>
                          ) : (
                            <Text
                              style={{
                                fontSize: 15,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                color: '#CCCCCC',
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
                              height: 28,
                              width: 155,
                              borderWidth: 1,
                              borderColor: Colors.bgColor,
                              //  backgroundColor: 'red',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 8,
                              margin: 4
                            }}>
                            {localDateAndTime?.selectedStartDate ? (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  color: item?.content_note
                                    ? 'black'
                                    : '#CCCCCC',

                                  fontFamily: FontsFamily.SOFIAPRO,
                                }}>
                                {localDateAndTime?.selectedStartDate}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: '#CCCCCC',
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
                          marginBottom: 4,
                          // margin:4
                        }}>
                        <TouchableOpacity
                          onPress={() => setEndDateModalIsVisible(true)}>
                          <View
                            style={{
                              marginLeft: 10,
                              height: 28,
                              width: 155,
                              borderWidth: 1,
                              borderColor: Colors.bgColor,
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 8,

                            }}>
                            {localDateAndTime?.selectedEndDate ? (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPRO,
                                }}>
                                {localDateAndTime?.selectedEndDate}
                              </Text>
                            ) : (
                              <Text
                                style={{
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: '#CCCCCC',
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

              {error ? <Text style={{ color: 'red' }}>{error}</Text> : null}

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
                          item?.numeric_unit === 'Hours' ||
                            item?.numeric_unit === 'Minutes' ||
                            item?.numeric_unit === 'Seconds' ||
                            item?.numeric_unit === 'Milliseconds' ? (
                            <View style={{ flex: 1 }}>
                              <View style={WorkFlowStyles.timeInputFieldView}>
                                <TextInput
                                  ref={timeInputRef}
                                  style={WorkFlowStyles.txtInptStyle4(true)}
                                  value={item?.content_note || ""}
                                  keyboardType="numeric"
                                  onChangeText={text => {
                                    const sanitized = text.replace(/[^0-9]/g, "");
                                    handleTextChange(sanitized.toString(), item, "");
                                  }}
                                  placeholder="Enter Value"
                                  placeholderTextColor="#CCCCCC"
                                  onBlur={() => {
                                    const sanitizedText = item?.content_note?.replace(/[^0-9]/g, "");
                                    debouncedAddInputFunction(item, sanitizedText, "");
                                  }}
                                />

                                {/* Arrow buttons */}
                                <View
                                  style={WorkFlowStyles.timeInputArrowButtonView}
                                  pointerEvents="box-none"
                                  onBlur={() => {
                                    const sanitizedText = item?.content_note?.replace(/[^0-9]/g, "");
                                    debouncedAddInputFunction(item, sanitizedText, "");
                                  }}
                                >
                                  <TouchableOpacity
                                    onPress={() => {
                                      timeInputRef.current?.focus();
                                      let num = item?.content_note ? Number(item?.content_note) + 1 : 1;
                                      handleTextChange(num.toString(), item, "");
                                    }}
                                  >
                                    <Text style={WorkFlowStyles.timeArrowButton}>▲</Text>
                                  </TouchableOpacity>

                                  <TouchableOpacity
                                    onPress={() => {
                                      timeInputRef.current?.focus();
                                      let num = item?.content_note ? Number(item?.content_note) - 1 : 1;
                                      if (num < 1) num = 1;
                                      handleTextChange(num.toString(), item, "");
                                    }}
                                  >
                                    <Text style={WorkFlowStyles.timeArrowButton}>▼</Text>
                                  </TouchableOpacity>
                                </View>
                              </View>
                            </View>
                          ) : item?.numeric_unit === 'Timeframe' ? (
                            <View
                              style={WorkFlowStyles.timeFrameView}>
                              {/* Start Time */}
                              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                                <TouchableOpacity onPress={() => setStartTimeModalIsVisible(true)}>
                                  <View
                                    style={WorkFlowStyles.timeFrameStartEndTime}>
                                    {localDateAndTime?.selectedStartTime?.length === 2 ? (
                                      <Text style={{ fontSize: 15, fontFamily: FontsFamily.SOFIAPRO }}>
                                        {localDateAndTime.selectedStartTime[0]}
                                      </Text>
                                    ) : (
                                      <Text style={{ fontSize: 15, fontFamily: FontsFamily.SOFIAPRO, color: '#CCC' }}>
                                        Input Time
                                      </Text>
                                    )}
                                  </View>
                                </TouchableOpacity>

                                <View style={WorkFlowStyles.dateAndTime}>
                                  {localDateAndTime?.selectedStartTime?.length === 2 ? (
                                    <Text style={{ fontSize: 15, fontFamily: FontsFamily.SOFIAPRO }}>
                                      {localDateAndTime.selectedStartTime[1]}
                                    </Text>
                                  ) : (
                                    <Text style={{ fontSize: 15, fontFamily: FontsFamily.SOFIAPRO, color: '#CCC' }}>
                                      AM/PM
                                    </Text>
                                  )}
                                </View>
                              </View>

                              <View>
                                <Text
                                  style={{
                                    fontSize: 15,
                                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                  }}>
                                  Between
                                </Text>
                              </View>

                              {/* End Time */}
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <TouchableOpacity onPress={() => setEndTimeModalIsVisible(true)}>
                                  <View
                                    style={WorkFlowStyles.timeFrameStartEndTime}>
                                    {localDateAndTime?.selectedEndTime?.length === 2 ? (
                                      <Text style={{ fontSize: 15, fontFamily: FontsFamily.SOFIAPRO }}>
                                        {localDateAndTime.selectedEndTime[0]}
                                      </Text>
                                    ) : (
                                      <Text style={{ fontSize: 15, fontFamily: FontsFamily.SOFIAPRO, color: '#CCC' }}>
                                        Input Time
                                      </Text>
                                    )}
                                  </View>
                                </TouchableOpacity>

                                <View style={WorkFlowStyles.dateAndTime}>
                                  {localDateAndTime?.selectedEndTime?.length === 2 ? (
                                    <Text style={{ fontSize: 15, fontFamily: FontsFamily.SOFIAPRO }}>
                                      {localDateAndTime.selectedEndTime[1]}
                                    </Text>
                                  ) : (
                                    <Text style={{ fontSize: 15, fontFamily: FontsFamily.SOFIAPRO, color: '#CCC' }}>
                                      AM/PM
                                    </Text>
                                  )}
                                </View>
                              </View>
                            </View>
                          )
                            : (
                              <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => {
                                  Keyboard.dismiss();
                                  setSeperateTimeModalIsVisible(true);
                                }}
                              >
                                <TextInput
                                  style={WorkFlowStyles.txtInptStyle4(true)}
                                  editable={false}
                                  pointerEvents="none"
                                  value={item?.content_note || ''}
                                  placeholder="Enter Time"
                                  placeholderTextColor="#CCCCCC"
                                  keyboardType="default"
                                />
                              </TouchableOpacity>
                            )
                        ) : item?.numeric_type === 'General Fields' &&
                          item?.numeric_unit === 'Max/Min input' ? (
                          <View style={{ flexDirection: 'row', gap: 12 }}>
                            {/* Min Input */}
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                paddingHorizontal: 5,
                                margin: 4
                              }}>
                              <Text style={{ marginRight: 2 }}>Min:</Text>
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
                                  const sanitizedText =
                                    item?.content_note?.replace(/[^0-9]/g, '');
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
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                              }}>
                              <Text style={{ marginRight: 2 }}>Max:</Text>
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
                                  const sanitizedText =
                                    item?.content_note?.replace(/[^0-9]/g, '');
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
                          <View style={{ paddingHorizontal: 5 }}>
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
                              handleTextChange(
                                sanitizedText,
                                item,
                                getShorterForm(
                                  item?.numeric_type,
                                  item?.numeric_unit,
                                ),
                              );
                            }}
                            value={item.content_note}
                            // onEndEditing={() => addinputFunction(item, text, '')}
                            placeholder={
                              item?.numeric_type === 'General Fields'
                                ? item?.numeric_unit === 'Email input'
                                  ? 'Enter E-mail'
                                  : item?.numeric_unit === 'Phone number input'
                                  ? 'Enter Phone Number'
                                  : 'Enter Value'
                                : 'Enter Value'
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
                                debouncedAddInputFunction(
                                  item,
                                  sanitizedText,
                                  '',
                                );
                              }}
                              maxLength={
                                item?.numeric_unit === 'Phone number input'
                                  ? 12
                                  : 50
                              }
                            />
                            {genericFieldError.phoneNumber?.length > 0 && (
                              <Text style={{ color: 'red' }}>
                                {genericFieldError.phoneNumber}
                              </Text>
                            )}
                            {genericFieldError.email?.length > 0 && (
                              <Text style={{ color: 'red' }}>
                                {genericFieldError.email}
                              </Text>
                            )}
                          </View>
                        )}
                      </View>
                      {/* {(item?.numeric_type === 'Area' ||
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
                        )} */}

                    {(item?.numeric_type === 'Area' ||
                      item?.numeric_type === 'Volume') && (
                      <View style={{marginLeft: 4}}>
                        <Text
                          style={ChildrenworkflowStyles.customTextPer(
                            fontSize,
                          )}>
                          Per
                        </Text>
                      </View>
                    )}

                      <View style={[ChildrenworkflowStyles.customtxtinptView, { width: "60%" }]}>
                        <TouchableOpacity
                          style={{
                            marginLeft:
                              item?.numeric_type === 'Text Field' ? 5 : 0,
                          }}>
                          {item?.numeric_type !== 'General Fields' &&
                            (item?.numeric_type === 'Area' ||
                              item?.numeric_type === 'Volume' ? (
                              <View
                                style={{
                                  height: 30,
                                      maxWidth:'70%',
                                  // width: 'auto',
                                  paddingHorizontal: 8,
                                  borderWidth: 1,
                                  borderColor: Colors.bgColor,
                                  borderRadius: 8,
                                  justifyContent:
                                    JustifyContentProps.CONTENTCENTER,
                                  margin: 4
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
                                style={{
                                  // height:90,
                                  //  borderWidth: 1,
                                  // height: 'auto',
                                  //  maxWidth: 250,
                                  flexWrap: 'wrap',
                                  flexDirection: 'row',
                                  // alignSelf: 'flex-start', // important to prevent full-width stretching
                                  // backgroundColor: 'red',
                                  // margin:5
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
                                    // flexShrink: 1,
                                    borderWidth: 1,
                                    padding: 5,
                                    borderRadius: 8,
                                    marginLeft: 1,
                                    borderColor: Colors.bgColor,
                                  }}

                                >
                                  {item.numeric_unit}
                                </Text>

                              </View>
                            ))}
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                )}

              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList()}</View>

              <View>
                <>
                  {renderWorkFlowAttachments()}
                  {imageViewExpanded && workOrderAttachments.length > 1 && (
                    <ExpandedAttachments
                      attachments={workOrderAttachments}
                      iconSize={iconSize}
                      NavigateToImage={NavigateToImage}
                      HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
                      setimageViewExpanded={setimageViewExpanded}
                    />
                  )}
                </>
              </View>
            </View>
          </View>
        ) : ContentTypes.COMPLETEFORM === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <View>
                    <FormIcon width={30} height={30} />
                  </View>
                  <View>{renderStepNameView(item, orientation, fontSize)}</View>
                </View>

                <View style={ChildrenworkflowStyles.stepsIconsContainer}>
                  {/* <View>
                    {renderAttachmentIcon(item, iconSize, handleAttachModal)}
                  </View>

                  <View>{renderNoteIcon(item, localdbnotes, iconSize)}</View> */}

                  <TouchableOpacity
                    onPress={() => handleCheckbox(item)}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {renderStepStatusIcon(item, iconSize)}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            <View>
              <View>{renderStepInstructions(item, fontSize)}</View>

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
                       marginBottom: 4,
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
                      <View>
                        <TouchableOpacity
                          onPress={() => {
                            onFormSubmit();
                            Keyboard.dismiss();
                          }}>
                          <View
                            style={{
                              flex: 1,
                              justifyContent: 'center',
                              alignItems: 'center',
                              marginBottom: 4,

                            }}>
                            <View
                              style={{
                                flex: 1,
                                flexDirection: 'row',
                                height: 30,
                                width: 120,
                                backgroundColor: Colors.bgColor,
                                justifyContent: 'center',
                                alignItems: 'center',
                                borderRadius: 6,
                                borderColor: Colors.gray4,
                                borderWidth: 1,
                                // marginBottom: 4,
                              }}>
                              <Text
                                style={{
                                  color: 'black',
                                  letterSpacing: 0.5,
                                  fontSize: increaseFontSize(
                                    FontsValues.SMALL,
                                    fontSize,
                                  ),
                                }}>
                                View Form
                              </Text>
                              <EyeIcon
                                width={20}
                                height={20}
                                style={{ marginLeft: 5, alignSelf: 'center' }} // Space and vertical alignment
                              />

                            </View>
                          </View>
                        </TouchableOpacity>
                      </View>
              )}

              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList()}</View>

              <>
                {renderWorkFlowAttachments()}
                {imageViewExpanded && workOrderAttachments.length > 1 && (
                  <ExpandedAttachments
                    attachments={workOrderAttachments}
                    iconSize={iconSize}
                    NavigateToImage={NavigateToImage}
                    HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
                    setimageViewExpanded={setimageViewExpanded}
                  />
                )}
              </>
            </View>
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
                  <View>{renderStepNameView(item, orientation, fontSize)}</View>
                </View>

                <View style={ChildrenworkflowStyles.stepsIconsContainer}>
                  <View>
                    {renderAttachmentIcon(item, iconSize, handleAttachModal)}
                  </View>
                  <View>{renderNoteIcon(item, localdbnotes, iconSize)}</View>

                  <TouchableOpacity
                    onPress={() => handleCheckbox(item)}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {renderStepStatusIcon(item, iconSize)}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>{renderStepInstructions(item, fontSize)}</View>
            {contentState ? (
              <View>
                <Text style={ChildSerisStepsStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>
            ) : (
              ''
            )}

            <>
              {renderWorkFlowAttachments()}
              {imageViewExpanded && workOrderAttachments.length > 1 && (
                <ExpandedAttachments
                  attachments={workOrderAttachments}
                  iconSize={iconSize}
                  NavigateToImage={NavigateToImage}
                  HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
                  setimageViewExpanded={setimageViewExpanded}
                />
              )}
            </>
            <View>{renderNotesTitle()}</View>
            <View>{renderNotesList()}</View>
          </View>
        ) : ContentTypes.MULTIPLECHOICE === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <View>
                    <StatusListIcon width={30} height={30} />
                  </View>
                  <View>{renderStepNameView(item, orientation, fontSize)}</View>
                </View>

                <View style={ChildrenworkflowStyles.stepsIconsContainer}>
                  <View>
                    {renderAttachmentIcon(item, iconSize, handleAttachModal)}
                  </View>

                  <View>{renderNoteIcon(item, localdbnotes, iconSize)}</View>

                  <TouchableOpacity
                    onPress={() => handleCheckbox(item)}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {renderStepStatusIcon(item, iconSize)}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>{renderStepInstructions(item, fontSize)}</View>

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
                    await handleChangeRadioEventsInAutomation(obj, item);
                    Keyboard.dismiss();
                  }}>
                    <View pointerEvents='none'>
                  <RadioButton labelVertical={true} key={i}>
                    <RadioButtonInput
                      obj={obj}
                      index={i}
                      isSelected={obj.choice_id === Number(item.choice_result)}
                      borderWidth={1}
                      buttonInnerColor={Colors.black3}
                      buttonOuterColor={
                        obj.choice_id === Number(item.choice_result)
                          ? Colors.black3
                          : Colors.black3
                      }
                      buttonSize={20}
                      buttonOuterSize={23}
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
                  </View>
                </TouchableOpacity>
              ))}
            </RadioForm>
            <View>{renderNotesTitle()}</View>
            <View>{renderNotesList()}</View>

            <View>
              <>
                {renderWorkFlowAttachments()}
                {imageViewExpanded && workOrderAttachments.length > 1 && (
                  <ExpandedAttachments
                    attachments={workOrderAttachments}
                    iconSize={iconSize}
                    NavigateToImage={NavigateToImage}
                    HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
                    setimageViewExpanded={setimageViewExpanded}
                  />
                )}
              </>
            </View>
          </View>
        ) : ContentTypes.YESNO === item.type ? (
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <View>
                    <YesNoIcon width={30} height={30} style={{padding: 5}} />
                  </View>

                  <View>{renderStepNameView(item, orientation, fontSize)}</View>
                </View>

                <View style={ChildrenworkflowStyles.stepsIconsContainer}>
                  <View>
                    {renderAttachmentIcon(item, iconSize, handleAttachModal)}
                  </View>

                  <View>{renderNoteIcon(item, localdbnotes, iconSize)}</View>

                  <TouchableOpacity
                    onPress={() => handleCheckbox(item)}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {renderStepStatusIcon(item, iconSize)}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>{renderStepInstructions(item, fontSize)}</View>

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
                    onPress={async () => {
                      await handleChangeRadioEventsInAutomation(obj, item);
                      Keyboard.dismiss();
                    }}>
                    <View pointerEvents='none'
                      style={ChildrenworkflowStyles.yesRadiobtn(orientation)}>
                      <RadioButton labelVertical={true} key={i}>
                        <RadioButtonInput
                          obj={obj}
                          index={i}
                          isSelected={
                            obj.choice_id === Number(item.choice_result)
                          }
                          borderWidth={1}
                          buttonInnerColor={Colors.black3}
                          buttonOuterColor={
                            obj.choice_id === Number(item.choice_id)
                              ? Colors.black3
                              : Colors.black3
                          }
                          buttonSize={20}
                          buttonOuterSize={23}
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
                      <View style={{marginLeft: 5}}>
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
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
            </RadioForm>
            <View>{renderNotesTitle()}</View>

            <View>{renderNotesList()}</View>
            <>
              {renderWorkFlowAttachments()}
              {imageViewExpanded && workOrderAttachments.length > 1 && (
                <ExpandedAttachments
                  attachments={workOrderAttachments}
                  iconSize={iconSize}
                  NavigateToImage={NavigateToImage}
                  HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
                  setimageViewExpanded={setimageViewExpanded}
                />
              )}
            </>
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
                    <View>
                      <EquipmentIcon
                        width={30}
                        height={30}
                        style={{marginLeft: 3}}
                      />
                    </View>
                  </TouchableOpacity>
                  <View>{renderStepNameView(item, orientation, fontSize)}</View>
                </View>

                <View style={ChildrenworkflowStyles.stepsIconsContainer}>
                  <View>
                    {renderAttachmentIcon(item, iconSize, handleAttachModal)}
                  </View>
                  <View>{renderNoteIcon(item, localdbnotes, iconSize)}</View>

                  <TouchableOpacity
                    onPress={() => handleCheckbox(item, it)}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {renderStepStatusIcon(item, iconSize)}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View>{renderStepInstructions(item, fontSize)}</View>

            <View style={ChildrenworkflowStyles.textInptStyle}>
              <View style={ChildrenworkflowStyles.searchandtextView} />
            </View>

            <View style={ChildrenworkflowStyles.scanView}>
              <Text style={[ChildSerisStepsStyles.instructionStyle(fontSize)]}>
                Content :
              </Text>
              {it?.Equipments.length > 0 ? (
                <View>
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
                          Add Equipment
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

            <View>{renderNotesTitle()}</View>
            <View>{renderNotesList()}</View>
            <>
              {renderWorkFlowAttachments()}
              {imageViewExpanded && workOrderAttachments.length > 1 && (
                <ExpandedAttachments
                  attachments={workOrderAttachments}
                  iconSize={iconSize}
                  NavigateToImage={NavigateToImage}
                  HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
                  setimageViewExpanded={setimageViewExpanded}
                />
              )}
            </>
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
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                    <View style={ChildrenworkflowStyles.starView}></View>
                  </View>
                </TouchableOpacity>
              </View>
              <View style={ChildrenworkflowStyles.nameStyle}>
                <TouchableOpacity activeOpacity={0.8}>
                  <View style={ChildrenworkflowStyles.checkmarkView}>
                    {renderStepStatusIcon(item, iconSize)}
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
                    <View>{renderNotesTitle()}</View>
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
                              numberOfLinesTwo={false}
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
          <View style={ChildSerisStepsStyles.mainBorderView}>
            <View style={ChildrenworkflowStyles.mainItemView}>
              <View style={ChildSerisStepsStyles.ImageNameView}>
                <View style={ChildrenworkflowStyles.titleSubView}>
                  <Icon
                    name={IconNames.CHECKMARK}
                    size={increaseIconSize(IconSizes.LARGE, iconSize)}
                    style={WorkFlowStyles.titleAttachCheckImgView(iconSize)}
                  />
                  <View>{renderStepNameView(item, orientation, fontSize)}</View>
                </View>

                <View style={ChildrenworkflowStyles.stepsIconsContainer}>
                  <View>
                    {renderAttachmentIcon(item, iconSize, handleAttachModal)}
                  </View>

                  <View>{renderNoteIcon(item, localdbnotes, iconSize)}</View>

                  <TouchableOpacity
                    onPress={() => handleCheckbox(item)}
                    activeOpacity={0.8}>
                    <View style={ChildrenworkflowStyles.checkmarkView}>
                      {renderStepStatusIcon(item, iconSize)}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            <View>
              <View>{renderStepInstructions(item, fontSize)}</View>
              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList()}</View>
              <>
                {renderWorkFlowAttachments()}
                {imageViewExpanded && workOrderAttachments.length > 1 && (
                  <ExpandedAttachments
                    attachments={workOrderAttachments}
                    iconSize={iconSize}
                    NavigateToImage={NavigateToImage}
                    HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
                    setimageViewExpanded={setimageViewExpanded}
                  />
                )}
              </>
            </View>
          </View>
        ) : ContentTypes.CREATESERIES === item.type ? (
          <View>
            <Text>Series</Text>
          </View>
        ) : ContentTypes.SIGNATURE === item.type || item?.type?.toLowerCase().includes('signature') ? (
                              <View style={ChildSerisStepsStyles.mainBorderView}>
                                <View style={ChildrenworkflowStyles.mainItemView}>
                                  <View style={ChildSerisStepsStyles.ImageNameView}>
                                    <View style={ChildrenworkflowStyles.titleSubView}>
                                      <SignatureIcon width={30} height={30} />
                                      <View>{renderStepNameView(item, orientation, fontSize)}</View>
                                    </View>

                                    <View style={ChildrenworkflowStyles.stepsIconsContainer}>
                                      <View>
                                        {renderAttachmentIcon(item, iconSize, handleAttachModal)}
                                      </View>

                                      <View>{renderNoteIcon(item, localdbnotes, iconSize)}</View>

                                      <TouchableOpacity
                                        onPress={() => handleCheckbox(item)}
                                        activeOpacity={0.8}>
                                        <View style={ChildrenworkflowStyles.checkmarkView}>
                                          {renderStepStatusIcon(item, iconSize)}
                                        </View>
                                      </TouchableOpacity>
                                    </View>
                                  </View>
                                </View>
                                <View>
                                  <View>{renderStepInstructions(item, fontSize)}</View>

                                  <View>
                                    <Text style={[ChildSerisStepsStyles.instructionStyle(fontSize)]}>
                                      Content :
                                    </Text>
                                  </View>

                                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                                    {item?.signature_attribute?.master_form === true &&
                                      <View style={{ paddingRight: 10 }}>
                                        {loading ? (
                                          <TouchableOpacity>
                                            <View
                                              style={{
                                                flex: 1,
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                marginBottom: 4,
                                                // marginBottom: 3,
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
                                          <View>
                                            <TouchableOpacity
                                              onPress={() => {
                                                onFormSubmit();
                                                Keyboard.dismiss();
                                              }}>
                                              <View
                                                style={{
                                                  flex: 1,
                                                  justifyContent: 'center',
                                                  alignItems: 'center',
                                                  marginBottom: 4,

                                                }}>
                                                <View
                                                  style={{
                                                    flex: 1,
                                                    flexDirection: 'row',
                                                    height: 30,
                                                    width: 120,
                                                    backgroundColor: Colors.bgColor,
                                                    justifyContent: 'center',
                                                    alignItems: 'center',
                                                    borderRadius: 6,
                                                    borderColor: Colors.gray4,
                                                    borderWidth: 1,
                                                    // marginBottom: 4,
                                                  }}>
                                                  <Text
                                                    style={{
                                                      color: 'black',
                                                      letterSpacing: 0.5,
                                                      fontSize: increaseFontSize(
                                                        FontsValues.SMALL,
                                                        fontSize,
                                                      ),
                                                    }}>
                                                    View Form
                                                  </Text>
                                                  <EyeIcon
                                                    width={20}
                                                    height={20}
                                                    style={{ marginLeft: 5, alignSelf: 'center' }} // Space and vertical alignment
                                                  />

                                                </View>
                                              </View>
                                            </TouchableOpacity>
                                          </View>
                                        )}
                                      </View>
                                    }
                                    <View>
                                      <TouchableOpacity onPress={() => handleSignatureButtonPress(item)}>
                                        <View
                                          style={{
                                            flex: 1,
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            marginBottom: 5,
                                          }}>
                                          <View
                                            style={{
                                              flex: 1,
                                              height: 30,
                                              // width: '30%',
                                              backgroundColor: Colors.bgColor,
                                              justifyContent: 'center',
                                              alignItems: 'center',
                                              borderRadius: 6,
                                              borderColor: Colors.gray4,
                                              borderWidth: 1,
                                              // padding: 5,
                                               paddingHorizontal: 7,
                                              flexDirection: 'row',
                                            }}>
                                            <Text
                                              style={{
                                                color: 'black',
                                                letterSpacing: 0.5,
                                                fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                                              }}>
                                              {item?.signature_attribute?.master_form ? 'Sign Form' : item?.signature_attribute?.workflow ? 'Sign Workflow'
                                                : ''}
                                            </Text>
                                            <View style={{ marginLeft: 6 }}>
                                              <SignatureIcon width={18} height={18} />
                                            </View>
                                          </View>
                                        </View>
                                      </TouchableOpacity>
                                    </View>
                                  </View>
                                  <View>{renderNotesTitle()}</View>
                                  <View>{renderNotesList()}</View>

                                  {renderWorkFlowAttachments()}
                                  {imageViewExpanded && workOrderAttachments.length > 1 && (
                                    <ExpandedAttachments
                                      attachments={workOrderAttachments}
                                      iconSize={iconSize}
                                      NavigateToImage={NavigateToImage}
                                      HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
                                      setimageViewExpanded={setimageViewExpanded}
                                    />
                                  )}

                                </View>
                              </View>
        ) : (
          <View>
            <Text>{Strings.NORELATEDSTEPS}</Text>
          </View>
        )}
      </View>

      {selectedDocPickerModalVisible && (<AttachPickerModal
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
      />)}

      
      {isDatePickerVisible && (<DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        onConfirm={handleConfirm}
        onCancel={hideDatePicker}
      />)}
    
      {signatureModalVisible && (<SignatureScreen
        isVisible={signatureModalVisible}
        onClose={closeSignatureModal}
        onDiscard={closeSignatureModal}
       onSave={handleSignatureSave}
       signatureData={selectedSignatureStep}
       isLoading={isSignatureSaving}
       signatureType={item?.signature_attribute}
      />)}
    
      {OriginalAndCompressedModalVisible && (<OriginalandCompressedModal
        ImageModal={() => setOriginalAndCompressedModalVisible(false)}
        handleImage={OriginalAndCompressedModalVisible}
        activeObject={WoImage}
        customerNum={custNo}
        workOrderAttachments={workOrderAttachments}
        SetActiveObject={SetWoImage}
      />)}

      {handleAddNoteModalVisible && (<AddNoteModal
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
      />)}

      {cameraModalVisible && (<CameraModal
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
      />)}

      {videoModalVisible && (<VideoModal
        handleVideoModal={() => {
          setvideoModalVisible(false);
          setVideoSwitch(false);
        }}
        handleVideoCloseModal={videoModalVisible}
        switchCameraFun={switchVideoFun}
        takeVideo={handleStartRecording}
        stopRecording={stopRecording}
        RecVideo={RecVideo}
        cameraFlip={videoSwitch}
      />)}

      {startTimeModalIsVisible && (<DateTimePickerModal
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
        // onReset={() => {
        //   setLocalDateAndTime({
        //     ...localDateAndTime,
        //     selectedStartDate: '',
        //   });
        //   item.content_note = '';
        //   addinputFunction(item, '', '');
        //   setStartDateModalIsVisible(false);
        // }} // Your reset function
      />)}


      {endTimeModalIsVisible && (<DateTimePickerModal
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
      />)}


      {startDateModalIsVisible && (<DateTimePickerModal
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
        maximumDate={
          localDateAndTime?.selectedEndDate
            ? moment(localDateAndTime?.selectedEndDate, 'M/D/YYYY').toDate()
            : undefined
        }
        onConfirm={selectedStartDateFun}
        display="inline"
        themeVariant="light"
        onCancel={() => {
          // removeLocalDateAndTimeKey('selectedStartDate');

          setStartDateModalIsVisible(false);
        }}
        // onReset={() => selectedStartDateFun(new Date())}
      />)}

      {endDateModalIsVisible && (<DateTimePickerModal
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
        minimumDate={
          localDateAndTime?.selectedStartDate
            ? moment(localDateAndTime?.selectedStartDate, 'M/D/YYYY').toDate()
            : undefined
        }
        onConfirm={selectedEndDateFun}
        display="inline"
        themeVariant="light"
        onCancel={() => {
          // removeLocalDateAndTimeKey('selectedEndDate');

          setEndDateModalIsVisible(false);
        }}
        // onReset={() => selectedEndDateFun(new Date())}
      />)}


      {seperateTimeModalIsVisible && (<DateTimePickerModal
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
      />)}


     {calendarModalVisible && ( <CustomCalendarModal
        visible={calendarModalVisible}
        onClose={() => setCalendarModalVisible(false)}
        onConfirm={(allDays, day, month, year) =>
          selectedMonthDayYear(allDays, day, month, year)
        }
        numericUnit={item?.numeric_unit}
        numericType={item?.numeric_type}
        content={item?.content_note}
      />)}

      {messageModalVisible && (<ShowMessageModal
        handleMessageModal={() => {
          setMessageModalVisible(false);
          setShowMessage('');
        }}
        messageModalVisible={messageModalVisible}
        showMessage={showMessage}
      />)}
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
