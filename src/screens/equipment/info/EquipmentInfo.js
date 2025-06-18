import React, {useEffect, useState} from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import EquipmentInfoStyles from './EquipmentInfoStyles';
import {Image} from 'react-native';
import {
  PREFERENCES,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  manufacture_type,
  notesTagsTypes,
} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import {
  FlexProps,
  FontWeight,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  SearchDimensions,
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
import {equipAdditionalFieldFun} from '../../../services/EquipmentServices';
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

const EquipmentInfo = ({route, navigation}) => {
  let orientation = HandleModeChange();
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
  const [MemoryBoardEqpt, setMemoryBoardEqpt] = React.useState([]);
  const [equipmentObject, setEquipmentObject] = useState([]);
  const [serviceId, setServiceId] = React.useState('');
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [equipTags, setEquipTags] = React.useState();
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

  const funExpand = item => {
    switch (item) {
      case 'Info':
        setinfoExpanded(!infoExpanded);
        break;

      default:
        break;
    }
  };

  useEffect(() => {
    const gettagDetails = async () => {
      return new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT * FROM tag WHERE reference_id = ?  AND reference_type=11',
            [data?.equipment_id],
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

  const getManufType = key => {
    return manufacture_type?.find(item => item?.manufacturer_id === key)
      ?.manufacturer_code;
  };

  const getAdditionalFieldsFun = React.useCallback(async () => {
    const res = await getDynamicPreferences(PREFERENCES.Equipment);
    const parsed = JSON.parse(res[0].equipment_preferences);
    setShowHideFields(parsed);
    const additional_fields = parsed?.filter(item => item?.additional);
    console.log(additional_fields, data, route, 'additional_fields>>>>');
    const filteredAndUpdatedFields = additional_fields
      ?.filter(
        item =>
          Object.keys(data).includes(item.master_field) &&
          data[item.master_field]?.toString().trim() !== '',
      )
      .map(item => ({
        ...item,
        value: data[item.master_field] ?? '',
      }));
    console.log(filteredAndUpdatedFields, 'filteredAndUpdatedFields>>>>');
    setAdditionalFields(filteredAndUpdatedFields);
  }, [data]);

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

            // Filter memoryNoteData to remove items with reference_type equal to 100
            const filteredData = memoryNoteData;

            let res = await fetchSingeResultSet(filteredData);

            setmemoryBoardNote(res);
          } else {
            // Handle case when there are no results
          }
        },
        (_, error) => {
          // Handle SQL error
        },
      );
    });
  }, []);

  React.useEffect(() => {
    getAdditionalFieldsFun();
  }, []);

  React.useEffect(() => {
    getMemoryInfo();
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

  const getEquipmentMemoryBoard = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view WHERE reference_id = ? AND work_order_id = ?',
        [route.params.equipmentId, route.params.sono],
        async (_, results) => {
          if (results.rows.length > 0) {
            let memoryNoteEqipmentData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteEqipmentData.push(results.rows.item(i));
            }

            // Update equiObject state with memoryNoteEquipmentData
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [equipmentObject, route.params.equipmentId, route.params.sono]);

  React.useEffect(() => {
    // getAdditionalFieldsFun();
    getEquipmentMemoryBoard();
  }, []);

  const renderItemFun = ({item, index}) => {
    console.log(item, 'testasdas>>>>>>');
    return (
      <View style={styles.EquipView}>
        <View>
          {eqptAdditionalFields === true &&
            item?.additional === true &&
            item?.value?.trim() !== '' && (
              <View style={{flexDirection: 'row'}}>
                <View style={{flexDirection: 'row'}}>
                  <Text
                    style={{
                      width:
                        orientation === Varaitions.LANDSCAPE
                          ? (WINDOWHEIGHT * 25) / 100
                          : (WINDOWWIDTH * 40) / 100,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                    }}>
                    {item?.name} :
                    {item?.required === true ? (
                      <View style={{paddingHorizontal: 3}}>
                        <Text style={{color: 'red'}}>*</Text>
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
                      fontFamily: FontsFamily.SOFIAPRO,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                    }}>
                    {item?.value}
                  </Text>
                </View>
              </View>
            )}
        </View>
      </View>
    );
  };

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
    const check = (field, objectValueCheck = true) => {
      const fieldVisible = showHideFields?.some(
        i => i?.master_field === field && i?.view,
      );
      console.log(fieldVisible, 'teasdasdas>>>>>>>');
      return fieldVisible && (objectValueCheck === true || !!objectValueCheck);
    };

    return {
      shouldShowModelNumber: check('model_number', equiObject?.model_number),
      shouldShowEquipmentType: check(
        'equipment_type',
        equiObject?.name?.equipment_type_name,
      ),
      shouldShowSerialNumber: check('serial_number', equiObject?.serial_number),
      shouldShowManufacturerCode: check(
        'manufacturer_code',
        equiObject?.manufacturer_code,
      ),
      shouldShowInstallDate: check('install_date', equiObject?.installed_date),
      shouldShowLocation: check('location', equiObject?.location),
      shouldShowWarrantyDate: check('warranty_date', equiObject?.warranty_date),
      shouldShowStatus: check('status'),
      shouldShowNote: check('note'),
    };
  }, [showHideFields, equiObject]);

  return (
    <View style={EquipmentInfoStyles.topMainView}>
      {console.log(visibleFields, 'testt>>>>>>>>>>')}
      <View style={EquipmentInfoStyles.container}>
        <ScrollView>
          <View>
            <TouchableOpacity
              onPress={() => {
                setinfoExpanded(!infoExpanded);
              }}>
              <View
                style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                <View style={styles.addViewStyle}>
                  <Image
                    source={require('../../../assets/Images/Desk_alt_fill.png')}
                    style={styles.addImageStyle(iconSize)}
                  />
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
                      style={{marginRight: 10, marginTop: 10}}>
                      <Image
                        source={require('../../../assets/Images/MBoardBlue.png')}
                        style={styles.addImageStyle(iconSize)}
                      />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      onPress={() => {
                        setAddMemoryBoardModalVisible(true);
                      }}
                      style={{marginRight: 10, marginTop: 10}}>
                      <Image
                        source={require('../../../assets/Images/MBoard.png')}
                        style={styles.addImageStyle(iconSize)}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </TouchableOpacity>

            {infoExpanded === true && (
              <View>
                <View style={styles.EquipViewInfo}>
                  <View style={styles.row}>
                    {visibleFields.shouldShowModelNumber && (
                      <View
                        style={{
                          flexDirection: 'row',
                          width: '70%',
                        }}>
                        <Text style={styles.labelText(fontSize)}>Model :</Text>
                        <Text style={styles.valueText(fontSize)}>
                          {equiObject.model_number}
                        </Text>
                      </View>
                    )}

                    <View style={styles.rightAlignedContainer}>
                      {visibleFields.shouldShowEquipmentType && (
                        <Text
                          numberOfLines={1}
                          style={styles.custnameeqptInputView(fontSize)}>
                          {equiObject.name.equipment_type_name}
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.row}>
                    {visibleFields.shouldShowSerialNumber && (
                      <>
                        <Text style={styles.labelText(fontSize)}>
                          {'Serial :'}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {equiObject.serial_number}
                        </Text>
                      </>
                    )}

                    <View style={styles.rightAlignedContainer}>
                      {visibleFields.shouldShowManufacturerCode && (
                        <Text style={styles.requiredStyles(fontSize)}>
                          {equiObject.manufacturer_code}
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.row}>
                    {visibleFields.shouldShowInstallDate && (
                      <>
                        <Text style={styles.labelText(fontSize)}>
                          {'Installed :'}
                        </Text>
                        <Text style={styles.valueText(fontSize)}>
                          {moment(equiObject.installed_date).format('MM/DD/YY')}
                        </Text>
                      </>
                    )}

                    <View style={styles.rightAlignedContainer}>
                      {visibleFields.shouldShowLocation && (
                        <Text style={styles.requiredStyles(fontSize)}>
                          {equiObject.location}
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.row}></View>
                  {visibleFields.shouldShowWarrantyDate && (
                    <View style={styles.row}>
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
                    paddingHorizontal: 10,
                    marginTop: 5,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}>
                  {visibleFields.shouldShowStatus && (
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
                  )}

                  <View
                    style={{alignItems: 'flex-end', paddingRight: 8}}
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
                        <Image
                          source={require('../../../assets/Images/addround.png')}
                          style={WoDetailsStyles.DetailsAddImage(iconSize)}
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
              </View>
            )}
            <TouchableOpacity
              onPress={() => {
                seteqptAdditionalFields(!eqptAdditionalFields);
              }}>
              <View style={styles.addViewStyle}>
                <Image
                  source={require('../../../assets/Images/Left_Icon.png')}
                  style={styles.addImageStyle(iconSize)}
                />
                <Text style={styles.addTextStyles(fontSize)}>
                  Additional Fields
                </Text>
              </View>
            </TouchableOpacity>

            <FlatList
              data={additionalFields?.sort((a, b) => a.field_id - b.field_id)}
              initialNumToRender={additionalFields.length}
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
  placeholderStyle: {
    fontSize: FontsValues.SMALL,
    alignSelf: alignProps.SELFCENTER,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
    paddingLeft: 10,
  },
  selectedTextStyle: {
    fontSize: FontsValues.SMALL,
    alignSelf: alignProps.SELFCENTER,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPRO,
    paddingLeft: 10,
  },
  inputSearchStyle: {
    height: 40,
    fontSize: FontsValues.SEMIMEDIUM,
  },
  iconStyle: {
    width: 30,
    height: 30,
    marginRight: 1,
  },
  addViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 8,
    width: '42%',
    alignItems: 'center',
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
  addItemViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '100%',
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 6,
  },
  addItemTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    marginLeft: 4,
    width: '35%',
    textAlign: 'center',
  }),
  keyFieldInput: orientation => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_500,
    fontSize: 14,
    color: Colors.Icon_black,
    borderRadius: 5,
    letterSpacing: 0.01,
    width:
      orientation === Varaitions.LANDSCAPE ? SearchDimensions.WIDTH75 : '70%',
  }),
  addInputStyle: (highlightedFields, field, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.14,
    color: Colors.details,
    width: '60%',
    height: 36,
    borderRadius: 8,
    paddingLeft: 10,
    paddingVertical: 0,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
  }),
  dropdown: (highlightedFields, field) => ({
    width: '100%',
    height: 40,
    justifyContent: JustifyContentProps.FLEXSTART,
    borderRadius: 7,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 5,
    borderWidth: 1,
    borderColor: highlightedFields?.includes(field)
      ? Colors.requiredRed
      : Colors.TXTINPT,
  }),
  headingText: fontSize => ({
    color: Colors.black2,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.14,
  }),
  requiredStyles: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.14,
  }),
  custnameInputView: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.14,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 10,
  },
  EquipViewInfo: {
    flex: 1,
    borderColor: '#ccc',
    justifyContent: 'flex-start', // Align items at the top of the container
    alignItems: 'flex-start', // Align content to the left
    paddingHorizontal: 13, // Add padding from the left and right edges
  },
  row: {
    flexDirection: 'row', // Arrange label and value in a row
    alignItems: 'center', // Vertically center content
    marginBottom: 5, // Add spacing between rows
    width: '100%', // Ensure rows span the full width
  },
  labelText: fontSize => ({
    minWidth: 80, // Set a fixed minimum width for labels
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    textAlign: 'right', // Align label text to the right
    paddingRight: 10, // Add spacing after label
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.14,
  }),
  valueText: fontSize => ({
    flex: 1, // Take up the remaining space
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    textAlign: 'left', // Align value text to the left
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.14,
  }),
  rightAlignedContainer: {
    flex: 1,
    width: '45%', // Use a percentage for flexibility
    alignItems: 'flex-end', // Align content to the right
  },
  custnameeqptInputView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.14,
  }),
  requiredStyles: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.14,
  }),

  extraField: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTH25
        : SearchDimensions.WIDTHORIENTATION,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_400,
    fontSize: 14,
    letterSpacing: 0.01,
    color: Colors.details,
  }),
});
