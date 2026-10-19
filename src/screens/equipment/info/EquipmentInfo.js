import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Dimensions,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import EquipmentInfoStyles from './EquipmentInfoStyles';
import {
  ORIGINALEQPTMASTERFIELDS,
  PREFERENCES,
  WINDOWWIDTH,
  notesTagsTypes,
} from '../../../utils/constants';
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
import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
import ListIcon from '../../../assets/Images/list.svg';
import AddFieldsIcon from '../../../assets/Images/addFields.svg';
import EditPlusIcon from '../../../assets/Images/EditPlus.svg';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import { getManufacturerItem } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { isTablet } from 'react-native-device-info';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { getEquipInterfaceNumber, getEquipmentAddPreferencesBasedOnEquipType, getEquipmentClaimsBySerialNumber, getWorkordersByEquipment } from '../../../services/EquipmentServices';
import { getEquipmentManuals } from '../../../services/AIServices';
import { storeLocalDeviceAttachments } from '../../../services/LocalDeviceStorage';
import { generateUuidGlobal } from '../../../services/Uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Strings from '../../../utils/Strings';
import RNFS from 'react-native-fs';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import DynamicTagRow from '../../../components/DynamicTagRow';
import useLabourStore from '../../../components/TopDetailLabour/LabourStore';
import { useAuthStore } from '../../../store/globalStore';
import Icon from 'react-native-vector-icons/Ionicons';
import { scale } from '../../../utils/Responsive';
import EquipmentReportsHistory from '../../charts/EquipmentReportsHistory';
import useIsConnected from '../../../components/atoms/useIsConnected';
import useAiTroubleshoot from '../../../components/AiTroubleshoot/useAiTroubleshoot';
import AiTroubleshootSection from '../../../components/AiTroubleshoot/AiTroubleshootSection';
import { UseAppContext } from '../../AppContextLogin/LoginAppContext';
import { EventRegister } from 'react-native-event-listeners';
import useEquipInfoStore from './EquipInfoStore';
import { getRolePermission } from '../../../utils/rolePermissions';
import EquipmentWarrantyClaims from '../components/EquipmentWarrantyClaims';

