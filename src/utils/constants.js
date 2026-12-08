import moment from 'moment';
import {Dimensions} from 'react-native';
import config from '../config/config';
export const ninePackUrl = config.ninePackUrl;
export const GEMINI_VERSION = 'gemini-3-flash-preview';
export const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';//paymentInvoicePdf
export const middleWareUrl = config.middleWareUrl;
export const shareUrl = config.shareUrl;
export const FIREBASE_PUSH_NOTIFICATION =
  'https://fcm.googleapis.com/v1/projects/visualtech-6a646/messages:send';
export const WO_FIREBASE_PUSH_NOTIFICATION = '/fcm/sendNotification';
export const DEVICE_DETAILS_LIST = '/maintenance/device/details/fetch';
export const DEVICE_DETAIL_ADD = '/maintenance/device/details/add';
export const GETEQUIPMENTMANUF_TYPE = '/maintenance/getMaintanancedownloaddata';
export const GET_MAINTENANCE_DATA = '/CommonData/Maintenance/Download';
export const GET_ALL_TAG_MAINTANACE = '/Maintenance/get/tag/maintenance';
export const GETALLCOUNTRIES = '/Maintenance/search/countries';
export const GETALLSTATES = '/Maintenance/search/states';
export const GETALLCITIES = '/Maintenance/search/cities';
export const LINK_RELATION_BULK = '/Maintenance/LinkRelation/Bulk';
export const EQUIPMENTMODELS = '/Manuals/GetModels';
export const APP_TYPE = 'visual tech mobile';
export const CONTENT_TYPE = 'application/json';
export const ACCEPT = 'application/json';
export const TOKEN = 'Token';
export const MIDDLEWARETOKEN = 'MiddlewareToken';
export const ADD_WORKFLOW_PAGE = 'AddWorkFlowPage';
export const CREATE_WARRANTY = 'CreateWarranty';
export const LINKED_EQUIPMENT = 'LinkedEquipment';
export const TOKEN_EXP_TIME = 'Token_EPX,TIME';
export const COFIRMATION_COMMUNICATION_TYPE =
  'Would you like to proceed with..';
export const VC_ICON_SIZE = 25;
export const VC_MIC = 'mic';
export const VC_MIC_OFF = 'mic-off';
export const VC_CALL = 'call';
export const VC_CAMERA_REV = 'camera-reverse';
export const VC_ROOM_CONNECT = 'connected';
export const VC_ROOM_CONNECTING = 'connecting';
export const WINDOWWIDTH = Dimensions.get('window').width;
export const WINDOWHEIGHT = Dimensions.get('screen').height;
export const CHANNEL_ID = 'VISUAL_TECH';
export const PARTS_STATUS_OPTIONS = ['OSHV', 'BIN', 'RWHS', 'OTRK', 'INST'];
export const CHANNEL_NAME = 'NINE_PACK';
export const CHANNEL_DES = 'A channel to categorise your notifications';
export const CHANNEL_SOUND = 'default';
export const ROOM_NAME =
  'vcall' +
  moment(new Date()).format('MMDDYYYY') +
  new Date().getMilliseconds();
export const MSG_ADDED = 'messageAdded';
export const PN_BODY = 'calling..';
export const APIMETHODS = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  DELETE: 'DELETE',
};

export const action = {
  POST: 'post',
};

export const KeyBoardTypes = {
  Number_Pad: 'number-pad',
};
export const PRESENTATIONSTYLE = 'fullScreen';
export const COPYTO = 'cachesDirectory';
export const USERCANCELCAMERA = 'User cancelled camera picker';
export const CAMERANOTAVAILABLE = 'Camera not available on device';
export const CAMERAUNAVAIL = 'camera_unavailable';
export const CAMERAPERMISSIONS = 'permission';
export const CAMERAPERMISSIONERROR = 'Permission not satisfied';
export const OTHERS = 'others';
export const PICK_MEDIA = {
  APPLICATION: 'application/',
  JPG: 'image/jpg',
  JPEG: 'image/jpeg',
  PNG: 'image/png',
  PDF: 'application/pdf',
  MP4: 'video/mp4',
  MSWORD: 'application/msword',
  EXCEL: 'application/vnd.ms-excel',
  VIDEO: 'video/',
  IMAGE: 'image/',
  SIGNATURE: 'Signature',
  AUDIO: 'audio/',
  TEXT: 'text/',
  AUDIOMP3: 'audio/',
  ONLYPNG: '.png',
  OCTETSTREAM:'application/octet-stream',
  XMLFILES:'application/xml'
};
export const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/svg+xml",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".bmp",
  ".svg",
  "Signature",
  "png",
  "gif",
  "bmp",
  "webp",
  "tiff",
  "tif",
  "svg",
  "heic",
  "heif",
  "ico",
  "raw",
  "psd",
  "ai",
  "eps",
  "indd"
];
export const VIDEO_TYPES = [
  "video/mp4",
  "video/mpeg",
  "video/webm",
  "video/ogg",
  "video/3gpp",
  "video/3gpp2",
  ".mp4",
  ".mpeg",
  ".webm",
  ".ogg",
  ".3gp",
  ".3g2",
  'video/quicktime',
  "mp4",
  "mov",
  "avi",
  "mkv",
  "flv",
  "wmv",
  "webm",
  "3gp",
  "mpeg",
  "mpg",
  "m4v",
  "vob",
  "ogv",
  "rm",
  "rmvb"

];
export const AUDIO_TYPES = [
  "audio/mp3",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/aac",
  "audio/flac",
  ".mp3",
  ".wav",
  ".ogg",
  ".aac",
  ".flac",
  "mp3",
  "wav",
  "aac",
  "ogg",
  "flac",
  "opus",
  "wma",
  "m4a",
  "amr",
  "mid",
  "midi",
  "aiff"
];
export const PDF_TYPES = [
  "application/pdf",
  ".pdf",
];
export const TEXT_TYPES = [
  "text/plain",
  "text/csv",
  "text/html",
  "text/xml",
  ".txt",
  ".csv",
  ".html",
  ".xml",
  "text/",
  "txt",
  "log",
  "sql",
  "json",
  "xml",
  "yaml",
  "yml",
  "md",
  "ini",
  "conf",
  "env",
  "cfg",
  "toml",
  "js",
  "ts",
  "jsx",
  "tsx",
  "html",
  "htm",
  "css",
  "java",
  "c",
  "cpp",
  "cs",
  "go",
  "php",
  "py",
  "rb",
  "swift",
  "kt",
  "sh",
  "bat"
];
export const XML_TYPES = [
  "text/xml",
  "application/xml",
  ".xml",
];
export const DOCUMENT_TYPES = [
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  "application/octet-stream",
  "docx",
  "doc",
  "rtf",
  "odt",
  "dot",
  "dotx"
];
// Neither platform has a native viewer for raw email files — these get handed to
// the system browser (Chrome/Safari) instead of FileViewer.
export const EMAIL_TYPES = [
  "message/rfc822",
  "application/vnd.ms-outlook",
  ".eml",
  ".msg",
  "eml",
  "msg",
];
// .txt/.rtf get a lightweight in-app text preview instead of the native
// FileViewer — checked separately from the broader TEXT_TYPES/DOCUMENT_TYPES
// lists so other text/document extensions keep using FileViewer.
export const TEXT_PREVIEW_TYPES = [
  "text/plain",
  "application/rtf",
  "text/rtf",
  ".txt",
  ".rtf",
  "txt",
  "rtf",
];

