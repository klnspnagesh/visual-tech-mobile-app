import {
  Linking,
  View,
  Image,
  TouchableHighlight,
  Text,
  ScrollView,
  Pressable,
  Dimensions,
} from 'react-native';
import React from 'react';
import moment from 'moment';
import Workorderstyles from './WorkorderStyles';
import {SubNavigation} from '../../../navigation/SubNavigation';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  TOP_TABS_NAVIGATION,
  EQUIPMENT,
  LIBRARY,
  MEDIA,
  WORK_FLOW,
  notesTagsTypes,
  ViewType,
  WINDOWWIDTH,
  ORIGINALWOMASTERFIELDS,
} from '../../../utils/constants';
import CustomText from '../../../components/atoms/CustomText';
import Colors, {getContrastTextColor} from '../../../utils/Colors';
import {WoListImageModal} from '../../workorder/modals/wolistimagemodal/WoListImageModal';
import CustomerModal from '../../workorder/modals/customermodal/CustomerModal';
import Strings from '../../../utils/Strings';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  FontWeight,
  increaseFontSize,
  increaseIconSize,
  JustifyContentProps,
  LettersSpacing,
} from '../../../utils/Values';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import FileViewer from 'react-native-file-viewer';
import WoListAttachments from './WoListAttachments';
import {useFontSize} from '../../../components/FontSizeContext';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import Vektor from '../../../assets/Images/Eqptimg.png';
import {EventRegister} from 'react-native-event-listeners';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import SharingOptionsModal from './modals/SharingOptionsModal';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../../services/LocalStorage';
import 'react-native-get-random-values';
import CryptoJS from 'crypto-js';
import db from '../../../sqlDatabase/SqliteMainDb';
import Environment, { mapsNavigation, secretKeys } from '../../../config/Environment';

import LocationIcon from '../../../assets/Images/location.svg';
import WrenchIcon from '../../../assets/Images/WrenchOutline.svg';
import MediaIcon from '../../../assets/Images/bookOutline.svg';
import UserIcon from '../../../assets/Images/user.svg';
import ShareIcon from '../../../assets/Images/share.svg';
import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
import { isTablet } from 'react-native-device-info';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { WorkOrderTestIds } from '../../../utils/AutomationTestId';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import DynamicTagRow from '../../../components/DynamicTagRow';
import useLabourStore from '../../../components/TopDetailLabour/LabourStore';

