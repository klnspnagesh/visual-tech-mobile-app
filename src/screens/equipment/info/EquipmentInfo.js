import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import EquipmentInfoStyles from './EquipmentInfoStyles';
import {
  ADDEQUIPMENT,
  CREATEWARRANTY,
  LINKED_EQUIPMENT,
  ORIGINALEQPTMASTERFIELDS,
  PREFERENCES,
  WARRANTYINFO,
  WINDOWWIDTH,
  notesTagsTypes,
} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {buildSavedClaimInfoParams} from '../../warranty/utils/WarrantyPayloads';
import EmptyListView from '../../../components/molecules/EmptyListView';
import {useFontSize} from '../../../components/FontSizeContext';
import {theme} from '../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import ColorModal from '../../workorderdetails/ColorModal';
import CommonEquipObj from '../CommonEquipObj';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {HandleModeChange} from '../../../utils/OrientationChange';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import db from '../../../sqlDatabase/SqliteMainDb';
import {useIsFocused} from '@react-navigation/native';
import {Uuid} from '../../../services/Uuid';
import moment from 'moment';
import {getDynamicPreferences} from '../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
// import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
// Themed: the SVG's blue vanished on a blue body.
import BlueMemoryBoardIcon from '../../../components/atoms/BlueMemoryBoardIcon';
import ListIcon from '../../../assets/Images/list.svg';
import AddFieldsIcon from '../../../assets/Images/addFields.svg';
import EquipIcon from '../../../assets/Images/equipment.svg';
import EditPlusIcon from '../../../assets/Images/EditPlus.svg';
import {MathTruncHandler, idVariants} from '../../../components/MathTruncHandler';
import {useWebSocket} from '../../WebSocket/WebSocketContext';
import { getManufacturerItem } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { isTablet } from 'react-native-device-info';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { getEquipInterfaceNumber, getEquipmentAddPreferencesBasedOnEquipType, getEquipmentClaimsBySerialNumber, getWorkordersByEquipment, linkAndUnlinkEquipment, syncEquipmentDetailsFromServer } from '../../../services/EquipmentServices';
import { getEquipmentManuals } from '../../../services/AIServices';
import { storeLocalDeviceAttachments } from '../../../services/LocalDeviceStorage';
import { generateUuidGlobal } from '../../../services/Uuid';
import Strings from '../../../utils/Strings';
import {renameText, useRenamedText} from '../../../Hooks/usePageNames';
import RNFS from 'react-native-fs';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import DynamicTagRow from '../../../components/DynamicTagRow';
import useLabourStore from '../../../components/TopDetailLabour/LabourStore';
import { useAuthStore, useSubscribedPackagesStore } from '../../../store/globalStore';
import Icon from 'react-native-vector-icons/Ionicons';
import { scale } from '../../../utils/Responsive';
import EquipmentReportsHistory from '../../charts/EquipmentReportsHistory';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { useRegisterAiContext } from '../../../store/AiAssistantStore';
import { EventRegister } from 'react-native-event-listeners';
import useEquipInfoStore from './EquipInfoStore';
import { getRolePermission } from '../../../utils/rolePermissions';
import EquipmentWarrantyClaims from '../components/EquipmentWarrantyClaims';
import RecordLogsSection from '../../logs/RecordLogsSection';
import WarrantyRecordsListModal from '../../warranty/modals/WarrantyRecordsListModal';
import EquipmentCard from '../components/EquipmentCard';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import {
  getLinkedEquipmentsBySource,
  LINK_RELATION_UPDATED_EVENT,
  linkIdKey,
} from '../../../sqlDatabase/LocalDbComponents/DbLinkRelation';
import {AddTagFace} from '../../../components/molecules/AddTagChip';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import {
  useWalkthroughScroller,
  useWalkthroughTarget,
} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {
  EQUIPMENT_DETAILS_TOUR_ID,
  EQUIPMENT_DETAILS_WALKTHROUGH_STEPS,
} from './EquipmentDetailsWalkthrough';

// Matches web: missing/blank values render as an em dash instead of empty or "Invalid date".
const EMPTY_VALUE = '—';

const isBlankValue = value =>
  value === undefined ||
  value === null ||
  ['', 'null', 'undefined'].includes(String(value).trim());

const displayValue = value => (isBlankValue(value) ? EMPTY_VALUE : value);

const formatEquipDate = value => {
  if (isBlankValue(value)) return EMPTY_VALUE;
  const parsedDate = moment(value, [moment.ISO_8601, 'YYYY/MM/DD', 'MM/DD/YYYY'], true);
  return parsedDate.isValid() ? parsedDate.format('MM/DD/YY') : EMPTY_VALUE;
};