export const ContactDisplayFields = [
  "name",
  "first_name",
  "last_name",
  "telephone",
  "email",
  "note"
];
export const BEGINCHATERROR = 'Please select at least one participant.';
export const FORMDATAFILE = 'file';
export const Status = {
  TO_DO: 'To Do',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  HOLD: 'Hold',
  NONE: 'none',
  AUTO: 'auto',
};
export const completedStatus = ['Completed','COMPL'];
// When false, Registry and the Parts screens stay editable whatever the WO
// status (COMPL, DONE, labour halt, ...). Set to true to bring the lock back.
export const LOCK_PARTS_WHEN_WO_LOCKED = false;
export const BASE64 = 'base64';
export const PickerTypes = {
  PICKERIMAGE: 'DocumentPickerTabs.PICKIMAGE',
  CALENDER: 'DocumentPickerTabs.CALENDER',
  LOCATION: 'DocumentPickerTabs.LOCATION',
  PICKERAUDIO: 'DocumentPickerTabs.AUDIO',
  PICKERVIDEO: 'DocumentPickerTabs.VIDEO',
  DOCUMENT: 'DocumentPickerTabs.DOCUMENT'
};

export const Varaitions = {
  LANDSCAPE: 'LANDSCAPE',
  PORTRAIT: 'PORTRAIT',
  CHANGE: 'change',
  WINDOW: 'window',
};

export const ContentTypes = {
  CONTENT_TYPE: 'Attach Content',
  NUMERIC: 'Add Input Field',
  COMPLETEFORM: 'Complete Form',
  DATE: 'Date',
  MULTIPLECHOICE: 'Create Drop Down',
  YESNO: 'Yes/No Selection',
  TABLE: 'Fill out Table',
  CREATEEQUIPMENT: 'Create Equipment',
  CREATESERIES: 'Create Series',
  CHECKBOX: 'Check Box',
  SIGNATURE:"Signature",
  COLLECTPAYMENT:'Collect Payment',
  ADDWARRENTY:'Add Warranty',
  ADDPARTS:'Add Part(s)',
  CREATECONTACT:'Create Contact'
};

export const DocumentPickerTabs = {
  IMAGE: 'image',
  CALENDAR: 'calendar',
  LOCATION: 'location',
  AUDIO: 'audio',
  VIDEO: 'video',
  PDF: 'pdf',
  textplain: 'text/plain',
};

export const ComType = {
  CHATS: 'Chats',
  CALLS: 'Calls',
  EMAIL: 'Emails/Other',
  COM_TYPE: 'Communication Type',
};

export const ComStatus = {
  READ: 'Read',
  UNREAD: 'Unread',
  VOICEMAILS: 'Voicemails',
  MISSEDCALLS: 'Missedcalls',
  STATUS: 'Status',
  CANCEL: 'Cancel',
};

export const ModalProperties = {
  ANIMATIONFADE: 'fade',
};

export const CustomerProperties = {
  PRIMARY: 'primary',
  SECONDARY: 'secondary',
};

export const LOGIN = 'Login';
export const FORGET_PASSWORD = 'ForgetPassword';
export const RESET_PASSWORD = 'ResetPassword';
export const BOTTOM_TAB_NAVIGATION = 'BottomtabsNavigation';
export const DRAWER_NAVIGATOR_ID = 'DrawerNavigator';
export const TOP_TABS_NAVIGATION = 'TopTabsNavigation';
export const TOP_CUST_TABS_NAVIGATION = 'TOP_CUST_TABS_NAVIGATION';
export const INFO_CUSTOMER = 'INFO_CUSTOMER';
export const LIBRARY_CUSTOMER = 'LIBRARY_CUSTOMER';
export const SETTINGS_CUSTOMER = 'SETTINGS_CUSTOMER';
export const CUSTOMER = 'Customer';
export const CUSTOMERCONTACTS = 'CustomerContacts';
export const WORKFLOW = 'WorkFlow';
export const LABORTIMESHEET = 'LABORTIMESHEET';
export const EDITLABORTIMESHEET = 'EditLabourTimeScreen';
export const EQUIPMENT = 'Equipment';
export const PHOTOCAMERASCREEN = 'PhotoCamreScreen';
export const LIBRARY = 'Library';
export const MEDIA = 'Media';
export const DYNAMIC_HEADER = 'DynamicHeader';
export const NOTES = 'Notes';
export const ADDEDITNOTE = 'AddEditNote';
export const NOTEEDITDELETEMODAL = 'NoteEditDeleteModal';
export const ADDTECHNICIAN = 'AddTechnician';
export const VIDEOROOM = 'VideoRoom';
export const WORKORDER = 'WORKORDER';
export const ADDEMAIL = 'AddEmail';
export const CHATSCREEN = 'ChatScreen';
export const WORK_ORDER = 'work order';
export const COMMUNICATION = 'Communication';
export const MEDIA_FILE = 'media file';
export const PHOTOEDITORSCREEN = 'PhotoEditorScreen';
export const VIDEOSCREEN = 'VideoScreen';
export const VIDEOEDITORSCREEN = 'VideoEditorScreen';
export const PHOTOVIDEOSCREEN = 'PhotoVideoScreen';
export const TAGSEARCH = 'TagSearch';
export const GLOBALSEARCH = 'GlobalSearch';
export const MEDIAADDMODAL = 'MediaAddModal';
export const PDFVIEW = 'Pdfview';
export const PDFCOMVIEW = 'PdfComView';
export const FILEPREVIEW = 'FilePreviewScreen';
export const CREATEEQUIPMENT = 'CreateEquipment';
export const CREATEWARRANTY = 'CreateWarranty';
export const WARRANTYINFO = 'WarrantyInfo';
export const WORKFLOWADDCONTACT = 'WorkflowAddContact';
export const ENTERPIN = 'EnterPin';
export const ENTERPASSCODE = 'EnterPassCode';
export const ADDEQUIPMENT = 'Add Equipment';
//Workorder filter values
export const WORK_ORDER_DETAILS = 'Details';
export const WORK_FLOW = 'Workflows';
export const LIBRARYs = 'Library';
export const MEDIA_CENTER = 'Media Center';
export const REGISTRY = 'Registry';
export const TABWORKFLOW = 'WorkFlows';
export const CAMERASCREEN = 'CameraScreen';
export const DBTRANSACTION = 'DbTransaction';
export const NETWORKLOGS = 'NetworkLogs';
export const ALL_LOGS = 'AllLogs';
export const DYNAMICTABLEINFO = 'DynamicTableInfo';
export const PARTSDETAILS = 'PartsDetails';
export const LABORDETAILS= 'Labor Details';
export const PARTSSCREEN = 'Parts Screen';
export const LABORSCREEN = 'Labor Screen';
export const USERSCREEN = 'User Screen';
export const APPLY_COLLECT_PAYMENTS = 'Apply & Collect Payments';
export const PAYMENT_PROCESS_SCREEN = 'Collect Payment';
export const CUSTOMER_SURVEY_LIST = 'Customer Surveys';
export const CUSTOMER_SURVEY_KIOSK = 'Customer Survey';
export const SURVEY_FORMS = 'Survey Forms';

