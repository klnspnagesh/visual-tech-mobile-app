import React, {useEffect, useState} from 'react';
import {View, Text, TouchableOpacity, Image, ScrollView} from 'react-native';
import EquipmentStyles from '../EquipmentStyles';
import Strings from '../../../utils/Strings';
import TagItems from '../../workorder/workorder/tags/TagItems';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import TagNameModal from '../../workorder/modals/tagdeletemodal/TagNameModal';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes, increaseIconSize} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import ColorModal from '../../workorderdetails/ColorModal';
import WoListAttachments from '../../workorder/workorder/WoListAttachments';
import {useNavigation} from '@react-navigation/native';
import CommonEquipObj from '../CommonEquipObj';
import {
  equipement_type,
  notesTagsTypes,
  WINDOWWIDTH,
} from '../../../utils/constants';
import {getEquiptagDetails} from '../../../sqlDatabase/LocalDbComponents/DbTags';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import {
  fetchSingeResultSet,
  findByEquipmentRcentViewExists,
  findByRecordeRcentViewExists,
} from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import TagModal from '../../workorderdetails/TagModal';
import {useFontSize} from '../../../components/FontSizeContext';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import db from '../../../sqlDatabase/SqliteMainDb';
import {Uuid} from '../../../services/Uuid';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {SubNavigation} from '../../../navigation/SubNavigation';

