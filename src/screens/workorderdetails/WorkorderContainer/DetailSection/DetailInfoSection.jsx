import React, { memo, useLayoutEffect, useRef, useMemo, useState, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Pressable, ScrollView, Linking, Alert, Image } from 'react-native';
import {
    Collapse,
    CollapseHeader,
    CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import RNFS from 'react-native-fs';
import Avatar from '../../../../components/atoms/Avatar';
import ClipBoardIcon from '../../../../assets/Images/list.svg';
import EditPlusIcon from '../../../../assets/Images/EditPlus.svg';
import MemoryBoardIcon from '../../../../assets/Images/MemoryBoard.svg';
import ChatIcon from '../../../../assets/Images/chat.svg';
import TimeLogIcon from '../../../../assets/Images/TimeLog.svg';
import SignatureIcon from '../../../../assets/Images/signature.svg';
import PhoneIcon from '../../../../assets/Images/phone.svg';
import BlueMemoryBoardIcon from '../../../../assets/Images/BlueMemoryBoard.svg';
import LocationIcon from '../../../../assets/Images/location.svg';
import useWorkOrderDetailsStore from '../WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../WoDetailsStyles';
import {theme} from '../../../../theme';
import { alignProps, FlexProps, JustifyContentProps } from '../../../../utils/Values';
import { useFontSize } from '../../../../components/FontSizeContext';
import Navigation from '../../../../navigation/Navigation';
import { BOTTOM_TAB_NAVIGATION, LABORTIMESHEET, notesTagsTypes, ORIGINALWOMASTERFIELDS, Varaitions, WINDOWWIDTH } from '../../../../utils/constants';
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
import { getRolePermission } from '../../../../utils/rolePermissions';
import { getAttachmentsByReferenceIdAndType } from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { EventRegister } from 'react-native-event-listeners';
import EditPencilIcon from '../../../../assets/Images/EditPencil.svg';

const DetailInfoSection = memo(({ sono, assignmentId, customerName, navigation, subscribedPackages, onSignaturePress, onEditPreWorkSignature, onEditPostWorkSignature, isReadOnly, isWoCompleted, isGeneralLockdown, onReadOnlyPress, signatureApplies, signatureMissing, canResignPre, canResignPost }) => {
  
  if(!assignmentId)return null;
  
  const { fontSize } = useFontSize();
  const [callingCode, setCallingCode] = useState('');

  useEffect(() => {
    getSponsorCountry().then(sponsorCountry => {
      if (sponsorCountry?.callingCode) setCallingCode(sponsorCountry.callingCode);
    });
  }, []);

  const [preWorkSignature, setPreWorkSignature] = useState(null);
  const [postWorkSignature, setPostWorkSignature] = useState(null);

  const loadWoSignatures = useCallback(async () => {
    if (!sono) return;
    const woId = MathTruncStringHandler(sono);

    const loadLatest = async (referenceType, setter) => {
      try {
        const attachments = await getAttachmentsByReferenceIdAndType(woId, referenceType);
        const latest = [...(attachments || [])].sort(
          (a, b) => new Date(b.created_date) - new Date(a.created_date)
        )[0];
        // original_file_path holds the full signature; thumbnail_url is a small,
        // separately-generated preview crop — not suitable for showing the whole sign.
        const candidates = [
          latest?.original_file_path,
          latest?.file_path,
          latest?.local_file_path,
          latest?.thumbnail_url,
        ]
          .filter(Boolean)
          // Local paths come back bare (e.g. "/data/user/0/..."); Android's Image
          // loader needs an explicit scheme or it silently renders nothing.
          .map(rawUri => (/^(https?:|file:|content:|data:)/.test(rawUri) ? rawUri : `file://${rawUri}`))
          .filter((uri, index, list) => list.indexOf(uri) === index);
        const versioned = await Promise.all(candidates.map(async uri => {
          if (!uri.startsWith('file://')) return uri;
          const stat = await RNFS.stat(uri.slice(7).split('?')[0]).catch(() => null);
          return stat?.mtime ? `${uri}?v=${new Date(stat.mtime).getTime()}` : uri;
        }));
        setter(versioned.length ? { uri: versioned[0], fallbacks: versioned.slice(1) } : null);
      } catch (error) {
        console.error('Error loading work order signature:', error);
      }
    };

    await Promise.all([
      loadLatest(notesTagsTypes.work_order_pre_signature, setPreWorkSignature),
      loadLatest(notesTagsTypes.work_order_post_signature, setPostWorkSignature),
    ]);
  }, [sono]);

  useEffect(() => {
    loadWoSignatures();
  }, [loadWoSignatures]);

  const advanceSignatureUri = setter => setter(current =>
    current?.fallbacks?.length
      ? { uri: current.fallbacks[0], fallbacks: current.fallbacks.slice(1) }
      : current
  );

  // A signature saved from the gate flow (TopTabsNavigation) happens outside this
  // component's tree — pick it up without needing to leave and re-enter the screen.
  // Socket-synced signatures (SocketChanges.js) send the server's numeric
  // reference_id, so normalize both sides ("6116.0" vs 6116).
  useEffect(() => {
    const listener = EventRegister.addEventListener('WO_SIGNATURE_UPDATED', payload => {
      if (String(MathTruncStringHandler(payload?.sono)) === String(MathTruncStringHandler(sono))) loadWoSignatures();
    });
    return () => EventRegister.removeEventListener(listener);
  }, [sono, loadWoSignatures]);

  const [WoTechinicians, setWoTechinicians,] = useState([]);
  const woDetails = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId],
    shallow
  );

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
  const canCreateWoDetailsTag = getRolePermission('workOrders.details.tags.create');
  const canDeleteWoDetailsTag = getRolePermission('workOrders.details.tags.delete');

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

    const phoneLink = () => {
        const phone = customerData?.phone;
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
  }, [assignmentId]);

  const removeMemoryItem = useCallback(() => {
    updateWorkOrderField(assignmentId, 'isRecentViewExist', false);
  }, [assignmentId]);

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

  // Re-runs when a preview's downloaded assignment is swapped in, which can add technicians.
  useEffect(() => {
    getAllTechnicians();
  }, [assignmentId]);

  const addTagButton = canCreateWoDetailsTag ? (
    <Pressable
     testID={work_order_test_ids.work_order_tag_add_button}
     accessible={true}
     accessibilityLabel={work_order_test_ids.work_order_tag_add_button}
      onPress={addTagHandler}
    >
      <View style={styles.addTagView}>
        <Text style={styles.tagText(fontSize)}>Add Tag</Text>
        <Icon
          name={Strings.ADDPLUS}
          size={theme.iconSize.sm}
          color={'black'}
        />
      </View>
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

    return (
      <>
        <Collapse
          key={`info-${collapseStates[Strings.WODETAILSDETAILS]}`}
          isExpanded={!collapseStates[Strings.WODETAILSDETAILS]}
          onToggle={() => toggleCollapse(Strings.WODETAILSDETAILS)}>
          <CollapseHeader>
            <Pressable
              testID={work_order_test_ids.work_order_details_info_toggle}
              accessible={true}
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
                        Info
                      </Text>
                    </View>
                  </View>

                  <View style={WoDetailsStyles.servicedatenewView}>

                  {subscribedPackages?.hasVisualTechLabor && (
                    <View>
                      <Pressable
                        testID={work_order_test_ids.work_order_details_timesheet_icon}
                        accessible={true}
                        accessibilityLabel={work_order_test_ids.work_order_details_timesheet_icon}
                        onPress={isReadOnly || signatureMissing ? onReadOnlyPress : navigateToTimeSheet}
                        style={WoDetailsStyles.touchWrapperIcons}
                        // hitSlop={10}
                      >
                          <TimeLogIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                            style={{ color: iconColor }}
                          />
                      </Pressable>
                    </View>
                  )}
                  {signatureApplies && signatureMissing && (
                    <Pressable
                      testID={work_order_test_ids.work_order_details_signature_icon}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_details_signature_icon}
                      onPress={onSignaturePress}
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
                      customerData?.phone && (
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
            <View style={WoDetailsStyles.detailsMainView}>
              <View
                style={{
                  flexGrow: 1,
                  flexShrink: 1,
                  flexBasis: 0,
                  // Never squeezed below this by the column on the right;
                  // that column wraps underneath instead.
                  minWidth: '60%',
                  // paddingRight: 8,
                }}>
                {isWoNameVisible && (
                  <View style={WoDetailsStyles.servicedateView}>
                    
                      <Text
                        style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {woDetails?.name}
                      </Text>
                  
                  </View>
                )}
                {isCustomerNameVisible && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <View>
                      <Text
                        style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {customerName}
                      </Text>
                    </View>
                  </View>
                )}
                {canViewCustomerTelephone && customerData?.phone && (
                  <View  style={WoDetailsStyles.servicedateView}>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {customerData?.phone
                        ? `${callingCode ? `+${callingCode} ` : ''}${customerData?.phone.replace(
                          /(\d{3})(\d{3})(\d{4})/,
                          (_, areaCode, prefix, lineNumber) =>
                            `${areaCode}-${prefix}-${lineNumber}`,
                        )}`
                        : ''}
                    </Text>
                  </View>
                )}

                {/* {canViewCustomerEmailPhone && customerData?.email && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {customerData?.email ?? ''}
                    </Text>
                  </View>
                )} */}

{canViewWoEmailPhone &&
                 woDetails?.email_id && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {woDetails?.email_id}
                    </Text>
                  </View>
                )}

                {isAddressVisible && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <View
                      style={styles.addressView(orientation)}>
                      {woDetails?.woAdress && (
                        <Text
                          style={[
                            WoDetailsStyles.servicetypeTextstreet(fontSize),
                            { flexShrink: 1, flexWrap: 'wrap' },
                          ]}>
                          {[
                            woDetails?.woAdress?.street_1,
                            woDetails?.woAdress?.city,
                            woDetails?.woAdress?.state,
                            woDetails?.woAdress?.country,
                            woDetails?.woAdress?.zip,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </Text>
                      )}
                    </View>
                  </View>
                )}

              </View>
              <View
                style={{
                  flexGrow: 0,
                  flexShrink: 0,
                  paddingLeft: 8,
                  alignItems: 'flex-end',
                  // Stays right-aligned when wrapped onto its own line.
                  marginLeft: 'auto',
                }}>
                {shouldShowWorkOrderType && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {woDetails.work_order_type}
                    </Text>
                  </View>
                )}

                {shouldShowCallType && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {woDetails?.call_type_code}
                    </Text>
                  </View>
                )}

                {isScheduledVisible && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {formatViewDate(scheduledDate)}
                    </Text>
                  </View>
                )}

                {isScheduledTimeVisible && (
                  <View style={WoDetailsStyles.servicedateView}>
                    <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                      {moment(scheduledTime, 'HH:mm:ss')
                        .local()
                        .format('h:mm A')
                        .replace(':00', '')}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {(preWorkSignature || postWorkSignature) && (
              <View style={[
                styles.signaturesRow,
                // Only one signature captured so far — space-around centers a
                // lone item (equal space both sides), so pin it to the start
                // instead. Once both exist, spread them apart as before.
                { justifyContent: (preWorkSignature && postWorkSignature) ? JustifyContentProps.SPACEAROUND : JustifyContentProps.FLEXSTART },
              ]}>
                {preWorkSignature && (
                  <View style={styles.signatureColumn}>
                    <View style={styles.signatureLabelRow}>
                      <Text style={styles.signatureLabel} numberOfLines={1}>
                        Pre-work Signature <Text style={styles.signatureRequired}>*</Text>
                      </Text>
                      {!isWoCompleted && canResignPre && (
                        <Pressable
                          testID={work_order_test_ids.work_order_details_pre_work_signature_edit}
                          accessible={true}
                          accessibilityLabel={work_order_test_ids.work_order_details_pre_work_signature_edit}
                          onPress={onEditPreWorkSignature}
                          hitSlop={10}>
                          <EditPencilIcon width={14} height={14} />
                        </Pressable>
                      )}
                    </View>
                    <Pressable
                      testID={work_order_test_ids.work_order_details_pre_work_signature_thumb}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_details_pre_work_signature_thumb}
                      onPress={onEditPreWorkSignature}
                      disabled={isWoCompleted}
                      style={styles.signatureThumb}>
                      <Image source={{ uri: preWorkSignature.uri }} style={styles.signatureImage} resizeMode="contain" onError={() => advanceSignatureUri(setPreWorkSignature)} />
                    </Pressable>
                    <Text style={styles.signedByText} numberOfLines={1}>
                      Signed By: <Text style={styles.signedByValue}>{customerName || customerData?.name || ''}</Text>
                    </Text>
                  </View>
                )}

                {postWorkSignature && (
                  <View style={styles.signatureColumn}>
                    <View style={styles.signatureLabelRow}>
                      <Text style={styles.signatureLabel} numberOfLines={1}>
                        Post work Signature <Text style={styles.signatureRequired}>*</Text>
                      </Text>
                      {!isWoCompleted && canResignPost && (
                        <Pressable
                          testID={work_order_test_ids.work_order_details_post_work_signature_edit}
                          accessible={true}
                          accessibilityLabel={work_order_test_ids.work_order_details_post_work_signature_edit}
                          onPress={onEditPostWorkSignature}
                          hitSlop={10}>
                          <EditPencilIcon width={14} height={14} />
                        </Pressable>
                      )}
                    </View>
                    <Pressable
                      testID={work_order_test_ids.work_order_details_post_work_signature_thumb}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_details_post_work_signature_thumb}
                      onPress={onEditPostWorkSignature}
                      disabled={isWoCompleted}
                      style={styles.signatureThumb}>
                      <Image source={{ uri: postWorkSignature.uri }} style={styles.signatureImage} resizeMode="contain" onError={() => advanceSignatureUri(setPostWorkSignature)} />
                    </Pressable>
                    <Text style={styles.signedByText} numberOfLines={1}>
                      Signed By: <Text style={styles.signedByValue}>{customerName || customerData?.name || ''}</Text>
                    </Text>
                  </View>
                )}
              </View>
            )}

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
                    Reason :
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
                    Description :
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
                  Work Comment :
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
                  Bill Comment :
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
                      <View style={styles.addTagView}>
                        <Text style={styles.tagText(fontSize)}>Add Technician</Text>
                        <Icon
                          name={Strings.ADDPLUS}
                          size={theme.iconSize.sm}
                          color={'black'}
                        />
                      </View>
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
});

export default DetailInfoSection;

const styles = StyleSheet.create({
  signaturesRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    // justifyContent is applied inline at the call site — space-around
    // centers a lone column when only one signature exists, so it's only
    // used once both are present.
    gap: scale(12),
    marginTop: scale(8),
    marginBottom: scale(4),
    paddingHorizontal: scale(2),
  },
  signatureColumn: {
    width: '46%',
  },
  signatureLabelRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginBottom: scale(4),
  },
  signatureLabel: {
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    fontSize: theme.fontSize.md,
    paddingHorizontal: scale(2),
    flexShrink: 1,
  },
  signatureRequired: {
    color: Colors.requiredRed,
  },
  signatureThumb: {
    height: 60,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: theme.radius.sm,
    backgroundColor: Colors.white,
  },
  signatureImage: {
    width: '100%',
    height: '100%',
  },
  signedByText: {
    marginTop: scale(4),
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    fontSize: theme.fontSize.md,
    paddingHorizontal: scale(2),
  },
  signedByValue: {
    fontFamily: theme.fontFamily.regular,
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
  addressView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    flexWrap: 'wrap',
    alignItems: alignProps.ITEMSCENTER,
    width: orientation == Varaitions.LANDSCAPE ? '115%' : '120%',
  }),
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