const SURVEY_BLACK_TEXT = '#000000';
export const surveyThemeVars = palette => ({
  '--bodycolor': palette.body,
  '--bodycolortxt': palette.bodyText,
  '--bodyimg': palette.bodyText === SURVEY_BLACK_TEXT ? 'invert(0)' : 'invert(1)',
  '--errorcolor': palette.error,
  '--placeholdercolor': palette.placeholder,
  '--headercolor': palette.header,
  '--headercolortxt': palette.headerText,
  '--headerimg': palette.headerText === SURVEY_BLACK_TEXT ? 'invert(1)' : 'invert(0)',
  '--tertiarycolor': palette.tertiary,
  '--tertiarycolortxt': palette.tertiaryText,
  '--tertiarycolor15': palette.tertiary15,
  '--tertiarycolor50': palette.tertiary50,
  '--tertiarycolor50txt': palette.tertiary50Text,
  '--tertiaryimg': palette.tertiaryText === SURVEY_BLACK_TEXT ? 'invert(1)' : 'invert(0)',
});
// Role permission leaf for the work order "Customer survey" action (kiosk).
export const CUSTOMER_SURVEY_PERMISSION = 'workOrders.details.customerSurvey';
export const TIME_LOG_EDIT_PERMISSION = 'workOrders.details.timeLog.edit';
// Role permission leaf for seeing the time log at all (icon, drawer entry, file room group).
export const TIME_LOG_VIEW_PERMISSION = 'workOrders.details.timeLog.view';
// Role permission leaf for hand-adding a time line ("+" on the Time Log screen).
export const TIME_LOG_CREATE_PERMISSION = 'workOrders.details.timeLog.create';
export const CREATE_EQUIPMENT = 'Equipment ID';
export const ADD_EQUIPMENT = 'Add Equipment';
export const CREATE_EQUIPMENT_HEADER = 'Create Equipment';
export const EDIT_EQUIPMENT = 'Edit Equipment';
export const FilterDate = 'YYYY-MM-DD';
export const FilterDate2 = 'YYYY MM DD';
export const COVFILTERDATE = 'MMMM DD, YYYY';
export const CHATS = 'chats';
export const CALLS = 'calls';
export const EMAILS = 'email';
export const TWILIO_TOKEN = 'Ttoken';
export const NO_CONVERSATIONS = 'No conversation yet';
export const LAST_MESSAGE_IS_TEXT = 'text';
export const LAST_MESSAGE_IS_IMAGE = 'image/jpeg';
export const LAST_MESSAGE_IS_VIDEO = 'video/mp4';
export const IMAGE_FILE = 'Image file';
export const VIDEO_FILE = 'Video file';
export const DOC_FILE = 'Document file';
export const CHATSEP = 'with';
export const CONVERSATION_TIME = 'h:mm A';
export const CHATSEPWITHW = 'With';
export const WORKFLOWS = 'Workflow';
export const SERVICESID = 'ISc3df9f655e83415e9bf7ef48599575bd';
export const TODAY = 'Today';
export const YESTERDAY = 'Yesterday';
export const CHAT_AUTH_ENDPOINT = '/communication/chat/auth';
export const GET_TECH_ENDPOINT = '/technician/list';
export const GET_EMAILS_ENDPOINT = '/technician/read/emails';
export const GET_MEDIA_CENTER_GALLERY = '/attachment/library/124/date/0';
export const EQUIPADDFIELDS_API = '/equipment/Equipmentadditional/fields';

export const EMAIL = '';
export const PASSWORD = '';
// dpylfxkopzxdkizn
export const RECENT_CALLS = 'Recent Calls';
export const CURRENT_CHATS = 'Current Chat';
export const ADD_MEMBERS = 'Add Members';
export const CANCEL = 'CANCEL';
export const BEGIN_CHAT = 'BEGIN CHAT';
export const BEGIN_CALL = 'BEGIN CALL';
export const BEGIN_EMAIL = 'BEGIN EMAIL';
export const CALL_TYPE = 'Call';
export const CHAT_TYPE = 'Chat';
export const CREATECHAT_ENDPOINT = '/communication/create';
export const ADDPARCIPANT_ENDPOINT = '/communication/conversation';
export const REMOVE_PARTICIPANT_API = '/communication/delete-participant';
export const DELETE_CONVERSATION = '/communication/delete';
export const INPUT_EMPTY = 'Input should not be empty';
export const VIDEO_TOKEN_ENDPOINT = '/communication/video/auth';
export const FIREBASE_SERVER_KEY =
  'Bearer ya29.a0AcM612xGVs_Jrjl03ENbgktmNJLEXw1S33IZFJh0CVaha0HcPb4lpGDtbDn_NBwITL9d4fdo6pnLwpRNw3EnLZe11ezIaw6xVQdOK5RorH1tMjsfB9Uu26I_rGKLBo0Grz1bk98fvvEJFkyFcS_RiQs1uIddilbjWEWwCgw1aCgYKAZsSARISFQHGX2MiLO9Un5riLT1-kWw0gDmmfg0175';
export const STATIC_EMIAL = 'mailto:recipient@example.com';
export const DETAILS_PAGE = 'Details';
export const COM_TAB = 'Communications Tab';
export const NBPRESSED = 'neutralButtonPressed';
export const SET = 'set';
export const DAYS = 'days';
export const DIPRESSED = 'dismissed';
export const SMALL = 'small';
export const PDF = 'pdf';
export const APPLICATIONSLASH = 'application/';
export const TEXTPLAIN = 'text/plain';
export const SMALLIMAGE = 'image';
export const SIGNATURE = 'Signature';
export const SMALLVIDEO = 'video';
export const SMALLAUDIO = 'audio';
export const TEXTONLY = 'text';
export const DYNAMICHEADER = 'dynamicheader';
export const FONTINCREASERANGE = 2;
export const FONTDECREASERANGE = -2;
export const FONTINCREASERANGEPIXEL = 3;
export const FONTDECREASERANGEPIXEL = -3;
export const CustomTextInput_Values = {
  width80: '80%',
  width90: '90%',
  imagestyle_heigth: 20,
  imagestyle_width: 20,
  imagestyle_marginTop: 7,
  iconStyle_marginTop: 10,
};

export const AddTechnician_Values = {
  Email_Fun: 'Email Functionality need to be done',
  Other_Mem_Organization: 'OTHER MEMBERS OF YOUR ORGANIZATION',
  Tech_Filter_Name: 'EswarT',
};

export const ChatScreen_Values = {
  Type_Message: 'Type a message...',
};

export const Job = 'Job #000234';
export const Telephone_Link = 'tel:1234567890';
export const FULL_UPLOAD_TIMEOUT_MS = 600_000;           // 10 min for single-PUT
export const DELETE_REQUEST_TIMEOUT_MS = 30_000;          // small metadata-only request, unlike uploads
export const Communications_Values = {
  neutralButton_label: 'Clear',
  neutralButton_textColor: 'green',
  search_borderColor: 'grey',
  borderBottomColor: 'none',
  isIconVisible: true,
  size30: 30,
  size40: 40,
};

export const CommunicationRenderItem_Values = {
  Image_value: 'image/',
  Video_value: 'video/',
  Resize_Mode: 'contain',
};

export const Com_Status_Modal_Values = {
  ellipse_Icon: 'ellipse',
  ellipse_outline_Icon: 'ellipse-outline',
};

export const Req_Failed_Status = 'Request failed with status ';
export const BEARER_VALUE = 'Bearer';

