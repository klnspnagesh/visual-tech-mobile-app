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
  Platform,
  Button,
  Keyboard,
  KeyboardAvoidingView,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {WorkFlowStyles} from './WorkFlowStyles';
import Strings from '../../utils/Strings';
import {Dropdown} from 'react-native-element-dropdown';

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
import MenuIcon from '../../assets/Images/menu.svg';

import {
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
  DocumentPickerTabs,
  CREATEEQUIPMENT,
  Varaitions,
  WINDOWWIDTH,
  mappingsMeasurement,
  notesTagsTypes,
  PDFCOMVIEW,
  inputErrors,
  ADDEQUIPMENT,
  countryNameToCodeMap,
} from '../../utils/constants';
import {OriginalandCompressedModal} from '../workorder/modals/wolistimagemodal/OriginalandCompressedModal';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import WorkFlowAttachments from './WorkFlowAttachments';
import AddNoteModal from './WorkFlowModals/AddNoteModal';
import CameraModal from './CameraModal';
import VideoModal from './VideoModal';
import {SubNavigation} from '../../navigation/SubNavigation';

import {WorkflowLatestStyles} from './WorkflowLatestStyles';
import RNFS from 'react-native-fs';
import db from '../../sqlDatabase/SqliteMainDb';
import {
  deleteWorkFlowAsync,
  insertWorkflowData,
  updateLocalDbWorkOrderStep,
  UpdateWorkorderstep,
  workflowApiCall,
} from '../../services/WorkFlowService';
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
  Uuid,
} from '../../services/Uuid';
import {PDFDocument} from 'pdf-lib';
import RNFetchBlob from 'rn-fetch-blob';
import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import {addWorkFlowNotesAsync} from '../../services/NotesService';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';

import {checkWorkOrderAttachmentExists} from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import {HandleModeChange} from '../../utils/OrientationChange';
import YesOrNoModal from './WorkFlowModals/YesOrNoModal';
import generateUuid from '../../services/generateUuid';
import {getTransactionIdFun} from '../../sqlDatabase/LocalDbComponents/CommonTransaction';
import {woFlowResponse} from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';

import EquipmentCard from '../equipment/components/EquipmentCard';
import CustomCalendarModal from './WorkFlowModals/CustomCalendarModal';
import RemoveYesNoWorkFlows from './WorkFlowModals/RemoveYesNoWorkFlows';
import {
  deleteWorkorderWorkflowBasedOnId,
  getAllMasterfields,
} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {CommunicationStatusModalStyle} from '../communication/modals/CommunicationStatusModal/CommunicationStatusModalStyle';
import ShowMessageModal from './WorkFlowModals/ShowMessageModal';
import {getWoCaliculations} from '../../services/WorkOrderService';
import {
  emailValidation,
  mobileNumberValidation,
} from '../../utils/MobileEmailValidations';
import {MathTruncHandler} from '../../components/MathTruncHandler';

let debounceTimer;