const WoList = ({item, params, navigation, isFocused}) => {
  const {fontSize, iconSize} = useFontSize();
  const {showHideFields} = useTabData();
  const statusData = useLabourStore(state => state.statusData);
  const orientation = HandleModeChange();
  const CustNo = item?.Customer?.id;
  const contactPreference =
        showHideFields?.find(item => item?.master_field == ORIGINALWOMASTERFIELDS.CONTACT);
  const [woViewExpanded, setwoViewExpanded] = React.useState(true);
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    React.useState(false);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState('');
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [tagsArr, setTagsArr] = React.useState(item.tags);
  const [imageindex, setImageindex] = React.useState(0);
  const [setinternetconnection] = React.useState('');
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [sharingModal, setSharingModal] = React.useState(false);
  const [shareURL, setShareURL] = React.useState('');
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [attachCount, setAttachCount] = React.useState(
    item.attachments_count ?? (item?.attachments ? item.attachments.length : 0),
  );
    const [tagsStartY, setTagsStartY] = React.useState(0);
    const tagsViewRef = React.useRef(null);
const [expanded, setExpanded] = React.useState(false);
const [showDots, setShowDots] = React.useState(false);

 const scrollWidth =
    tagsStartY <= 100 - 1
      ? orientation !== 'LANDSCAPE'
        ? WINDOWWIDTH * 0.68
        : isTablet()
        ? WINDOWWIDTH * 1.4
        : WINDOWWIDTH * 1.6
      : orientation !== 'LANDSCAPE'
      ? WINDOWWIDTH
      : isTablet()
      ? WINDOWWIDTH * 1.6
      : WINDOWWIDTH * 1.9;

  

  const tagUpdated = value => {
    const updateTagArr = tagsArr.filter(it => it.id !== value.id);
    setTagsArr(updateTagArr);
  };

  const networkConnection = React.useCallback(async () => {
    const network = await InternetConnectionCheck();
    setinternetconnection(network);
  }, [setinternetconnection]);
  React.useEffect(() => {
    networkConnection();
  }, [networkConnection]);
  const showPdfFun = async data => {
    FileViewer.open(data?.file_path)
      .then(() => {})
      .catch(_error => {});
  };

  const getMemoryInfo = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            const memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }

            const filteredData = memoryNoteData;

            const res = await fetchSingeResultSet(filteredData);

            setmemoryBoardNote(res);
          } else {
            /* empty */
          }
        },
        (_, _error) => {},
      );
    });
  }, []);

  // const getStatusData = React.useCallback(newStatus => {
  //   db.transaction(tx => {
  //     tx.executeSql(
  //       'SELECT * FROM status WHERE status = ?',
  //       [newStatus],
  //       async (_, results) => {
  //         if (results.rows.length > 0) {
  //           const statusData = [];
  //           for (let i = 0; i < results.rows.length; i++) {
  //             statusData.push(results.rows.item(i));
  //           }
  //           setStatusData(statusData[0]);
  //         } else {
  //           setStatusData({});
  //         }
  //       },
  //       (_, error) => {
  //         return true;
  //       },
  //     );
  //   });
  // }, []);

  React.useEffect(() => {
    getMemoryInfo();
    // getStatusData(item?.status);
  }, [getMemoryInfo]);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          note.recent_view_id !== recentViewId || note.work_order_id !== woId,
      );
    });
    setIsInMemoryBoard(false);
  };

  const handleImageIndex = activeIndex => {
    if (workOrderAttachments[activeIndex]?.file_type?.includes('application')) {
      setImageModalVisible(false);
      showPdfFun(workOrderAttachments[activeIndex]);
    } else {
      setImageindex(activeIndex);

      SetWoImage(workOrderAttachments[activeIndex]);
      setWorkOrderAttachments(item?.attachments);
    }
  };

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };


  const showWorkOrdersHandle = React.useCallback(async val => {
    setwoViewExpanded(val);
  }, []);

  React.useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'SHOW_OPEN_WORKORDERS',
      newStatus => {
        showWorkOrdersHandle(newStatus);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showWorkOrdersHandle]);

  React.useEffect(() => {
    const checkMemoryBoard = async () => {
      const flag = await findByRecordeRcentViewExists(
        ViewType.MEMORY_BOARD, //viewType
        item?.id,
        notesTagsTypes.work_order,
        item.id,
      );
      setIsInMemoryBoard(flag);
    };
    checkMemoryBoard();

    setTagsArr(item?.tags);
  }, [item?.id, item?.tags]);

  const shareOptionModalFun = async item => {
    try {
      const User = await getUserFromStorageAsync('EmpID');
      const Password = await getUserFromStorageAsync('pswd');
      const company = await getUserFromStorageAsync('companyId')
      const enableTrainingValue = await getUserFromStorageAsync('enabled_training');

      const secretKeyforPin = secretKeys.secretPin;

      const encryptedPin = CryptoJS.AES.encrypt(
        Password,
        secretKeyforPin,
      ).toString();

      const encryptedUserName = CryptoJS.AES.encrypt(
        User,
        secretKeyforPin,
      ).toString();

      const encodedPass = encryptedPin.replace(/\//g, '_').replace(/\+/g, '-');
      const encodedUserName = encryptedUserName.replace(/\//g, '_').replace(/\+/g, '-');


      const enabledTraining =
     enableTrainingValue === true || enableTrainingValue === 'true' ? 1 : 0;

      const Url = `${Environment.shareUrl}#/WoDetails/${item?.id}/${item?.Customer.id}/${encodedUserName}/${encodedPass}/${company}/1/${enabledTraining}`;

      http: setShareURL(Url);
      setSharingModal(!sharingModal);
    } catch (error) {}
  };

  const HandleAttachCount = count => {
    setAttachCount(count);
  };
  React.useEffect(() => {
    setAttachCount(
      item?.attachments_count ??
        (item?.attachments ? item?.attachments?.length : 0),
    );
  }, [item?.attachments]);

  const scheduledTime = Array.isArray(item?.Technician)
    ? item?.Technician[0]?.scheduled_time
    : item?.Technician?.scheduled_time || '';

  const scheduledDate = Array.isArray(item?.Technician)
    ? item?.Technician[0]?.scheduled
    : item?.Technician?.scheduled || '';

  const bgColor =
    item?.status_data?.color ?? Colors.STATUS_DEFAULT_COLOR;
  const textColor = getContrastTextColor(bgColor);

  const formatViewDate = dateStr => {
    if (!dateStr) return 'Select Date';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${month}/${day}/${year}`;
    }
    return dateStr;
  };



  const woInfo =  item?.woAdress ? item?.woAdress : item
  const fullAddress = [
    woInfo?.street_1 ? woInfo?.street_1 : woInfo?.address,
    woInfo?.city,
    woInfo?.state,
    woInfo?.zip ? woInfo?.zip :  woInfo?.zip_code,
    woInfo?.country,
  ]
    .filter(Boolean)
    .join(", ");

  const mapUrl = fullAddress ? `${mapsNavigation?.locationUrl}${encodeURIComponent(fullAddress)}` : 'null';

  const iconColor = mapUrl ? Colors.black : '#f0eeed';

  const iconSizeValue = increaseIconSize(22, iconSize);
  return (
    <View style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={() => {
          SubNavigation({
            to: TOP_TABS_NAVIGATION,
            params: {
              sono: item?.id,
              interfacenumber: item?.interfacenumber,
              custNo: item?.Customer?.id,
              customerName: item?.Customer?.name,
              customerDesc: item?.Customer?.description
                ? item?.Customer?.description
                : '',
              jobStatus: item?.status,
              cookies: params?.cookies,
              attachment: item?.attachments,
              woObject: item,
              woName: item?.name || '',
              screen: Strings.DETAILS,
              assignmentId: item?.assignment_id,
            },
            navigation: navigation,
          });
        }}>
                    <View key={item.assignment_id || item.assignmentId}>
            
            <View style={Workorderstyles.woCustNameandstatusView}>
                              <View style={Workorderstyles.namenumView}>
                <Text
                  numberOfLines={1}
                  style={Workorderstyles.woNameText2(fontSize)}>
                  LUNCH
                </Text>
                <Text
                  style={Workorderstyles.woNameTextname(fontSize)}
                  numberOfLines={1}>
                  #{item?.interfacenumber  ? item?.interfacenumber : item?.id}
                </Text>
              </View>

                <View
                  style={{
                    backgroundColor: bgColor?.length > 0  ? bgColor : Colors.STATUS_DEFAULT_COLOR,
                    marginLeft: 3,
                    height: 20,
                    paddingHorizontal: 10,
                    justifyContent: JustifyContentProps.CONTENTCENTER,
                    alignItems: alignProps.ITEMSCENTER,
                    borderRadius: 5,
                    flexWrap: 'wrap',
                  }}>
                  <CustomText
                    txtStyle={{
                      color: textColor,
                      fontSize: increaseFontSize(
                        FontsValues.VERYSMALL,
                        fontSize,
                      ),
                      numberOfLines: 1,
                      fontFamily: FontsFamily.SOFIAPROREGULAR,
                      letterSpacing: LettersSpacing.EMTIGHT,
                      fontWeight: FontWeight.BOLD,
                    }}
                    text={item?.status}
                  />
                </View>       


            </View>
                                 <View style={Workorderstyles.statusMainView}>
              {(scheduledTime?.trim().length > 0 ||
                scheduledDate?.trim().length > 0) && (
                <View style={Workorderstyles.reqDate}>
                  <View style={{flexDirection: 'row'}}>
                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={moment(scheduledTime, 'HH:mm:ss')
                        .local()
                        .format('h:mm A')
                        .replace(':00', '')}
                    />
                    <View>
                      <Text style={Workorderstyles.reqONDate(fontSize)}>
                        on
                      </Text>
                    </View>

                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={formatViewDate(scheduledDate)}
                    />
                  </View>
                </View>
              )}
 </View>
  </View>
</TouchableHighlight>
    </View>
  );
};

export default WoList;