export const BottomTabValues = {
  Chat_Focused: 'chatbubble',
  CHat_NotFocused: 'chatbubble-outline',
  Media_Focused: 'book',
  Media_NotFocused: 'book-outline',
  DeviceId: 'DeviceId',
  Document: 'document',
  Document_NotFocused: 'document-outline',
  TrainingMode:'training'
};
export let equipement_type = [];
export const equipmentAssignArr = async data => {
  let types = data?.filter(it => it?.equipment_code?.trim() !== '');
  equipement_type = [
    ...types?.sort((a, b) =>
      a?.equipment_code
        ?.trim()
        .localeCompare(b?.equipment_code?.trim()),
    ),
  ];
};

export let manufacture_type = [];
export const manufactureAssignArr = async data => {
  let manufacturers = data?.filter(it => it?.manufacturer_code?.trim() !== '');
  manufacture_type = [
    ...manufacturers?.sort((a, b) =>
      a?.manufacturer_code?.trim().localeCompare(b?.manufacturer_code?.trim()),
    ),
  ];
};
export const allStatusAssignArr = async data => {
  all_status = [...data];
};

export const allCallTypesAssignArr = async data => {
  all_calltypes = [...data];
};

export const allReasonsAsssignArr = async data => {
  all_Reasons = [...data];
};


export const allWorkOrderTypesAssignArr = async data => {
  all_WorkOrdertypes = [...data];
};

export const allCountriesAssignArr = async data => {
  all_Countries = [...data];
};


export const allCitiesAssignArr = async data => {
  all_Cities = [...data];
};

export const allStatesAssignArr = async data => {
  all_States = [...data];
};
export const EMPTY = 'Empty';
export const TOP_EQUIP_TABS_NAVIGATION = 'TOP_EQUIP_TABS_NAVIGATION';
export const EQUIPMENT_INFO = 'EQUIPMENT_INFO';
export const WO = 'WO #';
export const SUPPORT_CHAT_WITH = name => `Support Chat with ${name}`;

export const equipementUI_keys = {
  Equipment_ID: 'Equipment ID:',
  EquipID_Placeholder: 'Please enter ID.',
  EquipName_Placeholder: 'Input Equipment Name',
  Equipment_Type: 'Equipment Type',
  Equipment_Type_Description: 'equipment_description',
  EquipType: 'Type',
  EquipType_Placeholder: 'Please select Type.',
  EquipDropdownlabel: 'equipment_type_name',
  EquipDropdownvalue: 'equipment_code',
  Manufacturelabel: 'manufacturer_name',
  Manufacturevalue: 'manufacturer_name',
  Equipment_Loacation: 'Location',
  EquipLocation_Placeholder: 'Please enter Location.',
  Equipment_Manufacturer: 'Manufacturer',
  Equipment_Manufacturer_Code: 'manufacturer_code',
  Equipment_Status: 'Status',
  Manufacturer_Placeholder: 'Please select Manufacturers.',
  Model_Number: 'Model Number',
  ModelNumber_Placeholder: 'Please select Model Number.',
  Serial_Number: 'Serial Number',
  SerialNumber_Placeholder: 'Please enter Serial Number.',
  Install_Date: 'Install Date',
  Warranty_Date: 'Warranty Date',
  Calendar_Icon: 'calendar',
  InstallDate_Placeholder: 'Select Date',
  Calendar_Mode: 'date',
  WarrantyDate_Placeholder: 'Please select date range.',
  Active: 'Active?',
  Checkbox: 'checked',
  UnCheckbox: 'unchecked',
  Note: 'Note',
  Note_Placeholder: 'Please enter any notes.',
  Additional_Field: 'Additional Field',
  AdditionalField_Placeholder: 'Input data for the additional Field',
  Created_Date: 'Created Date',
  Created_By: 'Created By',
};

export const createworkorderUI_keys = {
  Customer_Name: 'Customer Name',
  Address: 'Address',
  Country: 'Country',
  Zip:'Zip',
  City:'City',
  State: 'State',
  Date: 'Date',
  Scheduled_Date: 'Scheduled Date:',
  Time: 'Time',
  WorkOrder_Type: 'Work Order Type',
  WorkOrder_Status: 'Status',
  WorkOrder_CallTypes: 'Call Type',
  Work_Order_Contact: 'Work Order Contact:',
  Description: 'Description',
  Name: 'Work Order Name',
  Reason: 'Please select Reason',
  Technicians: 'Technicians',
  Info: 'Info',
  Additional_Fields: 'Additional Fields',
  Contacts: 'Contacts',
  Address_Placeholder: 'Please enter Address.',
  customer_Placeholder: 'Please select Date.',
  scheduled_date_Placeholder: 'Please select scheduled date.',
  Select_Placeholder: 'Please select Customer.',
  Select_Contact: 'Please select contact.',
    Select_Reason: 'Please select reason.',
  Select_WoType: 'Please select Work Order Type.',
  Select_WoStatus: 'Please select Work Order Status.',
  Select_WoCallType: 'Please select Call Type.',
  Description_Placeholder: 'Please enter a Description.',
  Name_Placeholder: 'Please enter Work Order Name.',
  Reason_Placeholder: 'Please enter a Reason.',
  Work_Comment_Placeholder:'Please enter Work Comment',
  Bill_Comment_Placeholder:'Please enter Bill Comment',
  Email: 'Email',
  Email_Placeholder: 'Please enter Email.',
  Technician_Placeholder: 'Please select Technician.',
  Time_Placeholder: 'Please select Time.',
  Work_Order: 'Work Order',
  Work_Comment:'work_comment',
  Bill_Comment:'bill_comment'
};

export const equipmentHeader_values = {
  WONAME: 'Work Order #',
};

export const equipRequiredFields = [
  'equipment_type',
  'model_number',
  'serial_number',
  'manufacturer_code',
  'location',
  'warranty_date',
  'install_date',
  'note',
  'active',
];

export const statusArray = [
  {status: 'Active', statusId: 1},
  {status: 'InActive', statusId: 0},
];

export const fieldDisplayNames = {
  equipment_type: 'Type',
  location: 'Location',
  manufacturer_code: 'Manufacturer',
  model_number: 'Model Number',
  serial_number: 'Serial Number',
  install_date: 'Install Date',
  warranty_date: 'Warranty Date',
  note: 'Note',
  active: 'Status',
};

export const EquipmentFilters_values = {
  Equipment_Id: 'Equipment Id',
  Equipment_Type: 'Equipment Type',
  Modal: 'Model',
};

export const EquipmentWorkFlows_Values = {
  workflow: 'workflow',
  eventListener: 'EventListener for work order status change',
  WOCompleted: 'Workorder completed successfully',
  ExpandedLabel: 'ExpandedLabel',
  LocalStorageError: 'Error retrieving data from local storage:',
  Note_Required: 'Note Required',
  Attachment_Required: 'Attachment Required',
  Customer_Share_Required: 'Customer Share Required',
  Add_Input_Field: 'Add Input Field',
  Value_Required: 'Value Required',
  Create_Equipment: 'Create Equipment',
  Equipment_Required: 'Equipment Required',
  Create_Contact: 'Create Contact',
  Contact_Required: 'Contact Required',
  Create_Drop_Down: 'Create Drop Down',
  Choice_Required: 'Choice Required',
  YesNo_Selection: 'Yes/No Selection',
  Static_SONO: '1752',
  Static_custNo: '135',
  Attach_Content: 'Attach Content',
  Complete_Form :'Complete Form',
  ViewForm_Required : 'Form not yet viewed',
  Signature: 'Signature',
  Signature_Required : 'Signature Required',
};