const EquipmentInfo = ({route, navigation}) => {
  const canViewNoteField = getRolePermission('equipment.details.fields.note.view');
  const canViewLocationField = getRolePermission('equipment.details.fields.location.view');
  const canViewInstallDateField = getRolePermission('equipment.details.fields.install_date.view');
  const canViewModelNumberField = getRolePermission('equipment.details.fields.model_number.view');
  const canViewSerialNumberField = getRolePermission('equipment.details.fields.serial_number.view');
  const canViewWarrantyDateField = getRolePermission('equipment.details.fields.warranty_date.view');
  const canViewEquipmentTypeField = getRolePermission('equipment.details.fields.equipment_type.view');
  const canViewManufacturerCodeField = getRolePermission('equipment.details.fields.manufacturer_code.view');
  const canViewReportsTab = getRolePermission('equipment.details.tabs.reports');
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
  const [additionalFields, setAdditionalFields] = useState([]);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [isInMemoryBoard, setIsInMemoryBoard] = useState(false);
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
  const {fontSize} = useFontSize();
  const uuid = Uuid();
  const isFocused = useIsFocused();
  const {sono} = route?.params;
    const isConnected = useIsConnected();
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
  const { subscribedPackages } = UseAppContext();

  // Only this one piece of equipment is in scope here, so there is nothing to
  // choose. The work order fields are read server side from sono - this screen
  // holds the work order number but not the record itself.
  const aiTroubleshoot = useAiTroubleshoot({
    workOrderId: sono,
    equipmentList: equiObject ? [equiObject] : [],
  });
  const canUseAi = isConnected && subscribedPackages?.hasAI && !!equiObject;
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
  }, [data?.equipment_id, sono, route, isFocused, ColorModalVisible]);

  useEffect(() => {
    setAllCollapsesFalse();
  }, [route?.params?.equipObj, setAllCollapsesFalse]);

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
}, [data?.equipment_type, equipmentPreferences]);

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

  useEffect(() => {
    getAdditionalFieldsFun();
    getManufacturerName();
  }, []);

  useEffect(() => {
    getMemoryInfo();
  }, [getMemoryInfo]);

  const getWorkorders = async () => {
    const equipId = route?.params?.equipmentId;
    if (!isConnected) return;
    try {
      const specificEquipment = await getEquipInterfaceNumber(equipId);
      const res = await getWorkordersByEquipment(specificEquipment?.interface_number);
      setWorkordersData(res);
    } catch (err) {
      console.error('getWorkorders error', err);
    }
  };

  useEffect(() => {
    const serialNumber = equiObject?.serial_number;
    if (!isConnected || !serialNumber) return;
    const fetchEquipmentClaims = async () => {
      setClaimsLoading(true);
      try {
        const claimsRes = await getEquipmentClaimsBySerialNumber(serialNumber);
        const claimsArray = Array.isArray(claimsRes?.data) ? claimsRes.data : [];
        setClaimsData(claimsArray);
        setClaimsNotFound(claimsArray.length === 0);
      } catch (err) {
        console.error('getEquipmentClaims error', err);
        setClaimsData([]);
        setClaimsNotFound(true);
      } finally {
        setClaimsLoading(false);
      }
    };
    fetchEquipmentClaims();
  }, [equiObject?.serial_number, isConnected]);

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
  }, [route?.params?.equipmentId, sono]);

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

  const fieldMap = {
    shouldShowModelNumber: [ORIGINALEQPTMASTERFIELDS.EQPTMODAL, equiObject?.model_number],
    shouldShowEquipmentType: [ORIGINALEQPTMASTERFIELDS.EQUIPMENTTYPE, equiObject?.equipment_type],
    shouldShowSerialNumber: [ORIGINALEQPTMASTERFIELDS.EQPTSERIAL, equiObject?.serial_number],
    shouldShowManufacturerCode: [ORIGINALEQPTMASTERFIELDS.EQPTMANUFACTURER, equiObject?.manufacturer_code],
    shouldShowInstallDate: [ORIGINALEQPTMASTERFIELDS.EQPTINSTALLDATE, equiObject?.installed_date],
    shouldShowLocation: [ORIGINALEQPTMASTERFIELDS.EQPTLOCATION, equiObject?.location],
    shouldShowWarrantyDate: [ORIGINALEQPTMASTERFIELDS.EQPTWARRENTYDATE, equiObject?.warranty_date],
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

  const addTagButton = (
    <Pressable
      testID={equipment_test_ids.equipment_info_tag_add}
      accessible={true}
      accessibilityLabel={equipment_test_ids.equipment_info_tag_add}
      onPress={() => {
        setColorModalVisible(true);
        setServiceId(sono);
      }}
    >
      <View style={styles.addTagView} pointerEvents={
        statusData?.complete_status == 1 ? 'none' : 'auto'
      }>
        <Text style={styles.tagText(fontSize)}>Add Tag</Text>
        <Icon
          name={Strings.ADDPLUS}
          size={theme.iconSize.sm}
          color={'black'}
        />
      </View>
    </Pressable>
  );

  return (
    <View style={EquipmentInfoStyles.topMainView}>
      <View style={EquipmentInfoStyles.container}>
        <ScrollView>
          <View>
            <Pressable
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
                      style={{marginRight: 10, marginTop: 10}}>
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
                      style={{marginRight: 10, marginTop: 10}}>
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
                          {equiObject?.model_number}
                        </Text>
                      </View>
                    )}

                    {visibleFields.shouldShowSerialNumber && (
                      <View style={styles.serialView}>
                        <Text style={styles.labelText(fontSize)}>
                          {'Serial :'}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {equiObject?.serial_number}
                        </Text>
                      </View>
                    )}

                    {visibleFields.shouldShowInstallDate && (
                       <View style={styles.serialView}>
                        <Text style={styles.labelText(fontSize)}>
                          {'Installed :'}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {moment(equiObject?.installed_date).format(
                            'MM/DD/YY',
                          )}
                        </Text>
                      </View>
                    )}

                    {visibleFields.shouldShowWarrantyDate && (
                      <View style={styles.serialView}>
                        <Text style={styles.labelText(fontSize)}>
                          {'Warranty :'}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {moment(equiObject?.warranty_date).format('MM/DD/YY')}
                        </Text>
                      </View>
                    )}

                     {visibleFields.shouldShowLocation &&
                      !!equiObject?.location && (
                        <View style={styles.serialView}>
                           <Text style={styles.labelText(fontSize)}>
                          {'Location :'}
                        </Text>
                         <Text style={styles.valueText(fontSize)}>
                        {equiObject?.location}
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
            {canViewReportsTab && (
              <EquipmentReportsHistory equipmentId={route?.params?.equipmentId} route={route?.params?.route} navigation={navigation}
              equiObject={equiObject}
              />
            )}
            <EquipmentWarrantyClaims
              claimsList={claimsList}
              claimsNotFound={claimsNotFound}
              isLoading={claimsLoading}
              collapseStates={collapseStates}
              setCollapseState={setCollapseState}
              iconSizeValue={iconSizeValue}
              fontSize={fontSize}
            />
            {/* Inside the scroll, after Warranty, so it scrolls and spaces like
                the other Equipment Info sections. */}
            {canUseAi && (
              <AiTroubleshootSection
                variant="equipment"
                controller={aiTroubleshoot}
                navigation={navigation}
                workOrderId={sono}
                customerNumber={route?.params?.custNo}
                workOrderName={route?.params?.woName}
                collapsed={collapseStates.aiTroubleshoot}
                onToggle={() =>
                  setCollapseState('aiTroubleshoot', !collapseStates.aiTroubleshoot)
                }
              />
            )}
            <View style={EquipmentInfoStyles.buttonSubView} />
          </View>
        </ScrollView>
      </View>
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
    </View>
  );
};

export default EquipmentInfo;

const styles = StyleSheet.create({
  addViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 8,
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