// walkthroughActive: passed by TopEquipTabsNavigation (true while the Details
// tab is on screen). Left out, the page tour registers nothing and stays off.
const EquipmentInfo = ({route, navigation, walkthroughActive}) => {
  const detailsTourId = walkthroughActive == null ? null : EQUIPMENT_DETAILS_TOUR_ID;
  const detailsScrollRef = useRef(null);
  const detailsScrollOffsetRef = useRef(0);
  useWalkthroughScroller(detailsTourId, detailsScrollRef, detailsScrollOffsetRef);
  const infoTourRef = useWalkthroughTarget(detailsTourId, 'info');
  const tagsTourRef = useWalkthroughTarget(detailsTourId, 'tags');
  const additionalTourRef = useWalkthroughTarget(detailsTourId, 'additional');
  const linkedTourRef = useWalkthroughTarget(detailsTourId, 'linked');
  const reportsTourRef = useWalkthroughTarget(detailsTourId, 'reports');
  const warrantyTourRef = useWalkthroughTarget(detailsTourId, 'warranty');
  const canViewNoteField = getRolePermission('equipment.details.fields.note.view');
  const canViewLocationField = getRolePermission('equipment.details.fields.location.view');
  const canViewInstallDateField = getRolePermission('equipment.details.fields.install_date.view');
  const canViewModelNumberField = getRolePermission('equipment.details.fields.model_number.view');
  const canViewSerialNumberField = getRolePermission('equipment.details.fields.serial_number.view');
  const canViewWarrantyDateField = getRolePermission('equipment.details.fields.warranty_date.view');
  const canViewEquipmentTypeField = getRolePermission('equipment.details.fields.equipment_type.view');
  const canViewManufacturerCodeField = getRolePermission('equipment.details.fields.manufacturer_code.view');
  const canViewReportsTab = getRolePermission('equipment.details.tabs.reports');
  // Linked Equipments section: shown with the same key the web uses for its Linked
  // Equipment section; link / unlink change the equipment, so they need edit.
  // OLD (keys never registered): equipment.details.sections.linked_equipments.{view,add}
  const canViewLinkedEquipments = getRolePermission('equipment.details.tabs.linkedEquipment');
  const canEditLinkedEquipments = getRolePermission('equipment.details.edit');
  // Same key AddWarrantyComponent gates its "Add Warranty" action with.
  const canAddWarrantyClaim = getRolePermission('warranty.view');
  // Maps master_field name -> role permission, so the visibleFields memo below can
  // AND the role check onto each field without repeating getRolePermission per-field.
  const fieldViewPermissionsByMasterField = {
    [ORIGINALEQPTMASTERFIELDS.EQPTNOTE]: canViewNoteField,
    [ORIGINALEQPTMASTERFIELDS.EQPTLOCATION]: canViewLocationField,
    [ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE]: canViewInstallDateField,
    [ORIGINALEQPTMASTERFIELDS.EQPTMODAL]: canViewModelNumberField,
    [ORIGINALEQPTMASTERFIELDS.EQPTSERIAL]: canViewSerialNumberField,
    [ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE]: canViewWarrantyDateField,
    [ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE]: canViewEquipmentTypeField,
    [ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER]: canViewManufacturerCodeField,
  };
  let orientation = HandleModeChange();
  const statusData = useLabourStore(state => state.statusData);
  const collapseStates = useEquipInfoStore(state => state.collapseStates);
  const setAllCollapsesState = useEquipInfoStore(state => state.setAllCollapsesState);
  const setCollapseState = useEquipInfoStore(state => state.setCollapseState);
  const setAllCollapsesFalse = useEquipInfoStore(state => state.setAllCollapsesFalse);
  const equipmentPreferences = useAuthStore.getState().preferences.equipment;
  const [ColorModalVisible, setColorModalVisible] = useState(false);
  const [warrantyRecordsListModalVisible, setWarrantyRecordsListModalVisible] = useState(false);
  const [additionalFields, setAdditionalFields] = useState([]);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [isInMemoryBoard, setIsInMemoryBoard] = useState(false);
  const [memoryBoardSyncKey, setMemoryBoardSyncKey] = useState(0);
  const {getFlagForSocketRender} = useWebSocket();
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = useState(false);
  const [showHideFields, setShowHideFields] = useState([]);
  const [TagFullName, SetTagFullName] = useState({});
  const [DeleteTag, SetDeleteTag] = useState({});
  const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);
  const [equipmentObject, setEquipmentObject] = useState([]);
  const [serviceId, setServiceId] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [memoryBoardNote, setmemoryBoardNote] = useState([]);
  const [equipTags, setEquipTags] = useState([]);
  const [manufactName, setmMnufactName] = useState('');
  const [workordersData, setWorkordersData] = useState(null);
  const [claimsData, setClaimsData] = useState(null);
  const [claimsNotFound, setClaimsNotFound] = useState(false);
  const [claimsLoading, setClaimsLoading] = useState(false);
  // Claims refetch on focus (a claim edited on CreateWarrantyScreen shows its
  // saved values); the loader only shows before the first load.
  const claimsLoadedRef = useRef(false);
  // Equipment linked to this one, loaded from the local link_relation table.
  const [linkedEquipments, setLinkedEquipments] = useState([]);
  // Linked card waiting for unlink confirmation (drives ShowMessageModal).
  const [unlinkTarget, setUnlinkTarget] = useState(null);
  const [unlinkInProgress, setUnlinkInProgress] = useState(false);
  const {fontSize} = useFontSize();

  const rt = useRenamedText();
  const uuid = Uuid();
  const isFocused = useIsFocused();
  const {sono} = route?.params;
    const isConnected = useIsConnected();
  const [refreshing, setRefreshing] = useState(false);
  // Bumped after a pull to refresh so the local-DB readers below run again.
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState(
    route?.params?.params
      ? route?.params?.params?.equipObj
      : route?.params?.equipObj,
  );
      const [tagsStartY, setTagsStartY] = useState(0);
      const tagsViewRef = useRef(null);
      const [expanded, setExpanded] = useState(false);
      const [showDots, setShowDots] = useState(false);
      
       const scrollWidth =
          tagsStartY <= 100 - 1
            ? orientation !== 'LANDSCAPE'
              ? WINDOWWIDTH* 0.68
              : isTablet
              ? WINDOWWIDTH * 1.4
              : WINDOWWIDTH * 1.6
            : orientation !== 'LANDSCAPE'
            ? WINDOWWIDTH
            : isTablet
            ? WINDOWWIDTH * 1.6
            : WINDOWWIDTH * 1.9;
      
        

  const equiObject = CommonEquipObj(data);
  const iconSizeValue = 24;
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);

  // Only this one piece of equipment is in scope here, so there is nothing to
  // choose. The work order fields are read server side from sono - this screen
  // holds the work order number but not the record itself.
  const canUseAi = isConnected && subscribedPackages?.hasAI && !!equiObject;
  // The floating AI assistant reads this equipment while this page is open;
  // conversations belong to the equipment record.
  useRegisterAiContext(
    {
      key: `equipment_${equiObject?.equipment_id}`,
      scope: 'equipment',
      label: equiObject?.equipment_type || equiObject?.name,
      equipmentList: equiObject ? [equiObject] : [],
      workOrderId: sono,
      customerNumber: route?.params?.custNo,
      workOrderName: route?.params?.woName,
    },
    canUseAi,
  );
  useEffect(() => {
    const gettagDetails = async () => {
      return new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT * FROM tag WHERE reference_id = ?  AND reference_type=11',
            [MathTruncHandler(data?.equipment_id)],
            (_, results) => {
              let tagsArray = [];
              for (let i = 0; i < results.rows.length; i++) {
                tagsArray.push(results.rows.item(i));
              }
              setEquipTags(tagsArray);
              resolve(tagsArray);
            },
            (_, error) => {
              reject(error);
            },
          );
        });
      });
    };
     setTimeout(() => {

      tagsViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
        setTagsStartY(pageY);
      });
    }, 100);
    gettagDetails();
  }, [data?.equipment_id, sono, route, isFocused, ColorModalVisible, refreshKey]);

  useEffect(() => {
    setAllCollapsesFalse();
  }, [route?.params?.equipObj, setAllCollapsesFalse]);

  const routeEquipObj = route?.params?.params
    ? route?.params?.params?.equipObj
    : route?.params?.equipObj;
  useEffect(() => {
    if (
      routeEquipObj?.equipment_id != null &&
      String(routeEquipObj.equipment_id) !== String(data?.equipment_id)
    ) {
      setData(routeEquipObj);
    }
  }, [routeEquipObj, data?.equipment_id]);

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_ALL_EQUIPMENT_DETAILS',
      () => {
        const toggleHeaderState = useEquipInfoStore.getState().toggleHeaderState;
        toggleHeaderState();
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, []);

  const getAdditionalFieldsFun = useCallback(async () => {

  try {
    const original_fields = [];
    const updatedFields = [];
    const dataKeys = new Set(Object.keys(data));

    for (const item of equipmentPreferences || []) {
      if (!item?.additional) {
        original_fields.push(item);
      }
    }
    setShowHideFields(original_fields);

    const addFieldsBasedOnEquipType =
      await getEquipmentAddPreferencesBasedOnEquipType(
        data?.equipment_type
      );
    for (const item of addFieldsBasedOnEquipType || []) {
      if (dataKeys.has(item.master_field)) {
        updatedFields.push({
          ...item,
          value: data[item.master_field] ?? '',
        });
      }
    }
    setAdditionalFields(updatedFields);
  } catch (err) {
    console.error(err);
  }
}, [data, equipmentPreferences]);

  const getManufacturerName = async () => {
    const manfItem = await getManufacturerItem(data?.manufacturer_code);
    setmMnufactName(manfItem?.manufacturer_name);
  };

  const getMemoryInfo = useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            let memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }
            const filteredData = memoryNoteData;

            let res = await fetchSingeResultSet(filteredData);

            setmemoryBoardNote(res);
          } else {
          }
        },
        (_, error) => {},
      );
    });
  }, []);

  // data only changes after a pull to refresh re-reads the equipment row.
  useEffect(() => {
    getAdditionalFieldsFun();
    getManufacturerName();
  }, [data]);

  useEffect(() => {
    getMemoryInfo();
  }, [getMemoryInfo]);

  // A link made or removed on another device arrives over the socket; reload the list when
  // it touches this equipment's links.
  const [linkSyncKey, setLinkSyncKey] = useState(0);
  useEffect(() => {
    const sourceId = data?.equipment_id ?? route?.params?.equipmentId;
    if (!canViewLinkedEquipments || sourceId == null) return;
    const listener = EventRegister.addEventListener(
      LINK_RELATION_UPDATED_EVENT,
      ({sourceIds} = {}) => {
        if (!sourceIds?.length || sourceIds.some(id => linkIdKey(id) === linkIdKey(sourceId))) {
          setLinkSyncKey(key => key + 1);
        }
      },
    );
    return () => {
      EventRegister.removeEventListener(listener);
    };
  }, [canViewLinkedEquipments, data?.equipment_id, route?.params?.equipmentId]);

  // Linked equipment comes from the local DB only; pull to refresh downloads it.
  useEffect(() => {
    if (!isFocused || !canViewLinkedEquipments) return;
    const sourceId = data?.equipment_id ?? route?.params?.equipmentId;
    
    if (!sourceId) return;
    let cancelled = false;
    getLinkedEquipmentsBySource(sourceId).then(rows => {
      if (!cancelled) setLinkedEquipments(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [isFocused, canViewLinkedEquipments, data?.equipment_id, route?.params?.equipmentId, refreshKey, linkSyncKey]);

  const handlePullToRefresh = useCallback(async () => {
    if (!isConnected) return;
    const equipmentId = data?.equipment_id ?? route?.params?.equipmentId;
    setRefreshing(true);
    try {
      const applied = await syncEquipmentDetailsFromServer(equipmentId);
      if (applied) {
        const freshRow = await getEquipInterfaceNumber(MathTruncHandler(equipmentId));
        if (freshRow?.equipment_id != null) {
          setData(prev => ({...prev, ...freshRow}));
        }
      }
      getMemoryInfo();
      setRefreshKey(key => key + 1);
    } catch (error) {
      console.error('EquipmentInfo pull to refresh error:', error);
    } finally {
      setRefreshing(false);
    }
  }, [isConnected, data?.equipment_id, route?.params?.equipmentId, getMemoryInfo]);

  const getWorkorders = async () => {
    const equipId = route?.params?.equipmentId;
    if (!isConnected) return;
    try {
      const specificEquipment = await getEquipInterfaceNumber(equipId);
      const res = await getWorkordersByEquipment({value: specificEquipment?.interface_number});
      setWorkordersData(res);
    } catch (err) {
      console.error('getWorkorders error', err);
    }
  };

  useEffect(() => {
    const serialNumber = equiObject?.serial_number;
    if (!isFocused || !isConnected || !serialNumber) return;
    let cancelled = false;
    const fetchEquipmentClaims = async () => {
      if (!claimsLoadedRef.current) setClaimsLoading(true);
      try {
        const claimsRes = await getEquipmentClaimsBySerialNumber(serialNumber);
        if (cancelled) return;
        const claimsArray = Array.isArray(claimsRes?.data) ? claimsRes.data : [];
        claimsLoadedRef.current = true;
        setClaimsData(claimsArray);
        setClaimsNotFound(claimsArray.length === 0);
      } catch (err) {
        if (cancelled) return;
        console.error('getEquipmentClaims error', err);
        // A failed refetch keeps the claims already shown.
        if (claimsLoadedRef.current) return;
        setClaimsData([]);
        setClaimsNotFound(true);
      } finally {
        if (!cancelled) setClaimsLoading(false);
      }
    };
    fetchEquipmentClaims();
    return () => { cancelled = true; };
  }, [equiObject?.serial_number, isConnected, isFocused]);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          String(note.recent_view_id) !== recentViewId || String(note.work_order_id) !== woId,
      );
    });
    setIsInMemoryBoard(false);
  };

  const getEquipmentMemoryBoard = useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view WHERE reference_id = ? AND work_order_id = ?',
        [
          MathTruncHandler(route?.params?.equipmentId),
          MathTruncHandler(route?.params?.sono),
        ],
        async (_, results) => {
          if (results.rows.length > 0) {
            let memoryNoteEqipmentData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteEqipmentData.push(results.rows.item(i));
            }
            setEquipmentObject(prevState => [
              ...prevState,
              ...memoryNoteEqipmentData,
            ]);
          } else {
          }
        },
        (_, error) => {},
      );
    });
  }, [equipmentObject, route?.params?.equipmentId, route?.params?.sono]);

  useEffect(() => {
    getEquipmentMemoryBoard();
  }, []);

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

  const renderItemFun = useCallback(({item})  => {
    return (
      <View style={styles.EquipView}>
        <View>
          {!collapseStates.additionalFields === true && (
            <View style={styles.addFieldsUi}>
              <Text
                style={{
                  fontFamily: theme.fontFamily.regular,
                  fontSize: theme.fontSize.md,
                  color: Colors.black3,
                }}>
                {item?.name} : {' '}
              </Text>
              <Text
                style={{
                  fontFamily: theme.fontFamily.regular,
                  fontSize: theme.fontSize.md,
                  color: Colors.black2,
                }}>
                {item?.control_type === 'Date'
                  ? formatViewDate(item?.value)
                  : item?.value}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  }, [!collapseStates.additionalFields, fontSize]);

  const handleNewTagPush = tag => {
    setEquipTags(prevTags => [...prevTags, tag]);
    setServiceId('');
  };

  const handleClearAction = () => {
    setServiceId('');
  };

  useEffect(() => {
    const checkMemoryBoard = async () => {
      const flag = await findByRecordeRcentViewExists(
        10,
        route?.params?.equipmentId,
        notesTagsTypes.equipment,
        sono,
      );

      setIsInMemoryBoard(flag);
    };

    checkMemoryBoard();
    // getWorkorders();
  }, [route?.params?.equipmentId, sono, refreshKey, memoryBoardSyncKey]);

  // A memory board change for this equipment made on another device (socket) re-checks the
  // Info header icon.
  useEffect(() => {
    const {fetchFlag, workOrderData} = getFlagForSocketRender();
    if (!fetchFlag || !workOrderData) return;
    const socketData = Array.isArray(workOrderData) ? workOrderData[0] : workOrderData;
    const obj = socketData?.objects?.[0];
    if (
      socketData?.tableName === 'recent_view' &&
      Number(obj?.reference_type) === notesTagsTypes.equipment &&
      idVariants(obj?.reference_id)[0] === idVariants(route?.params?.equipmentId)[0]
    ) {
      setMemoryBoardSyncKey(key => key + 1);
    }
  }, [getFlagForSocketRender, route?.params?.equipmentId]);

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };

  const tagUpdated = value => {
    const tagId = value?.id ? value?.id : value?.tag_id;
    const updateTagArr = equipTags?.filter(
      it => (it?.id ? it?.id : it?.tag_id) !== tagId,
    );
    setEquipTags(updateTagArr);
  };

  const visibleFields = useMemo(() => {
  if (!showHideFields) return {};

  const visibleSet = new Set(
    showHideFields.filter(i => i?.view).map(i => i?.master_field),
  );

  const check = (field, value) =>
    (fieldViewPermissionsByMasterField[field] ?? true) &&
    visibleSet.has(field) && (value === undefined || value === null || value === true || !!value);

  // Model, serial, dates and location always render when allowed; empty values show EMPTY_VALUE.
  const fieldMap = {
    shouldShowModelNumber: [ORIGINALEQPTMASTERFIELDS.EQPTMODAL],
    shouldShowEquipmentType: [ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE, equiObject?.equipment_type],
    shouldShowSerialNumber: [ORIGINALEQPTMASTERFIELDS.EQPTSERIAL],
    shouldShowManufacturerCode: [ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER, equiObject?.manufacturer_code],
    shouldShowInstallDate: [ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE],
    shouldShowLocation: [ORIGINALEQPTMASTERFIELDS.EQPTLOCATION],
    shouldShowWarrantyDate: [ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE],
    shouldShowStatus: [ORIGINALEQPTMASTERFIELDS.EQPTSTATUS],
    shouldShowNote: [ORIGINALEQPTMASTERFIELDS.EQPTNOTE],
  };

  return Object.fromEntries(
    Object.entries(fieldMap).map(([key, [field, value]]) => [key, check(field, value)]),
  );
}, [showHideFields, equiObject, canViewNoteField, canViewLocationField, canViewInstallDateField, canViewModelNumberField, canViewSerialNumberField, canViewWarrantyDateField, canViewEquipmentTypeField, canViewManufacturerCodeField]);

  const filteredAdditionalFields = useMemo(() => {
  return additionalFields?.filter(
    field => field?.additional && field?.value?.trim() !== '' && field?.view
  ) || [];
}, [additionalFields]);

  const sortedFilteredFields = useMemo(() => {
  return [...filteredAdditionalFields].sort((a, b) => a.field_id - b.field_id);
}, [filteredAdditionalFields]);

  const claimsList = useMemo(() => {
    if (!claimsData) return [];
    return Array.isArray(claimsData) ? claimsData : [claimsData];
  }, [claimsData]);

  const parentEquipmentId = data?.equipment_id ?? route?.params?.equipmentId;

  // Called from Create Equipment (Create New / Duplicate) with the newly created equipment.
  // Picking existing equipment is staged on Add Equipment and linked there on Save.
  // Resolves true when linked, so the caller only navigates back on success.
  // Same checks as the web.
  const getLinkValidationError = useCallback(equipment => {
    const id = equipment?.equipment_id;
    if (id == null || id === '') return Strings.LINKED_EQP_LINK_FAILED;
    if (String(id) === String(parentEquipmentId)) return Strings.LINKED_EQP_LINK_SELF;
    const alreadyLinked = linkedEquipments.some(it => String(it?.equipment_id) === String(id));
    return alreadyLinked ? renameText(Strings.LINKED_EQP_LINK_DUPLICATE) : null;
  }, [parentEquipmentId, linkedEquipments]);

  const handleLinkedEquipmentSelection = useCallback(async selectedEquipment => {
    const relatedId = selectedEquipment?.equipment_id;
    if (!parentEquipmentId || !canEditLinkedEquipments) return false;
    // OLD: only the self-link check, with its own message.
    const validationError = getLinkValidationError(selectedEquipment);
    if (validationError) {
      Alert.alert(renameText(validationError));
      return false;
    }
    // Works offline too: the service queues the link and saves it locally.
    try {
      const res = await linkAndUnlinkEquipment({
        action: 'A',
        link_type: notesTagsTypes.equipment,
        source_id: parentEquipmentId,
        related_id: relatedId,
        link_relation_id: null,
        new_related_id: null,
      });
      if (res?.success === false) {
        Alert.alert(res?.reason || res?.message || renameText(Strings.LINKED_EQP_LINK_FAILED));
        return false;
      }
      // The response row is already saved to link_relation; show it right away too.
      setLinkedEquipments(prev =>
        prev.some(it => String(it?.equipment_id) === String(relatedId))
          ? prev
          : [...prev, {...selectedEquipment, link_relation_id: res?.data?.link_relation_id}],
      );
      return true;
    } catch (err) {
      console.error('linkAndUnlinkEquipment error', err);
      Alert.alert('Error', err?.message || renameText(Strings.LINKED_EQP_LINK_FAILED));
      return false;
    }
  }, [parentEquipmentId, canEditLinkedEquipments, getLinkValidationError]);

  // Returns null on success, or {title, message} describing why the unlink failed.
  const unlinkEquipment = useCallback(async linkedItem => {
    // Works offline too: the service queues the unlink (or cancels a still-queued link).
    try {
      const res = await linkAndUnlinkEquipment({
        action: 'D',
        link_type: notesTagsTypes.equipment,
        source_id: parentEquipmentId,
        related_id: linkedItem?.equipment_id,
        link_relation_id: linkedItem?.link_relation_id,
        new_related_id: null,
      });
      if (!res?.success) {
        return {title: 'Error', message: res?.reason || res?.message || renameText(Strings.LINKED_EQP_UNLINK_FAILED)};
      }
      // The service has already removed the link_relation row.
      setLinkedEquipments(prev =>
        prev.filter(it => String(it?.link_relation_id) !== String(linkedItem?.link_relation_id)),
      );
      return null;
    } catch (err) {
      console.error('linkAndUnlinkEquipment unlink error', err);
      return {title: 'Error', message: err?.message || renameText(Strings.LINKED_EQP_UNLINK_FAILED)};
    }
  }, [parentEquipmentId]);

  // Long-press on a linked card: confirm in ShowMessageModal, then unlink
  // (never removes the equipment itself).
  const handleUnlinkLongPress = useCallback(linkedItem => {
    if (statusData?.complete_status == 1 || !canEditLinkedEquipments) return;
    if (linkedItem?.link_relation_id == null) {
      Alert.alert('Unable to unlink', 'This link has not been saved yet. Please reopen the screen and try again.');
      return;
    }
    setUnlinkTarget(linkedItem);
  }, [statusData?.complete_status, canEditLinkedEquipments]);

  const closeUnlinkModal = () => {
    if (unlinkInProgress) return;
    setUnlinkTarget(null);
  };

  const confirmUnlink = async () => {
    if (!unlinkTarget || unlinkInProgress) return;
    setUnlinkInProgress(true);
    const error = await unlinkEquipment(unlinkTarget);
    setUnlinkInProgress(false);
    setUnlinkTarget(null);
    if (error) {
      Alert.alert(error.title, error.message);
    }
  };

  const unlinkTargetName = [unlinkTarget?.equipment_type, unlinkTarget?.manufacturer_code]
    .filter(Boolean)
    .join(' ');

  const linkedEquipmentCardRoute = useMemo(() => ({
    ...route,
    params: {
      ...route?.params,
      custNo: route?.params?.custNo ?? data?.customer_id,
      sono,
    },
  }), [route, data?.customer_id, sono]);

  // Linked equipment belongs to the source equipment only, never to the work order, so
  // work order / workflow / assignment are 0 for Add Equipment and Create Equipment.
  const handleAddLinkedEquipment = () => {
    SubNavigation({
      to: ADDEQUIPMENT,
      navigation: navigation,
      params: {
        sono: 0,
        custNo: route?.params?.custNo ?? data?.customer_id,
        customerName: route?.params?.custName ?? route?.params?.customerName,
        interfacenumber: route?.params?.interfacenumber,
        customerDesc: route?.params?.customerDesc,
        work_order_workflow_id: 0,
        workorder_step_id: 0,
        pageName: LINKED_EQUIPMENT,
        type: 'Add',
        assignmentId: 0,
        sourceEquipmentId: parentEquipmentId,
        linkedEquipmentIds: linkedEquipments.map(it => it?.equipment_id),
        handleEquipSelectionInAddWorkflow: handleLinkedEquipmentSelection,
      },
    });
  };

  // Equipment Info is not inside a workflow step, so there is no
  // workorder_step_id / work_order_workflow_id to pass through; CreateWarrantyScreen
  // only needs sono to look up the customer and equiObject to prefill the equipment.
  const handleAddWarrantyClaim = () => {
    if (!isConnected) {
      Alert.alert('Network unavailable', renameText('Please check your internet connection to add a warranty claim.'));
      return;
    }
    setWarrantyRecordsListModalVisible(true);
  };

  const handleSelectWarrantyName = warrantyName => {
    setWarrantyRecordsListModalVisible(false);
    SubNavigation({
      to: CREATEWARRANTY,
      navigation,
      params: {
        sono,
        warrantyName,
        assignmentId: 0,
        workorder_step_id: 0,
        work_order_workflow_id: 0,
        linkedEquipment: equiObject,
      },
    });
  };

  // Opens a saved claim on WarrantyInfo (Edit there opens it on CreateWarrantyScreen).
  const canViewWarrantyDetails = getRolePermission('warranty.details.view');
  const handleOpenWarrantyClaim = claim => {
    SubNavigation({
      to: WARRANTYINFO,
      navigation,
      params: {
        ...buildSavedClaimInfoParams(claim, claim?.warranty_type || ''),
        sono,
        assignmentId: 0,
        workorder_step_id: 0,
        work_order_workflow_id: 0,
        linkedEquipment: equiObject,
      },
    });
  };

  const canChangeLinks = canEditLinkedEquipments && statusData?.complete_status != 1;

  const addTagButton = (
    <Pressable
      ref={tagsTourRef}
      testID={equipment_test_ids.equipment_info_tag_add}
      accessible={true}
      accessibilityLabel={equipment_test_ids.equipment_info_tag_add}
      onPress={() => {
        setColorModalVisible(true);
        setServiceId(sono);
      }}
    >
      <AddTagFace style={styles.addTagView} textStyle={styles.tagText(fontSize)} pointerEvents={statusData?.complete_status == 1 ? 'none' : 'auto'} />
     
    </Pressable>
  );

  return (
    <View style={EquipmentInfoStyles.topMainView}>
      <View style={EquipmentInfoStyles.container}>
        <ScrollView
          ref={detailsScrollRef}
          onScroll={e => {
            detailsScrollOffsetRef.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          testID={equipment_test_ids.equipment_info_refresh}
          accessibilityLabel={equipment_test_ids.equipment_info_refresh}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            isConnected ? (
              <RefreshControl refreshing={refreshing} onRefresh={handlePullToRefresh} />
            ) : undefined
          }>
          <View>
            <Pressable
              ref={infoTourRef}
              testID={equipment_test_ids.equipment_info_section_toggle}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_info_section_toggle}
              onPress={() => {
                setCollapseState('info', !collapseStates.info);
              }}>
              <View
                style={{
                  flexDirection: FlexProps.DIRECTIONROW,
                  justifyContent: JustifyContentProps.SPACEBETWEEN,
                }}>
                <View style={styles.addViewStyle}>
                  <ListIcon width={iconSizeValue} height={iconSizeValue} />
                  <Text style={styles.addTextStyles(fontSize)}>Info</Text>
                </View>
                <View
                  pointerEvents={
                    statusData?.complete_status == 1 ? 'none' : 'auto'
                  }>
                  {isInMemoryBoard ? (
                    <Pressable
                      testID={equipment_test_ids.equipment_memory_board_preview}
                      accessible={true}
                      accessibilityLabel={equipment_test_ids.equipment_memory_board_preview}
                      onPress={() => {
                        setMemoryBoardPreview(!MemoryBoardPreview);
                        setSelectedItem({...equiObject, type: 'EQUIPMENT'});
                      }}
                      style={{marginRight: 10, marginTop: 6}}>
                      <BlueMemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    </Pressable>
                  ) : (
                    <Pressable
                      testID={equipment_test_ids.equipment_add_to_memory_board}
                      accessible={true}
                      accessibilityLabel={equipment_test_ids.equipment_add_to_memory_board}
                      onPress={() => {
                        setAddMemoryBoardModalVisible(true);
                      }}
                      style={{marginRight: 10, marginTop: 6}}>
                      <MemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    </Pressable>
                  )}
                </View>
              </View>
            </Pressable>

            {!collapseStates.info === true && (
              <View>
                <View style={{flexDirection: 'row',marginTop:4}}>
                  <View
                    style={{
                      flex: 1,
                      paddingHorizontal: 5,
                    }}>
                    {visibleFields.shouldShowModelNumber && (
                      <View style={styles.modalSerialView}>
                        <Text style={styles.labelText(fontSize)}>Model :</Text>
                        <Text style={styles.valueText(fontSize)}>
                          {displayValue(equiObject?.model_number)}
                        </Text>
                      </View>
                    )}

                    {visibleFields.shouldShowSerialNumber && (
                      <View style={styles.serialView}>
                        <Text style={styles.labelText(fontSize)}>
                          {'Serial :'}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {displayValue(equiObject?.serial_number)}
                        </Text>
                      </View>
                    )}

                    {visibleFields.shouldShowInstallDate && (
                       <View style={styles.serialView}>
                        <Text style={styles.labelText(fontSize)}>
                          {'Installed :'}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {formatEquipDate(equiObject?.installed_date)}
                        </Text>
                      </View>
                    )}

                    {visibleFields.shouldShowWarrantyDate && (
                      <View style={styles.serialView}>
                        <Text style={styles.labelText(fontSize)}>
                          {rt('Warranty :')}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {formatEquipDate(equiObject?.warranty_date)}
                        </Text>
                      </View>
                    )}

                     {visibleFields.shouldShowLocation && (
                        <View style={styles.serialView}>
                           <Text style={styles.labelText(fontSize)}>
                          {'Location :'}
                        </Text>
                         <Text style={styles.valueText(fontSize)}>
                        {displayValue(equiObject?.location)}
                        </Text>
                        </View>
                      )}

                   
                  </View>

           
                  <View
                    style={{
                       maxWidth: '40%',
                      paddingRight: 10,
                      alignItems: 'flex-end',
                    }}>
                    {visibleFields?.shouldShowEquipmentType &&
                      !!equiObject?.equipment_type && (
                        <Text style={styles.requiredStyles(fontSize)}>
                     {equiObject?.equipment_type}
                        </Text>
                      )}

                    {visibleFields?.shouldShowManufacturerCode &&
                      !!equiObject?.manufacturer_code && (
                        <Text style={styles.requiredStyles(fontSize)}>
                      {equiObject?.manufacturer_code}
                        </Text>
                      )}

<View style={styles.viewFlexEnd}>
                     {visibleFields?.shouldShowManufacturerCode &&
                        <Text style={[styles.requiredStyles(fontSize),{textAlign:'right'}]}>
                         {equiObject?.manufacturer?.manufacturer_description}
                        </Text>
                      } 
</View>
                   
               
                  </View>                  
                          
                </View>
                <DynamicTagRow
                  tags={equipTags}
                  expanded={expanded}
                  setExpanded={setExpanded}
                  showDots={showDots}
                  setShowDots={setShowDots}
                  scrollWidth={scrollWidth}
                  iconStyle={Workorderstyles.iconHorizontal}
                  onLongPressTag={handlerLongClick}
                  leadingComponent={addTagButton}
                />
                <View
                  style={{
                    paddingHorizontal: 5,
                    marginTop: 5,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}>
                

                  {visibleFields.shouldShowNote && (
                    <View style={styles.EquipView}>
                      <View>
                        <Text style={styles.noteTextStyle(fontSize)}>
                          {'Note : '}
                          <Text style={styles.requiredStyles(fontSize)}>
                            {equiObject?.note}
                          </Text>
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>
            )}
            {filteredAdditionalFields?.length > 0 && (<Pressable
              ref={additionalTourRef}
              testID={equipment_test_ids.equipment_additional_fields_toggle}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_additional_fields_toggle}
              onPress={() => {
                setCollapseState('additionalFields', !collapseStates.additionalFields);
              }}>
              <View style={styles.addViewStyle}>
                <AddFieldsIcon width={iconSizeValue} height={iconSizeValue} />
                <Text style={styles.addTextStyles(fontSize)}>
                  Additional Fields
                </Text>
              </View>
            </Pressable>)}

            <FlatList
              data={sortedFilteredFields}
              initialNumToRender={5}
              keyExtractor={item => item?.field_id}
              renderItem={renderItemFun}
              contentContainerStyle={{marginTop:5}}
            />
       
              {canViewLinkedEquipments && (
              <View>
                <View ref={linkedTourRef} collapsable={false} style={styles.linkedHeaderRow}>
                  <Pressable
                    testID={equipment_test_ids.equipment_linked_equipments_toggle}
                    accessible={true}
                    accessibilityLabel={equipment_test_ids.equipment_linked_equipments_toggle}
                    onPress={() => {
                      setCollapseState('linkedEquipments', !collapseStates.linkedEquipments);
                    }}
                    style={styles.linkedHeaderTitle}>
                    <EquipIcon width={iconSizeValue} height={iconSizeValue} />
                    <Text style={styles.addTextStyles(fontSize)}>
                      {rt(Strings.LINKED_EQUIPMENTS_TITLE)}
                    </Text>
                  </Pressable>

                  {canChangeLinks && (
                    <Pressable
                      testID={equipment_test_ids.equipment_linked_equipments_add}
                      accessible={true}
                      accessibilityLabel={equipment_test_ids.equipment_linked_equipments_add}
                      hitSlop={10}
                      onPress={handleAddLinkedEquipment}
                      style={styles.linkedAddButton}>
                      <Icon
                        name={Strings.ADDPLUS}
                        size={iconSizeValue}
                        color={Colors.black}
                      />
                    </Pressable>
                  )}
                </View>
                {!collapseStates.linkedEquipments && (
                  linkedEquipments.length > 0 ? (
                    linkedEquipments.map(item => (
                      <View
                        key={String(item?.link_relation_id ?? item?.equipment_id)}
                        testID={equipment_test_ids.equipment_linked_equipment_item(item?.equipment_id)}
                        accessibilityLabel={equipment_test_ids.equipment_linked_equipment_item(item?.equipment_id)}>
                        {/* Same card as everywhere else, except long-press asks to unlink
                            instead of removing the equipment from the work order. */}
                        <EquipmentCard
                          item={item}
                          navigation={navigation}
                          woId={sono}
                          uId={item?.id}
                          route={linkedEquipmentCardRoute}
                          mBoardProps={{sono}}
                          pageName={route?.params?.pageName}
                          equipmentUpdate={() => {}}
                          taglistupdate={() => {}}
                          deleteProp={''}
                          canDeleteEquipment={false}
                          pushOnNavigate
                          onLongPress={handleUnlinkLongPress}
                        />
                      </View>
                    ))
                  ) : (
                    <EmptyListView message={Strings.NO_EQUIPMENT_LINKED} style={{marginTop: 5}} />
                  )
                )}
              </View>
              )}
          
            {canViewReportsTab && (
              <View ref={reportsTourRef} collapsable={false}>
              <EquipmentReportsHistory equipmentId={route?.params?.equipmentId} route={route?.params?.route} navigation={navigation}
              equiObject={equiObject}
              collapsed={collapseStates.reportsHistory}
              onToggleCollapsed={() => setCollapseState('reportsHistory', !collapseStates.reportsHistory)}
              />
              </View>
            )}
            <View ref={warrantyTourRef} collapsable={false}>
            <EquipmentWarrantyClaims
              claimsList={claimsList}
              claimsNotFound={claimsNotFound}
              isLoading={claimsLoading}
              collapseStates={collapseStates}
              setCollapseState={setCollapseState}
              iconSizeValue={iconSizeValue}
              fontSize={fontSize}
              canAddClaim={canAddWarrantyClaim && statusData?.complete_status != 1}
              onAddClaim={handleAddWarrantyClaim}
              onPressClaim={canViewWarrantyDetails ? handleOpenWarrantyClaim : undefined}
            />
            </View>
            {/* Logs, last: this equipment's change history, as on the work order details page. */}
            <RecordLogsSection
              recordType="equipment"
              recordId={data?.equipment_id ?? route?.params?.equipmentId}
              maxItems={5}
              variant="equipment"
              collapsed={collapseStates.logs}
              onToggleCollapsed={() => setCollapseState('logs', !collapseStates.logs)}
            />
            <View style={EquipmentInfoStyles.buttonSubView} />
          </View>
        </ScrollView>
      </View>
      <WarrantyRecordsListModal
        visible={warrantyRecordsListModalVisible}
        onClose={() => setWarrantyRecordsListModalVisible(false)}
        fontSize={fontSize}
        iconSizeValue={iconSizeValue}
        onSelectWarranty={handleSelectWarrantyName}
      />
      <ColorModal
        handlecolorModal={() => setColorModalVisible(false)}
        handleCloseModal={ColorModalVisible}
        navigation={navigation}
        serviceId={serviceId}
        equipmentId={route?.params?.equipmentId}
        workflowId={0}
        onNewTagPush={handleNewTagPush}
        handleClearAction={handleClearAction}
        uuid={uuid}
        equipmentTag={true}
        referenceType={notesTagsTypes.equipment}
        pageName={route?.params?.pageName}
      />

      <AddMemoryBoardNote
        ModalVisible={() => setAddMemoryBoardModalVisible(false)}
        handleModal={AddMemoryBoardModalVisible}
        navigation={navigation}
        mBoardProps={{sono: route?.params?.sono}}
        equipment={true}
        EQUIPMENTINFO={true}
        EQUIPMENTID={route?.params?.equipmentId}
        setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
      />
      <DeleteTagModal
        handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
        handleDeleteTagCloseModal={DeleteTagModalVisible}
        navigation={navigation}
        tagname={DeleteTag}
        tagupdate={value => tagUpdated(value)}
      />

      {!!unlinkTarget && (
        <ShowMessageModal
          messageModalVisible={!!unlinkTarget}
          // OLD: `Are you sure you want to unlink ${name}?` - now the web's wording, which
          // says that neither equipment record is deleted.
          showMessage={`${unlinkTargetName ? `${unlinkTargetName}\n\n` : ''}${renameText(Strings.LINKED_EQP_UNLINK_BODY)}`}
          handleMessageModal={confirmUnlink}
          closeModal={closeUnlinkModal}
          multipleActions={true}
          primaryResponseButton={Strings.LINKED_EQP_UNLINK}
          secondaryResponseButton={Strings.CANCEL}
          secondaryButtonIcon={CloseRoundIcon}
          isLoading={unlinkInProgress}
          centerMessage
        />
      )}

      {MemoryBoardPreview && (
        <MemoryBoardModalPreview
          ModalVisible={() => setMemoryBoardPreview(false)}
          handleModal={MemoryBoardPreview}
          navigation={navigation}
          preview={selectedItem}
          removeItem={removeItem}
          eqptinfo={true}
          mBoardProps={{
            sono: route?.params?.sono,
          }}
          setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
        />
      )}

      <View style={EquipmentInfoStyles.buttonSubView2} />

      {detailsTourId && (
        <Walkthrough
          tourId={detailsTourId}
          steps={EQUIPMENT_DETAILS_WALKTHROUGH_STEPS}
          ready={!refreshing}
          enabled={walkthroughActive}
        />
      )}
    </View>
  );
};

export default EquipmentInfo;

const styles = StyleSheet.create({
  addViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    // OLD: marginTop: 8 - section gaps tightened on the Details tab.
    marginTop: 4,
    flexShrink: 1,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.FLEXSTART,
    marginLeft: 2,
  },
  addTextStyles: fontSize => ({
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
    flexShrink: 1,
  }),

  noteTextStyle: fontSize => ({
    color: Colors.black,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.14,
  }),
  EquipView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginHorizontal: 10,
  },
  row: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    marginBottom: 5,
    width: '100%',
  },
  labelText: fontSize => ({
    minWidth: 80,
    fontSize: theme.fontSize.md,
    textAlign: 'right',
    paddingRight: 10,
    color: Colors.black3,
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.14,
  }),
  valueText: fontSize => ({
    flex: 1,
    // with the rows' flexWrap, drops below a label grown by large text
    minWidth: 80,
    fontSize: theme.fontSize.sm,
    textAlign: 'left',
    color: Colors.black2,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.14,
  }),
  requiredStyles: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.14,
      color: Colors.black2,
    // padding: 2,
  }),
    requiredDescStyles: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.gray10,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.14,
    padding: 2,
  }),
  modalSerialView: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 6,
    // padding: 5,
  },
  serialView: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 6,
    // padding: 3,
  },
  addFieldsUi:{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  linkedHeaderRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    // OLD: marginTop: 8
    marginTop: 4,
  },
  linkedHeaderTitle: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    marginLeft: 2,
  },
  linkedAddButton: {
    marginRight: 10,
  },
  viewFlexEnd:{justifyContent:'flex-end',alignItems:'flex-end'},
    addTagView: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      borderRadius: scale(20),
      backgroundColor: Colors.TXTINPT,
      padding:scale(2),
      margin: scale(2),
    },
    tagText: (fontSize) => ({
      color: 'black',
      fontSize: theme.fontSize.sm,
      fontFamily: theme.fontFamily.regular,
      textAlign: 'center',
      marginLeft: 4,
    }),
});
