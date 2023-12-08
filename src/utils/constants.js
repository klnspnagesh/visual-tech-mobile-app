import {Dimensions} from 'react-native';
export const DEV_NINEPACK_URL = 'https://dev-api.9packsoftware.com';
export const DEV_NINEPACK_URL_SHARE = 'https://dev-app.9packsoftware.com';
export const CONTENT_TYPE = 'application/json';
export const ACCEPT = 'application/json';
export const EMP_NAME = 'EmpName';
export const TOKEN = 'Token';

export const WINDOWWIDTH = Dimensions.get('window').width;
export const WINDOWHEIGHT = Dimensions.get('window').height;

export const APIMETHODS = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  DELETE: 'DELETE',
};

export const Status = {
  TO_DO: 'To Do',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  HOLD: 'Hold',
  NONE: 'none',
  AUTO: 'auto',
};

export const PickerTypes = {
  PICKERIMAGE: 'DocumentPickerTabs.PICKIMAGE',
  CALENDER: 'DocumentPickerTabs.CALENDER',
  LOCATION: 'DocumentPickerTabs.LOCATION',
  PICKERAUDIO: 'DocumentPickerTabs.AUDIO',
  PICKERVIDEO: 'DocumentPickerTabs.VIDEO',
};

export const ContentTypes = {
  CONTENT_TYPE: 'Attach Content',
  NUMERIC: 'Add Input Field',
  COMPLETEFORM: 'Complete Form',
  DATE: 'Date',
  // TABLE: 'Fill out table',
  MULTIPLECHOICE: 'Create Drop Down',
  YESNO: 'Yes/No Selection',
  TABLE: 'Fill Out Table',
  CREATEEQUIPMENT: 'Create Equipment',
  // NOTEONLY: 'Fill out table',
  // VIDEO: DocumentPickerTabs.VIDEO,
};

export const DocumentPickerTabs = {
  IMAGE: 'image',
  CALENDAR: 'calendar',
  LOCATION: 'location',
  AUDIO: 'audio',
  VIDEO: 'video',
};

export const ComType = {
  CHATS: 'Chats',
  CALLS: 'Calls',
  EMAIL: 'Email/Other',
};

export const ComStatus = {
  READ: 'Read',
  UNREAD: 'Unread',
  VOICEMAILS: 'Voicemails',
  MISSEDCALLS: 'Missedcalls',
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
export const BOTTOM_TAB_NAVIGATION = 'BottomtabsNavigation';
export const TOP_TABS_NAVIGATION = 'TopTabsNavigation';
export const TOP_CUST_TABS_NAVIGATION = 'TOP_CUST_TABS_NAVIGATION';
export const INFO_CUSTOMER = 'INFO_CUSTOMER';
export const LIBRARY_CUSTOMER = 'LIBRARY_CUSTOMER';
export const SETTINGS_CUSTOMER = 'SETTINGS_CUSTOMER';
export const CUSTOMER = 'Customer';
export const WORKFLOW = 'WorkFlow';
export const EQUIPMENT = 'Equipment';
export const PHOTOCAMERASCREEN = 'PhotoCamreScreen';
export const LIBRARY = 'Library';
export const DYNAMIC_HEADER = 'DynamicHeader';
export const NOTES = 'Notes';
export const SUPPORT_CHATS = 'SUPPORT_CHATS';
export const ADDEDITNOTE = 'AddEditNote';
export const NOTEEDITDELETEMODAL = 'NoteEditDeleteModal';
export const ADDTECHNICIAN = 'AddTechnician';
export const ADDCALL = 'AddCall';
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
export const PDFVIEW = 'Pdfview';
//Workorder filter values
export const WORK_ORDER_DETAILS = 'Detail';
export const WORK_FLOW = 'Workflows';
export const LIBRARYs = 'Library';
export const TABWORKFLOW = 'WorkFlows';
export const CAMERASCREEN = 'CameraScreen';
export const DBTRANSACTION = 'DbTransaction';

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

export const EMAIL = '9packsoftware1234@gmail.com';
export const PASSWORD = 'dpylfxkopzxdkizn';
export const RECENT_CALLS = 'Recent Calls';
export const ADD_MEMBERS = 'Add Members';
export const CANCEL = 'CANCEL';
export const BEGIN_CHAT = 'BEGIN CHAT';
export const BEGIN_CALL = 'BEGIN CALL';
export const BEGIN_EMAIL = 'BEGIN EMAIL';
export const CREATECHAT_ENDPOINT = '/communication/create';
export const ADDPARCIPANT_ENDPOINT = '/communication/conversation';
export const INPUT_EMPTY = 'Input should not be empty';
export const STATIC_EMIAL = 'mailto:recipient@example.com';
export const DETAILS_PAGE = 'Details';
export const COM_TAB = 'Communications Tab';