export const Mediacenter_values = {
  WORKORDERHIST: 'WORKORDERHIST',
  EWDate: 'EWDate',
  LSDate: 'LSDate',
  chevron_up_outline: 'chevron-up-outline',
  Work_Order_History: 'Work Order History',
  Req_success: 'Request process is successful',
};

export const CreateEquipPage_values = {
  Alert_Title: 'Confirmation',
  Alert_Msg: 'Do you want to save your changes?',
  Alert_Save: '   Save   ',
  Alert_Back: '   Back   ',
  hardwareBackPress: 'hardwareBackPress',
  createErrorMessage: field => {
    return `Validation failed: The ${field} field is required.`;
  },
};

export const EquipmentAlert_Values = {
  Validation_Error: 'Validation Error',
  Required_Feilds: 'Required Fields :',
  OK: 'OK',
};

export const TransactionTable_Values = {
  instructions: 'Note : ',
  manufacturer: 'Manufacturer : ',
  serial: 'Serial No : ',
  model_number: 'Model NO : ',
  Customer_Id: 'Customer Id : ',
  City: 'City : ',
  Address: 'Address : ',
  Address_2: 'Address 2 : ',
  Telephone: 'Telephone : ',
  Telephone_2: 'Telephone 2 : ',
  WorkOrder_Name: 'Work Order Name : ',
  Id: 'Id : ',
  Date: 'Date : ',
  Title: 'Title : ',
  uuid: 'uuid :',
  Content: 'Content : ',
  Work_Order_Id: 'Work Order Id : ',
  Created_By: 'Created By : ',
  Name: 'Name : ',
  Tag_Data: 'Tag Data : ',
  WorkFlow_Id: 'WorkFlow Id : ',
  Step_Id: 'Step Id : ',
  Step_Required: 'Step Required : ',
  False: 'false',
  True: 'true',
  Status: 'Status : ',
  Description: 'Description : ',
  Sponsor_Id: 'Sponsor Id : ',
  ReasonForWo: 'Reason : ',
  SELECT_Transactions: 'SELECT * from Transactions',
  SELECT_BROWSE: 'SELECT * from browse',
  SELECT_Work_order: 'SELECT * from work_order',
  SELECT_Tag: 'SELECT * from tag',
  SELECT_Assignment: 'SELECT * from assignment',
  SELECT_Notes: 'SELECT * from note',
  SELECT_Attachment: 'SELECT * from attachment',
  SELECT_Customer: 'SELECT * from customer',
  SELECT_Equipment: 'SELECT * from equipment',
  SELECT_AI_ALIAS:
    "SELECT field_key, source, COUNT(*) AS alias_count, GROUP_CONCAT(alias, ' | ') AS aliases, MAX(created_date) AS created_date from ai_alias GROUP BY field_key, source ORDER BY field_key, source",
  SELECT_Technician: 'SELECT * from technician',
  SELECT_Work_order_workflow: 'SELECT * from work_order_workflow',
  SELECT_Work_order_step: 'SELECT * from work_order_workflow_step',
  SELECT_Work_Flows: 'SELECT * from work_Flows',
  SELECT_Workflow_step_choice: 'SELECT * from workflow_step_choice',
  SELECT_Sponsor: 'SELECT * from sponsor',
  SELECT_Workflow_step: 'SELECT * from workflow_step',
  SELECT_Contact: 'SELECT * from Contact',
  SELECT_Work_order_equipment: 'SELECT * from work_order_equipment ',
  SELECT_UUID: 'SELECT * from uuid',
  SELECT_MASTER_FORM: 'SELECT * from master_form',
  SELECT_WORK_ORDER_TYPE: 'SELECT * from work_order_type',
  SELECT_STATUS: 'SELECT * from status',
  SELECT_CALLTYPE: 'SELECT * from call_type',
  SELECT_MANUFACTURER: 'SELECT * from manufacturer',
  SELECT_EQUIPMENT_TYPE: 'SELECT * from equipment_type',
  SELECT_DIVISION: 'SELECT * from division',
  SELECT_MASTERFIELD: 'SELECT * from master_field',
  SELECT_REASON: 'SELECT * from reason',
  SELECT_RECENTVIEW: 'SELECT * from recent_view',
  SELECT_SPONSORMAINTENANCE:'SELECT * from sponsor_maintenance',
  SELECT_USER:'SELECT * from user',
  SELECT_ESTIMATE: 'SELECT * from estimate',
  SELECT_ESTIMATE_EQUIPMENT: 'SELECT * from estimate_equipment',
  SELECT_ESTIMATE_WORKFLOW: 'SELECT * from estimate_workflow',
  SELECT_ESTIMATE_WORKFLOW_STEP: 'SELECT * from estimate_workflow_step',
  SELECT_PROPOSAL: 'SELECT * from proposal',
  SELECT_ACTIVITY_LINE: 'SELECT * from activity_line',
  SELECT_TIMESHEET: 'SELECT * from timesheet',
  SELECT_ATTACHMENT_LINK: 'SELECT * from attachment_link',
  SELECT_LINK_RELATION: 'SELECT * from link_relation',
  SELECT_WORKFLOW_FOLDER: 'SELECT * from workflow_folder',
  SELECT_TAG_MAINTENANCE: 'SELECT * from tag_maintenance',
  SELECT_PARTS: 'SELECT * from parts',

};

export const dropdownOptions = [
  {key: 'all_tables', value: 'All Tables'},
  {key: 'transactions_only', value: 'Transactions Only'},
  {key: 'recent_logs', value: 'Recent Logs'},
  {key: 'network_logs', value: 'Network Logs'},
];

export const fontContext_values = {
  FontSize: 'FontSize',
  IconSize: 'IconSize',
};

export const settingsTechName = techname => {
  return `Hello ${techname}!`;
};

export const textManagerModalValues = {
  Fade: 'fade',
  HeaderText: 'Adjust Icon/Text',
  Close: 'close',
  SubTextHeader: 'How large do you want the text to be?',
  SubIconHeader: 'How large do you want the icons to be?',
  Increase: 'Larger',
  Decrease: 'Smaller',
  Reset: 'Reset',
  // Under each stepper: why the size is what it is.
  DeviceSizeNote: percent =>
    `Starts from your device's text size (${percent}%). Larger and Smaller adjust this app from there.`,
  DeviceIconSizeNote: percent =>
    `Starts from what your device's text size does to icons (${percent}%). Larger and Smaller adjust this app from there.`,
  TextAtMaxNote: 'This is the largest text size the app supports.',
  IconAtMaxNote: 'This is the largest icon size the app supports.',
  IncreaseHint: 'Makes it a little larger',
  DecreaseHint: 'Makes it a little smaller',
};

export const ViewType = {
  MEMORY_BOARD: 10,
  WORK_ORDER: 20,
  DOCUMENT: 30,
  GALLERY: 40,
};

export const referenceType = {
  CUSTOMER: 10,
  WORK_ORDER: 20,
  EQUIPMENT: 30,
  WORK_FLOW: 40,
  TAG: 60,
  NOTE: 70,
  device_id: 0, //kept for testing purpose
};