const EquipmentCard = ({
  item,
  index,
  woId,
  uId,
  route,
  mBoardProps,
  pageName,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const newBuildRoute = route?.params?.params?.route
    ? route?.params?.params?.route
    : route?.params;
  const eqItem = CommonEquipObj(item);

  let orientation = HandleModeChange();

  const navigation = useNavigation();
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);
  const [tagsArr, setTagsArr] = React.useState([]);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagFullName, SetTagFullName] = React.useState({});
  const [Wonum, SetWonum] = React.useState('');
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    useState(false);
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);

  const [cardViewExpanded, setcardViewExpanded] = React.useState(true);
  const [eqptTagView, seteqptTagView] = React.useState(false);
  const [eqID, setEqID] = useState(null);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };
  const uuid = Uuid();

  const getEquipmentTags = React.useCallback(async () => {
    const TagsList = await getEquiptagDetails(
      item?.work_order_id,
      item?.equipment_id,
    );

    const renameTagArr = TagsList?.map(item => ({
      color: item?.color,
      equipment_id: item?.equipment_id,
      id: item?.tag_id,
      name: item?.tag_data,
      work_order_id: item?.work_order_id,
      workflow_id: item?.workflow_id,
      workorder_workflow: item?.workorder_workflow_id || 0,
    }));
    setTagsArr(renameTagArr);
  }, [item]);

  React.useEffect(() => {
    getEquipmentTags();
  }, [getEquipmentTags]);

  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index2 = 0;
    while (index2 < arr.length) {
      const chunk = arr.slice(index2, index2 + size);
      chunkedArr.push(chunk);
      index2 += size;
    }
    return chunkedArr;
  }

  const tagUpdated = value => {
    const updateTagArr = tagsArr.filter(it => it.id !== value.id);
    setTagsArr(updateTagArr);
    setcardViewExpanded(true);
  };
  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
    SetWonum(item);
  };

  const handleNewTagPush = tag => {
    setTagsArr(prevTags => [...prevTags, tag]);
    setServiceId('');
  };
  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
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

  React.useEffect(() => {
    const checkMemoryBoard = async () => {
      const flag = await findByEquipmentRcentViewExists(
        10,
        item?.equipment_id,
        notesTagsTypes.equipment,
        // woId,
        // route?.params?.sono?,
      );

      setIsInMemoryBoard(flag);
    };
    checkMemoryBoard();
  }, [item?.equipment_id, route?.params?.sono]);
  return (
    <View style={EquipmentStyles.equipView}>
      <TouchableOpacity
        style={{width: '100%', alignItems: 'center'}}
        onPress={() => {
          // if (route?.params?.screen !== 'INFO_CUSTOMER') {
          // Navigate to the specified screen with the updated parameters
          navigation.navigate(Strings.TOP_EQUIP_TABS_NAVIGATION, {
            screen: Strings.EQUIPMENT_INFO,
            params: {
              equipmentName: item?.equipment_type,
              equipmentId: item?.equipment_id,
              id: uId,
              route: newBuildRoute,
              equipObj: item,
              editable: false,
              pageName:
                route?.params?.pageName === 'equipment'
                  ? route?.params?.pageName
                  : pageName,
              // sono: woId,
              sono: woId ? woId : route?.params?.sono,
              mBoardProps,
              status: route?.params?.jobStatus
                ? route?.params?.jobStatus
                : route?.params?.status,
              custName: route?.params?.custName
                ? route?.params?.custName
                : route.params.customerName,
              // custNo: route?.params?.custNo ? route?.params?.custNo : null,
              custNo: route?.params?.custNo
                ? route?.params?.custNo
                : route?.params?.custItem,
              interfacenumber: route?.params?.interfacenumber
                ? route?.params?.interfacenumber
                : null,
            },
          });
        }}
        // }}
      >
        <View key={index} style={EquipmentStyles.eqCardStyles(orientation)}>
          <View style={EquipmentStyles.eqptMainView}>
            {/* <TouchableOpacity
              onPress={() => setcardViewExpanded(!cardViewExpanded)}
              > */}
            <View
              style={{
                width: (WINDOWWIDTH * 60) / 100,
              }}>
              <Text
                style={EquipmentStyles.EqHeaderText(fontSize)}
                numberOfLines={1}>
                {/* {eqItem?.name?.equipment_type_name} */}
                {eqItem?.equipment_type}
              </Text>
            </View>
            {/* </TouchableOpacity> */}
            <View
              style={EquipmentStyles.srNoView}
              pointerEvents={
                route?.params?.jobStatus === 'Completed' ? 'none' : 'auto'
              }>
              {isInMemoryBoard ? (
                <View style={EquipmentStyles.memoView}>
                  <TouchableOpacity
                    onPress={() => {
                      // if (route?.params?.screen !== 'INFO_CUSTOMER') {
                      setMemoryBoardPreview(!MemoryBoardPreview);
                      setSelectedItem({...item, type: 'EQUIPMENT'});
                      // }
                    }}>
                    <Image
                      source={require('../../../assets/Images/MBoardBlue.png')}
                      style={EquipmentStyles.memoImg(iconSize)}
                    />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={() => {
                    setAddMemoryBoardModalVisible(true);
                    setEqID(item?.equipment_id);
                  }}>
                  <View style={EquipmentStyles.memoView}>
                    <Image
                      source={require('../../../assets/Images/MBoardimg.png')}
                      style={EquipmentStyles.memoImg(iconSize)}
                    />
                  </View>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={() => {
                  setColorModalVisible(true);
                  // setServiceId(woId);
                  setServiceId(woId ? woId : route?.params?.sono);
                  setEquipmentId(item?.equipment_id);
                }}>
                <View style={EquipmentStyles.tagImgView}>
                  <Text style={EquipmentStyles.tagImgTxt(fontSize)}>Tag</Text>
                  <Image
                    source={require('../../../assets/Images/addround.png')}
                    style={EquipmentStyles.addImgWhite(iconSize)}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>
          <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
            <View style={EquipmentStyles.modelView}>
              <Text style={EquipmentStyles.modelText(fontSize)}>
                Model No # :
              </Text>
              <Text
                numberOfLines={1}
                style={EquipmentStyles.modelTextVal(fontSize)}>
                {item?.model_number}
              </Text>
            </View>
            <View style={EquipmentStyles.eqSnoView}>
              <Text style={EquipmentStyles.serNoText(fontSize)}>
                Serial No # :
              </Text>
              <Text
                numberOfLines={1}
                style={EquipmentStyles.serNoValText(fontSize)}>
                {item?.serial_number}
              </Text>
            </View>
          </View>

          {cardViewExpanded === true && (
            <View>
              <ScrollView
                contentContainerStyle={{flexGrow: 1}}
                horizontal={false} // Allows vertical scrolling
                showsVerticalScrollIndicator={false} // Hide the scroll indicator
              >
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    padding: 3,
                  }}>
                  {tagsArr?.map(it => (
                    <TagItems
                      key={it.id}
                      it={it}
                      item={item}
                      handlerClick={handlerClick}
                      handlerLongClick={handlerLongClick}
                    />
                  ))}
                </View>
              </ScrollView>
              {/* <View style={Workorderstyles.tagView}>
                {tagsArr?.slice(0, 4).map((it, index2) => (
                  <TagItems
                    key={it.id}
                    it={it}
                    item={item}
                    handlerClick={handlerClick}
                    handlerLongClick={handlerLongClick}
                    isEquipmentTag={true}
                  />
                ))}
                {tagsArr?.length > 4 && !tagViewExpanded && (
                  <TouchableOpacity onPress={() => settagViewExpanded(true)}>
                    <Image
                      source={require('../../../assets/Images/elipsehorizontal.png')}
                      style={Workorderstyles.threedots(iconSize)}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {tagViewExpanded && tagsArr?.length > 1 && (
                <View style={Workorderstyles.tagSecondView}>
                  {chunkArray(tagsArr?.slice(4), 4).map((chunk, rowIndex) => (
                    <View key={rowIndex} style={Workorderstyles.threeIconsRow}>
                      {chunk.map(it => (
                        <TagItems
                          key={it.id}
                          it={it}
                          item={item}
                          handlerClick={handlerClick}
                          handlerLongClick={handlerLongClick}
                        />
                      ))}
                      {rowIndex ===
                        chunkArray(tagsArr?.slice(4), 4).length - 1 && (
                        <TouchableOpacity
                          onPress={() => settagViewExpanded(false)} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                          <Icon
                            name="chevron-up-outline"
                            size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                            color={Colors.black2}
                            style={Workorderstyles.ChevronupIcon}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>
              )}
              </View> */}
            </View>
          )}
          <View style={Workorderstyles.imagesView}>
            <View style={Workorderstyles.apiImage}>
              {item?.attachment?.slice(0, 6).map((it, index2) => (
                <View style={Workorderstyles.imageLeft} key={index2}>
                  <TouchableOpacity>
                    <WoListAttachments
                      key={it}
                      data={it}
                      navigation={navigation}
                    />
                  </TouchableOpacity>
                </View>
              ))}
              <View>
                {item?.attachment?.length > 6 && !imageViewExpanded && (
                  <TouchableOpacity onPress={() => setimageViewExpanded(true)}>
                    <Image
                      source={require('../../../assets/Images/elipsehorizontal.png')}
                      style={Workorderstyles.imgthreedots(iconSize)}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>

          {imageViewExpanded && item?.attachment?.length > 1 && (
            <View style={Workorderstyles.expandimagetagView}>
              {chunkArray(item?.attachment?.slice(6), 6).map(
                (chunk, rowIndex) => (
                  <View
                    key={rowIndex}
                    style={Workorderstyles.secondimgExpanded}>
                    {chunk.map((it, index2) => (
                      <View style={Workorderstyles.specificImg} key={it?.ID}>
                        <TouchableOpacity>
                          <Image
                            source={
                              it?.thumbnail.includes('base64')
                                ? {uri: it?.thumbnail}
                                : {
                                    uri: `data:${it.file_type};base64,${it.thumbnail}`,
                                  }
                            }
                            style={Workorderstyles.imageStyle(iconSize)}
                          />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ),
              )}
              {imageViewExpanded === true && (
                <TouchableOpacity
                  onPress={() => setimageViewExpanded(false)}
                  hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                  <Icon
                    name="chevron-up-outline"
                    size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                    color={Colors.black2}
                    style={Workorderstyles.imgLstIcon}
                  />
                </TouchableOpacity>
              )}
            </View>
          )}

          <View style={EquipmentStyles.tagsBottomMargin} />

          {/* <TagModal
            handlecolorModal={() => setColorModalVisible(!ColorModalVisible)}
            ColorModalVisible={ColorModalVisible}
          /> */}

          {/* <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
            serviceId={serviceId}
            equipmentId={equipmentId}
            onNewTagPush={handleNewTagPush}
            handleClearAction={handleClearAction}
          /> */}

          <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
            serviceId={serviceId}
            equipmentId={equipmentId}
            workflowId={0}
            onNewTagPush={handleNewTagPush}
            handleClearAction={handleClearAction}
            uuid={uuid}
            equipmentTag={true}
            referenceType={notesTagsTypes.equipment}
          />

          {MemoryBoardPreview && (
            <MemoryBoardModalPreview
              ModalVisible={() => setMemoryBoardPreview(false)}
              handleModal={MemoryBoardPreview}
              navigation={navigation}
              preview={selectedItem}
              pageName={
                route?.params?.pageName === 'equipment'
                  ? route?.params?.pageName
                  : pageName
              }
              // eqptType={true}
              route={route}
              // eqptType={true}
              removeItem={removeItem}
              mBoardProps={{
                sono: mBoardProps?.sono
                  ? mBoardProps?.sono
                  : route?.params?.sono,
                custNo: mBoardProps?.custNo,
                customerName: mBoardProps?.customerName,
                customerDesc: mBoardProps?.customerDesc,
                WoData: mBoardProps?.WoData,
                interfacenumber: mBoardProps?.interfacenumber,
              }}
              // mBoardProps={{
              //   sono: mBoardProps?.sono
              //     ? mBoardProps?.sono
              //     : route?.params?.sono,
              //   custNo: mBoardProps?.custNo,
              //   customerName: mBoardProps?.customerName,
              //   interfacenumber: mBoardProps?.interfacenumber,

              // }}
              setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
            />
          )}
          <DeleteTagModal
            handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
            handleDeleteTagCloseModal={DeleteTagModalVisible}
            navigation={navigation}
            tagname={DeleteTag}
            tagupdate={value => tagUpdated(value)}
          />
          <TagNameModal
            handleTagNameModal={() => setTagNameModalVisible(false)}
            handleTagNameCloseModal={TagNameModalVisible}
            navigation={navigation}
            tagfullname={TagFullName}
            workordernum={Wonum}
          />

          <AddMemoryBoardNote
            ModalVisible={() => setAddMemoryBoardModalVisible(false)}
            handleModal={AddMemoryBoardModalVisible}
            navigation={navigation}
            mBoardProps={{
              sono: woId ? woId : route?.params?.sono,
            }}
            equipment={true}
            EQUIPMENTINFO={true}
            EQUIPMENTID={eqItem.equipment_id}
            setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
          />

          {/* <AddMemoryBoardNote
        ModalVisible={() => setAddMemoryBoardModalVisible(false)}
        handleModal={AddMemoryBoardModalVisible}
        navigation={navigation}
        mBoardProps={{sono: route?.params?.equipmentId}}
        equipment={true}
        EQUIPMENTINFO={true}
        EQUIPMENTID={route?.params?.equipmentId}
        setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
      /> */}
        </View>
      </TouchableOpacity>
    </View>
  );
};

export default EquipmentCard;
