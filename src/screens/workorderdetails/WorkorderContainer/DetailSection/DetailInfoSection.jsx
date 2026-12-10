import React, { memo, useLayoutEffect, useRef, useMemo, useState, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Pressable, ScrollView, Linking, Alert } from 'react-native';
import {
    Collapse,
    CollapseHeader,
    CollapseBody,
} from 'accordion-collapse-react-native';
// import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import Avatar from '../../../../components/atoms/Avatar';
import ClipBoardIcon from '../../../../assets/Images/list.svg';
import EditPlusIcon from '../../../../assets/Images/EditPlus.svg';
import MemoryBoardIcon from '../../../../assets/Images/MemoryBoard.svg';
import ChatIcon from '../../../../assets/Images/chat.svg';
import TimeLogIcon from '../../../../assets/Images/TimeLog.svg';
import SignatureIcon from '../../../../assets/Images/signature.svg';
import PhoneIcon from '../../../../assets/Images/phone.svg';
// import BlueMemoryBoardIcon from '../../../../assets/Images/BlueMemoryBoard.svg';
// Themed: the SVG's blue vanished on a blue body.
import BlueMemoryBoardIcon from '../../../../components/atoms/BlueMemoryBoardIcon';
import LocationIcon from '../../../../assets/Images/location.svg';
import useWorkOrderDetailsStore from '../WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../WoDetailsStyles';
import {theme, Surface, SvgTint, useThemeColors} from '../../../../theme';
import { alignProps, FlexProps, JustifyContentProps } from '../../../../utils/Values';
import { useFontSize } from '../../../../components/FontSizeContext';
import Navigation from '../../../../navigation/Navigation';
import { BOTTOM_TAB_NAVIGATION, LABORTIMESHEET, notesTagsTypes, ORIGINALWOMASTERFIELDS, TIME_LOG_VIEW_PERMISSION, Varaitions, WINDOWWIDTH } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import { mapsNavigation } from '../../../../config/Environment';
import Workorderstyles from '../../../workorder/workorder/WorkorderStyles';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { deleteWoAssignment } from '../../../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import MemoryBoardModalPreview from '../../../memoryBoard/MemoryBoardModalPreview';
import TechnicianModal from '../../../technicians/TechnicianModal';
import ColorModal from '../../ColorModal';
import AddMemoryBoardNote from '../../../memoryBoard/AddMemoryBoardNote';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import TagItems from '../../../workorder/workorder/tags/TagItems';
import DeleteTagModal from '../../../workorder/modals/tagdeletemodal/DeleteTagModal';
import { MathTruncHandler, MathTruncStringHandler, idVariants } from '../../../../components/MathTruncHandler';
import { shallow, useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import db from '../../../../sqlDatabase/SqliteMainDb';
import { useAssignmentCustomer, useAssignmentTags, useAssignmentTechnicians } from '../AssignSectionData/useAssignSplitData';
import { isTablet } from 'react-native-device-info';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { scale } from '../../../../utils/Responsive';
import Colors from '../../../../utils/Colors';
import DynamicTagRow from '../../../../components/DynamicTagRow';
import { openMapWithDestination } from '../../../../components/molecules/MapUtil';
import { getSponsorCountry } from '../../../../services/LocalStorage';
import { createWorkOrderasync } from '../../../../services/CreateWoService';
import { getUUidBasedOnId, insertSingleAssignmentWithDetails } from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { pruneTechnicianCodesInPendingTransactions } from '../../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import { generateUuidV32 } from '../../../../services/Uuid';
import { useAuthStore } from '../../../../store/globalStore';
import TechnicianAvatar from '../../../../components/molecules/TechnicianAvatar';
import { getRolePermission, useRolePermission } from '../../../../utils/rolePermissions';
import WoSignatureThumbnails from '../../../../components/signature/WoSignatureThumbnails';
import { SIGNATURE_STAGES, isStageRequired } from '../../../../services/WoSignatureService';
import { selectSignatureMissing, useWoSignatureEntry, useWoSignatureStore } from '../../../../store/WoSignatureStore';
import {AddTagFace} from '../../../../components/molecules/AddTagChip';
import { useNodeText } from '../../../../Hooks/usePageNames';
import { getFieldLabel } from '../../../workorder/workorder/createWo/WorkOrderFields';

// Renders nothing without an assignment. The check lives here, not in the
// content, so every hook below always runs in the same order.
const DetailInfoSection = memo(props => (props.assignmentId ? <DetailInfoSectionContent {...props} /> : null));

const DetailInfoSectionContent = ({ sono, assignmentId, customerName, navigation, subscribedPackages, isReadOnly, isWoCompleted, isGeneralLockdown, onReadOnlyPress }) => {
  const { fontSize } = useFontSize();
  const themeColors = useThemeColors();
  const [callingCode, setCallingCode] = useState('');

  useEffect(() => {
    getSponsorCountry().then(sponsorCountry => {
      if (sponsorCountry?.callingCode) setCallingCode(sponsorCountry.callingCode);
    });
  }, []);

  // Signatures come from WoSignatureStore (loaded by WoSignatureHost in the tabs).
  const signatureEntry = useWoSignatureEntry(sono);
  const signatureApplies = SIGNATURE_STAGES.some(stage => isStageRequired(signatureEntry?.settings, stage.key));
  const signatureMissing = !isGeneralLockdown && selectSignatureMissing(signatureEntry) === true;
  const openRequiredSignature = useCallback(() => {
    const stage = signatureEntry?.requiredStage || SIGNATURE_STAGES[0].key;
    useWoSignatureStore.getState().openWoSignature(sono, stage);
  }, [sono, signatureEntry?.requiredStage]);

  const [WoTechinicians, setWoTechinicians,] = useState([]);
  // Call type name and work order type description, looked up below.
  const [callTypeName, setCallTypeName] = useState('');
  const [woTypeDescription, setWoTypeDescription] = useState('');
  // How many left info values sit in the column beside the right values (see
  // infoLeftBeside), the measured layout it is chosen from, and the counts a
  // value has been moved out of for the current values.
  const [infoBeside, setInfoBeside] = useState({ signature: '', count: 0 });
  const infoLayout = useRef({ left: 0, right: 0, tops: {} });
  const infoMovedOutCounts = useRef({ signature: '', counts: new Set() });
  // Info block width and each value's single-line size (see infoColumnWidths).
  const [infoRowWidth, setInfoRowWidth] = useState(0);
  const [infoNaturalSizes, setInfoNaturalSizes] = useState({});

  const woDetails = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId],
    shallow
  );
  // The work order only carries the call type code; the name comes from the
  // local call_type table, shown as "code - name" like CreateWorkOrderUi.
  const callTypeCode = woDetails?.call_type_code?.toString().trim() ?? '';
  useEffect(() => {
    setCallTypeName('');
    if (!callTypeCode) return;
    db.transaction(tx => {
      tx.executeSql(
        'SELECT call_type_name FROM call_type WHERE TRIM(call_type_code) = ? LIMIT 1',
        [callTypeCode],
        (_, { rows }) => setCallTypeName(rows.length > 0 ? rows.item(0)?.call_type_name?.trim() || '' : ''),
        () => setCallTypeName(''),
      );
    });
  }, [callTypeCode]);

  // Same for the work order type: description from the local work_order_type table.
  const woTypeCode = woDetails?.work_order_type?.toString().trim() ?? '';
  useEffect(() => {
    setWoTypeDescription('');
    if (!woTypeCode) return;
    db.transaction(tx => {
      tx.executeSql(
        'SELECT work_order_type_description FROM work_order_type WHERE TRIM(work_order_type_code) = ? LIMIT 1',
        [woTypeCode],
        (_, { rows }) => setWoTypeDescription(rows.length > 0 ? rows.item(0)?.work_order_type_description?.trim() || '' : ''),
        () => setWoTypeDescription(''),
      );
    });
  }, [woTypeCode]);

  const isRecentViewExist = useWorkOrderListStore(state => state.workOrdersById[assignmentId]?.isRecentViewExist, shallow);
  const updateWorkOrderField = useWorkOrderListStore(state => state.updateWorkOrderField);
  const showHideFields = useWorkOrderDetailsStore(state => state.showHideFields);
  const TechData = useAssignmentTechnicians(assignmentId);

    
    const customerData = useAssignmentCustomer(assignmentId);

        const scheduledTime = Array.isArray(TechData)
      ? TechData[0]?.scheduled_time
      : TechData?.scheduled_time || '';
    const tagsById = useAssignmentTags(assignmentId);
      const upsertTagById = useWorkOrderListStore((state) => state.upsertTagById);
      const deleteTagById = useWorkOrderListStore((state) => state.deleteTagById);
    const scheduledDate = Array.isArray(TechData)
      ? TechData[0]?.scheduled
      : TechData?.scheduled || '';

    const avatariconSizeValue = 28;
    const iconSizeValue = 24;
    const orientation = HandleModeChange();
    const rightViewRef = useRef(null);
    const tagsViewRef = useRef(null);
    const reasonViewRef = useRef(null);
    const descViewRef = useRef(null);
    const [ColorModalVisible, setColorModalVisible] = useState(false);
    const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
        useState(false);
    const [TechnicianModalVisible, setTechnicianModalVisible] =
        useState(false);
    const [techName, setTechName] = useState('');
    const [techCode, setTechCode] = useState('');
    const [techPhone, setTechPhone] = useState('');
      const [DeleteTagModalVisible, setDeleteTagModalVisible] =
        useState(false);
      const [DeleteTag, SetDeleteTag] = useState({});

    const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);
    const [equipmentId, setEquipmentId] = useState('');
    const [serviceId, setServiceId] = useState('');
    const [workflowId, setWorkflowId] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);

    const [rightEndY, setRightEndY] = useState(0);
    const [tagsStartY, setTagsStartY] = useState(0);
    const [reasonStartY, setReasonStartY] = useState(0);
    const [descStartY, setDescStartY] = useState(0);
    const [expanded, setExpanded] = useState(false);
    const [showDots, setShowDots] = useState(false);
    const containerWidth =
        tagsStartY <= rightEndY - 1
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

    const scrollWidth = containerWidth * 0.8;
    const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
    const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);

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

    const mapUrl = fullAddress ? `${mapsNavigation?.locationUrl}${encodeURIComponent(fullAddress)}` : null;
    const iconColor = mapUrl ? Colors.black : '#f0eeed';

    const handleOpenMap = () => {
      openMapWithDestination(fullAddress);
    };

  const visibleFields = useMemo(() => {
    const map = {};

    showHideFields?.forEach(field => {
      map[field.master_field] = field.view;
    });

    return map;
  }, [showHideFields]);

  // Labels come from the work-order field setup (same source as Create Work
  // Order), so an org that renames e.g. "reason" sees its own label here.
  const fieldLabels = useMemo(() => {
    const format = (fieldName, defaultLabel) =>
      getFieldLabel(fieldName, defaultLabel, showHideFields)
        ?.replace(/_/g, ' ')
        ?.replace(/\b\w/g, c => c.toUpperCase());
    return {
      reason: format(ORIGINALWOMASTERFIELDS.WOREASON, 'Reason'),
      description: format(ORIGINALWOMASTERFIELDS.WODESCRIPTION, 'Description'),
      workComment: format(ORIGINALWOMASTERFIELDS.WOCOMMENT, 'Work Comment'),
      billComment: format(ORIGINALWOMASTERFIELDS.BILLCOMMENT, 'Bill Comment'),
    };
  }, [showHideFields]);

  // Generic master_field-keyed role-permission lookup, ANDed onto the existing
  // non-role showHideFields visibility above (same pattern as EquipmentInfo.js).
  const canViewWoAddressField = getRolePermission('workOrders.details.fields.address.view');
  const fieldViewPermissionsByMasterField = {
    [ORIGINALWOMASTERFIELDS.WORKORDERNAME]: getRolePermission('workOrders.details.fields.name.view'),
    [ORIGINALWOMASTERFIELDS.WOREASON]: getRolePermission('workOrders.details.fields.reason.view'),
    [ORIGINALWOMASTERFIELDS.WODESCRIPTION]: getRolePermission('workOrders.details.fields.description.view'),
    [ORIGINALWOMASTERFIELDS.WOTYPE]: getRolePermission('workOrders.details.fields.work_order_type.view'),
    [ORIGINALWOMASTERFIELDS.CALLTYPECODE]: getRolePermission('workOrders.details.fields.call_type_code.view'),
    [ORIGINALWOMASTERFIELDS.WODATE]: getRolePermission('workOrders.details.fields.work_order_date.view'),
    [ORIGINALWOMASTERFIELDS.WOTECHNICIAN]: getRolePermission('workOrders.details.fields.technician_code.view'),
    [ORIGINALWOMASTERFIELDS.WOCOMMENT]: getRolePermission('workOrders.details.fields.work_comment.view'),
    [ORIGINALWOMASTERFIELDS.BILLCOMMENT]: getRolePermission('workOrders.details.fields.bill_comment.view'),
    [ORIGINALWOMASTERFIELDS.CUSTOMERNAME]: getRolePermission('workOrders.details.fields.customer_name.view'),
  };
  const isFieldRoleVisible = fieldName => fieldViewPermissionsByMasterField[fieldName] ?? true;

  const canViewWoEmailPhone = getRolePermission('workOrders.details.fields.email_id.view') ?? true;
  const canViewCustomerTelephone = getRolePermission('workOrders.details.fields.telephone.view') ?? true;
  const canViewCommunication = getRolePermission('communication.view');
  // Reactive so the icon appears once permissions finish loading after first paint.
  const canViewTimeLog = useRolePermission(TIME_LOG_VIEW_PERMISSION);
  const canCreateWoDetailsTag = getRolePermission('workOrders.details.tags.create');
  const canDeleteWoDetailsTag = getRolePermission('workOrders.details.tags.delete');
  // Sponsor's name for the tags node (e.g. "Additional Info"): details node first, then the list node.
  const nt = useNodeText();
  const addTagLabel = nt('workOrders.details.tags', nt('workOrders.list.tags', 'Add Tag'));

  const isCustomerNameVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.CUSTOMERNAME] &&
    isFieldRoleVisible(ORIGINALWOMASTERFIELDS.CUSTOMERNAME) &&
    !!customerData?.name;
  const isWoNameVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WORKORDERNAME] &&
    isFieldRoleVisible(ORIGINALWOMASTERFIELDS.WORKORDERNAME) &&
    !!woDetails?.name;
  const isAddressVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.ADDRESS] &&
    canViewWoAddressField &&
    !!woDetails?.woAdress;
  const isReasonVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WOREASON] &&
    isFieldRoleVisible(ORIGINALWOMASTERFIELDS.WOREASON) &&
    !!woDetails?.reason?.length;
  const isDescriptionVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WODESCRIPTION] &&
    isFieldRoleVisible(ORIGINALWOMASTERFIELDS.WODESCRIPTION) &&
    !!woDetails?.description?.length;
  const shouldShowWorkOrderType =
    visibleFields[ORIGINALWOMASTERFIELDS.WOTYPE] &&
    isFieldRoleVisible(ORIGINALWOMASTERFIELDS.WOTYPE) &&
    !!woDetails?.work_order_type;
  const shouldShowCallType =
    visibleFields[ORIGINALWOMASTERFIELDS.CALLTYPECODE] &&
    isFieldRoleVisible(ORIGINALWOMASTERFIELDS.CALLTYPECODE) &&
    !!woDetails?.call_type_code;
  const isScheduledVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WODATE] &&
    isFieldRoleVisible(ORIGINALWOMASTERFIELDS.WODATE) &&
    !!scheduledDate;
  const isScheduledTimeVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WOTIME] &&
    !!scheduledTime;
  const isTechnicianVisible = visibleFields[
    ORIGINALWOMASTERFIELDS.WOTECHNICIAN
  ] && isFieldRoleVisible(ORIGINALWOMASTERFIELDS.WOTECHNICIAN);
  const isWoCommentVisible = visibleFields[
    ORIGINALWOMASTERFIELDS.WOCOMMENT] &&
    isFieldRoleVisible(ORIGINALWOMASTERFIELDS.WOCOMMENT) &&
    !!woDetails?.work_comment;
  const isBillCommentVisible = visibleFields[ORIGINALWOMASTERFIELDS.BILLCOMMENT] &&
    isFieldRoleVisible(ORIGINALWOMASTERFIELDS.BILLCOMMENT) &&
    !!woDetails?.bill_comment;

    const navigateToCommuncation = () => {
        // Navigation.navigate(BOTTOM_TAB_NAVIGATION, {
        //     screen: Strings.COMMUNICATION,
        //     params: {
        //         ConArr: [],
        //         sono: sono,
        //     },
        // })
    }

  const navigateToTimeSheet = () => {
    SubNavigation({
      to: LABORTIMESHEET,
      params: {
        sono: sono,
        assignmentId: assignmentId,
        // custNo: custNo,
        // customerName: customerName,
        // action: Strings.WORKORDERNOTE,
        // navFalsey: true,
        // isDetailsNotes: true,
        // interface_number: route?.params?.interfacenumber ? route?.params?.interfacenumber : sono,
        // on_Press: Strings.WONOTES,
      },
      navigation: navigation,
    });
  }

    const infoPhone = String(woDetails?.telephone || customerData?.phone || '').replace(/\D/g, '');

    const phoneLink = () => {
        const phone = infoPhone;
        const prefix = callingCode ? `+${callingCode}` : '';
        Linking.openURL(`tel:${prefix}${phone}`);
    }
    const mapUrlHandler = () => {
        Linking.openURL(mapUrl)
    }
    const memoryBoardToggleHandler = () => {
        setMemoryBoardPreview(!MemoryBoardPreview);
        setSelectedItem({
            ...woDetails,
            type: 'WORKORDER',
        });

    }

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

    const addMemoryBoardHandler = () => {
        setAddMemoryBoardModalVisible(true);
    }

  const saveMemoryBoardCallBack = useCallback(() => {
    updateWorkOrderField(assignmentId, 'isRecentViewExist', true);
  }, [assignmentId, updateWorkOrderField]);

  const removeMemoryItem = useCallback(() => {
    updateWorkOrderField(assignmentId, 'isRecentViewExist', false);
  }, [assignmentId, updateWorkOrderField]);

  const addTagHandler = () => {
    if (!canCreateWoDetailsTag) return;
    setServiceId(sono);
    setColorModalVisible(true);
  }

      const handlerLongClick = tag => {
    if (!canDeleteWoDetailsTag) return;
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

    const handleNewTagPush = async tag => {
        upsertTagById(tag, sono);
        setServiceId('');
    };

      const deleteTag = value => {
        if (!canDeleteWoDetailsTag) return;
        const tagId = value?.id
          ? MathTruncHandler(value?.id)
          : MathTruncHandler(value?.tag_id);
          deleteTagById(tagId, sono);
      };

    const handleClearAction = () => {
        setServiceId('');
        setEquipmentId('');
        setWorkflowId('');
    };

    const expandImagesHandler = () => {
        setExpanded(true)
    }
    const collapseImagesHandler = () => {
        setExpanded(false)
    }

  const deleteTechFormDetails = async () => {
    const deletedTech = WoTechinicians.filter(item => item.technician_code != techCode);
    setWoTechinicians(deletedTech);
    setTechnicianModalVisible(false);
    await deleteWoAssignment(techCode, MathTruncStringHandler(sono));
    const remainingTechCodes = deletedTech.map(item => item?.technician_code);
    const existingUuid = await getUUidBasedOnId('work_order', 'work_order_id', MathTruncStringHandler(sono));
    await pruneTechnicianCodesInPendingTransactions(existingUuid, remainingTechCodes);
    await saveTechChangesToApi(remainingTechCodes);
  };

    const handleTechnicianModal = (item) => {
        setTechnicianModalVisible(true);
        setTechName(item?.name);
        setTechCode(item?.technician_code);
        setTechPhone(item?.phone);
    }

  const measure = () => {
    rightViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
      setRightEndY(pageY + height);
    });

    tagsViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
      setTagsStartY(pageY);
    });

    reasonViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
      setReasonStartY(pageY);
    });

    descViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
      setDescStartY(pageY);
    });

  };

  const wolinkedTechs = useCallback(async () => {
    const uniqueTechData = Object.values(
      TechData.reduce((acc, item) => {
        acc[item.technician_code] = item;
        return acc;
      }, {})
    );
    const wotechs = await Promise.all(
      uniqueTechData?.map(async item => {
        const technicianId = item?.technician_code;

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
      }),
    );

    return wotechs.filter(tech => tech !== null);
  }, [TechData]);

    const getAllTechnicians = async () => {
      try {
        const technicians = await wolinkedTechs();
        setWoTechinicians(technicians);
      } catch (error) {
        console.error('Error fetching technicians:', error);
      }
    };

  useLayoutEffect(() => {
    measure();
  }, []);

  // Re-runs when a preview's downloaded assignment is swapped in, or when the work order's
  // technicians change (e.g. added from another device and synced over the socket).
  // Keyed on the codes, not TechData: that array is rebuilt whenever any work order in the
  // store changes. getAllTechnicians is recreated every render; listing it would refetch
  // on every render.
  const techCodesKey = useMemo(
    () => [...new Set((TechData || []).map(t => t?.technician_code).filter(Boolean))].sort().join(','),
    [TechData],
  );
  useEffect(() => {
    getAllTechnicians();
  }, [assignmentId, techCodesKey]);

  const addTagButton = canCreateWoDetailsTag ? (
    <Pressable
     testID={work_order_test_ids.work_order_tag_add_button}
     accessible={true}
     accessibilityLabel={work_order_test_ids.work_order_tag_add_button}
      onPress={addTagHandler}
    >
      <AddTagFace label={addTagLabel} style={styles.addTagView} textStyle={styles.tagText(fontSize)} />
    </Pressable>
  ) : null;

  const saveTechChangesToApi = useCallback(async (techCodes) => {
    const uuid = await generateUuidV32();
    const existingUuid = await getUUidBasedOnId('work_order', 'work_order_id', MathTruncStringHandler(sono));

    const formattedScheduledDate = scheduledDate
      ? moment(scheduledDate, 'YYYY-MM-DD').format('YYYY-MM-DD')
      : '';
    const formattedScheduledTime = scheduledTime
      ? moment(scheduledTime, ['HH:mm:ss', 'hh:mm A', 'hh:mm a']).format('HH:mm')
      : '';

    const woRow = await new Promise(resolve => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM work_order WHERE work_order_id IN (?, ?)',
          idVariants(sono),
          (_, { rows }) => resolve(rows.length > 0 ? rows.item(0) : {}),
          () => resolve({}),
        );
      });
    });

    const workorderPreferences = useAuthStore.getState().preferences.work_order;
    const additionalFieldsObj = (workorderPreferences || [])
      .filter(p => p?.additional)
      .reduce((acc, field) => {
        acc[field.master_field] = woRow[field.master_field] ?? '';
        return acc;
      }, {});

    const saveObj = {
      ...additionalFieldsObj,
      customer_id: woRow?.customer_id || customerData?.id || 0,
      technician_code: techCodes,
      work_order_id: MathTruncStringHandler(sono),
      status: woDetails?.status || '',
      name: woDetails?.name || '',
      note: '',
      call_type_code: woDetails?.call_type_code || '',
      address: woDetails?.woAdress?.street_1 || '',
      city: woDetails?.woAdress?.city || '',
      state: woDetails?.woAdress?.state || '',
      zip_code: woDetails?.woAdress?.zip || '',
      country: woDetails?.woAdress?.country || '',
      reason: woDetails?.reason || '',
      scheduled: formattedScheduledDate,
      scheduled_time: formattedScheduledTime,
      description: woDetails?.description || '',
      contact_id: woDetails?.contact_id || 0,
      uuid_id: existingUuid || uuid,
      show_on_grid: true,
      work_order_type: woDetails?.work_order_type || '',
      browse_type: woRow?.browse_type || '',
      work_comment: woDetails?.work_comment || '',
      bill_comment: woDetails?.bill_comment || '',
      email_id: woRow?.email_id || woDetails?.email_id || '',
      isDuplicate: 0,
    };

    const fakeRoute = {
      params: {
        type: 'Edit',
        sono: MathTruncStringHandler(sono),
        assignmentId: assignmentId,
      },
    };

    try {
      const res = await createWorkOrderasync(saveObj, uuid, fakeRoute);
      await insertSingleAssignmentWithDetails(res?.data);
    } catch (error) {
      console.error('Error saving technician changes:', error);
    }
  }, [sono, assignmentId, woDetails, scheduledDate, scheduledTime, customerData]);

  const getTechFromStorage = useCallback(async (items) => {
    setWoTechinicians(items);
    const techCodes = items.map(item => item?.technician_code);
    await saveTechChangesToApi(techCodes);
  }, [saveTechChangesToApi]);

  const handleAllTechnicians = () => {
    const currentTechCodes = Array.isArray(WoTechinicians)
      ? [...new Set(WoTechinicians.map(t => t.technician_code))]
      : [];

    SubNavigation({
      to: 'AllTechnicians',
      navigation: navigation,
      params: {
        getTechFromStorage,
        workOrderData: {
          technician_code: currentTechCodes,
          work_order_id: MathTruncStringHandler(sono),
        },
      },
    });
  };

  // Left and right values of the info block, paired into rows by position.
  const infoLeftItems = [
    isWoNameVisible && { key: 'woName', text: `${woDetails?.name}` },
    // Shown only when customerData has a name, so fall back to it while the prop is empty.
    isCustomerNameVisible && { key: 'customerName', text: String(customerName || customerData.name) },
    canViewCustomerTelephone && infoPhone && {
      key: 'phone',
      text: `${callingCode ? `+${callingCode} ` : ''}${infoPhone.replace(
        /(\d{3})(\d{3})(\d{4})/,
        (_, areaCode, prefix, lineNumber) => `${areaCode}-${prefix}-${lineNumber}`,
      )}`,
    },
    canViewWoEmailPhone && woDetails?.email_id && { key: 'email', text: woDetails.email_id },
    isAddressVisible && woDetails?.woAdress && {
      key: 'address',
      text: [
        woDetails?.woAdress?.street_1,
        woDetails?.woAdress?.city,
        woDetails?.woAdress?.state,
        woDetails?.woAdress?.country,
        woDetails?.woAdress?.zip,
      ]
        .filter(Boolean)
        .join(', '),
      textStyle: [
        WoDetailsStyles.servicetypeTextstreet(fontSize),
        { flexShrink: 1, flexWrap: 'wrap' },
      ],
    },
  ].filter(Boolean);

  const infoRightItems = [
    shouldShowWorkOrderType && {
      key: 'woType',
      text: woTypeDescription ? `${woTypeCode} - ${woTypeDescription}` : woTypeCode,
      code: woTypeCode,
      description: woTypeDescription,
    },
    shouldShowCallType && {
      key: 'callType',
      text: callTypeName ? `${callTypeCode} - ${callTypeName}` : callTypeCode,
      code: callTypeCode,
      description: callTypeName,
    },
    isScheduledVisible && { key: 'date', text: formatViewDate(scheduledDate) },
    isScheduledTimeVisible && {
      key: 'time',
      text: moment(scheduledTime, 'HH:mm:ss').local().format('h:mm A').replace(':00', ''),
    },
  ].filter(Boolean);

  const leftTextStyle = WoDetailsStyles.servicetypeText(fontSize);
  const rightTextStyle = [leftTextStyle, { flexShrink: 1, textAlign: 'right' }];
  const renderInfoText = (item, textStyle, onLayout) => (
    <View key={item.key} onLayout={onLayout} style={WoDetailsStyles.servicedateView}>
      <Text style={item.textStyle ?? textStyle}>
        {item.description ? (
          <>
            {item.code}
            {/* Description in smaller bold gray after the code; the measuring layer renders it the same way. */}
            <Text style={styles.infoDescriptionText}>{` - ${item.description}`}</Text>
          </>
        ) : (
          item.text
        )}
      </Text>
    </View>
  );


  const infoSignature = JSON.stringify([
    infoLeftItems.map(item => item.text),
    infoRightItems.map(item => item.text),
  ]);
  const infoBesideCount = Math.min(
    infoLeftItems.length,
    infoBeside.signature === infoSignature ? infoBeside.count : infoRightItems.length,
  );
  const infoLeftBeside = infoLeftItems.slice(0, infoBesideCount);
  const infoLeftBelow = infoLeftItems.slice(infoBesideCount);
  const longestText = items => Math.max(0, ...items.map(item => item.text.length));
  const infoLeftIsShorter =
    infoLeftBeside.length > 0 && longestText(infoLeftBeside) <= longestText(infoRightItems);


  const infoColumnWidths = (() => {
    const rightPadding = 8;
    const sized = items => items.map(item => ({ item, size: infoNaturalSizes[item.key] }));
    const left = sized(infoLeftBeside);
    const right = sized(infoRightItems);
    // A size as wide as the measuring layer was not sized to its text: don't trust it.
    const unmeasured = ({ size }) => !size || size.width >= styles.infoMeasureLayer.width - 1;
    if (!infoRowWidth || !left.length || [...left, ...right].some(unmeasured)) {
      return null;
    }
    // Wraps a value word by word at `width`, counting each character at the
    // value's average measured width (plus 5% for uneven letters), and returns
    // its line count and widest line.
    const wrap = ({ item, size }, width) => {
      const charWidth = (size.width / Math.max(item.text.length, 1)) * 1.05;
      // A column with no room for even one character (a very narrow row) would
      // never finish breaking words below: count one character per line, so
      // that split loses to every other.
      if (width <= 0 || width < charWidth) {
        return { lineCount: Math.max(item.text.length, 1), widest: Math.max(width, 0) };
      }
      let lineCount = 1;
      let line = 0;
      let widest = 0;
      item.text.split(' ').forEach(word => {
        const wordWidth = word.length * charWidth;
        if (line > 0 && line + charWidth + wordWidth > width) {
          lineCount += 1;
          line = 0;
        }
        line += (line > 0 ? charWidth : 0) + wordWidth;
        // A word wider than the column breaks across lines.
        while (line > width) {
          lineCount += 1;
          line -= width;
          widest = width;
        }
        widest = Math.max(widest, line);
      });
      return { lineCount, widest };
    };
    const columnHeight = (entries, width) =>
      entries.reduce((sum, entry) => sum + wrap(entry, width).lineCount * entry.size.height, 0);
    const minWidth = infoRowWidth * 0.3;
    const maxWidth = infoRowWidth * 0.7;
    const candidates = [
      Math.max(...left.map(({ size }) => size.width)),
      infoRowWidth - rightPadding - Math.max(...right.map(({ size }) => size.width)),
    ];
    for (let fraction = 0.3; fraction <= 0.7; fraction += 0.025) {
      candidates.push(infoRowWidth * fraction);
    }
    let best = null;
    candidates.forEach(candidate => {
      const leftWidth = Math.round(Math.min(maxWidth, Math.max(minWidth, candidate)));
      const leftHeight = columnHeight(left, leftWidth);
      const rightHeight = columnHeight(right, infoRowWidth - leftWidth - rightPadding);
      const tallest = Math.max(leftHeight, rightHeight);
      const total = leftHeight + rightHeight;
      if (!best || total < best.total - 0.5 || (total <= best.total + 0.5 && tallest < best.tallest - 0.5)) {
        best = { leftWidth, tallest, total };
      }
    });
    const widestLeftLine = Math.max(...left.map(entry => wrap(entry, best.leftWidth).widest));
    const leftWidth = Math.min(best.leftWidth, Math.ceil(widestLeftLine) + 2);
    return { leftWidth, rightWidth: infoRowWidth - leftWidth };
  })();
  const onInfoRowLayout = event => {
    const { width } = event.nativeEvent.layout;
    setInfoRowWidth(prev => (Math.abs(prev - width) < 0.5 ? prev : width));
  };
  const onInfoNaturalLayout = key => event => {
    const { width, height } = event.nativeEvent.layout;
    setInfoNaturalSizes(prev =>
      prev[key] && Math.abs(prev[key].width - width) < 0.5 && Math.abs(prev[key].height - height) < 0.5
        ? prev
        : { ...prev, [key]: { width, height } },
    );
  };

  const adjustInfoBesideCount = () => {
    const { left, right, tops } = infoLayout.current;
    if (!left || !right) return;
    let next = infoBesideCount;
    const firstBelow = infoLeftBeside.findIndex(
      // Within 2px of the bottom counts as below (layout rounding).
      (item, index) => index > 0 && tops[item.key] >= right - 2,
    );
    if (firstBelow > 0) {
      next = firstBelow;
    } else if (
      infoBesideCount < infoLeftItems.length &&
      // Room for at least half a line (average left value height).
      right - left >= left / Math.max(infoBesideCount, 1) / 2
    ) {
      next = infoBesideCount + 1;
    }
    if (next === infoBesideCount) return;
    const movedOut = infoMovedOutCounts.current;
    if (movedOut.signature !== infoSignature) {
      movedOut.signature = infoSignature;
      movedOut.counts = new Set();
    }
    if (next < infoBesideCount) {
      movedOut.counts.add(infoBesideCount);
    } else if (movedOut.counts.has(next)) {
      return;
    }
    setInfoBeside({ signature: infoSignature, count: next });
  };
  const onInfoLeftLayout = event => {
    infoLayout.current.left = event.nativeEvent.layout.height;
    adjustInfoBesideCount();
  };
  const onInfoRightLayout = event => {
    infoLayout.current.right = event.nativeEvent.layout.height;
    adjustInfoBesideCount();
  };
  const onInfoLeftItemLayout = key => event => {
    infoLayout.current.tops[key] = event.nativeEvent.layout.y;
    adjustInfoBesideCount();
  };
    return (
      <>
        <Collapse
          key={`info-${collapseStates[Strings.WODETAILSDETAILS]}`}
          isExpanded={!collapseStates[Strings.WODETAILSDETAILS]}
          onToggle={() => toggleCollapse(Strings.WODETAILSDETAILS)}>
          <CollapseHeader>
            <Pressable
              testID={work_order_test_ids.work_order_details_info_toggle}
              // Not accessible: it wraps the header's own icon buttons, and an accessible
              // container hides its children (and their testIDs) from iOS automation.
              accessible={false}
              accessibilityLabel={work_order_test_ids.work_order_details_info_toggle}
              onPress={() => (isReadOnly ? onReadOnlyPress?.() : toggleCollapse(Strings.WODETAILSDETAILS))}
              style={WoDetailsStyles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.DetailsStyles}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <View style={WoDetailsStyles.mainSub}>
                      <ClipBoardIcon
                        height={iconSizeValue}
                        width={iconSizeValue}
                      />
                    </View>

                    <View>
                      <Text style={WoDetailsStyles.headerTextStyle2(fontSize)}>
                        {nt('workOrders.details.tabs.info', 'Info')}
                      </Text>
                    </View>
                  </View>

                  <View style={WoDetailsStyles.servicedatenewView}>

                  {subscribedPackages?.hasVisualTechLabor && canViewTimeLog && (
                    <View>
                      <Pressable
                        testID={work_order_test_ids.work_order_details_timesheet_icon}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_details_timesheet_icon}
                        onPress={isReadOnly || signatureMissing ? onReadOnlyPress : navigateToTimeSheet}
                        style={WoDetailsStyles.touchWrapperIcons}
                        // hitSlop={10}
                      >
                          <SvgTint color={themeColors.bodyText} surface={themeColors.body}>
                            <TimeLogIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                              style={{ color: iconColor }}
                            />
                          </SvgTint>
                      </Pressable>
                    </View>
                  )}
                  {signatureApplies && signatureMissing && (
                    <Pressable
                      testID={work_order_test_ids.work_order_details_signature_icon}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_details_signature_icon}
                      onPress={openRequiredSignature}
                      disabled={isGeneralLockdown}
                      style={WoDetailsStyles.touchWrapperIcons}
                      hitSlop={10}
                    >
                      <SignatureIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={{ color: Colors.requiredRed }}
                      />
                    </Pressable>
                  )}
                    <Pressable
                      onPress={isReadOnly ? onReadOnlyPress : handleOpenMap}
                      disabled={!isReadOnly && !fullAddress}
                         style={WoDetailsStyles.touchWrapperIcons}
                      hitSlop={{ top: 10, bottom: 10, left: 0, right: 0 }}
                      testID={work_order_test_ids.work_order_details_location_icon}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_details_location_icon}
                    >
                   
                        <LocationIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                          style={{ color: iconColor }}
                        />
                   
                    </Pressable>

                    {subscribedPackages?.hasCommunications &&
                      canViewCustomerTelephone &&
                      !!infoPhone && (
                        <View>
                          <Pressable
                            testID={work_order_test_ids.work_order_details_phone_icon}
                            accessible={true}
                            accessibilityLabel={work_order_test_ids.work_order_details_phone_icon}
                            onPress={isReadOnly ? onReadOnlyPress : phoneLink}
                            style={WoDetailsStyles.touchWrapperIcons}
                            hitSlop={10}
                          >
                            <PhoneIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                              style={{ color: Colors.black }}
                            />
                          </Pressable>
                        </View>
                      )}
                    {subscribedPackages?.hasCommunications && canViewCommunication && (
                      <View>
                        <Pressable
                          testID={work_order_test_ids.work_order_details_chat_icon}
                          accessible={true}
                          accessibilityLabel={work_order_test_ids.work_order_details_chat_icon}
                          onPress={isReadOnly ? onReadOnlyPress : navigateToCommuncation}
                          style={WoDetailsStyles.touchWrapperIcons}
                          hitSlop={10}
                        >
                          <ChatIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                            style={{ color: Colors.black }}
                          />
                        </Pressable>
                      </View>
                    )}
                    {isRecentViewExist ? (
                      <Pressable
                        testID={work_order_test_ids.work_order_details_blue_memory_board}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_details_blue_memory_board}
                        onPress={memoryBoardToggleHandler}
                        disabled={isGeneralLockdown}
                          style={WoDetailsStyles.touchWrapperIcons}>
                        <BlueMemoryBoardIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </Pressable>
                    ) : (
                      <Pressable
                        testID={work_order_test_ids.work_order_details_memory_board}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_details_memory_board}
                        onPress={addMemoryBoardHandler}
                        disabled={isGeneralLockdown}
                           style={WoDetailsStyles.touchWrapperIcons}>
                        <MemoryBoardIcon
                          // style={{ marginRight: 5 }}
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </Pressable>
                    )}
                  </View>
                </View>
              </View>
            </Pressable>
          </CollapseHeader>
          <CollapseBody>
          <View style={{ position: 'relative' }}>
          <View pointerEvents={isReadOnly ? 'none' : 'auto'}>
            <View onLayout={onInfoRowLayout}>
              {/* Hidden: every value on one line, to measure its natural size. */}
              <View pointerEvents="none" style={styles.infoMeasureLayer}>
                {infoLeftItems.map(item => (
                  <View key={item.key} onLayout={onInfoNaturalLayout(item.key)} style={styles.infoMeasureItem}>
                    {renderInfoText(item, leftTextStyle)}
                  </View>
                ))}
                {/* Measured left-aligned: Android sizes right-aligned text to the
                    full space it is given, not to the text. */}
                {infoRightItems.map(item => (
                  <View key={item.key} onLayout={onInfoNaturalLayout(item.key)} style={styles.infoMeasureItem}>
                    {renderInfoText(item, leftTextStyle)}
                  </View>
                ))}
              </View>
              {infoRightItems.length > 0 && (
                <View style={styles.infoRow}>
                  <View
                    onLayout={onInfoLeftLayout}
                    style={
                      infoColumnWidths
                        ? { width: infoColumnWidths.leftWidth }
                        : infoLeftIsShorter
                          ? styles.infoNaturalCell
                          : styles.infoFillCell
                    }>
                    {infoLeftBeside.map(item =>
                      renderInfoText(item, leftTextStyle, onInfoLeftItemLayout(item.key)),
                    )}
                  </View>
                  <View
                    onLayout={onInfoRightLayout}
                    style={[
                      infoColumnWidths
                        ? { width: infoColumnWidths.rightWidth }
                        : infoLeftIsShorter
                          ? styles.infoFillCell
                          : styles.infoNaturalCell,
                      styles.infoRightCell,
                    ]}>
                    {infoRightItems.map(item => renderInfoText(item, rightTextStyle))}
                  </View>
                </View>
              )}
              {infoLeftBelow.map(item => renderInfoText(item, leftTextStyle))}
            </View>

            <WoSignatureThumbnails
              sono={sono}
              signedByName={customerName || customerData?.name}
              isWoCompleted={isWoCompleted}
            />

            <View style={WoDetailsStyles.servicedateView}>
              <DynamicTagRow
                tags={tagsById}
                expanded={expanded}
                setExpanded={setExpanded}
                showDots={showDots}
                setShowDots={setShowDots}
                scrollWidth={scrollWidth}
                iconStyle={Workorderstyles.iconHorizontal}
                onLongPressTag={handlerLongClick}
                leadingComponent={addTagButton}
              />
            </View>

            {isReasonVisible && (
              <View style={WoDetailsStyles.servicedateView}>
                <View
                  ref={reasonViewRef}
                  style={[
                    WoDetailsStyles.descriptionView,
                    {
                      width:
                        reasonStartY <= rightEndY - 1
                          ? orientation !== Varaitions.LANDSCAPE
                            ? WINDOWWIDTH - (33 / 100) * WINDOWWIDTH
                            : isTablet() ? WINDOWWIDTH * 1.4 : WINDOWWIDTH * 1.5
                          : orientation !== Varaitions.LANDSCAPE
                            ? WINDOWWIDTH - 2
                            : isTablet() ? WINDOWWIDTH * 1.6 : WINDOWWIDTH * 1.9,
                      // paddingRight: 5,
                    },
                  ]}>
                  <Text style={WoDetailsStyles.descView(fontSize)}>
                    {fieldLabels.reason} :
                    <Text style={WoDetailsStyles.servicetypeReasonText(
                      fontSize,
                    )}>
                      {' '}
                      {woDetails?.reason}
                    </Text>
                  </Text>
                </View>
              </View>
            )}
            {/* ................Descriptiom ,,,,,,,,,,,,,,,,*/}
            {isDescriptionVisible && (
              <View style={WoDetailsStyles.servicedateView}>
              <View
                ref={descViewRef}
                style={
                  WoDetailsStyles.descriptionText
                }>
                <View>
                  <Text  style={WoDetailsStyles.descView(fontSize)}>
                    {fieldLabels.description} :
                  </Text>
                </View>
                <View style={{ marginTop: 1, }}>
                  <Text style={WoDetailsStyles.servicetypeReasonText(
                    fontSize,
                  )}>
                    {' '}
                    {woDetails?.description}
                  </Text>
                </View>
              </View>
              </View>
            )}

            {isWoCommentVisible && (
              <View style={WoDetailsStyles.servicedateView}>
              <View style={WoDetailsStyles.descriptionText}>
                <Text style={styles.woBillHeadingText(fontSize)}>
                  {fieldLabels.workComment} :
                </Text>

                <View style={{ flexShrink: 1 }}>
                  <Text style={styles.woBillVaule(fontSize)}>
                    {' '}
                    {woDetails?.work_comment}
                  </Text>
                </View>
              </View>
              </View>
            )}

            {isBillCommentVisible && (
              <View style={WoDetailsStyles.servicedateView}>
              <View style={WoDetailsStyles.descriptionText}>
                <Text style={styles.woBillHeadingText(fontSize)}>
                  {fieldLabels.billComment} :
                </Text>
                <View style={{ flexShrink: 1 }}>
                  <Text style={styles.woBillVaule(fontSize)}>
                    {' '}
                    {woDetails?.bill_comment}
                  </Text>
                </View>
                </View>
              </View>
            )}

       

            {isTechnicianVisible && (
              <>
              <View style={styles.technicianHeaderView}>
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.descView(fontSize)}>
                    Technicians :
                  </Text>
                </View>
              <View>
                    <Pressable
                      testID={work_order_test_ids.work_order_details_add_technician}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_details_add_technician}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 5 }}
                      onPress={handleAllTechnicians}
                      style={WoDetailsStyles.touchWrapper}>
                      <AddTagFace
                        label={nt('workOrders.list.allTechnicians', 'Add Technician')}
                        style={styles.addTagView}
                        textStyle={styles.tagText(fontSize)}
                      />
                      
                    </Pressable>
                  </View>
              </View>

                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    width: '98%',
                    alignSelf: 'center',
                    // paddingHorizontal: scale(4),
                  }}>
                  {WoTechinicians.map((item) => (
                    <View key={item?.technician_code} style={WoDetailsStyles.techsView}>
                      <Pressable
                        testID={work_order_test_ids.work_order_details_technician_item(item?.technician_code)}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_details_technician_item(item?.technician_code)}
                        style={{ flexShrink: 1 }}
                        onPress={() => handleTechnicianModal(item)}>
                        <View style={WoDetailsStyles.techsborderView}>
                          <View style={styles.avatarMainView}>
                            <View style={styles.avatarSubView}>
                              {/* OLD: initials only.
                              <Surface color={Colors.tochableColor}>
                                <Avatar.Text
                                  size={avatariconSizeValue}
                                  label={getNameInitials(item?.name)}
                                  style={styles.avatar}
                                  labelStyle={styles.labelStyles}
                                />
                              </Surface> */}
                              {/* The photo when there is one; else the same grey initials circle. */}
                              <Surface color={Colors.tochableColor}>
                                <TechnicianAvatar
                                  technicianCode={item?.technician_code}
                                  initials={getNameInitials(item?.name)}
                                  size={avatariconSizeValue}
                                  initialsStyle={styles.avatar}
                                  labelStyle={styles.labelStyles}
                                />
                              </Surface>
                            </View>
                          </View>

                          <Text
                            numberOfLines={1}
                            style={WoDetailsStyles.WOtypeTxttech(fontSize)}>
                            {item?.name}
                          </Text>
                        </View>
                      </Pressable>
                    </View>
                  ))}
                </View>
              </>
            )}
          </View>
          {isReadOnly && (
            <Pressable
              testID={work_order_test_ids.work_order_details_info_body_readonly_overlay}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_details_info_body_readonly_overlay}
              style={StyleSheet.absoluteFillObject}
              onPress={onReadOnlyPress}
            />
          )}
          </View>
          </CollapseBody>
        </Collapse>

        {ColorModalVisible && (<ColorModal
          handlecolorModal={() => setColorModalVisible(false)}
          handleCloseModal={ColorModalVisible}
          navigation={navigation}
          serviceId={serviceId}
          equipmentId={equipmentId}
          workflowId={workflowId}
          onNewTagPush={handleNewTagPush}
          handleClearAction={handleClearAction}
          referenceType={notesTagsTypes.work_order}
        />)}

        {AddMemoryBoardModalVisible && (<AddMemoryBoardNote
          ModalVisible={() => setAddMemoryBoardModalVisible(false)}
          handleModal={AddMemoryBoardModalVisible}
          navigation={navigation}
          mBoardProps={{
            sono: woDetails?.id,
            custNo: customerData?.id,
            customerName: customerData?.name,
            customerDesc: woDetails?.description,
          }}
          setIsInMemoryBoardState={saveMemoryBoardCallBack}
        />)}

        {MemoryBoardPreview && (
          <MemoryBoardModalPreview
            ModalVisible={() => setMemoryBoardPreview(false)}
            handleModal={MemoryBoardPreview}
            navigation={navigation}
            preview={selectedItem}
            wodetails={true}
            removeItem={removeMemoryItem}
            mBoardProps={{
              sono: woDetails?.id,
              custNo: customerData?.id,
              customerName: customerData?.name,
            }}
            setIsInMemoryBoardState={removeMemoryItem}
          />
        )}
        {TechnicianModalVisible && (<TechnicianModal
          props={() => setTechnicianModalVisible(false)}
          deleteTechFormDetails={deleteTechFormDetails}
          props3={TechnicianModalVisible}
          technicianName={techName}
          techItem={WoTechinicians}
          selectedId={techCode}
          woId={sono}
          Phone={techPhone}
        />)}

        {DeleteTagModalVisible && (<DeleteTagModal
          handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
          handleDeleteTagCloseModal={DeleteTagModalVisible}
          navigation={navigation}
          tagname={DeleteTag}
          tagupdate={value => deleteTag(value)}
        />)}
      </>
    );
};