export const notesTagsTypes = {
  company: 1,
  technician: 2,
  contact: 3,
  // User image & signature (reference_id = user_id) - same value the web uses.
  user: 41,
  customer: 10,
  equipment: 11,
  vendor: 20,
  item: 30,
  work_flow: 50,
  work_flow_step: 51,
  work_order: 100,
  work_order_work_flow: 101,
  work_order_step: 102,
  work_order_workflow_step: 102,
  estimate: 110,
  proposal: 111,
  estimate_workflow: 112,
  estimate_workflow_step: 113,
  unapplied_time: 120,
  work_order_pre_signature: 104,
  work_order_post_signature: 105,
};

export const mappingsMeasurement = {
  Distance: {
    Inches: 'in',
    Feet: 'ft',
    Miles: 'mi',
    Millimeters: 'mm',
    Meters: 'm',
    Kilometers: 'km',
  },
  Area: {
    'Square Inches': 'in²',
    'Square Feet': 'ft²',
    'Square Miles': 'mi²',
    'Square Millimeters': 'mm²',
    'Square Meters': 'm²',
    'Square Kilometers': 'km²',
  },
  Volume: {
    'Cubic Inches': 'in³',
    'Cubic Feet': 'ft³',
    'Cubic Meters': 'm³',
    'Cubic Millimeters': 'mm³',
    Milliliters: 'mm',
    Liters: 'l',
  },
  Power: {
    Volts: 'V',
    Watts: 'W',
    Ohms: 'Ω',
    Amps: 'A',
    Phase: 'Φ',
    Microfarads: 'μF',
  },
  Sound: {
    Decibels: 'dB',
    Frequency: 'Hz',
  },
  Speed: {
    'Revolutions per Minute': 'rpm',
    'Revolutions per Second': 'rps',
    'Feet per Second': 'fps',
    'Feet per Minute': 'fpm',
    'Miles per Hour': 'mph',
  },
  'Flow Rate': {
    'Cubic Feet per Minute': 'cfm',
    'Gallons per Minute': 'gpm',
  },
  Particulate: {
    'Parts per Million': 'ppm',
    'Parts per Thousand': 'ppt',
  },
  Pressure: {
    'Pounds per Square Inch': 'lbf/in²',
    'Inches of Water Column': 'inch WC',
    Microns: 'µ',
    Atmospheres: 'Atm',
    Newtons: 'N',
  },
  Capacity: {
    Tonnage: 'T',
    'British Thermal Unit Per Hour': 'BTU/h',
  },
  Humidity: {
    Percent: '%',
  },
  Temperature: {
    'Degrees Fahrenheit': '°F',
    'Degrees Celsius': '°C',
    'Wet Bulb': 'WBT',
    'Dry Bulb': 'DBT',
    'British Thermal Unit': 'BTU',
  },
  Time: {
    Milliseconds: 'ms',
    Seconds: 'sec',
    Minutes: 'min',
    Hours: 'h',
    'Hours: Minutes: Seconds AM/PM': 'hh:mm:ss a',
    'Hours: Minutes AM/PM': 'hh:mm a',
    Timeframe: 'Select time one then select time two',
  },
  Quantity: {
    Items: 'item',
    Units: 'unit',
  },
  Currency: {
    Dollars: '$',
    Euros: '€',
    Pesos: '$',
    Rupees: '₹',
  },
  Date: {
    'Month/Day/Year': 'MM/DD/YYYY',
    'Day/Month/Year': 'DD/MM/YYYY',
    'Month/Year': 'MM/YYYY',
    Day: 'DD',
    Month: 'MM',
    Year: 'YYYY',
  },
  'Text Field': {
    'Text Input': 'text',
    'Numeric Input': 'number',
    'Email input': 'email',
    'Phone number input': 'tel',
  },
};

//TransactionUploader.js

export const transactionType = {
  TYPE_ADD_EQUIPMENT: 'Add Equipment',
  TYPE_EDIT_EQUIPMENT: 'Edit Equipment',
  TYPE_ADD_WORKORDER_EQUIPMENT: 'Add work_order Equipment',
  TYPE_DELETE_WORKORDER_EQUIPMENT: 'work_order Equipment Delete',
  TYPE_ADD_NOTES: 'Add Notes',
  TYPE_EDIT_NOTES: 'Edit Notes',
  TYPE_ADD_WORK_ORDER: 'Add WORK ORDER',
  TYPE_EDIT_WORK_ORDER: 'Edit WORK ORDER',
  TYPE_ADD_TAGS: 'Add Tags',
  TYPE_EDIT_TAGS: 'Edit Tags',
  TYPE_ADD_WORK_FLOW: 'Add work_order_workflow',
  TYPE_EDIT_WORK_FLOW: 'Edit work_order_workflow',
  TYPE_ADD_WORK_FLOW_STEPS: 'Add work_order_workflow_steps',
  TYPE_ADD_WORKORDER_WORKFLOW_NOTE: 'Add work_order_workflow_note',
  TYPE_EDIT_WORK_FLOW_STEPS: 'Edit work_order_workflow_steps',
  TYPE_ADD_ATTACHMENT: 'Add attachment',
  TYPE_EDIT_ATTACHMENT: 'Edit attachment',
  TYPE_DELETE_ATTACHMENT:'Attachment Delete',
  TYPE_DELETE_EQUIPMENT:'Equipment Delete',
  UPDATE_WO_STATUS :'update work order status',
  TYPE_ADD_CONTACT: 'Add Contact',
  TYPE_EDIT_CONTACT: 'Edit Contact',
  UPDATE_WO_PRIMARY_CONTACT :'update work order primary contact',
  UPDATE_CUSTOMER_PRIMARY_CONTACT :'update customer primary contact',
  TYPE_EDIT_CUSTOMER: 'Edit Customer',
  TYPE_ADD_STEP_COMPLETE: 'Add step complete',
  TYPE_Edit_STEP_COMPLETE: 'Edit step complete',
  TYPE_ADD_AUTOMATION_STEP_COMPLETE: 'Add automation step complete',
  TYPE_ADD_WORKFLOW_COMPLETE: 'Add_workflow_complete',
  TYPE_DELETE_NOTES: 'Notes Delete',
  TYPE_DELETE_TAG: 'Tag Delete',
  TYPE_DELETE_WORKFLOW: 'Workflow Delete',
  TYPE_ADD_MEMORY_BOARD_NOTE: 'Add Memory Board Note',
  TYPE_EDIT_MEMORY_BOARD_NOTE: 'Edit Memory Board Note',
  TYPE_DELETE_MEMORY_BOARD_NOTE: 'Memory Board Note Delete',
  TYPE_UPDATE_EQUIPMENT_WORKLFLOW:'Upadte WorkFlow Equipment',
  TRANSACTION_UNKNOWN: 'Unknown Action',
  TYPE_UPDATE_WORKORDER_WORKFLOW: 'updateWoWfEquipment',
  TYPE_UPDATE_WORKFLOW_STEP_CONTACT: 'Update Workflow Step Contact',
  TYPE_WORKFLOW_ORDER: 'workflow_order',
  TYPE_ADD_PARTS_CART: 'Add Parts Cart',
  TYPE_DELETE_PARTS_CART: 'Parts Cart Delete',
  TYPE_ADD_LINK_RELATION: 'Add link_relation',
  TYPE_DELETE_LINK_RELATION: 'link_relation Delete',
  TYPE_UPDATE_LINK_RELATION: 'link_relation Update',
  TYPE_ADD: 'Add',
  TYPE_EDIT: 'Edit',
  TYPE_DELETE: 'Delete',
  TYPE_PUT: 'Put',
  TYPE_ADD_LABOR_STATUS_CHANGE: 'Add Labor Status Change',
  TYPE_ADD_TASK: 'Add Task',
};