const WorkFlowSteps = ({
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
  completeStepLevel,
  updateSoftCheck,
  equipmentUpdate,
}) => {
  const [startTimeModalIsVisible, setStartTimeModalIsVisible] =
    React.useState(false);
  const [endTimeModalIsVisible, setEndTimeModalIsVisible] =
    React.useState(false);
  const [startDateModalIsVisible, setStartDateModalIsVisible] =
    React.useState(false);
  const [endDateModalIsVisible, setEndDateModalIsVisible] =
    React.useState(false);
  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);
  const [seperateTimeModalIsVisible, setSeperateTimeModalIsVisible] =
    React.useState(false);
  const [showYesModal, setShowYesModal] = useState(false);
  const [removeautomationWfModal, setremoveautomationWfModal] = useState(false);
  const [wfAddYesNoLoading, setwfAddYesNoLoading] = useState(false);
  const [cameraLoading, setcameraLoading] = React.useState(false);
  const {setworkflows, workflows} = useTabData();
  const [selectedSepTime, setSelectedSepTime] = React.useState(new Date());
  const [selectedStartTime, setSelectedStartTime] = React.useState(new Date());
  const [selectedEndTime, setSelectedEndTime] = React.useState(new Date());

  // const [localDateAndTime, setLocalDateAndTime] = React.useState(
  //   (item?.numeric_type === 'Date/Time' || item?.numeric_type === 'Date') &&
  //     item?.numeric_unit !== 'Day of the week selection' &&
  //     item?.numeric_unit !== 'Month' &&
  //     item?.numeric_unit !== 'Day' &&
  //     typeof item?.content_note === 'string'
  //     ? JSON.parse(item?.content_note)
  //     : '',
  // );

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

  const [originalSelectedEndDate, setOriginalSelectedEndDate] = React.useState(
    () => {
      try {
        if (
          (item?.numeric_type === 'Date/Time' ||
            item?.numeric_type === 'Date') &&
          item?.numeric_unit !== 'Day of the week selection' &&
          item?.numeric_unit !== 'Month' &&
          item?.numeric_unit !== 'Day' &&
          typeof item?.content_note === 'string'
        ) {
          const parsed = JSON.parse(item?.content_note);
          return parsed.selectedEndDate || '';
        }
      } catch (e) {}
      return '';
    },
  );

  const [originalSelectedStartDate, setOriginalSelectedStartDate] =
    React.useState(() => {
      try {
        if (
          (item?.numeric_type === 'Date/Time' ||
            item?.numeric_type === 'Date') &&
          item?.numeric_unit !== 'Day of the week selection' &&
          item?.numeric_unit !== 'Month' &&
          item?.numeric_unit !== 'Day' &&
          typeof item?.content_note === 'string'
        ) {
          const parsed = JSON.parse(item?.content_note);
          return parsed.selectedStartDate || '';
        }
      } catch (e) {}
      return '';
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

  const [selectedNoteId2, setSelectedNoteId2] = React.useState(null);
  const [userId, setUserId] = React.useState('');
  const [softRelaodCheck, setSoftRelaodCheck] = React.useState(false);
  const [genericFieldError, setGenericFieldError] = React.useState({
    phoneNumber: '',
    email: '',
  });
  const {fontSize, iconSize} = useFontSize();

  const isConnected = useIsConnected();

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
  const [checked] = React.useState(defaultChecked || false);

  let orientation = HandleModeChange();

  const [isRemoving, setIsRemoving] = React.useState(false);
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
  const [cameraSwitch, setcameraSwitch] = React.useState(false);
  const [videoSwitch, setVideoSwitch] = React.useState(false);
  const [cameraModalVisible, setcameraModalVisible] = React.useState(false);
  const [videoModalVisible, setvideoModalVisible] = React.useState(false);
  const [RecVideo, setRecVideo] = React.useState(false);
  const [removeUuid, setremoveUuid] = React.useState('');
  const [removeStepChoice, setremoveStepChoice] = React.useState('');

  const [text, setText] = React.useState('');
  const [addedEquipment, setaddedEquipment] = React.useState(
    itemEquipmets !== undefined ? itemEquipmets[0] : {},
  );
  const [selectedYesNoResponse, setSelectedYesNoResponse] = useState(null);
  const [noteState, setNoteState] = React.useState(false);
  const [contentState, setContentState] = React.useState(
    item?.attachment_list?.length > 0 ? true : false,
  );

  const [selectedYesNoChoiceId, setSelectedYesNoChoiceId] = React.useState(
    Number(item.choice_result),
  );
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = useState(false);
  const [selectedWorkflowstepItem, setselectedWorkflowstepItem] = useState('');
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [showwoListModal, setShowWoListModal] = React.useState(false);
  const [activeAttachment, setActiveAttachment] = React.useState('');
  const [showMessage, setShowMessage] = React.useState('');
  const [messageModalVisible, setMessageModalVisible] = React.useState(false);

  const [calendarModalVisible, setCalendarModalVisible] = useState(false);
  const maxInputRef = React.useRef(null);
  const minInputRef = React.useRef(null);
  NetInfo.fetch().then(state => {
    if (state.isConnected === false) {
      setinternetConnection(state.isConnected);
    }
  });

  const isFocused = useIsFocused();
  const uuid_id = Uuid();

  const iconSizeValue = increaseIconSize(22, iconSize);

  const NoteSuccess = (val, Item) => {
    Item.resallowNote = true;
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
      const res = await PostAttachMediaAsync(inpObj);
      const dataFlag = checkStepRules({
        item: item,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: item?.type === ContentTypes.CHECKBOX ? false : true,
      });
      if (dataFlag) {
        const {numeric_unit, content_note, workorder_step_id} = item;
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
          item.step_complete = 1;
          await updateStepComplete(workorder_step_id, false);
        }
      }
      const result = completeStepLevel(it);

      if (res.success) {
        return true;
      } else {
        return false;
      }
    } catch (error) {
      return false;
    }
  };
  const PostAttachmentMedia = async (data, type) => {
    // Check if data is valid before proceeding
    if (!data || Object.keys(data).length === 0) {
      return; // Exit function if data is null, undefined, or empty
    }

    try {
      const uuidNo = await generateUuidGlobal();
      const conpanyId = await getUserFromStorageAsync('companyId');

      // Ensure `data.uri` is valid before using it
      if (!data.uri) {
        return;
      }

      const fileName = data.uri.split('/').pop();
      const mimeType = data.uri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';

      const imageObj = {
        base64: data.base64 || '', // Ensure base64 exists, otherwise default to empty string
        fileType: type === DocumentPickerTabs.IMAGE ? mimeType : 'video/mp4',
        fileName: fileName,
      };

      if (!imageObj.base64) {
        return;
      }

      const inpObj = {
        file_type: imageObj.fileType,
        filename:
          MathTruncHandler(item.workorder_step_id) + '_' + imageObj.fileName,
        content: imageObj.base64,
        work_order_id: sono,
        reference_id: MathTruncHandler(item?.workorder_step_id),
        reference_type: notesTagsTypes.work_order_step,
        uuid_uuid: uuidNo,
        id: uuidNo,
        isConnected: internetConnection,
      };
      const ifFileExists = await checkWorkOrderAttachmentExists(
        inpObj.reference_id,
        inpObj.filename,
      );
      if (ifFileExists) {
        return;
      } else {
        const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
          'original_' + inpObj.filename,
          inpObj.content,
        );
        const localfileattachmentscompressed =
          await storeLocalDeviceAttachments(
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
    } catch (error) {}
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
          onRecordingError: _error => {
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

  const extractFieldsFromPdfBase64 = async filePath => {
    try {
      // Step 1: Load the PDF document from the file path
      const existingPdfDoc = await PDFDocument.load(
        await RNFS.readFile(filePath, 'base64'),
      );

      // Step 2: Extract the form from the PDF
      const form = existingPdfDoc.getForm();

      // Step 3: Create an array to store extracted field information
      const extractedFieldsArray = [];

      // Step 4: Iterate through each field in the form
      form.getFields().forEach(field => {
        const fieldName = field.getName();
        const fieldType = field.constructor.name;

        let fieldValue = '';

        try {
          if (fieldType === 'PDFTextField') {
            fieldValue = field.getText() || '';
          } else if (fieldType === 'PDFCheckBox') {
            fieldValue = field.isChecked() ? 'checked' : 'unchecked';
          } else if (fieldType === 'PDFDropdown') {
            fieldValue = field.getSelected() || '';
          } else if (fieldType === 'PDFButton') {
            fieldValue = field.isPressed ? 'pressed' : 'not pressed';
          }

          extractedFieldsArray.push({
            key: fieldName,
            value: fieldValue,
            type: fieldType,
          });
        } catch (error) {}
      });

      // Step 5: Return the extracted field values as an array
      return extractedFieldsArray;
    } catch (error) {
      // Handle errors and return an empty array with the error reason
      return {success: false, data: [], reason: error.message};
    }
  };

  const updateDatabaseFields = async (
    img,
    inpObj,
    localinpObj,
    selectedStep,
  ) => {
    try {
      const jsonPdf = await extractFieldsFromPdfBase64(img?.original_file_path);

      updatePdfmapping_fields(
        localinpObj?.workorder,
        selectedStep?.workflow_step_id,
        localinpObj?.workorder_workflow,
        selectedStep?.workflow_id,
        jsonPdf,
      );
    } catch (error) {}
  };

  async function updatePdfmapping_fields(
    workorderId,
    step,
    workorder_workflow_id,
    workflow_id,
    jsonPdf,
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
              [workOrder.work_order_id],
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
          const fieldName = field?.uuid;

          const updatedText =
            jsonPdf?.find(item => item?.key === fieldName)?.value?.toString() ??
            '';
          let data;

          let key = field.field_name; // 'key' is declared but not used
          let value = updatedText;

          switch (field?.table_name) {
            case 'customer':
              let customerId = customerData.customer_id;
              let conditions = {
                customer_id: customerId,
              }; // Use 'key' here
              data = await frameWhereCondition(conditions);
              await updateRecord(
                field?.table_name,
                field.field_name,
                updatedText,
                data.whereCondition,
                data.whereArgs,
              );
              break;

            case 'work_order':
              let woid = workOrder.work_order_id;
              let workconditions = {
                work_order_id: woid,
              };
              data = await frameWhereCondition(workconditions);

              await updateRecord(
                field?.table_name,
                field.field_name,
                updatedText,
                data.whereCondition,
                data.whereArgs,
              );
              break;

            case 'contact':
              let contactconditiions = {
                contact_id: contactData?.contact_id,
              };
              data = await frameWhereCondition(contactconditiions);
              await updateRecord(
                field?.table_name,
                field.field_name,
                updatedText,
                data.whereCondition,
                data.whereArgs,
              );
              break;

            case 'assignment':
              let assignmentconditiions = {
                technician_code: assignmentData?.technician_code,
              };
              data = await frameWhereCondition(assignmentconditiions);
              await updateRecord(
                field?.table_name,
                field.field_name,
                updatedText,
                data.whereCondition,
                data.whereArgs,
              );
              break;

            case 'sponsor':
              let sponsorconditiions = {
                sponsor_id: sponsorData?.sponsor_id,
              };
              data = await frameWhereCondition(sponsorconditiions);

              await updateRecord(
                field?.table_name,
                field.field_name,
                updatedText,
                data.whereCondition,
                data.whereArgs,
              );
              break;

            case 'workflow':
              let masterFieldName = field.name;

              const matchedStep = workflowSteps.find(
                step => step.master_form_field === masterFieldName,
              );
              const stepId = matchedStep ? matchedStep.workflow_step_id : null;

              const woStep = workOrderWorkflowStep.find(
                step => step.workflow_step_id === stepId,
              );

              if (field.step_type_field === 'Input Value') {
                let Inputconditiions = {
                  work_order_workflow_step_id:
                    woStep.work_order_workflow_step_id,
                };
                data = await frameWhereCondition(Inputconditiions);
                await updateRecord(
                  'work_order_workflow_step',
                  'content_note',
                  updatedText,
                  data.whereCondition,
                  data.whereArgs,
                );
              } else if (field.step_type_field === 'Comment') {
                let note;
                if (woStep) {
                  note = noteSummary?.find(
                    note =>
                      String(note?.reference_id) ===
                      String(woStep?.work_order_workflow_step_id),
                  );
                }

                if (!note) {
                  if (updatedText) {
                    const inpObj = {title: '', content: updatedText};

                    await addWorkFlowNotesAsync(
                      0,
                      workOrder.work_order_id,
                      workOrder.work_order_id,
                      '',
                      inpObj,
                      undefined,
                      workOrder.customer_id,
                      undefined,
                      uuid_id,
                      true,
                      true,
                      undefined,
                      0,
                      notesTagsTypes.work_order_step,
                      woStep?.work_order_workflow_step_id,
                    );
                  }
                } else {
                  if (updatedText != '' && note?.notes != updatedText) {
                    await addWorkFlowNotesAsync(
                      note.note_id,
                      workOrder.work_order_id,
                      workOrder.work_order_id,
                      '',
                      inpObj,
                      undefined,
                      workOrder.customer_id,
                      undefined,
                      uuid_id,
                      true,
                      false,
                      undefined,
                      0,
                      notesTagsTypes.work_order_step,
                      woStep?.work_order_workflow_step_id,
                    );
                  }
                }
              } else if (
                ['Yes', 'No', 'Selections Only'].includes(field.step_type_field)
              ) {
                if (updatedText === 'checked') {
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
                    if (updatedText === 'checked') {
                      const updatedObject = {
                        ...woStep,
                        workorder_step_id: woStep.work_order_workflow_step_id,
                      };
                      await addinputFunction(
                        updatedObject,
                        choices['workflow_step_choice_id'],
                        'dropdown',
                      );
                    }
                  }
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
        } catch (error) {}
      }
      return {success: true, data: mappingsFields};
    } catch (error) {
      return {success: false, data: {}, reason: error};
    }
  }

  const setChooseYear = selectedYear => {};
  const frameWhereCondition = async conditions => {
    const keys = Object.keys(conditions);

    const whereCondition = keys.map(key => `${key} = ?`).join(' AND ');

    const whereArgs = keys.map(key => conditions[key]);

    return {whereCondition, whereArgs};
  };

  const updateRecord = async (
    tableName,
    fieldName,
    value,
    whereCondition,
    whereArgs,
  ) => {
    // Dynamically construct the WHERE condition
    let whereClause = '';
    let whereArgsArray = [];

    // Check if whereCondition is an object, then convert it to SQL WHERE condition
    if (typeof whereCondition === 'object') {
      const whereKeys = Object.keys(whereCondition);
      whereClause = whereKeys.map(key => `${key} = ?`).join(' AND ');
      whereArgsArray = whereKeys.map(key => whereCondition[key]);
    } else {
      whereClause = whereCondition;
      whereArgsArray = whereArgs;
    }

    return new Promise((resolve, reject) => {
      const query = `UPDATE ${tableName} SET ${fieldName} = ? WHERE ${whereClause};`;
      db.transaction(tx => {
        tx.executeSql(
          query,
          [value, ...whereArgsArray], // Bind value and where condition arguments
          (tx, results) => {
            if (results.rowsAffected > 0) {
              resolve({success: true, message: 'Record updated successfully.'});
            } else {
              resolve({success: false, message: 'No rows were updated.'});
            }
          },
          error => {
            reject({success: false, message: error.message});
          },
        );
      });
    });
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
    const dataFlag = checkStepRules({
      item: item,
      flag: true,
      replaceWorkflowStep: replaceWorkflowStep,
      it: it,
      autoCheck: item?.type === ContentTypes.CHECKBOX ? false : true,
    });

    if (dataFlag) {
      const {numeric_unit, content_note, workorder_step_id} = item;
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
        item.step_complete = 1;
        await updateStepComplete(workorder_step_id, false);
      }
    }
    const result = completeStepLevel(it);
    setContentState(true);
    setWorkOrderAttachments(item?.attachment_list);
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
      const {numeric_unit, content_note, workorder_step_id} = item;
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
        item.step_complete = 1;
        await updateStepComplete(workorder_step_id, false);
      }
    }
    const result = completeStepLevel(it);
    item.resallowAttachment = true;
    setContentState(true);
    setcameraModalVisible(false);
    setvideoModalVisible(false);
    setcameraSwitch(false);
    setcameraLoading(false);
    setVideoSwitch(false);
    executeInBackground(
      item,
      img,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId,
    );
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
  const formatPhoneNumber = phone => {
    const cleaned = ('' + phone).replace(/\D/g, '');
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  };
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
    // if (inputType === 'Enter Email') {
    //   const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    //   if (inpttext.trim() !== '' && !emailRegex.test(inpttext)) {
    //     setError('Please enter a valid email address');
    //   } else {
    //     setError('');
    //   }
    // }
    // if (inputType === 'Enter Phone') {
    //   const phoneRegex =
    //     /^(?:\+\d{1,2}\s?)?(?:\d{1,3}[-\s]?)?(?:\(\d{3}\)|\d{3})[-\s]?\d{3}[-\s]?\d{4}$/;

    //   if (inpttext.trim() !== '' && !phoneRegex.test(inpttext)) {
    //     setError('Please enter a valid phone number');
    //   } else {
    //     setError('');
    //   }
    // }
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
      // const uuidNo = await generateUuidGlobal();
      // addinputFunction(item, input, extra, uuidNo);
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(async () => {
        const uuidNo = await generateUuidGlobal();
        addinputFunction(item, text, extra, uuidNo);
      }, 3000);
    }
  };

  const refreshnewEquipment = equipment => {
    setaddedEquipment(equipment?.data);
  };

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
      const isDropdown = inputFrom === 'dropdown';
      const contentNote = isDropdown ? '' : addInput;
      const choiceResult = isDropdown ? addInput : '';

      if (isDropdown) {
        inputitem.choice_result = addInput;
      }

      // ✅ Step validation logic

      // const stepComplete = NonRequiredStepRules(item) ? 1 : 0;

      let stepComplete;

      if (
        item?.numeric_type === 'General Fields' &&
        item?.numeric_unit === 'Max/Min input'
      ) {
        const parts = (item?.content_note || '').split('-');
        const hasBothParts =
          parts[0]?.trim()?.length > 0 && parts[1]?.trim()?.length > 0;
        stepComplete = hasBothParts ? (NonRequiredStepRules(item) ? 1 : 0) : 0;
      } else if (
        item?.numeric_unit === 'Phone number input' ||
        item?.numeric_unit === 'Email input'
      ) {
        let isValid = false;
        const contentNote = inputitem?.content_note?.trim() || '';

        if (item?.numeric_unit === 'Phone number input') {
          isValid = await mobileNumberValidation(inputitem?.content_note);
        } else if (item?.numeric_unit === 'Email input') {
          isValid = emailValidation(inputitem?.content_note);
        }

        const isChecked = NonRequiredStepRules(item);

        stepComplete =
          contentNote.length > 0 && isValid ? (isChecked ? 1 : 0) : 0;
      } else {
        stepComplete = NonRequiredStepRules(item) ? 1 : 0;
      }

      // 🔄 Run database update in the background
      await UpdateWorkorderstep({
        workorder_step_id: inputitem.workorder_step_id,
        workorder_id: sono,
        workorder_workflow_id: inputitem.work_order_workflow_id,
        content_note: contentNote,
        choice_result: choiceResult,
        uuid_id: uuidNO,
      });

      await updateStepComplete(item?.workorder_step_id, !stepComplete);
      item.step_complete = stepComplete;

      const trimmedContent = inputitem?.content_note?.trim() ?? '';
      const result = completeStepLevel(it); // Optionally throttle this call

      await updateLocalDbWorkOrderStep(
        inputitem?.workorder_step_id,
        contentNote,
        choiceResult,
      );
    } catch (error) {}
  };

  const handleRadioButtonPress = async (choiceId, uuidNo) => {
    const isAlreadySelected = selectedYesNoChoiceId === choiceId;
    setSelectedYesNoChoiceId(isAlreadySelected ? '' : choiceId);
    addinputFunction(
      item,
      isAlreadySelected ? '' : choiceId,
      'dropdown',
      uuidNo,
    );
  };

  //for check and unchecks
  const handleRadioYesNoButtonPress = async (choiceId, uuidNo) => {
    const isAlreadySelected = selectedYesNoChoiceId === choiceId;
    setSelectedYesNoChoiceId(isAlreadySelected ? '' : choiceId);
    await addinputFunction(
      item,
      isAlreadySelected ? '' : choiceId,
      'dropdown',
      uuidNo,
    );
  };

  // const handleRadioYesNoButtonPress = async (choiceId, uuidNo) => {
  //   // Only act if the choice is not already selected
  //   if (selectedYesNoChoiceId !== choiceId) {
  //     setSelectedYesNoChoiceId(choiceId);
  //     await addinputFunction(item, choiceId, 'dropdown', uuidNo);
  //   }
  // };

  const removeNoteForStep = async (
    noteId,
    WorkOrderWorkflowId,
    workOrderStepId,
  ) => {
    const afterDeleteNote = localdbnotes?.filter(note => {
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
      item.step_complete = 0;
      await updateStepComplete(item?.workorder_step_id, true);
    }
    const result = completeStepLevel(it);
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
        // setShowWoListModal(true);
        setActiveAttachment(nextIndex);
      }
      const result = completeStepLevel(it);
      setWorkOrderAttachments([...afterDeleteNote]);
      // forwardworkflowfun(it);
    },
    [workOrderAttachments],
  );

  const showWoListFun = flag => {
    flag ? setShowWoListModal(true) : setShowWoListModal(false);
  };

  const renderWorkFlowAttachments = () => {
    if (!workOrderAttachments || workOrderAttachments.length === 0) {
      return null; // ✅ Prevent rendering an empty component
    }
    return (
      <View
        style={WorkFlowStyles.attachmentView}
        key={workOrderAttachments?.attachment_name}>
        <View>
          <WorkFlowAttachments
            showwoListModal={showwoListModal ?? false} // ✅ Prevent undefined errors
            setShowWoListModal={setShowWoListModal ?? (() => {})} // ✅ Ensure valid function
            media={workOrderAttachments ?? []} // ✅ Ensure media is always an array
            route={route ?? {}}
            showPdfFun={showPdfFun ?? (() => {})} // ✅ Avoid undefined functions
            showWoListFun={showWoListFun ?? (() => {})}
            deleteAttachment={deleteAttachment ?? (() => {})}
            activeAttachment={activeAttachment ?? null}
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
    if (
      checkStepRules({
        item: item,
        flag: true,
        replaceWorkflowStep: replaceWorkflowStep,
        it: it,
        autoCheck: true,
        isConnected: isConnected,
      })
    ) {
      if (item?.numeric_unit === 'Phone number input') {
        const res = await mobileNumberValidation(item?.content_note);
        res === true && (item.step_complete = 1);
      } else if (item?.numeric_unit === 'Email input') {
        const res = emailValidation(item?.content_note);
        res === true && (item.step_complete = 1);
      } else {
        item.step_complete = 1;
      }
    }
    const result = completeStepLevel(it);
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
      const {numeric_unit, content_note, workorder_step_id} = item;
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
        item.step_complete = 1;
        await updateStepComplete(workorder_step_id, false);
      }
    }
    const result = completeStepLevel(it);
  };

  React.useEffect(() => {
    const fetchData = async () => {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      setUserId(user);
    };
    if (item === 0) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    setlocaldbnotes(item?.notes?.workorder_workflow_step_notes || '');
    setWorkOrderAttachments(item?.attachment_list);
  }, [item?.notes?.workorder_workflow_step_notes, item?.attachment_list]);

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
            reject(error); // Reject with error
          },
        );
      });
    });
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
          workflow: workflow.workflow_id,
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
            } catch (err) {}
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

  const selectedSeperateTimeFun = date => {
    const formattedTime = moment(date).format('hh:mm A');

    item.content_note = formattedTime;
    setSelectedSepTime(date);
    addinputFunction(item, formattedTime, '');
    setSeperateTimeModalIsVisible(false);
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
    const {[keyToRemove]: _, ...updatedLocalDateAndTime} =
      localDateAndTime || {};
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
        <Text
          style={{
            padding: 8,
            borderBottomColor: Colors.TXTINPT,
            borderWidth: 1,
          }}>
          {i.label}
        </Text>
      </View>
    );
  };

  const renderDaysOfMonth = (i, index) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text
          style={{
            padding: 8,
            borderBottomColor: Colors.TXTINPT,
            borderWidth: 1,
          }}>
          {i.label}
        </Text>
      </View>
    );
  };
  const renderMonth = (i, index) => {
    return (
      <View key={index} style={EquipmentInfoStyles.dropdownItem}>
        <Text
          style={{
            padding: 8,
            borderBottomColor: Colors.TXTINPT,
            borderWidth: 1,
          }}>
          {i.label}
        </Text>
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
      } else {
        textObj.setText('');
      }
    }

    // textObj.enableEditing();
  };

  const HandleUpdateCheckBox = useCallback((checkBoxObj, value, fieldName) => {
    if (!checkBoxObj) return;

    const isValidCheckBox =
      checkBoxObj.constructor?.name === 'PDFCheckBox' ||
      checkBoxObj.constructor?.name === 't';

    if (!isValidCheckBox) return;

    if (value === true) {
      checkBoxObj.check(); // Check the checkbox
    } else {
      checkBoxObj.uncheck(); // Uncheck if not checked
    }

    // Ensure the checkbox remains editable
    // checkBoxObj.enableEditing();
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

  const [pdfPath, setPdfPath] = useState(null);

  const onFormSubmit = async (
    stepId,
    woworkflowId,
    workFlowId,
    wostepid,
    selectedstep,
  ) => {
    setLoading(true);
    let woItem = item;
    const dataFlag = checkStepRules({
      item: woItem,
      flag: true,
      replaceWorkflowStep: replaceWorkflowStep,
      it: it,
      autoCheck: woItem?.type === ContentTypes.CHECKBOX ? false : true,
    });
    if (dataFlag && woItem.step_complete === 0) {
      await updateStepComplete(woItem?.workorder_step_id, false);
      woItem.step_complete = 1;
    }
    const result = completeStepLevel(it);
    const masterFieldData = await getAllMasterfields();
    const localFields = masterFieldData?.filter(
      item => String(item?.field_type) === '1',
    );
    const calculationFields = masterFieldData?.filter(
      item =>
        String(item?.field_type) === '2' || String(item?.field_type) === '3',
    );
    const formattedCalculationFields = calculationFields
      .map(item => `[${item?.field_name}]`)
      .join(', ');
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
          selectedstep,
          caliculation_data,
          localFields,
          calculationFields,
        );
      } catch (error) {
        console.log(error, 'sdjfsldjf');
      } finally {
        setLoading(false);
      }
    }, 500);
  };

  // const onFormSubmit = async (stepId, woworkflowId, workFlowId) => {
  //   setLoading(true);

  //   try {
  //     const response = await getPdfmapping_fields(
  //       sono,
  //       stepId,
  //       woworkflowId,
  //       workFlowId,
  //     );

  //     if (!response?.success || !response?.data?.length) {
  //       return;
  //     }

  //     const folderName = 'ninepack';
  //     const fileName = 'original_' + response.data[0].name;

  //     const externalDir = RNFS.ExternalDirectoryPath;
  //     const folderPath = `${externalDir}/${folderName}`;
  //     const filePath = `${folderPath}/${fileName}`;

  //     // Check if the file exists
  //     const fileExists = await RNFS.exists(filePath);
  //     if (!fileExists) {
  //       return;
  //     }

  //     // Load the existing PDF from file system
  //     const existingPdfDoc = await PDFDocument.load(
  //       await RNFS.readFile(filePath, 'base64'),
  //     );
  //     const form = existingPdfDoc.getForm();

  //     // Loop through the fields and update them with the new values
  //     for (const item of response.data) {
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
  //           else if (fieldType === 'PDFDropdown') {
  //             Handledropdown(
  //               form.getDropdown(fieldName),
  //               fieldName,
  //               item?.field_values,
  //             );
  //           }
  //           const acroField = field.getAcroField();
  //           acroField.setFlag('ReadOnly', false); // Make sure it's editable
  //         } catch (error) { }
  //       });
  //     }
  //     // Save the modified PDF
  //     const updatedPdfBytes = await existingPdfDoc.save({
  //       useObjectStreams: false,
  //       defaultUpdateAppearances: true,
  //     });

  //     const updatedPdfBase64 = Buffer.from(updatedPdfBytes).toString('base64');

  //     // Save the updated PDF back to the same path
  //     await RNFetchBlob.fs.writeFile(filePath, updatedPdfBase64, 'base64');

  //     SubNavigation({
  //       to: PDFCOMVIEW,
  //       navigation: navigation,
  //       params: {
  //         filePath: filePath,
  //         workorder: sono,
  //         workflow_step_id: stepId,
  //         workorder_workflow: woworkflowId,
  //         workflow_id: workFlowId,
  //         item: item,
  //         completeStepLevel,
  //       },
  //     });
  //     // Open the updated PDF with the "Open with" dialog
  //     // await FileViewer.open(filePath);
  //   } catch (error) {
  //   } finally {
  //     setLoading(false);
  //   }
  // };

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
              [Number(workorderId)],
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
                Number(workorderId) ? Number(workorderId) : 0,
                Number(workorder_workflow_id)
                  ? Number(workorder_workflow_id)
                  : 0,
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
              [Number(workorderId) ? Number(workorderId) : 0],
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
            [Number(workorder_workflow_id)],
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
            `SELECT * FROM technician`,
            [],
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

        const externalDir =
          Platform.OS === 'android'
            ? RNFS.ExternalDirectoryPath
            : RNFS.DocumentDirectoryPath;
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
              item => item?.pdf_field === fieldName,
            );
            const matchedCalculationField = calculationFields?.find(
              item => item?.pdf_field === fieldName,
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
              const parts = fieldName.split('.');
              fieldName = parts[0];
              field_stepType = parts[1];
            } else {
              fieldName = fieldName;
            }
            const matchedStep = workflowSteps?.find(
              step =>
                step?.step_name?.trim().toLowerCase() ===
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
                  console.warn(`Missing text field for ${actual_name}`);
                }
              } else if (fieldType === 'PDFCheckBox') {
                const checkBoxObj = form.getCheckBox(actual_name);
                let stepCompl;
                let matched_choice = [];
                if (field_stepType === 'CheckBox') {
                  stepCompl = String(woStep?.step_complete) === '1';
                } else {
                  matched_choice = choicesRes?.filter(
                    item =>
                      Number(item.workflow_step_choice_id) ===
                        Number(woStep?.choice_result) &&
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
                  console.warn(`Missing checkbox for ${actual_name}`);
                }
              } else if (fieldType === 'PDFDropdown') {
                const dropdown = form.getDropdown(actual_name);
                const matched_choice = choicesRes?.filter(
                  item =>
                    Number(item.workflow_step_choice_id) ===
                    Number(woStep?.choice_result),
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
            completeStepLevel,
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

      // return {success: true, data: mappingsFields};
    } catch (error) {
      // return {success: false, data: {}, reason: error.message};
    }
  }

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

  // const handleYesNoPress = async (obj, item) => {
  //   const uuidNo = await generateUuiduuidv4();
  //   handleRadioYesNoButtonPress(obj.choice_id, uuidNo);
  //   if (obj.response === 'Yes' || obj.response === 'No') {
  //     setSelectedYesNoResponse(obj.response);
  //     insertWorkFlowForYes(obj.choice_id);
  //     // Disable the radio button after selection
  //   } else {
  //     setremoveUuid(uuidNo);
  //     setremoveStepChoice(item.step_choice);
  //     setremoveautomationWfModal(true);
  //   }
  // };

  const handleYesNoPress = async (obj, item) => {
    const uuidNo = await generateUuiduuidv4();
    handleRadioYesNoButtonPress(obj.choice_id, uuidNo);
    if (obj.response === 'Yes') {
      setSelectedYesNoResponse('Yes');
      insertWorkFlowForYes(obj.choice_id);
    } else if (obj.response === 'No') {
      setSelectedYesNoResponse('No');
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
      .filter(Boolean) // removes null/undefined
      .flat(); // flattens [[676, 496]] → [676, 496]

    if (removingWorkflowIds.length === 0) {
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

        const resdel = await deleteWorkFlowAsync(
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

  const renderNoteIconButton = item => {
    const hasNotes = localdbnotes?.length > 0;

    const onPress = hasNotes
      ? () => handleNoteEditPress(item)
      : () => handleNoteModalToggle(item);

    const ContainerStyle = hasNotes
      ? WorkFlowStyles.editIconView2
      : WorkFlowStyles.pencilView;

    const Icon = hasNotes
      ? EditPencilIcon
      : item?.note_required
      ? AnchorIcon
      : BlackIcon;

    const iconStyle = hasNotes
      ? WorkFlowStyles.editimgstyle(iconSize)
      : WorkFlowStyles.pencilImgstyle(iconSize);

    return (
      <TouchableOpacity onPress={onPress}>
        <View style={ContainerStyle}>
          <View
            style={{
              // height: 30,
              // width: 30,
              // justifyContent: 'center',
              // alignItems: 'center',
              // marginTop: 1,
              marginRight: 2,
            }}>
            <Icon
              style={iconStyle}
              width={increaseIconSize(24, iconSize)}
              height={increaseIconSize(24, iconSize)}
            />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderAttachmentIconButton = item => {
    const hasAttachments = item?.attachment_list?.length > 0;
    const isRequired =
      item?.type === ContentTypes.CONTENT_TYPE
        ? item?.step_required
        : item?.image_required;

    const onPress = handleAttachModal;

    const containerBaseStyle = hasAttachments
      ? isRequired
        ? WorkFlowStyles.requiredAttachmentView
        : WorkFlowStyles.attachmentView
      : WorkFlowStyles.userIconView;

    const containerStyle = hasAttachments
      ? [
          containerBaseStyle,
          {
            // height: 24,
            // width: 24,
            marginTop: 2,
            // justifyContent: 'center',
            // alignItems: 'center',
          },
        ]
      : containerBaseStyle;

    const Icon = hasAttachments
      ? GalleryIcon
      : isRequired
      ? ReqGalleryAddIcon
      : GalleryAddIcon;

    const iconSizeValue = increaseIconSize(24, iconSize);

    return (
      <TouchableOpacity onPress={onPress}>
        <View style={containerStyle}>
          <View
            style={{
              // height: 30,
              // width: 30,
              // justifyContent: 'center',
              // alignItems: 'center',
              marginRight: 3,
            }}>
            <Icon
              width={iconSizeValue}
              height={iconSizeValue}
              // style={{backgroundColor: 'red'}}
            />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const getBorderViewStyle = item => {
    return item?.type === ContentTypes.CREATESERIES
      ? WorkflowLatestStyles.SubmainBorderView
      : WorkflowLatestStyles.mainBorderView;
  };

  const renderStepNameView = (item, orientation, fontSize) => {
    return (
      <View style={WorkflowLatestStyles.nameTextView(orientation)}>
        <Text style={WorkflowLatestStyles.StepName(fontSize)}>
          {item?.name}
          {item?.step_required && (
            <Text style={WorkFlowStyles.required(fontSize)}> *</Text>
          )}
        </Text>
      </View>
    );
  };

  const renderCheckMarkIcon = (item, iconSize) => {
    const isComplete = item?.step_complete === 1;
    return (
      <View style={WorkFlowStyles.checkmarkView}>
        <Icon
          name={isComplete ? IconNames.CHECKMARK : IconNames.STOP}
          size={increaseIconSize(IconSizes.SMALL, iconSize)}
          style={WorkFlowStyles.checkMark}
          color={isComplete ? undefined : Colors.white}
        />
      </View>
    );
  };

  const renderStepInstructions = (item, fontSize) => {
    if (!item?.step_instructions) return null;
    return (
      <View>
        <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
          Instructions:
        </Text>
        <Text style={WorkflowLatestStyles.descTxt(fontSize)}>
          {item?.step_instructions}
        </Text>
      </View>
    );
  };

  const renderNotesTitle = () => {
    if (localdbnotes?.length > 0) {
      return (
        <View>
          <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
            Notes :
          </Text>
        </View>
      );
    }
    return null;
  };

  const renderNotesList = item => {
    if (localdbnotes?.length > 0) {
      return (
        <View>
          <FlatList
            data={localdbnotes}
            extraData={localdbnotes}
            keyExtractor={item => item.id?.toString()}
            initialNumToRender={localdbnotes?.length}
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
              <View style={Workorderstyles.specificImg} key={it.ID}>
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
    <KeyboardAvoidingView style={{flex: 1}}>
      <View
        key={MathTruncHandler(item.workorder_step_id)}
        pointerEvents={jobStatus === 'Completed' ? 'none' : 'auto'}>
        <View key={MathTruncHandler(item.workorder_step_id)}>
          {ContentTypes.CONTENT_TYPE === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <AttachContentIcon
                      width={30}
                      height={30}
                      style={{marginTop: 5}}
                      // style={{marginTop: 10}}
                    />
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>
                    <View>{renderNoteIconButton(item)}</View>

                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>{renderNotesTitle()}</View>

              <View>{renderNotesList(item)}</View>

              <ScrollView>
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
              </ScrollView>
            </View>
          ) : ContentTypes.NUMERIC === item.type ? (
            <View style={WorkFlowStyles.addInpt}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <CheildIcon width={30} height={30} />

                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>

                    <View>{renderNoteIconButton(item)}</View>

                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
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
                                    fontFamily: FontsFamily.SOFIAPRO,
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
                                    // letterSpacing: 0.5,
                                    fontFamily: FontsFamily.SOFIAPRO,
                                    color: '#CCCCCC',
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
                    // item?.numeric_unit === 'Day of the week selection' && (
                    <View>
                      <View>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 5,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                color: item?.content_note ? 'black' : '#CCCCCC',
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                // fontFamily: item?.content_note
                                //   ? FontsFamily.SOFIAPROMEDIUM
                                //   : FontsFamily.SOFIAPRO,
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
                            marginTop: 5,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                // letterSpacing: 0.5,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                // fontFamily: item?.content_note
                                //   ? FontsFamily.SOFIAPROMEDIUM
                                //   : FontsFamily.SOFIAPRO,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                // fontFamily: item?.content_note
                                //   ? FontsFamily.SOFIAPROMEDIUM
                                //   : FontsFamily.SOFIAPRO,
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
                      <View>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 5,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                // letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                // fontFamily: item?.content_note
                                //   ? FontsFamily.SOFIAPROMEDIUM
                                //   : FontsFamily.SOFIAPRO,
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
                                fontFamily: FontsFamily.SOFIAPRO,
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
                                height: 45,
                                width: 90,
                                borderWidth: 1,
                                backgroundColor: 'white',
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
                                  fontFamily: FontsFamily.SOFIAPRO,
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
                            height: 45,
                            width: 90,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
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
                            // marginLeft: 10,
                            justifyContent: 'center',
                            alignItems: 'center',
                            paddingHorizontal: 4,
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
                              // marginLeft: 10,
                              height: 45,
                              width: 90,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 10,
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: '#CCCCCC',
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
                              fontFamily: FontsFamily.SOFIAPRO,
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
                              borderColor: Colors.bgColor,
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
                {/* //added new */}
                {item?.numeric_type === 'Date' &&
                  item?.numeric_unit === 'Date Range' && (
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <TouchableOpacity
                        onPress={() => setStartDateModalIsVisible(true)}>
                        <View
                          style={{
                            // marginLeft: 10,
                            height: 45,
                            width: 155,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            borderColor: Colors.bgColor,
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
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
                          To
                        </Text>
                      </View>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'center',
                          alignItems: 'center',
                          // marginTop: 8,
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
                              borderColor: Colors.bgColor,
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

                {item?.numeric_type === 'Date/Time' &&
                  item?.numeric_unit === 'Time' && (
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
                            height: 45,
                            width: 90,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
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
                            // marginLeft: 3,
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}>
                          <Text
                            style={{
                              fontSize: 15,
                              letterSpacing: 0.5,
                              // marginLeft: 5,
                              paddingHorizontal: 5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            Between
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => setEndTimeModalIsVisible(true)}>
                          <View
                            style={{
                              //  marginLeft: 10,
                              height: 45,
                              width: 90,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 10,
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: '#CCCCCC',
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
                              borderColor: Colors.bgColor,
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

              {error ? <Text style={{color: 'red'}}>{error}</Text> : null}

              <View
                style={[
                  WorkFlowStyles.textInptStyle,
                  {
                    display:
                      item?.numeric_type === 'Date' ||
                      item?.numeric_type === 'Date/Time'
                        ? 'none'
                        : 'flex',
                  },
                ]}>
                <View style={WorkFlowStyles.searchandtextView}>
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
                            style={[
                              WorkFlowStyles.maxtxtInptStyle(true),
                              // {
                              //   fontFamily:
                              //     ((item?.content_note || '').split('-')[1] || '')
                              //       .length === 0
                              //       ? FontsFamily.SOFIAPRO
                              //       : FontsFamily.SOFIAPROMEDIUM,
                              // },
                            ]}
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
                            style={[
                              WorkFlowStyles.maxtxtInptStyle(true),
                              // {
                              //   fontFamily:
                              //     ((item?.content_note || '').split('-')[1] || '')
                              //       .length === 0
                              //       ? FontsFamily.SOFIAPRO
                              //       : FontsFamily.SOFIAPROMEDIUM,
                              // },
                            ]}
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
                            WorkFlowStyles.txtInptStyle3(
                              item?.numeric_type === 'Text Field',
                            ),
                            ,
                            {
                              // backgroundColor: 'red',
                              // fontFamily:
                              //   item?.content_note === ''
                              //     ? FontsFamily.SOFIAPRO
                              //     : FontsFamily.SOFIAPROMEDIUM,
                            },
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
                            debouncedAddInputFunction(item, sanitizedText, '');
                          }}
                          value={
                            item?.content_note !==
                            ('Add Input Field' || 'Enter Value')
                              ? item?.content_note
                              : ''
                          }
                          keyboardType={
                            item?.numeric_type === 'General Fields' &&
                            (item?.numeric_unit === 'Text Input' ||
                              item?.numeric_unit === 'Email input')
                              ? 'default'
                              : 'number-pad'
                          }
                          placeholder={
                            item?.numeric_type === 'General Fields'
                              ? item?.numeric_unit === 'Email input'
                                ? 'Enter E-mail'
                                : item?.numeric_unit === 'Phone number input'
                                ? 'Enter Phone Number'
                                : 'Enter Value'
                              : 'Enter Value'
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
                          numberOfLines={1} // Ensures that text doesn't wrap
                          textAlign="left" // Align text to the left
                          maxLength={
                            item?.numeric_unit === 'Phone number input'
                              ? 12
                              : 50
                          } // Optionally set max length for placeholder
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
                      <View style={WorkFlowStyles.customTextInput}>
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
                      <Text style={WorkFlowStyles.customTextPer(fontSize)}>
                        Per
                      </Text>
                    </View>
                  )}

                  <View style={WorkFlowStyles.customtxtinptView}>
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
                          <View style={WorkFlowStyles.customTextInputsecsound}>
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
              {/* )} */}

              <View>{renderNotesTitle()}</View>

              <View>{renderNotesList(item)}</View>

              <View>
                <ScrollView>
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
                </ScrollView>
              </View>
            </View>
          ) : ContentTypes.COMPLETEFORM === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <TouchableOpacity>
                      <FormIcon width={30} height={30} />
                    </TouchableOpacity>
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>
                    <View>{renderNoteIconButton(item)}</View>
                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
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
                <TouchableOpacity
                  onPress={() => {
                    onFormSubmit(
                      item?.workflow_step_id,
                      item?.work_order_workflow_id,
                      item?.workflow_id,
                      item?.workorder_step_id,
                      item,
                    );
                    Keyboard.dismiss();
                  }}>
                  <View
                    style={{
                      flex: 1,
                      justifyContent: 'center',
                      alignItems: 'center',
                      // marginBottom: 3,
                    }}>
                    <View
                      style={{
                        flex: 1,
                        height: 30,
                        width: 100,
                        backgroundColor: Colors.bgColor,
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderRadius: 6,
                        borderColor: Colors.gray4,
                        borderWidth: 1,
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
                    </View>
                  </View>
                </TouchableOpacity>
              )}
              <View>{renderNotesTitle()}</View>

              <View>{renderNotesList(item)}</View>

              <ScrollView>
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
              </ScrollView>
            </View>
          ) : ContentTypes.TABLE === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Image
                      source={require('../../assets/Images/Table_light.png')}
                      style={WorkFlowStyles.titleAttachImgView(iconSize)}
                    />
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>
                    <View>{renderNoteIconButton(item)}</View>

                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              {contentState ? (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                    Content :
                  </Text>
                </View>
              ) : (
                ''
              )}

              <ScrollView>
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
              </ScrollView>
              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList(item)}</View>
            </View>
          ) : ContentTypes.MULTIPLECHOICE === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <StatusListIcon width={30} height={30} />
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>

                    <View>{renderNoteIconButton(item)}</View>

                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>

              <RadioForm
                formHorizontal={false}
                animation={true}
                style={WorkFlowStyles.topview}>
                {item.step_choice.map((obj, i) => (
                  <TouchableOpacity
                    key={i}
                    onPress={async () => {
                      const uuidNo = await generateUuidGlobal();
                      handleRadioButtonPress(obj?.choice_id, uuidNo);
                      Keyboard.dismiss();
                    }}>
                    <RadioButton labelVertical={true} key={i}>
                      <RadioButtonInput
                        obj={obj}
                        index={i}
                        isSelected={
                          obj.choice_id === Number(item.choice_result)
                        }
                        onPress={async () => {
                          const uuidNo = await generateUuidGlobal();

                          handleRadioButtonPress(obj?.choice_id, uuidNo);
                          insertWorkFlowForYes(obj.choice_id);
                          Keyboard.dismiss();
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
                        buttonStyle={WorkFlowStyles.btnstyle2}
                        buttonWrapStyle={WorkFlowStyles.btnWrap}
                      />
                      <RadioButtonLabel
                        obj={obj}
                        index={i}
                        labelStyle={WorkFlowStyles.labelview}
                        labelWrapStyle={{}}
                      />
                      <Text style={WorkFlowStyles.res(fontSize)}>
                        {obj.response}
                      </Text>
                    </RadioButton>
                  </TouchableOpacity>
                ))}
              </RadioForm>
              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList(item)}</View>

              <View>
                <ScrollView>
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
                </ScrollView>
              </View>
            </View>
          ) : ContentTypes.YESNO === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <YesNoIcon width={30} height={30} />
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>

                    <View>{renderNoteIconButton(item)}</View>
                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>

              <RadioForm
                formHorizontal={true}
                animation={true}
                style={WorkFlowStyles.topradio}>
                {item.step_choice
                  .sort((a, b) => (a.response === 'Yes' ? -1 : 1))
                  .map((obj, i) => (
                    <TouchableOpacity
                      key={i}
                      onPress={() => {
                        handleYesNoPress(obj, item);
                        Keyboard.dismiss();
                      }}>
                      <View style={WorkFlowStyles.yesRadiobtn(orientation)}>
                        <RadioButton labelVertical={true} key={i}>
                          <RadioButtonInput
                            obj={obj}
                            index={i}
                            isSelected={
                              obj.choice_id === Number(item.choice_result)
                            }
                            onPress={() => {
                              handleYesNoPress(obj, item);
                              Keyboard.dismiss();
                            }}
                            borderWidth={1}
                            buttonInnerColor={Colors.black3}
                            buttonOuterColor={
                              obj.choice_id === Number(item.choice_id)
                                ? Colors.black3
                                : Colors.black3
                            }
                            buttonSize={20}
                            buttonOuterSize={23}
                            buttonStyle={WorkFlowStyles.btnstyle}
                            buttonWrapStyle={WorkFlowStyles.btnWrapStyle}
                          />

                          <RadioButtonLabel
                            obj={obj}
                            index={i}
                            labelStyle={WorkFlowStyles.yesnobtn}
                            labelWrapStyle={{}}
                            label="testing"
                          />
                        </RadioButton>
                        <View style={{marginLeft: 5}}>
                          {orientation === Varaitions.LANDSCAPE ? (
                            <Text style={WorkFlowStyles.onelineText(fontSize)}>
                              {obj.response}
                            </Text>
                          ) : (
                            <View style={WorkFlowStyles.selectedView}>
                              <Text
                                style={WorkFlowStyles.yesSelected(fontSize)}>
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

              <View>{renderNotesList(item)}</View>
              <ScrollView>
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
              </ScrollView>
            </View>
          ) : ContentTypes.CREATEEQUIPMENT === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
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
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>
                    <View>{renderNoteIconButton(item)}</View>

                    <TouchableOpacity
                      onPress={() => handleCheckbox(item, it)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              <View style={WorkFlowStyles.textInptStyle}>
                <View style={WorkFlowStyles.searchandtextView} />
              </View>
              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList(item)}</View>

              <View style={WorkFlowStyles.scanView}>
                <Text
                  style={[WorkflowLatestStyles.instructionStyle(fontSize), ,]}>
                  Content :
                </Text>
                {it?.Equipments.length > 0 ? (
                  <View style={WorkFlowStyles.addedEquipCard}>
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
                    <View style={WorkFlowStyles.reconizeFromCamView}>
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
                              work_order_workflow_id:
                                item.work_order_workflow_id,
                              workorder_step_id: item.workorder_step_id,
                              pageName: 'workflows',
                              interfacenumber: route.params.interfacenumber,
                              customerDesc: route.params.customerDesc,
                              type: 'Add',
                              refreshnewEquipment: refreshnewEquipment,
                            },
                          })
                        }
                        style={{marginBottom: 1}}>
                        <View style={WorkFlowStyles.galleryView}>
                          <Icon
                            name={'add'}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
                            style={WorkFlowStyles.manual}
                          />
                          <Text style={WorkFlowStyles.galleryText(fontSize)}>
                            Add Equipment
                          </Text>
                        </View>
                      </TouchableOpacity>
                      {/* <TouchableOpacity
                    // onPress={() => {
                    //   recognizeFromCamera(item);
                    // }}
                    >
                      <View style={WorkFlowStyles.galleryView}>
                        <Icon
                          name={'camera'}
                          size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                          style={WorkFlowStyles.manual}
                        />
                        <Text style={WorkFlowStyles.galleryText(fontSize)}>
                          Scan Data Plate
                        </Text>
                      </View>
                    </TouchableOpacity> */}
                    </View>
                  </View>
                )}
              </View>
              <ScrollView>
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
              </ScrollView>
            </View>
          ) : ContentTypes.CHECKBOX === item.type ? (
            <View>
              <View style={getBorderViewStyle(item)}>
                <View style={WorkFlowStyles.mainItemView}>
                  <View style={WorkflowLatestStyles.ImageNameView}>
                    <View style={WorkFlowStyles.titleSubView}>
                      <AttachContentIcon
                        width={30}
                        height={30}
                        style={{marginTop: 5}}
                        // style={{marginTop: 10}}
                      />
                      <View>
                        {renderStepNameView(item, orientation, fontSize)}
                      </View>
                    </View>

                    <View style={WorkFlowStyles.stepsIconsContainer}>
                      <View>{renderAttachmentIconButton(item)}</View>
                      <View>{renderNoteIconButton(item)}</View>

                      <TouchableOpacity
                        onPress={() => handleCheckbox(item)}
                        activeOpacity={0.8}>
                        <View>{renderCheckMarkIcon(item, iconSize)}</View>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <View>{renderStepInstructions(item, fontSize)}</View>

                <View>{renderNotesTitle()}</View>

                <View>{renderNotesList(item)}</View>

                <ScrollView>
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
                </ScrollView>
              </View>
            </View>
          ) : ContentTypes.NUMERIC === item.type ? (
            <View style={WorkFlowStyles.addInpt}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <CheildIcon width={30} height={30} />

                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>

                    <View>{renderNoteIconButton(item)}</View>

                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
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
                            onPress={() => {
                              setOriginalSelectedStartDate(
                                localDateAndTime.selectedStartDate,
                              );
                              setStartDateModalIsVisible(true);
                            }}>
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
                                    fontFamily: FontsFamily.SOFIAPRO,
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
                                    // letterSpacing: 0.5,
                                    fontFamily: FontsFamily.SOFIAPRO,
                                    color: '#CCCCCC',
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
                    // item?.numeric_unit === 'Day of the week selection' && (
                    <View>
                      <View>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 5,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                color: item?.content_note ? 'black' : '#CCCCCC',
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                // fontFamily: item?.content_note
                                //   ? FontsFamily.SOFIAPROMEDIUM
                                //   : FontsFamily.SOFIAPRO,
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
                            marginTop: 5,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                // letterSpacing: 0.5,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                // fontFamily: item?.content_note
                                //   ? FontsFamily.SOFIAPROMEDIUM
                                //   : FontsFamily.SOFIAPRO,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                // fontFamily: item?.content_note
                                //   ? FontsFamily.SOFIAPROMEDIUM
                                //   : FontsFamily.SOFIAPRO,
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
                      <View>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginTop: 5,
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
                              borderColor: Colors.bgColor,
                              borderRadius: 8,
                            }}>
                            <Text
                              style={{
                                marginHorizontal: 10,
                                fontSize: 14,
                                // letterSpacing: 0.5,
                                fontFamily: FontsFamily.SOFIAPRO,
                                // fontFamily: item?.content_note
                                //   ? FontsFamily.SOFIAPROMEDIUM
                                //   : FontsFamily.SOFIAPRO,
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
                                fontFamily: FontsFamily.SOFIAPRO,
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
                              onPress={() => {
                                setOriginalSelectedStartDate(
                                  localDateAndTime.selectedStartDate,
                                );
                                setStartDateModalIsVisible(true);
                              }}>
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
                                height: 45,
                                width: 90,
                                borderWidth: 1,
                                backgroundColor: 'white',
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
                                  fontFamily: FontsFamily.SOFIAPRO,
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
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'center',
                            alignItems: 'center',
                            marginTop: 8,
                          }}>
                          <TouchableOpacity
                            onPress={() => {
                              setOriginalSelectedStartDate(
                                localDateAndTime.selectedStartDate,
                              );
                              setStartDateModalIsVisible(true);
                            }}>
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
                            onPress={() => {
                              setOriginalSelectedEndDate(
                                localDateAndTime.selectedEndDate,
                              );
                              setEndDateModalIsVisible(true);
                            }}>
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
                                  }}>
                                  Input Date (M/D/Y)
                                </Text>
                              )}
                            </View>
                          </TouchableOpacity>
                        </View>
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
                          onPress={() => {
                            setStartTimeModalIsVisible(true);
                          }}>
                          <View
                            style={{
                              height: 45,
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
                            height: 45,
                            width: 90,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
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
                            // marginLeft: 10,
                            justifyContent: 'center',
                            alignItems: 'center',
                            paddingHorizontal: 4,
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
                              // marginLeft: 10,
                              height: 45,
                              width: 90,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 10,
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: '#CCCCCC',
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
                          onPress={() => {
                            setOriginalSelectedStartDate(
                              localDateAndTime.selectedStartDate,
                            );
                            setStartDateModalIsVisible(true);
                          }}>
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
                              fontFamily: FontsFamily.SOFIAPRO,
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
                          onPress={() => {
                            setOriginalSelectedEndDate(
                              localDateAndTime.selectedEndDate,
                            );
                            setEndDateModalIsVisible(true);
                          }}>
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
                {/* //added new */}
                {item?.numeric_type === 'Date' &&
                  item?.numeric_unit === 'Date Range' && (
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      <TouchableOpacity
                        onPress={() => {
                          setOriginalSelectedStartDate(
                            localDateAndTime.selectedStartDate,
                          );
                          setStartDateModalIsVisible(true);
                        }}>
                        <View
                          style={{
                            // marginLeft: 10,
                            height: 45,
                            width: 155,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            borderColor: Colors.bgColor,
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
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
                          To
                        </Text>
                      </View>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'center',
                          alignItems: 'center',
                          // marginTop: 8,
                        }}>
                        <TouchableOpacity
                          onPress={() => {
                            setOriginalSelectedEndDate(
                              localDateAndTime.selectedEndDate,
                            );
                            setEndDateModalIsVisible(true);
                          }}>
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

                {item?.numeric_type === 'Date/Time' &&
                  item?.numeric_unit === 'Time' && (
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
                            height: 45,
                            width: 90,
                            borderWidth: 1,
                            backgroundColor: 'white',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 10,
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
                            // marginLeft: 3,
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}>
                          <Text
                            style={{
                              fontSize: 15,
                              letterSpacing: 0.5,
                              // marginLeft: 5,
                              paddingHorizontal: 5,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                            }}>
                            Between
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => setEndTimeModalIsVisible(true)}>
                          <View
                            style={{
                              //  marginLeft: 10,
                              height: 45,
                              width: 90,
                              borderWidth: 1,
                              backgroundColor: 'white',
                              justifyContent: 'center',
                              alignItems: 'center',
                              borderRadius: 10,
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
                                  fontFamily: FontsFamily.SOFIAPRO,
                                  color: '#CCCCCC',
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
                          onPress={() => {
                            setOriginalSelectedStartDate(
                              localDateAndTime.selectedStartDate,
                            );
                            setStartDateModalIsVisible(true);
                          }}>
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
                          marginTop: 8,
                        }}>
                        <TouchableOpacity
                          onPress={() => {
                            setOriginalSelectedEndDate(
                              localDateAndTime.selectedEndDate,
                            );
                            setEndDateModalIsVisible(true);
                          }}>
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

              {error ? <Text style={{color: 'red'}}>{error}</Text> : null}

              <View
                style={[
                  WorkFlowStyles.textInptStyle,
                  {
                    display:
                      item?.numeric_type === 'Date' ||
                      item?.numeric_type === 'Date/Time'
                        ? 'none'
                        : 'flex',
                  },
                ]}>
                <View style={WorkFlowStyles.searchandtextView}>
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
                            style={[
                              WorkFlowStyles.maxtxtInptStyle(true),
                              // {
                              //   fontFamily:
                              //     ((item?.content_note || '').split('-')[1] || '')
                              //       .length === 0
                              //       ? FontsFamily.SOFIAPRO
                              //       : FontsFamily.SOFIAPROMEDIUM,
                              // },
                            ]}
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
                            returnKeyType="done"
                          />
                        </View>
                        <View
                          style={{flexDirection: 'row', alignItems: 'center'}}>
                          <Text style={{marginRight: 2}}>Max:</Text>

                          <TextInput
                            ref={maxInputRef}
                            style={[
                              WorkFlowStyles.maxtxtInptStyle(true),
                              // {
                              //   fontFamily:
                              //     ((item?.content_note || '').split('-')[1] || '')
                              //       .length === 0
                              //       ? FontsFamily.SOFIAPRO
                              //       : FontsFamily.SOFIAPROMEDIUM,
                              // },
                            ]}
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
                            returnKeyType="done"
                          />
                        </View>
                      </View>
                    ) : (
                      <View>
                        <TextInput
                          style={[
                            WorkFlowStyles.txtInptStyle3(
                              item?.numeric_type === 'Text Field',
                            ),
                            ,
                            {
                              // backgroundColor: 'red',
                              // fontFamily:
                              //   item?.content_note === ''
                              //     ? FontsFamily.SOFIAPRO
                              //     : FontsFamily.SOFIAPROMEDIUM,
                            },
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
                            debouncedAddInputFunction(item, sanitizedText, '');
                          }}
                          value={
                            item?.content_note !==
                            ('Add Input Field' || 'Enter Value')
                              ? item?.content_note
                              : ''
                          }
                          keyboardType={
                            item?.numeric_type === 'General Fields' &&
                            (item?.numeric_unit === 'Text Input' ||
                              item?.numeric_unit === 'Email input')
                              ? 'default'
                              : 'number-pad'
                          }
                          placeholder={
                            item?.numeric_type === 'General Fields'
                              ? item?.numeric_unit === 'Email input'
                                ? 'Enter E-mail'
                                : item?.numeric_unit === 'Phone number input'
                                ? 'Enter Phone Number'
                                : 'Enter Value'
                              : 'Enter Value'
                          }
                          placeholderTextColor="#CCCCCC"
                          returnKeyType="done"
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
                          numberOfLines={1} // Ensures that text doesn't wrap
                          textAlign="left" // Align text to the left
                          maxLength={
                            item?.numeric_unit === 'Phone number input'
                              ? 12
                              : 50
                          } // Optionally set max length for placeholder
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
                      <View style={WorkFlowStyles.customTextInput}>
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
                      <Text style={WorkFlowStyles.customTextPer(fontSize)}>
                        Per
                      </Text>
                    </View>
                  )}

                  <View style={WorkFlowStyles.customtxtinptView}>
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
                          <View style={WorkFlowStyles.customTextInputsecsound}>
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
              {/* )} */}

              <View>{renderNotesTitle()}</View>

              <View>{renderNotesList(item)}</View>

              <View>
                <ScrollView>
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
                </ScrollView>
              </View>
            </View>
          ) : ContentTypes.COMPLETEFORM === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <TouchableOpacity>
                      <FormIcon width={30} height={30} />
                    </TouchableOpacity>
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>
                    <View>{renderNoteIconButton(item)}</View>
                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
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
                      // marginBottom: 3,
                    }}>
                    <View
                      style={{
                        flex: 1,
                        height: 30,
                        width: 100,
                        backgroundColor: Colors.bgColor,
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderRadius: 6,
                        borderColor: Colors.gray4,
                        borderWidth: 1,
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
                    </View>
                  </View>
                </TouchableOpacity>
              )}
              <View>{renderNotesTitle()}</View>

              <View>{renderNotesList(item)}</View>

              <ScrollView>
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
              </ScrollView>
            </View>
          ) : ContentTypes.TABLE === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Image
                      source={require('../../assets/Images/Table_light.png')}
                      style={WorkFlowStyles.titleAttachImgView(iconSize)}
                    />
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>
                    <View>{renderNoteIconButton(item)}</View>

                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              {contentState ? (
                <View>
                  <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                    Content :
                  </Text>
                </View>
              ) : (
                ''
              )}

              <ScrollView>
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
              </ScrollView>
              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList(item)}</View>
            </View>
          ) : ContentTypes.MULTIPLECHOICE === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <StatusListIcon width={30} height={30} />
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>

                    <View>{renderNoteIconButton(item)}</View>

                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>

              <RadioForm
                formHorizontal={false}
                animation={true}
                style={WorkFlowStyles.topview}>
                {item.step_choice.map((obj, i) => (
                  <TouchableOpacity
                    key={i}
                    onPress={async () => {
                      const uuidNo = await generateUuidGlobal();
                      handleRadioButtonPress(obj?.choice_id, uuidNo);
                    }}>
                    <RadioButton labelVertical={true} key={i}>
                      <RadioButtonInput
                        obj={obj}
                        index={i}
                        isSelected={
                          obj.choice_id === Number(item.choice_result)
                        }
                        onPress={async () => {
                          const uuidNo = await generateUuidGlobal();

                          handleRadioButtonPress(obj?.choice_id, uuidNo);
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
                        buttonStyle={WorkFlowStyles.btnstyle2}
                        buttonWrapStyle={WorkFlowStyles.btnWrap}
                      />
                      <RadioButtonLabel
                        obj={obj}
                        index={i}
                        labelStyle={WorkFlowStyles.labelview}
                        labelWrapStyle={{}}
                      />
                      <Text style={WorkFlowStyles.res(fontSize)}>
                        {obj.response}
                      </Text>
                    </RadioButton>
                  </TouchableOpacity>
                ))}
              </RadioForm>
              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList(item)}</View>

              <View>
                <ScrollView>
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
                </ScrollView>
              </View>
            </View>
          ) : ContentTypes.YESNO === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <YesNoIcon width={30} height={30} />
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>

                    <View>{renderNoteIconButton(item)}</View>
                    <TouchableOpacity
                      onPress={() => handleCheckbox(item)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              <View>
                <Text style={WorkflowLatestStyles.instructionStyle(fontSize)}>
                  Content :
                </Text>
              </View>

              <RadioForm
                formHorizontal={true}
                animation={true}
                style={WorkFlowStyles.topradio}>
                {item.step_choice
                  .sort((a, b) => (a.response === 'Yes' ? -1 : 1))
                  .map((obj, i) => (
                    <TouchableOpacity
                      key={i}
                      onPress={() => handleYesNoPress(obj, item)}>
                      <View style={WorkFlowStyles.yesRadiobtn(orientation)}>
                        <RadioButton labelVertical={true} key={i}>
                          <RadioButtonInput
                            obj={obj}
                            index={i}
                            isSelected={
                              obj.choice_id === Number(item.choice_result)
                            }
                            onPress={() => handleYesNoPress(obj, item)}
                            borderWidth={1}
                            buttonInnerColor={Colors.black3}
                            buttonOuterColor={
                              obj.choice_id === Number(item.choice_id)
                                ? Colors.black3
                                : Colors.black3
                            }
                            buttonSize={20}
                            buttonOuterSize={23}
                            buttonStyle={WorkFlowStyles.btnstyle}
                            buttonWrapStyle={WorkFlowStyles.btnWrapStyle}
                          />

                          <RadioButtonLabel
                            obj={obj}
                            index={i}
                            labelStyle={WorkFlowStyles.yesnobtn}
                            labelWrapStyle={{}}
                            label="testing"
                          />
                        </RadioButton>
                        <View style={{marginLeft: 5}}>
                          {orientation === Varaitions.LANDSCAPE ? (
                            <Text style={WorkFlowStyles.onelineText(fontSize)}>
                              {obj.response}
                            </Text>
                          ) : (
                            <View style={WorkFlowStyles.selectedView}>
                              <Text
                                style={WorkFlowStyles.yesSelected(fontSize)}>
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

              <View>{renderNotesList(item)}</View>
              <ScrollView>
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
              </ScrollView>
            </View>
          ) : ContentTypes.CREATEEQUIPMENT === item.type ? (
            <View style={getBorderViewStyle(item)}>
              <View style={WorkFlowStyles.mainItemView}>
                <View style={WorkflowLatestStyles.ImageNameView}>
                  <View style={WorkFlowStyles.titleSubView}>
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
                    <View>
                      {renderStepNameView(item, orientation, fontSize)}
                    </View>
                  </View>

                  <View style={WorkFlowStyles.stepsIconsContainer}>
                    <View>{renderAttachmentIconButton(item)}</View>
                    <View>{renderNoteIconButton(item)}</View>

                    <TouchableOpacity
                      onPress={() => handleCheckbox(item, it)}
                      activeOpacity={0.8}>
                      <View>{renderCheckMarkIcon(item, iconSize)}</View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View>{renderStepInstructions(item, fontSize)}</View>

              <View style={WorkFlowStyles.textInptStyle}>
                <View style={WorkFlowStyles.searchandtextView} />
              </View>
              <View>{renderNotesTitle()}</View>
              <View>{renderNotesList(item)}</View>

              <View style={WorkFlowStyles.scanView}>
                <Text
                  style={[WorkflowLatestStyles.instructionStyle(fontSize), ,]}>
                  Content :
                </Text>
                {it?.Equipments.length > 0 ? (
                  <View style={WorkFlowStyles.addedEquipCard}>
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
                    <View style={WorkFlowStyles.reconizeFromCamView}>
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
                              work_order_workflow_id:
                                item.work_order_workflow_id,
                              workorder_step_id: item.workorder_step_id,
                              pageName: 'workflows',
                              interfacenumber: route.params.interfacenumber,
                              customerDesc: route.params.customerDesc,
                              type: 'Add',
                              refreshnewEquipment: refreshnewEquipment,
                            },
                          })
                        }
                        style={{marginBottom: 1}}>
                        <View style={WorkFlowStyles.galleryView}>
                          <Icon
                            name={'add'}
                            size={increaseIconSize(
                              IconSizes.VERYSMALL,
                              iconSize,
                            )}
                            style={WorkFlowStyles.manual}
                          />
                          <Text style={WorkFlowStyles.galleryText(fontSize)}>
                            Add Equipment
                          </Text>
                        </View>
                      </TouchableOpacity>
                      {/* <TouchableOpacity
                    // onPress={() => {
                    //   recognizeFromCamera(item);
                    // }}
                    >
                      <View style={WorkFlowStyles.galleryView}>
                        <Icon
                          name={'camera'}
                          size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                          style={WorkFlowStyles.manual}
                        />
                        <Text style={WorkFlowStyles.galleryText(fontSize)}>
                          Scan Data Plate
                        </Text>
                      </View>
                    </TouchableOpacity> */}
                    </View>
                  </View>
                )}
              </View>
              <ScrollView>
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
              </ScrollView>
            </View>
          ) : ContentTypes.CHECKBOX === item.type ? (
            <View>
              <View style={getBorderViewStyle(item)}>
                <View style={WorkFlowStyles.mainItemView}>
                  <View style={WorkflowLatestStyles.ImageNameView}>
                    <View style={WorkFlowStyles.titleSubView}>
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
                        {renderStepNameView(item, orientation, fontSize)}
                      </View>
                    </View>

                    <View style={WorkFlowStyles.stepsIconsContainer}>
                      <View>{renderAttachmentIconButton(item)}</View>

                      <View>{renderNoteIconButton(item)}</View>

                      <TouchableOpacity
                        onPress={() => handleCheckbox(item)}
                        activeOpacity={0.8}>
                        <View>{renderCheckMarkIcon(item, iconSize)}</View>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <View>{renderStepInstructions(item, fontSize)}</View>

                <View>{renderNotesTitle()}</View>

                <View>{renderNotesList(item)}</View>

                <ScrollView>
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
                </ScrollView>
              </View>
            </View>
          ) : ContentTypes.CREATESERIES === item.type ? (
            <View>
              <View style={getBorderViewStyle(item)}>
                <View style={WorkFlowStyles.mainItemView}>
                  <View style={WorkflowLatestStyles.ImageNameView}>
                    <View style={WorkFlowStyles.titleSubView}>
                      <View>
                        <MenuIcon
                          width={30}
                          height={30}
                          style={{marginLeft: 3}}
                        />
                      </View>
                      <View style={{marginTop: 3}}>
                        {renderStepNameView(item, orientation, fontSize)}
                      </View>
                    </View>

                    <View style={WorkFlowStyles.stepsIconsContainer}>
                      <View>{renderAttachmentIconButton(item)}</View>

                      <View>{renderNoteIconButton(item)}</View>
                      <TouchableOpacity
                        onPress={() => handleCheckbox(item)}
                        ity={0.8}>
                        <View>{renderCheckMarkIcon(item, iconSize)}</View>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <View>{renderStepInstructions(item, fontSize)}</View>

                <View>{renderNotesTitle()}</View>
                <View>{renderNotesList(item)}</View>

                <ScrollView>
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
                </ScrollView>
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
          reference_id={MathTruncHandler(item?.workorder_step_id)}
          reference_type={notesTagsTypes.work_order_step}
        />
        <DateTimePickerModal
          isVisible={isDatePickerVisible}
          mode="date"
          // minimumDate={new Date()}
          onConfirm={handleConfirm}
          onCancel={hideDatePicker}
          display="inline"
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
          Item={item}
          workorder_workflow_step_notes={workflownotes}
          handleAddedNote={NoteSuccess}
          handleAddedNote2={editNoteForStepSoftReload}
          noteState={noteState}
          noteStateTriggerEditPush={noteStateTriggerEditPush}
        />

        {cameraModalVisible && (
          <CameraModal
            handleCameraModal={() => {
              setcameraModalVisible(false);
              setSelectedDocPickerModalVisible(false);
            }} // Handle camera modal close
            handleCameraCloseModal={cameraModalVisible} // Directly passing visibility state here
            takePicture={takePicture}
            switchCameraFun={switchCameraFun}
            cameraFlip={cameraSwitch}
            setcameraSwitch={setcameraSwitch}
            loading={cameraLoading}
            setloading={setcameraLoading}
          />
        )}
        {videoModalVisible && (
          <VideoModal
            handleVideoModal={() => {
              setvideoModalVisible(false);
              setVideoSwitch(false);
              setSelectedDocPickerModalVisible(false);
            }}
            handleVideoCloseModal={videoModalVisible}
            switchCameraFun={switchVideoFun}
            takeVideo={handleStartRecording}
            stopRecording={stopRecording}
            RecVideo={RecVideo}
            cameraFlip={videoSwitch}
          />
        )}
        <YesOrNoModal
          visible={showYesModal}
          onClose={() => setShowYesModal(false)}
          selectedResponse={selectedYesNoResponse}
          yesNoLoader={wfAddYesNoLoading}
        />
        <RemoveYesNoWorkFlows
          uuidNO={removeUuid}
          removeItem={removeStepChoice}
          RemoveWfModal={removeautomationWfModal}
          onModalClose={() => setremoveautomationWfModal(false)}
          removeAutomationWorkFlows={removeAutomationWorkFlows}
          loading={isRemoving}
        />
        <DateTimePickerModal
          isVisible={startTimeModalIsVisible}
          modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
          pickerStyleIOS={{
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pickerContainerStyleIOS={{
            flexDirection:
              orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
            justifyContent: 'center',
          }}
          pickerComponentStyleIOS={{
            height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
          }}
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
          onCancel={() => {
            // setSelectedStartTime(new Date());
            // removeLocalDateAndTimeKey('selectedStartTime');
            setStartTimeModalIsVisible(false);
          }}
          // onReset={() => selectedStartTimeFun(new Date())}
        />
        <DateTimePickerModal
          isVisible={endTimeModalIsVisible}
          modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
          pickerStyleIOS={{
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pickerContainerStyleIOS={{
            flexDirection:
              orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
            justifyContent: 'center',
          }}
          pickerComponentStyleIOS={{
            height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
          }}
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
        />
        <DateTimePickerModal
          isVisible={startDateModalIsVisible}
          modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
          pickerStyleIOS={{
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pickerContainerStyleIOS={{
            flexDirection:
              orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
            justifyContent: 'center',
          }}
          pickerComponentStyleIOS={{
            height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
          }}
          mode={'date'}
          // minimumDate={new Date()}
          date={(() => {
            try {
              const parsedDate = moment(
                localDateAndTime.selectedStartDate,
                'M/D/Y',
              );
              return parsedDate.isValid() ? parsedDate.toDate() : new Date();
            } catch (e) {
              return new Date();
            }
          })()}
          // onConfirm={selectedStartDateFun}
          onConfirm={selectedStartDateFun}
          display="inline"
          themeVariant="light"
          onCancel={() => {
            // removeLocalDateAndTimeKey('selectedStartDate');
            setStartDateModalIsVisible(false);
          }}
          onReset={() => {
            const fallbackDate = originalSelectedStartDate || '';

            setLocalDateAndTime(prev => {
              const updated = {...prev, selectedStartDate: fallbackDate};
              const stringify = JSON.stringify(updated);
              item.content_note = stringify;
              addinputFunction(item, stringify, '');
              return updated;
            });

            // Don't close the modal
            // setStartDateModalIsVisible(false);
          }}
          clearTextIOS="Reset" // Optionally customize the button text
        />
        <DateTimePickerModal
          isVisible={endDateModalIsVisible}
          modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
          pickerStyleIOS={{
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pickerContainerStyleIOS={{
            flexDirection:
              orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
            justifyContent: 'center',
          }}
          pickerComponentStyleIOS={{
            height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
          }}
          mode={'date'}
          // minimumDate={new Date()}
          date={(() => {
            try {
              const parsedDate = moment(
                localDateAndTime.selectedEndDate,
                'M/D/Y',
              );
              return parsedDate.isValid() ? parsedDate.toDate() : new Date();
            } catch (e) {
              return new Date();
            }
          })()}
          onConfirm={selectedEndDateFun}
          display="inline"
          // themeVariant="light"
          onCancel={() => {
            // removeLocalDateAndTimeKey('selectedEndDate');
            setEndDateModalIsVisible(false);
          }}
          onReset={() => {
            const fallbackDate = originalSelectedEndDate || '';

            setLocalDateAndTime(prev => {
              const updated = {...prev, selectedEndDate: fallbackDate};
              const stringify = JSON.stringify(updated);

              // Update the original item and call your external function
              item.content_note = stringify;
              addinputFunction(item, stringify, '');

              return updated;
            });

            // Don’t close the modal — keep it open
          }}
          clearTextIOS="Reset" // Optionally customize the button text
        />

        <DateTimePickerModal
          isVisible={seperateTimeModalIsVisible}
          modalPropsIOS={{supportedOrientations: ['portrait', 'landscape']}}
          pickerStyleIOS={{
            alignSelf: 'center',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pickerContainerStyleIOS={{
            flexDirection:
              orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
            justifyContent: 'center',
          }}
          pickerComponentStyleIOS={{
            height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',
          }}
          mode={'time'}
          date={
            item.content_note !== '' && item.content_note !== null
              ? moment(item.content_note, ['hh:mm A']).toDate()
              : selectedSepTime
          }
          onConfirm={selectedSeperateTimeFun}
          display="spinner"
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
    </KeyboardAvoidingView>
  );
};

export default WorkFlowSteps;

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
