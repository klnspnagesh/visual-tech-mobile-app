import React, { use, useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Linking,
  StyleSheet,
  RefreshControl,
  Pressable,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { WoDetailsStyles } from './WoDetailsStyles';
import NotesItem from './NotesItem';
import moment from 'moment';
import { getSponsorCountry, getUserFromStorageAsync } from '../../services/LocalStorage';
import { getWorkorderDetailsasync } from '../../services/WorkOrderService';

import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import { alignProps, equipmentDeleteProp, FlexProps, FontsValues, IconSizes, increaseFontSize, increaseIconSize, JustifyContentProps,FontsFamily } from '../../utils/Values';
import { SubNavigation } from '../../navigation/SubNavigation';
import {
  EQUIPMENT,
  NOTES,
  BOTTOM_TAB_NAVIGATION,
  Status,
  WINDOWWIDTH,
  notesTagsTypes,
  CREATEEQUIPMENT,
  Varaitions,
  PREFERENCES,
  ORIGINALWOMASTERFIELDS,
  getCountryCodeFromName,
  ADDEQUIPMENT,
  ContactDisplayFields,
  LABORTIMESHEET,
} from '../../utils/constants';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import {
  workorderListAsync,
} from '../../services/AuthService';
import SelectComTypeModal from './modals/SelectComTypeModal';
import AdditionalFields from './AdditionalFields/AdditionalFields';
import EquipmentCard from '../equipment/components/EquipmentCard';
import TechnicianModal from '../technicians/TechnicianModal';
import { EventRegister } from 'react-native-event-listeners';
import { useFontSize } from '../../components/FontSizeContext';

import CreateContactModal from '../workorder/workorder/createWo/CreateContactModal';
import AddMemoryBoardNote from '../memoryBoard/AddMemoryBoardNote';
import {
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';

import ColorModal from './ColorModal';
import db from '../../sqlDatabase/SqliteMainDb';

import MemoryBoardModalPreview from '../memoryBoard/MemoryBoardModalPreview';


import { deleteWoAssignment } from '../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import Loader from '../../utils/Loader';
import { WorkFlowStyles } from '../workflow/WorkFlowStyles';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';

import AddEditNoteNewModal from '../notes/AddEditNoteNewModal';
import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';

import { HandleModeChange } from '../../utils/OrientationChange';
import { deleteWorkflowEquipFun } from '../equipment/workflows/workflowEquipUtils';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import { getCustomerEquipmentCount } from '../../services/EquipmentServices';

import MemoryBoardIcon from '../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import ChatIcon from '../../assets/Images/chat.svg';
import LocationIcon from '../../assets/Images/location.svg';
import TimeLogIcon from '../../assets/Images/TimeLog.svg';
import PhoneIcon from '../../assets/Images/phone.svg';
import PersonsIcon from '../../assets/Images/Persons.svg';
import BlackIcon from '../../assets/Images/EditPencil.svg';
import EquipIcon from '../../assets/Images/equipment.svg';
import ClipBoardIcon from '../../assets/Images/list.svg';
import EditPlusIcon from '../../assets/Images/EditPlus.svg';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import DeviceInfo from 'react-native-device-info';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';
import { Avatar } from 'react-native-paper';
import { mapsNavigation } from '../../config/Environment';
import { EquipmentTestIds, WorkOrderTestIds } from '../../utils/AutomationTestId';
import { getContactList } from '../../services/CreateWoService';
import ContactCard from '../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import ContactDeleteModal from './modals/ContactDeleteModal';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import { customerContactDelete, customerContactDeleteInLocalDb } from '../../services/CustomerService';
import { UseAppContext } from '../AppContextLogin/LoginAppContext';
import DynamicTagRow from '../../components/DynamicTagRow';
import useLabourStore from '../../components/TopDetailLabour/LabourStore';
import { fetchTaskTechnicians } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';

const LunchWoDetails = ({ route, navigation }) => {
  const {
    sono,
    custNo,
    customerName,
    selectedNoteId,
    interfacenumber,
    woObject
  } = route?.params;

  const orientation = HandleModeChange();
  const isTablet = DeviceInfo.isTablet();

  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedNoteId2, setSelectedNoteId2] = useState(null);

  const [DetailsExpanded, setDetailsExpanded] = useState(false);
  const [ContactsExpanded, setContactsExpanded] = useState(false);
  const [NotesExpanded, setNotesExpanded] = useState(false);
  const [EquipmentsExpanded, setEquipmentsExpanded] = useState(false);
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = useState(false);
  const [ColorModalVisible, setColorModalVisible] = useState(false);
  const [equipmentId, setEquipmentId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [workflowId, setWorkflowId] = useState('');
  const [prevStatus, setPrevStatus] = useState(route?.params?.jobStatus);
  const [id, setId] = useState(null);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    useState(false);
  const [DeleteTag, SetDeleteTag] = useState({});
  const {
    serviceOrderNotes,
    setServiceOrderNotes,
    woDetails,
    setWoDetails,
    WoData,
    setWoData,
    WoTechinicians,
    setWoTechinicians,
    workOrderList,
    setWorkOrderList,
    getFlagForTabRender,
    resetFlagForTabRender,
    additionalFieldsRes,
    setAdditionalFieldsRes,
    contactDisplayObj,
    setcontactDisplayObj,
    additionalContacts,
    setAdditionalContacts,
    woScheduledDate,
    setwoScheduledDate,
    workodrDetailsTags,
    setworkodrDetailsTags,
    selectedItem,
    setSelectedItem,
    showHideFields,
    setShowHideFields
  } = useTabData();
  const statusData = useLabourStore(state => state.statusData);

  const [initialLoading, setInitialLoading] = useState(false);

  const [additionalFields, setAdditionalFields] = useState(false);
  const [equipList, setEquipList] = useState(0);

  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [TechnicianModalVisible, setTechnicianModalVisible] =
    useState(false);
  const [techName, setTechName] = useState('');
  const [techId, setTechId] = useState('');
  const [isInMemoryBoard, setIsInMemoryBoard] = useState(false);

  const [isNoteModalVisible, setNoteModalVisible] = useState(false);

  const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);

  const avatariconSizeValue = increaseIconSize(30, iconSize);

  const getNameInitials = (name) => {
    if (!name) return '';
    const nameArray = name.trim().toUpperCase().split(/\s+/);
    if (nameArray.length > 1) {
      // Take first letter of first two words
      return `${nameArray[0][0]}${nameArray[1][0]}`;
    } else {
      // Take first two letters of single word
      return nameArray[0].substring(0, 2);
    }
  };


useEffect(() => { 
  const fetchData = async () => {
    setInitialLoading(true);
    try {

      setWoDetails(woObject?.Technician?.length > 0 ? woObject?.Technician[0] : woObject?.Technician);
      handleTechnicianData(woObject?.Technician?.length > 0 ? woObject?.Technician[0] : woObject?.Technician)
    } catch (error) {
      console.error('Error fetching work order details:', error);
    } finally {
      setInitialLoading(false);
    }
  };

  fetchData();
}, [interfacenumber]);

const isFieldVisible = fieldName =>
    showHideFields?.some(i => i?.master_field === fieldName && i?.view);

  const isTechnicianVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
  );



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

  const detailsInfo = woDetails?.woAdress
  const fullAddress = [
    detailsInfo?.street_1,
    detailsInfo?.street_2,
    detailsInfo?.city,
    detailsInfo?.state,
    detailsInfo?.zip,
    detailsInfo?.country,
  ]
    .filter(Boolean)
    .join(", ");

  const mapUrl = fullAddress ? `${mapsNavigation?.locationUrl}${encodeURIComponent(fullAddress)}` : 'null';
  const iconColor = mapUrl ? Colors.black : '#f0eeed';




const CONTACT_SIZE = { avatar: 30 };



  const wolinkedTechs = async res => {
        const technicianId = res?.technician_code;
         return new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM Technician WHERE technician_code = ?',
              [technicianId],
              (_tx, results) => {
                if (results.rows.length > 0) {
                  const technician = results.rows.item(0);

                  resolve(technician);
                } else {
                  resolve(null);
                }
              },
              error => {
                reject(error);
              },
            );
          });
        });
  };



  const InfoExpandHandler = () => {
    funExpand(Strings.WODETAILSDETAILS)
  }

  const toggleInfoHandler = (isExpanded) => {
    setDetailsExpanded(isExpanded)
  }


  const isScheduledVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WODATE) &&
    !!woDetails?.scheduled;
  const isScheduledTimeVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WOTIME) &&
    !!woDetails?.scheduled_time;


  const handleTechnicianData = async (res) => {
    const workordertechs = await wolinkedTechs(res);
    setWoTechinicians(workordertechs ? [workordertechs] : []);
  }


  return (
    <ScrollView
      style={WoDetailsStyles.mainView}
      keyboardShouldPersistTaps="handled">
      {initialLoading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View>

          <Collapse
            isExpanded={!DetailsExpanded}
            onToggle={toggleInfoHandler}>
            <CollapseHeader>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.DetailsStyles}>
                  <View style={WoDetailsStyles.mainSub}>
                    <ClipBoardIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      style={{ marginTop: 2 }}
                    />

                    <Text style={WoDetailsStyles.headerTextStyle2(fontSize)}>
                      Info
                    </Text>
                  </View>
                </View>
              </View>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.detailsMainView}>
                <View style={styles.woBillHeadingView}>
                  <Text style={styles.woBillHeadingText(fontSize, FontsFamily)}>
                    Task No :
                  </Text>
                  <View style={{ flexShrink: 1 }}>
                    <Text style={styles.woBillVaule(fontSize, FontsFamily)}>
                      {' '}{interfacenumber}
                    </Text>
                  </View>
                </View>
                <View
                  style={{
                    flexGrow: 0,
                    flexShrink: 0,
                    paddingLeft: 8,
                    alignItems: 'flex-end',
                  }}>

                  {isScheduledVisible && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {formatViewDate(woDetails?.scheduled)}
                      </Text>
                    </View>
                  )}


                </View>
              </View>

              <View style={WoDetailsStyles.detailsMainView}>

                <View style={styles.woBillHeadingView}>
                  <Text style={styles.woBillHeadingText(fontSize, FontsFamily)}>
                    Code
                  </Text>

                  <View style={{ flexShrink: 1 }}>
                    <Text style={styles.woBillVaule(fontSize, FontsFamily)}>
                      {' '} Lunch
                    </Text>
                  </View>
                </View>
                {isScheduledTimeVisible && (
                  <View>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {moment(woDetails?.scheduled_time, 'HH:mm:ss')
                        .local()
                        .format('h:mm A')
                        .replace(':00', '')}
                    </Text>
                  </View>
                )}

              </View>




              {isTechnicianVisible && (
                <>
                  <View style={WoDetailsStyles.descriptiontechview}>
                    <Text style={WoDetailsStyles.descView(fontSize)}>
                      Techs :
                    </Text>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      width: '98%',
                      alignSelf: 'center',
                      paddingHorizontal: 5,
                    }}>
                    {WoTechinicians?.map((item) => (
                      <View key={item?.id} style={WoDetailsStyles.techsView}>
                        <View style={WoDetailsStyles.techsborderView}>
                          <View style={styles.avatarMainView}>
                            <View style={styles.avatarSubView}>
                              <Avatar.Text
                                size={avatariconSizeValue}
                                label={getNameInitials(item?.name)}
                                style={styles.avatar}
                                labelStyle={styles.labelStyles}
                              />
                            </View>
                          </View>


                          <Text
                            numberOfLines={1}
                            style={WoDetailsStyles.WOtypeTxttech(fontSize)}>
                            {item?.name}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </CollapseBody>
          </Collapse>




        </View>
      )}
    </ScrollView>
  );
};

export default LunchWoDetails;

const styles = StyleSheet.create({
  avatarMainView: {
    height: 40,
    width: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  avatarSubView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  customerDetails: iconSize => ({
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginLeft: 8,
    resizeMode: 'contain',
  }),
  wocomment: { paddingHorizontal: 12, flexDirection: 'row', marginTop: 1 },
  addressView: orientation => ({
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    width: orientation == Varaitions.LANDSCAPE ? '115%' : '120%',
  }),
  labelStyles:{color:Colors.black},
  avatar: {
    backgroundColor: Colors.tochableColor,// customize color
    height: 30, width: 30,
    justifyContent: 'center', alignItems: 'center'
  },
  iconView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  mainView: {
    flex: 1,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 4,
    marginTop: 7,
    width: '96%',
  },
   woBillHeadingView: {
    paddingHorizontal: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    marginTop: 4,
  },
  woBillHeadingText: (fontSize, FontsFamily) => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    color: Colors.black2,
    marginRight: 6,
    }),
  woBillVaule: (fontSize, FontsFamily) => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.5,
    color: Colors.black2,
  })
});