export const transactionTypePriority = {
  Add: 1,
  Edit: 2,
  Delete: 3,
  Put: 4,
};
export const imagequality = {
  CompressQuality: 0.3,
  OriginalCompressQuality: 1,
};

export const workorderErrorModal = {
  CUSTOMER: 'Customer',
  WORKORDERNAME: 'Work Order name',
  ADDRESS: 'Address',
  DATE: 'Date',
  TIME: 'Time',
  WORKORDERTYPE: 'Work Order type',
  STATUSTYPE: 'Status type',
  CALLTYPE: 'Call type',
  DESCRIPTION: 'Description',
  REASON: 'Reason',
  TECHNICIAN: 'Technician',
  CONTACT: 'Contact',
};

export const tableName = {
  login: 'Login',
  equipment: 'equipment',
  Notes: 'Notes',
  work_order: 'work_order',
  workflow_order: 'workflow_order',
  tags: 'tags',
  contact: 'contact',
  customer: 'customer',
  work_order_workflow: 'work_order_workflow',
  work_order_workflow_note: 'work_order_workflow_note',
  work_order_workflow_steps: 'work_order_workflow_steps',
  attachment: 'attachment',
  step_complete: 'step complete',
  automation_step_complete: 'automation step complete',
  workflow_complete: 'workflow_complete',
  memory_board_note: 'Memory Board Note',
  note_delete: 'Notes Delete',
  tag_delete: 'Tag Delete',
  mb_delete: 'Memory Board Note Delete',
  workorder_workflow_Delete: 'workorder_workflow Delete',
  TYPE_DELETE_ATTACHMENT:'Attachment Delete',
  TYPE_DELETE_EQUIPMENT:'Equipment Delete',
  work_order_equipment: 'work_order_equipment',
  link_relation: 'link_relation',
  update_workorder_status: 'update_workorder_status',
  update_workorder_workflow_equipment: 'updateWoWfEquipment',
  update_workflow_step_contact: 'update_workflow_step_contact',
  update_workorder_primary_contact: 'update_workorder_primary_contact',
  update_customer_primary_contact: 'update_customer_primary_contact',
  labor_status_change: 'labor_status_change',
  parts_cart: 'parts_cart',
  parts_cart_delete: 'parts_cart_delete',
  task: 'task',
};

export const inputErrors = {
  phoneNumberInput: 'Please enter a valid phone number',
  emailInput: 'Please enter a valid email',
  loginError: 'Invalid login credentials',
  dbSetupError: 'Unable to prepare local database. Please try again.',
};

export const daysOfWeek = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
export const monthsOfYear = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export const daysOfMonth = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
  '20',
  '21',
  '22',
  '23',
  '24',
  '25',
  '26',
  '27',
  '28',
  '29',
  '30',
  '31',
];

export const PREFERENCES = {
  Equipment: 'equipment_preferences',
  WorkOrder: 'work_order_preferences',
  Customer: 'customer_preferences',
  Contact: 'contact_preferences',
};

export const ORIGINALWOMASTERFIELDS = {
  CUSTOMERNAME: 'customer_name',
  WORKORDERNAME: 'name',
  ADDRESS: 'address',
  WODATE: 'work_order_date',
  WOTIME: 'scheduled_time',
  WOTYPE: 'work_order_type',
  WOTYPEDESCRIPTION: 'work_order_type_description',
  WOSTATUS: 'status',
  CALLTYPECODE: 'call_type_code',
  CALLTYPENAME: 'call_type_name',
  WOREASON: 'reason',
  WODESCRIPTION: 'description',
  WOTECHNICIAN: 'technician_code',
  WOCOMMENT:'work_comment',
  BILLCOMMENT:'bill_comment',
  CUSTOMERCOUNTRY:'country',
  CUSTOMERSTATE:'state',
  CUSTOMERCITY:'city',
  CUSTOMERZIPCODE:'zip_code',
  CONTACT:'contact_id',
  EMAIL:'email_id',
  //billcomment
};

export const ORIGINALEQPTMASTERFIELDS = {
  EQUIPMENTTYPE: 'equipment_type',
  EQPTLOCATION: 'location',
  EQPTMANUFACTURER: 'manufacturer_code',
  EQPTMANUFACTURDESC: 'manufacturer_description',
  EQPTMODAL: 'model_number',
  EQPTSERIAL: 'serial_number',
  EQPTNOTE: 'note',
  EQPTINSTALLDATE: 'install_date',
  EQPTWARRENTYDATE: 'warranty_date',
  EQPTSTATUS: 'status',
};

export const ORIGINALCONTACTMASTERFIELDS = {
  CONTACTFIRSTNAME: 'first_name',
  CONTACTLASTNAME: 'last_name',
  CONTACTPHONE: 'telephone',
  CONTACTEMAIL: 'email',
  CONTACTNOTE: 'note',
  REQUIRED: 'required',
};

export const ORIGINALCUSTOMERMASTERFIELDS = {
  CUSTOMERNAME: 'name',
  CUSTOMERTELEPHONE: 'telephone',
  CUSTOMEREMAIL: 'email',
  CUSTOMERADDRESS: 'address',
  CUSTOMERCONTACT: 'contact_id',
  CUSTOMERCOUNTRY:'country',
  CUSTOMERSTATE:'state',
  CUSTOMERCITY:'city',
  CUSTOMERZIPCODE:'zip_code'
};

export const getCountryCodeFromName = (rawCountryName = '') => {
  // Callers pass values straight out of AsyncStorage/SQLite, which are null
  // (not undefined) when unset — the default parameter above wouldn't apply.
  const normalized = String(rawCountryName ?? '').trim().toLowerCase().replace(/\./g, '');

  const map = {
    'canada': 'CA',
    'india': 'IN',
    'usa': 'US',
    'united states': 'US',
    'united states of america': 'US',
    'america': 'US',
    'uk': 'GB',
    'united kingdom': 'GB',
    'australia': 'AU',
    'brazil': 'BR',
    'china': 'CN',
    'france': 'FR',
    'germany': 'DE',
    'italy': 'IT',
    'japan': 'JP',
    'mexico': 'MX',
    'russia': 'RU',
    'south africa': 'ZA',
    'spain': 'ES',
    'united arab emirates': 'AE',
  };

  return map[normalized] || 'US'; // Default fallback to US
};


export const loadingMessages = [
  "Initializing Starter data....",
  "Summoning data from the void…",
  "Convincing the server to cooperate…",
  "Loading the bookcase to Narnia.",
  "Polishing the gears…",
];

export const appLoginMode = {
  training: 'training',
  live: 'live',
  both: 'both',
}

export const CUSTOMER_SEARCH_API_KEY_MAP = {
  custId: 'customer_no',
  name: 'customer_name',
  address: 'customer_address',
  phone: 'customer_phone',
  email: 'email',
};

export const CustomerSearchOptions = [
  { id: '1', label: 'Name', key: 'name' },
  { id: '2', label: 'Customer Id', key: 'custId' },
  { id: '3', label: 'Address', key: 'address' },
  { id: '4', label: 'Phone Number', key: 'phone' },
  { id: '5', label: 'Email', key: 'email' },
];



 export const BACKEND_TO_UI = {
    NOTIFY: "Open",
    ACKNOWLEDGE: "Acknowledge",
    TRAVEL: "Travelling",
    TRAVELING: "Travelling",
    STARTED: "Started",
    DONE: "Done",
    SUSPEND: "Suspend",
    SUSPENDED: "Suspend",
    DEPARTED: "Departure",
    UNDOTRAVEL: "Travelling",
    LINK: 'Started',   
    RESUME:"Resume",
    UNDO: 'Undo',
    LUNCH: 'Started',
};


