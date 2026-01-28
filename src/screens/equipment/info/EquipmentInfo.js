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
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import ColorModal from '../../workorderdetails/ColorModal';
import CommonEquipObj from '../CommonEquipObj';
import TagItems from '../../workorder/workorder/tags/TagItems';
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
import useIsConnected from '../../../components/atoms/useIsConnected';
import {getDynamicPreferences} from '../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import Icon from 'react-native-vector-icons/Ionicons';
import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
import ListIcon from '../../../assets/Images/list.svg';
import AddFieldsIcon from '../../../assets/Images/addFields.svg';
import EditPlusIcon from '../../../assets/Images/EditPlus.svg';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import { getManufacturerItem } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { isTablet } from 'react-native-device-info';
import { EquipmentTestIds } from '../../../utils/AutomationTestId';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { getEquipmentAddPreferencesBasedOnEquipType } from '../../../services/EquipmentServices';
import { getEquipmentManuals } from '../../../services/AIServices';
import { storeLocalDeviceAttachments } from '../../../services/LocalDeviceStorage';
import { generateUuidGlobal } from '../../../services/Uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Strings from '../../../utils/Strings';
import RNFS from 'react-native-fs';

const EquipmentInfo = ({route, navigation}) => {
  let orientation = HandleModeChange();
  const isConnected = useIsConnected();
  const { statusData } = useTabData();
  const [ColorModalVisible, setColorModalVisible] = useState(false);
  const [additionalFields, setAdditionalFields] = useState([]);
  const [eqptAdditionalFields, seteqptAdditionalFields] = useState(true);
  const [infoExpanded, setinfoExpanded] = useState(true);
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
  const [equipTags, setEquipTags] = useState();
  const [manufactName, setmMnufactName] = useState('');
  const {fontSize, iconSize} = useFontSize();
  const uuid = Uuid();
  const isFocused = useIsFocused();
  const {sono} = route?.params;
  const [data, setData] = useState(
    route?.params?.params
      ? route?.params?.params?.equipObj
      : route?.params?.equipObj,
  );
      const [tagsStartY, setTagsStartY] = useState(0);
      const tagsViewRef = useRef(null);
      const [expanded, setExpanded] = useState(false);
      const [showDots, setShowDots] = useState(false);
            const [orientationKey, setOrientationKey] = useState(0);
      
       const containerWidth =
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
      
        const scrollWidth = containerWidth * 0.8;
        
        useEffect(() => {
          const sub = Dimensions.addEventListener('change', () => {
            setOrientationKey(prev => prev + 1); // forces re-render
          });
          return () => sub?.remove();
        }, []);
  const equiObject = CommonEquipObj(data);
  const iconSizeValue = increaseIconSize(22, iconSize);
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

  const getAdditionalFieldsFun = useCallback(async () => {
    const addFieldsBasedOnEquipType = await getEquipmentAddPreferencesBasedOnEquipType(data?.equipment_type);
    const res = await getDynamicPreferences(PREFERENCES.Equipment);
    const parsed = JSON.parse(res[0].equipment_preferences);
    const original_fields = parsed?.filter(item => !item?.additional);
    setShowHideFields([...original_fields, ...addFieldsBasedOnEquipType]);
    const filteredAndUpdatedFields = addFieldsBasedOnEquipType
      ?.filter(
        item => Object.keys(data).includes(item.master_field),
      )
      .map(item => ({
        ...item,
        value: data[item.master_field] ?? '',
      }));

    setAdditionalFields(filteredAndUpdatedFields);
  }, [data]);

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

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          Number(note.recent_view_id) !== recentViewId || Number(note.work_order_id) !== woId,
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

  // Fetch and save equipment manuals when navigating from dataplate scan (runs in background)
  useEffect(() => {
    const fetchAndSaveManuals = async () => {
      const dataplateInfo = route?.params?.dataplateInfo;
      if (!dataplateInfo?.manufacturer || !dataplateInfo?.model) {
        return;
      }

      const equipmentId = MathTruncHandler(data?.equipment_id);
      const loadingKey = `${Strings.EQUIPMENT_AI_MANUALS_LOADING}_${equipmentId}`;
      const failedKey = `${Strings.EQUIPMENT_AI_MANUALS_FETCH_FAILED}_${equipmentId}`;
      const paramsKey = `${Strings.EQUIPMENT_AI_MANUALS_FETCH_PARAMS}_${equipmentId}`;

      console.log('Fetching manuals for:', dataplateInfo.manufacturer, dataplateInfo.model);

      // Set loading state and store fetch params for retry
      await AsyncStorage.setItem(loadingKey, 'true');
      await AsyncStorage.setItem(failedKey, 'false');
      await AsyncStorage.setItem(paramsKey, JSON.stringify({
        manufacturer: dataplateInfo.manufacturer,
        model: dataplateInfo.model,
      }));

      try {
        const manualsResponse = await getEquipmentManuals(
          dataplateInfo.manufacturer,
          dataplateInfo.model
        );

        console.log('Manuals API Response:', JSON.stringify(manualsResponse, null, 2));

        if (manualsResponse?.success && manualsResponse?.data?.manuals?.length > 0) {
          const manualsToStore = [];
          const storageKey = `${Strings.EQUIPMENT_AI_MANUALS}_${equipmentId}`;

          // Get existing manuals to check for duplicates and clean up old files
          let existingManuals = [];
          try {
            const existingData = await AsyncStorage.getItem(storageKey);
            if (existingData) {
              existingManuals = JSON.parse(existingData);
            }
          } catch (parseError) {
            console.error('Error parsing existing manuals:', parseError);
          }

          for (const manual of manualsResponse.data.manuals) {
            try {
              const manualName = manual.manual_name || 'Manual';

              // Check if a manual with the same name already exists
              const existingManual = existingManuals.find(
                m => m.manual_name === manualName
              );

              // If exists, delete the old file
              if (existingManual?.file_path) {
                try {
                  const fileExists = await RNFS.exists(existingManual.file_path);
                  if (fileExists) {
                    await RNFS.unlink(existingManual.file_path);
                    console.log('Deleted existing manual file:', existingManual.file_path);
                  }
                } catch (deleteError) {
                  console.error('Error deleting existing manual file:', deleteError);
                }
              }

              const manualUuid = await generateUuidGlobal();
              const manualFileName = `${manualName}_${manualUuid}.pdf`;

              let localFilePath = '';

              if (manual.manual_link) {
                localFilePath = await storeLocalDeviceAttachments(
                  manualFileName,
                  manual.manual_link,
                );
              }

              const manualObj = {
                id: manualUuid,
                manual_code: manualUuid,
                manual_name: manualName,
                // Don't store base64 data in AsyncStorage - it's too large and causes SQLITE_FULL error
                // The file is already saved to local storage via storeLocalDeviceAttachments
                manual_link: '',
                manual_url: manual.manual_url || '',
                manufacturer_code: dataplateInfo.manufacturer,
                file_path: localFilePath,
                equipment_id: equipmentId,
              };

              manualsToStore.push(manualObj);
              console.log('Manual prepared:', manualFileName);
            } catch (manualError) {
              console.error('Error preparing manual:', manualError);
            }
          }

          // Store manuals in AsyncStorage for the equipment (overwrites existing)
          if (manualsToStore.length > 0) {
            await AsyncStorage.setItem(storageKey, JSON.stringify(manualsToStore));
            console.log('Manuals stored in AsyncStorage:', storageKey);
          }

          // Clear failed state on success
          await AsyncStorage.setItem(failedKey, 'false');
        } else {
          // No manuals found - mark as failed so retry button shows
          await AsyncStorage.setItem(failedKey, 'true');
          console.log('No manuals found for this equipment');
        }
      } catch (error) {
        console.error('Error fetching manuals:', error);
        // Mark as failed on error
        await AsyncStorage.setItem(failedKey, 'true');
      } finally {
        // Clear loading state
        await AsyncStorage.setItem(loadingKey, 'false');
      }
    };

    fetchAndSaveManuals();
  }, [route?.params?.dataplateInfo]);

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
          {eqptAdditionalFields === true &&(
              <View style={{flexDirection: 'row',alignItems:'center'}}>
                <View style={{flexDirection: 'row',alignItems:'center'}}>
                  <Text
                    style={{
                      fontFamily: FontsFamily.SOFIAPRO,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                      color: Colors.black3,
                    }}>
                    {item?.name} :
                  </Text>
                </View>
                <View style={{flexDirection: 'row'}}>
                  <Text
                    style={{
                      width: '75%',
                      // marginTop: 4,
                      fontFamily: FontsFamily.SOFIAPRO,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                      color: Colors.black2,
                    }}>
                    {item?.control_type === 'Date'
                      ? formatViewDate(item?.value)
                      : item?.value}
                  </Text>
                </View>
              </View>
            )}
        </View>
      </View>
    );
  }, [eqptAdditionalFields, fontSize]);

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
}, [showHideFields, equiObject]);



  const filteredAdditionalFields = useMemo(() => {
  return additionalFields?.filter(
    field => field?.additional && field?.value?.trim() !== '' && field?.view
  ) || [];
}, [additionalFields]);


  const sortedFilteredFields = useMemo(() => {
  return [...filteredAdditionalFields].sort((a, b) => a.field_id - b.field_id);
}, [filteredAdditionalFields]);
  return (
    <View style={EquipmentInfoStyles.topMainView}>
      <View style={EquipmentInfoStyles.container}>
        <ScrollView>
          <View>
            <Pressable
              onPress={() => {
                setinfoExpanded(!infoExpanded);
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
                      testID='memoryBoardPreview'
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
                      testID='addToMemoryBoard'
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

            {infoExpanded === true && (
              <View>
                <View style={{flexDirection: 'row',marginTop:4}}>
                  <View
                    style={{
                      width: '60%',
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
                       width: '40%',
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
                   
                    <View
                      style={{ alignItems: 'flex-end' }}
                      pointerEvents={
                        statusData?.complete_status == 1 ? 'none' : 'auto'
                      }>
                      <Pressable
                        testID={EquipmentTestIds.equipInfoTagAdd}
                        onPress={() => {
                          setColorModalVisible(true);
                          setServiceId(sono);
                        }}>
                        <View style={WoDetailsStyles.DetailsRighttagView}>
                          <Text
                            style={WoDetailsStyles.DetailsRightTagTxt(fontSize)}>
                            Tag
                          </Text>
                          <EditPlusIcon
                            width={15}
                            height={15}
                            style={{ color: 'black', marginLeft: 3 }}
                          />
                        </View>
                      </Pressable>
                    </View>
                  </View>
                          
                </View>
                 <View
                                     ref={tagsViewRef}
                                     style={{
                                       width: '100%',
                                       flexDirection: !expanded ? 'row' : 'column'
                                     }}
                                   >
                                     <ScrollView
                                       horizontal={expanded ? false : true}
                                       showsVerticalScrollIndicator={false}
                                       style={{ width: !expanded ? '80%' : 'auto' }}
                                     >
                                       <View onLayout={(e) => {
                                         const totalWidth = e.nativeEvent.layout.width;
                                         setShowDots(totalWidth > scrollWidth);
                                       }} key={orientationKey}
                                         style={{
                                           flexDirection: 'row',
                                           flexWrap: expanded ? 'wrap' : 'nowrap', // toggle row/column
                                           marginRight: 15,
                                           paddingHorizontal: 10,
                                         }}
                                       >
                  {equipTags?.map((it, index2) => (
                    <TagItems
                      key={it?.id || it?.tag_id}
                      it={it}
                      item={data}
                      handlerClick={handlerClick}
                      handlerLongClick={handlerLongClick}
                      isEquipmentTag={true}
                    />
                  ))}
                  </View>
                  </ScrollView>
                   {!expanded && showDots && (
                                                        <View
                                                          style={{
                                                            justifyContent: 'flex-end',
                                                            alignItems: 'flex-end',
                                                            paddingHorizontal: 10,
                                                            alignSelf: 'flex-end',
                                                          }}
                                                        >
                                                          <Icon name="ellipsis-horizontal" size={18} color="#555" onPress={() => setExpanded(true)} />
                                                        </View>
                                                      )}
                                                      {expanded && (
                                                        <Pressable
                                                          onPress={() => setExpanded(false)}
                                                          style={{ alignSelf: 'flex-end', marginTop: 8, marginRight: 10 }}
                                                        >
                                                          <Text style={{ color: '#007AFF', fontWeight: '600' }}>Show Less</Text>
                                                        </Pressable>
                                                      )}
                </View>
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
              onPress={() => {
                seteqptAdditionalFields(!eqptAdditionalFields);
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
    width: '42%',
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.FLEXSTART,
    marginLeft: 2,
  },
  addTextStyles: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
  }),

  noteTextStyle: fontSize => ({
    color: Colors.black,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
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
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    textAlign: 'right',
    paddingRight: 10,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.14,
  }),
  valueText: fontSize => ({
    flex: 1,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    textAlign: 'left',
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.14,
  }),
  requiredStyles: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.14,
      color: Colors.black2,
    // padding: 2,
  }),
    requiredDescStyles: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray10,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.14,
    padding: 2,
  }),
  modalSerialView: {
    flexDirection: 'row',
    // padding: 5,
  },
  serialView: {
    flexDirection: 'row',
    // padding: 3,
  },
  viewFlexEnd:{justifyContent:'flex-end',alignItems:'flex-end'}
});
