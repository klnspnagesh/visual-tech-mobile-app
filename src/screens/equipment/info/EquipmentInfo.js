import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';
import EquipmentInfoStyles from './EquipmentInfoStyles';
import {
  ORIGINALEQPTMASTERFIELDS,
  PREFERENCES,
  notesTagsTypes,
} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import ColorModal from '../../workorderdetails/ColorModal';
import CommonEquipObj from '../CommonEquipObj';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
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
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import {Uuid} from '../../../services/Uuid';
import moment from 'moment';
import MemoryBrdBlue from '../../../assets/Images/MBoardBlue.png';
import MemoryBrd from '../../../assets/Images/MBoard.png';
import Addround from '../../../assets/Images/addround.png';
import LeftIcon from '../../../assets/Images/Left_Icon.png';
import DeskAlt from '../../../assets/Images/Desk_alt_fill.png';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {getDynamicPreferences} from '../../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';

import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
import ListIcon from '../../../assets/Images/list.svg';
import AddFieldsIcon from '../../../assets/Images/addFields.svg';
import EditPlusIcon from '../../../assets/Images/EditPlus.svg';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import { getManufacturerItem } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';

const EquipmentInfo = ({route, navigation}) => {
  let orientation = HandleModeChange();
  const isConnected = useIsConnected();
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [additionalFields, setAdditionalFields] = React.useState([]);
  const [eqptAdditionalFields, seteqptAdditionalFields] = React.useState(true);
  const [infoExpanded, setinfoExpanded] = React.useState(true);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [showHideFields, setShowHideFields] = useState([]);
  const [TagFullName, SetTagFullName] = React.useState({});
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [equipmentObject, setEquipmentObject] = useState([]);
  const [serviceId, setServiceId] = React.useState('');
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [equipTags, setEquipTags] = React.useState();
  const [manufactName, setmMnufactName] = React.useState('');
  const {fontSize, iconSize} = useFontSize();
  const uuid = Uuid();
  const isFocused = useIsFocused();
  const {sono} = route?.params;
  const [data, setData] = React.useState(
    route?.params?.params
      ? route?.params?.params?.equipObj
      : route?.params?.equipObj,
  );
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
    gettagDetails();
  }, [data?.equipment_id, sono, route, isFocused, ColorModalVisible]);

  const getAdditionalFieldsFun = React.useCallback(async () => {
    const res = await getDynamicPreferences(PREFERENCES.Equipment);
    const parsed = JSON.parse(res[0].equipment_preferences);
    setShowHideFields(parsed);
    const additional_fields = parsed?.filter(item => item?.additional);
    const filteredAndUpdatedFields = additional_fields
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

  const getMemoryInfo = React.useCallback(async () => {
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

  React.useEffect(() => {
    getAdditionalFieldsFun();
    getManufacturerName();
  }, []);

  React.useEffect(() => {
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

  const getEquipmentMemoryBoard = React.useCallback(async () => {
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

  React.useEffect(() => {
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
          {eqptAdditionalFields === true &&(
              <View style={{flexDirection: 'row'}}>
                <View style={{flexDirection: 'row'}}>
                  <Text
                    style={{
                      // width:
                      //   orientation === Varaitions.LANDSCAPE
                      //     ? (WINDOWHEIGHT * 25) / 100
                      //     : (WINDOWWIDTH * 40) / 100,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                    }}>
                    {item?.name} :
                    {item?.required === true ? (
                      <View style={{paddingHorizontal: 3}}>
                        <Text style={{color: 'red'}}> * </Text>
                      </View>
                    ) : (
                      <Text>{'  '}</Text>
                    )}
                  </Text>
                </View>
                <View style={{flexDirection: 'row'}}>
                  <Text
                    style={{
                      width: '75%',
                      marginTop: 4,
                      fontFamily: FontsFamily.SOFIAPRO,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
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

  React.useEffect(() => {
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


  const visibleFields = React.useMemo(() => {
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
            <TouchableOpacity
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
                    route?.params?.status === 'Completed' ? 'none' : 'auto'
                  }>
                  {isInMemoryBoard ? (
                    <TouchableOpacity
                      onPress={() => {
                        setMemoryBoardPreview(!MemoryBoardPreview);
                        setSelectedItem({...equiObject, type: 'EQUIPMENT'});
                      }}
                      style={{marginRight: 10, marginTop: 10}} testID='memoryBoardPreview'>
                      <BlueMemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      onPress={() => {
                        setAddMemoryBoardModalVisible(true);
                      }}
                      style={{marginRight: 10, marginTop: 10}} testID='addToMemoryBoard'>
                      <MemoryBoardIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </TouchableOpacity>

            {infoExpanded === true && (
              <View>
                <View style={{flexDirection: 'row'}}>
                  <View
                    style={{
                      width: '60%',
                      paddingHorizontal: 5,
                    }}>
                    {visibleFields.shouldShowModelNumber && (
                      <View
                        style={{
                          flexDirection: 'row',
                          padding: 5,
                        }}>
                        <Text style={styles.labelText(fontSize)}>Model :</Text>
                        <Text style={styles.valueText(fontSize)}>
                          {equiObject?.model_number}
                        </Text>
                      </View>
                    )}

                    {visibleFields.shouldShowSerialNumber && (
                      <View
                        style={{
                          flexDirection: 'row',
                          // width: '70%',
                          padding: 3,
                        }}>
                        <Text style={styles.labelText(fontSize)}>
                          {'Serial :'}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {equiObject?.serial_number}
                        </Text>
                      </View>
                    )}

                    {visibleFields.shouldShowInstallDate && (
                      <View
                        style={{
                          flexDirection: 'row',
                          // width: '70%',
                          padding: 3,
                        }}>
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
                      <View
                        style={{
                          flexDirection: 'row',
                          // width: '70%',
                          padding: 3,
                        }}>
                        <Text style={styles.labelText(fontSize)}>
                          {'Warranty :'}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {moment(equiObject?.warranty_date).format('MM/DD/YY')}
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
                      (equiObject?.equipment_type) && (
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


                    {visibleFields?.shouldShowManufacturerCode &&
                      (!!equiObject?.manufacturer_code && manufactName) && (
                        <Text style={styles.requiredStyles(fontSize)}>
                          {manufactName}
                        </Text>
                      )}

                    {visibleFields.shouldShowLocation &&
                      !!equiObject?.location && (
                        <Text style={styles.requiredStyles(fontSize)}>
                          {equiObject?.location}
                        </Text>
                      )}
                  </View>
                </View>

                <View
                  style={{
                    paddingHorizontal: 5,
                    marginTop: 5,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}>
                  {/* {visibleFields.shouldShowStatus && (
                    <View style={{width: '20%'}}>
                      {equiObject?.active?.statusId === 1 ? (
                        <View
                          style={{
                            height: 20,
                            backgroundColor: '#def2ed',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 15,
                          }}>
                          <Text style={{color: '#77c7b4'}}>Active</Text>
                        </View>
                      ) : (
                        <View
                          style={{
                            height: 20,
                            backgroundColor: '#e49342',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 15,
                          }}>
                          <Text>Inactive</Text>
                        </View>
                      )}
                    </View>
                  )}         */}

                      {visibleFields.shouldShowNote && (
                  <View style={styles.EquipView}>
                    <View>
                      <Text style={styles.noteTextStyle(fontSize)}>
                        {'Note: '}
                        <Text style={styles.requiredStyles(fontSize)}>
                          {equiObject?.note}
                        </Text>
                      </Text>
                    </View>
                  </View>
                )}

                  <View
                    style={{alignItems: 'flex-end'}}
                    pointerEvents={
                      route?.params?.status === 'Completed' ? 'none' : 'auto'
                    }>
                    <TouchableOpacity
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
                          style={{color: 'black', marginLeft: 3}}
                        />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={Workorderstyles.tagView}>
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
            
              </View>
            )}
            {filteredAdditionalFields?.length > 0 && (<TouchableOpacity
              onPress={() => {
                seteqptAdditionalFields(!eqptAdditionalFields);
              }}>
              <View style={styles.addViewStyle}>
                <AddFieldsIcon width={iconSizeValue} height={iconSizeValue} />
                <Text style={styles.addTextStyles(fontSize)}>
                  Additional Fields
                </Text>
              </View>
            </TouchableOpacity>)}

            <FlatList
              data={sortedFilteredFields}
              // initialNumToRender={filteredAdditionalFields.length}
              initialNumToRender={5}
              keyExtractor={item => item?.field_id}
              renderItem={renderItemFun}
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
  addImageStyle: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    resizeMode: 'contain',
  }),
  custnameeqptInputView: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.14,
  }),
  noteTextStyle: fontSize => ({
    color: Colors.black2,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    letterSpacing: 0.14,
  }),
  EquipView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginHorizontal: 10,
  },
  EquipViewInfo: {
    flex: 1,
    borderColor: '#ccc',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    paddingHorizontal: 13,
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
  rightAlignedContainer: {
    flex: 1,
    width: '45%',
    alignItems: 'flex-end',
  },
  requiredStyles: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.14,
    padding: 2,
  }),
});
