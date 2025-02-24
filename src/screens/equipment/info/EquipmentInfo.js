import React, {useEffect, useState} from 'react';
import {
  Alert,
  // Alert,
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
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  equipement_type,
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
import {getEquiptagDetails} from '../../../sqlDatabase/LocalDbComponents/DbTags';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import AdditionalFields from '../../workorderdetails/AdditionalFields/AdditionalFields';
import {HandleModeChange} from '../../../utils/OrientationChange';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import db from '../../../sqlDatabase/SqliteMainDb';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import {Uuid} from '../../../services/Uuid';
import moment from 'moment';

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
  console.log(data, 'lakjfiwwghalfg', route?.params);
  const equiObject = CommonEquipObj(data);

  const funExpand = item => {
    switch (item) {
      case 'Info':
        setinfoExpanded(!infoExpanded);
        break;
      // case Strings.WODETAILSNOTES:
      //   setNotesExpanded(!NotesExpanded);
      // break;

      default:
        break;
    }
  };

  useEffect(() => {
    const gettagDetails = async () => {
      return new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT * FROM tag WHERE work_order_id = ? AND reference_id = ?  AND reference_type=11',
            [sono, data?.equipment_id],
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
  }, [data?.equipment_id, sono, route, isFocused]);

  // const data = route?.params?.params ? route?.params?.params : route?.params;

  const getManufType = key => {
    return manufacture_type?.find(item => item?.manufacturer_id === key)
      ?.manufacturer_code;
  };

  const getAdditionalFieldsFun = React.useCallback(async () => {
    const res = await equipAdditionalFieldFun();
    console.log(res, 'equipAdditionalFieldFun', data);
    if (Object.keys(data).length > 0) {
      res.forEach(field => {
        const fieldNumber = field.field_id;
        const key = `extra_field_${fieldNumber}`;
        if (key in data) {
          field.value = data[key];
        }
      });

      const filteredRes = res.filter(item => item.name.length > 0);
      setAdditionalFields(filteredRes);
    } else {
      try {
        const filteredRes = res.filter(item => item.name.length > 0);
        setAdditionalFields(filteredRes);
      } catch (error) {}
    }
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
            // .filter(
            //   item => item.reference_type !== 100,
            // );

            let res = await fetchSingeResultSet(filteredData);

            // setSingeEntity(res);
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
    getMemoryInfo();
  }, [getMemoryInfo]);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          // note.view_type !== viewType ||
          // note.reference_id !== referenceId ||
          // note.reference_type !== referenceType ||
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

            // setMemoryBoardEqpt(memoryNoteEqipmentData);
          } else {
          }
        },
        (_, error) => {},
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [equipmentObject, route.params.equipmentId, route.params.sono]);

  // const pushToEquiObject = () => {
  //   // Assuming you have memoryNoteEquipmentData available
  //   let newData = [];

  //   // Update equiObject state with newData
  //   setEquipmentObject(prevState => [...prevState, ...newData]);

  // };

  useFocusEffect(
    React.useCallback(() => {
      // Alert.alert('info');
      getAdditionalFieldsFun();
      getEquipmentMemoryBoard();
    }, [getAdditionalFieldsFun, getEquipmentMemoryBoard]),
  );

  // React.useEffect(() => {
  //   getAdditionalFieldsFun();
  //   getEquipmentTags();
  //   getEquipmentMemoryBoard();
  // }, [getAdditionalFieldsFun, getEquipmentTags, getEquipmentMemoryBoard]);

  const renderItemFun = ({item, index}) => {
    return (
      <View style={styles.EquipView}>
        {/* {item?.value?.length > 0 && ( */}
        <View>
          {eqptAdditionalFields === true && (
            // <Text style={styles.headingText(fontSize)}>
            //   * {item?.name}:{' '}
            //   <Text style={styles.requiredStyles(fontSize)}>
            //     {item?.value}
            //   </Text>
            // </Text>

            <View style={{flexDirection: 'row'}}>
              <View style={{flexDirection: 'row'}}>
                <Text
                  style={{
                    // width: 100,
                    width:
                      orientation === Varaitions.LANDSCAPE
                        ? (WINDOWHEIGHT * 25) / 100
                        : (WINDOWWIDTH * 50) / 100,
                    fontFamily: FontsFamily.SOFIAPROMEDIUM,
                    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                  }}>
                  {item?.name}
                  {item.required === true ? (
                    <View style={{paddingHorizontal: 3}}>
                      <Text style={{color: 'red'}}>*</Text>
                    </View>
                  ) : (
                    <Text>{'  '}</Text>
                  )}
                </Text>
              </View>
              <View style={{flexDirection: 'row'}}>
                <Text>:</Text>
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
        {/* )} */}
      </View>
    );
  };

  const handleNewTagPush = tag => {
    setEquipTags(prevTags => [...prevTags, tag]);
    setServiceId('');
  };

  const handleClearAction = () => {
    setServiceId('');
    // setEquipmentId('');
    // setWorkflowId('');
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
                style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                <View style={styles.addViewStyle}>
                  <Image
                    source={require('../../../assets/Images/Desk_alt_fill.png')}
                    style={styles.addImageStyle(iconSize)}
                  />
                  <Text style={styles.addTextStyles(fontSize)}>Info</Text>
                </View>
                {/*  */}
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
                      // onPress={() => {
                      //   setAddMemoryBoardModalVisible(true);
                      // }}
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
                  {/* Row 1: ID */}
                  <View style={styles.row}>
                    <Text style={styles.labelText(fontSize)}>{'ID :'}</Text>
                    <Text style={styles.valueText(fontSize)}>
                      {equiObject?.equipment_id}
                    </Text>
                    <View style={styles.rightAlignedContainer}>
                      <Text
                        numberOfLines={1}
                        style={styles.custnameeqptInputView(fontSize)}>
                        {equiObject?.name?.equipment_type_name}
                      </Text>
                    </View>
                  </View>

                  {/* Row 2: Model */}
                  <View style={styles.row}>
                    <Text style={styles.labelText(fontSize)}>{'Model :'}</Text>
                    <Text style={styles.valueText(fontSize)}>
                      {equiObject?.model_number}
                    </Text>
                    <View style={styles.rightAlignedContainer}>
                      <Text style={styles.requiredStyles(fontSize)}>
                        {equiObject?.manufacturer_code}
                      </Text>
                    </View>
                  </View>

                  {/* Row 3: Serial */}
                  <View style={styles.row}>
                    <Text style={styles.labelText(fontSize)}>{'Serial :'}</Text>
                    <Text style={styles.valueText(fontSize)}>
                      {equiObject?.serial_number}
                    </Text>
                    <View style={styles.rightAlignedContainer}>
                      <Text style={styles.requiredStyles(fontSize)}>
                        {equiObject?.location}
                      </Text>
                    </View>
                  </View>

                  {/* Row 4: Installed Date */}
                  <View style={styles.row}>
                    <Text style={styles.labelText(fontSize)}>
                      {'Installed :'}
                    </Text>
                    <Text style={styles.valueText(fontSize)}>
                      {moment(equiObject?.installed_date).format('MM/DD/YY')}
                    </Text>
                  </View>

                  {/* Row 5: Warranty Date */}
                  <View style={styles.row}>
                    <Text style={styles.labelText(fontSize)}>
                      {'Warranty :'}
                    </Text>
                    <Text style={styles.valueText(fontSize)}>
                      {moment(equiObject?.warranty_date).format('MM/DD/YY')}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    paddingHorizontal: 10,
                    marginTop: 5,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}>
                  <View style={{width: '20%'}}>
                    {equiObject?.active?.statusId === 1 ? (
                      <View
                        style={{
                          height: 20,
                          backgroundColor: '#def2ed',
                          // width: '23%',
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
                          // width: '23%',
                          // padding: 10,
                          justifyContent: 'center',
                          alignItems: 'center',
                          borderRadius: 15,
                        }}>
                        <Text>In Active</Text>
                      </View>
                    )}
                  </View>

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
                  {/* {equipTags?.length > 4 && !tagViewExpanded && (
              <TouchableOpacity onPress={() => settagViewExpanded(true)}>
                <Image
                  source={require('../../../assets/Images/elipsehorizontal.png')}
                  style={Workorderstyles.threedots}
                />
              </TouchableOpacity>
            )} */}
                </View>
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
              data={additionalFields}
              initialNumToRender={additionalFields?.length}
              keyExtractor={item => item?.field_id}
              renderItem={renderItemFun}
            />

            {/* <AdditionalFields
              additionalFields={additionalFields}
              setAdditionalFields={() => setAdditionalFields(!additionalFields)}
              navigation={navigation}
              funExpand={funExpand}
              additionalFieldsRes={additionalFields}
            /> */}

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
          // eqptType={true}
          removeItem={removeItem}
          eqptinfo={true}
          mBoardProps={{
            sono: route?.params?.sono,
            // custNo: item?.Customer?.id,
            // customerName: item?.Customer?.name,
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
    // marginTop: 2,
    letterSpacing: 0.01,
    // paddingLeft: 12,
    width:
      orientation === Varaitions.LANDSCAPE ? SearchDimensions.WIDTH75 : '70%',
    // height: 33,
    // textAlign: UpdateAppModal.LEFT,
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
    // fontFamily: FontsFamily.SOFIAPROMEDIUM,
    // fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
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
    // justifyContent: 'flex-end',
    // width: 130,
    // width: (WINDOWWIDTH * 60) / 100,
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
    // alignItems: alignProps.ITEMSCENTER,
    // justifyContent: JustifyContentProps.CONTENTCENTER,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTH25
        : SearchDimensions.WIDTHORIENTATION,
    // height: 64,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_400,
    fontSize: 14,
    letterSpacing: 0.01,
    color: Colors.details,
  }),
});