//api call
export const STATUS_MAP = {
    Acknowledge: "ACKNOWLEDGE",
    Travelling: "Travel",
    Started: "STARTED",
    Done: "DONE",
    Suspend: "SUSPENDED",
    Departure: "Departed",
    "Undo Travel": "UndoTravel",
    "Open": "NOTIFY",
    "Resume":'STARTED',
    "Lunch": "LUNCH"
};


//ui display
export const STATUS_FLOW = {
    NONE: [],
    OPEN: ["Open", "Acknowledge", "Travelling", "Started"],
    Acknowledge: ["Acknowledge", "Travelling", "Started"],
    Travelling: ["Travelling", "Started", "Undo Travel"],
    Started: ["Started", "Done", "Suspend", "Departure", "Lunch"],
    Done: ["Done", "Suspend", "Departure"],
    Suspend: ["Suspend", "Resume"],
    Departure: ["Departure"],
    Resume: ["Started", "Done", "Suspend", "Departure"],
    Undo: ["Undo"],
    Departed: ["Departed"],
    Lunch: [ "Started", "Done"],
};

// OLD: export const ALLOWED_STATUSES = ['PSEARCH','COMPL','QUOTEC','MANAGER','CONT','ACCTG','INST','REVIEW'];
// The Departure list is no longer hardcoded: it is the local status rows with status_type = 'D'
// (utils/statusReferenceTypes.js: filterDepartureStatuses / isDepartureStatusInDb).

export const TERMINAL_ASSIGNMENT_STATUSES = ['SUSPENDED', 'DEPARTED', 'DONE']

export const ICONS = {
    "Open": "assignment",
    Acknowledge: "thumb-up",
    Travelling: "directions-car",
    Started: "play-circle-outline",
    Done: "emoji-events",
    Suspend: "pause-circle-filled",
    Departure: "flight-takeoff",
    Resume: "play-arrow",
    "Undo Travel": "undo",
    Lunch: "restaurant",
    "Work Order Status": "work-outline",
};


export const getRoundedDDHHMM = () => {

  const date = new Date();   // 👈 fresh current time
 
  const hours = date.getHours();

  const minutes = date.getMinutes();
 
  return `${String(hours).padStart(2, "0")}${String(minutes).padStart(2, "0")}`;

};

 export const getRoundedDate = () => moment().format("MM/DD/YYYY");

 export const getRoundedHHMM = () => moment().format("YYYY-MM-DD HH:mm:ss") + "+0000";
 
 

export const referenceTypeLabels = {
  [notesTagsTypes.company]: 'Company',
  [notesTagsTypes.technician]: 'Technician',
  [notesTagsTypes.contact]: 'Contact',
  [notesTagsTypes.customer]: 'Customer',
  [notesTagsTypes.equipment]: 'Equipment',
  [notesTagsTypes.vendor]: 'Vendor',
  [notesTagsTypes.item]: 'Item',
  [notesTagsTypes.work_flow]: 'Work Flow',
  [notesTagsTypes.work_flow_step]: 'Work Flow Step',
  [notesTagsTypes.work_order]: 'Work Order',
  [notesTagsTypes.work_order_work_flow]: 'Work Order Work Flow',
  [notesTagsTypes.work_order_step]: 'Work Order Step',
};

export const numericUnitShortcuts = {
  'milliseconds': 'ms',
  'seconds': 'sec',
  'minutes': 'min',
  'hours': 'hr',
  'time': 't',
  'inches': 'in',
  'feet': 'ft',
  'miles': 'mi',
  'millimeters': 'mm',
  'meters': 'm',
  'kilometers': 'km',
  'square inches': 'in²',
  'square feet': 'ft²',
  'square mile': 'mi²',
  'square millimeter': 'mm²',
  'square meter': 'm²',
  'square kilometer': 'km²',
  'cubic inches': 'in³',
  'cubic feet': 'ft³',
  'cubic mile': 'mi³',
  'cubic millimeter': 'mm³',
  'cubic meter': 'm³',
  'cubic kilometer': 'km³',
  'millimeter': 'mm',
  'milliliter': 'ml',
  'liter': 'ltr',
  'voltage': 'v - AC',
  'Voltage': 'V - DC',
  'watts': 'W',
  'ohms': '𝛺',
  'amps': 'A',
  'phase': '𝜑',
  'volts': 'v',
  'volts (ac)': 'V - AC',
  'volts (dc)': 'V - DC',
  'microfarads': 'µF',
  'decibels': 'dB',
  'frequency': '𝑓',
  'revolutions per second': 'rps',
  'revolutions per minute': 'rpm',
  'feet per second': 'fps',
  'feet per minute': 'ft/m',
  'miles per second': 'mi/s',
  'miles per minute': 'mi/min',
  'miles per hour': 'mph',
  'kilometer per second': 'km/s',
  'kilometers per second': 'km/s',
  'kilometer per minute': 'km/m',
  'kilometers per minute': 'km/m',
  'kilometer per hour': 'km/h',
  'kilometers per hour': 'km/h',
  'cubic feet per minute': 'ft³/min',
  'gallons per minute': 'gal/min',
  'parts per thousand': '‰',
  'parts per million': 'ppm',
  'parts per billion': 'ppb',
  'pounds per square inch': 'psi',
  'inches of water column': 'WC',
  'microns': 'μ',
  'atmospheres': 'atm',
  'newtons': 'N',
  'pascals': 'Pa',
  // 'pounds': '£',
  'kilograms': 'kg',
  'tonnage': 't',
  'british thermal unit per hour': 'BTU/h',
  'british thermal unit': 'BTU',
  'percent': '%',
  'degrees fahrenheit': '℉',
  'kelvin': 'K',
  'degrees celsius symbol': '°C',
  'degrees celsius': '°C',
  'wet bulb': 'Twb',
  'dry bulb': 'Tdb',
  'grams': 'g',
  'ounces': 'oz',
  'pounds': 'lbs',
  'kilograms': 'kg',
  'tons': 't',
  'dollars': '$',
  'euros': '€',
  'pesos': 'MX$',
  'rupees': '₹',
  'items': 'pcs',
  'units': 'U',
  'month/day/year': 'MM/DD/YYYY',
  'day/month/year': 'DD/MM/YYYY',
  'month/year': 'MM/YYYY',
};
 
export const partsCostMethod = ["4", "7"] 

export const NOTE_STRUCTURE_WARNING =
  'Removing or modifying the structure of a linked note entry (including the opening bracket, ID, quotes, or closing bracket) may cause a bad format and is not allowed. You may only edit the text inside the quotes "..." of each entry.';
export const NOTE_DUPLICATE_ID_WARNING =
  'A note reference id appears more than once in a comment field. Please fix the duplicated entry before saving.';
export const NOTE_EMPTY_CONTENT_WARNING =
  'A linked note entry is empty. Please add text inside the quotes "..." or remove the entry before saving.';

export const FALLBACK_TYPE_OPTIONS = ["Wo Comment", "Work Comment", "Bill Comment"];

export const passcodeKeyPad = [[1,2,3],[4,5,6],[7,8,9],[0]];