export default DetailInfoSection;

const styles = StyleSheet.create({
  // Info block columns: see infoColumnWidths (and infoLeftIsShorter until measured).
  infoMeasureLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 4000,
    opacity: 0,
    alignItems: 'flex-start',
  },
  infoMeasureItem: {
    alignSelf: 'flex-start',
  },
  infoRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'flex-start',
  },
  infoNaturalCell: {
    flexShrink: 0,
    maxWidth: '55%',
  },
  infoFillCell: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: '45%',
  },
  infoRightCell: {
    paddingLeft: 8,
    alignItems: 'flex-end',
  },
  infoDescriptionText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xs,
    color: Colors.gray6,
  },
  // Floors: the avatar grows with the icon size; a fixed 40 box let it
  // spill over the technician's name.
  avatarMainView: {
    minHeight: 40,
    minWidth: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  avatarSubView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  wocomment: { paddingHorizontal: 12, flexDirection: FlexProps.DIRECTIONROW, marginTop: 1 },
  labelStyles: { color: Colors.black },
  avatar: {
    backgroundColor: Colors.tochableColor,// customize color
    height: 30, width: 30,
    justifyContent: JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER
  },
  woBillHeadingText: fontSize => ({
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: Colors.black2,
  }),
  woBillVaule: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    letterSpacing: 0.5,
    color: Colors.black2,
  }),
  addTagView: {
  flexDirection: 'row',
  alignItems: 'center',
  alignSelf: 'flex-start',
  borderRadius: scale(20),
  backgroundColor: Colors.TXTINPT,
  padding:scale(2)
  },
  tagText: (fontSize) => ({
  color: 'black',
  fontSize: theme.fontSize.sm,
  fontFamily: theme.fontFamily.regular,
  textAlign: 'center',
  marginLeft: 4,
}),
  technicianHeaderView: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // "Add Technician" moves under the label instead of running off-screen.
    flexWrap: 'wrap',
    rowGap: 4,
  }
});