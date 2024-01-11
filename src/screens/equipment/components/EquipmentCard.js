import React from 'react';
import {View, Text, TouchableOpacity, Image} from 'react-native';
import EquipmentStyles from '../EquipmentStyles';
import Strings from '../../../utils/Strings';
import TagItems from '../../workorder/workorder/tags/TagItems';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import TagNameModal from '../../workorder/modals/tagdeletemodal/TagNameModal';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import ColorModal from '../../workorderdetails/ColorModal';
import WoListAttachments from '../../workorder/workorder/WoListAttachments';
import {useNavigation} from '@react-navigation/native';
const EquipmentCard = ({item, index, woId, uId, route}) => {
  const newBuildRoute = route?.params?.params?.route
    ? route?.params?.params?.route
    : route?.params;
  const navigation = useNavigation();
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);
  const [tagsArr, setTagsArr] = React.useState(item?.tags);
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
  console.log('LoggerNew', route);

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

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
  return (
    <View style={{paddingHorizontal: 10, marginTop: 5}}>
      <TouchableOpacity
        onPress={() => {
          // Navigate to the specified screen with the updated parameters
          navigation.navigate(Strings.TOP_EQUIP_TABS_NAVIGATION, {
            screen: Strings.EQUIPMENT_INFO,
            params: {
              equipmentName: item?.equipment_type,
              equipmentId: item?.equipment_id,
              id: uId,
              route: newBuildRoute,
              equipObj: item,
            },
          });
        }}>
        <View key={index} style={EquipmentStyles.eqCardStyles}>
          <View style={EquipmentStyles.eqptMainView}>
            <View>
              <Text numberofLines={1} style={EquipmentStyles.EqHeaderText}>
                {item?.equipment_type}
              </Text>
            </View>
            <View style={EquipmentStyles.srNoView}>
              <TouchableOpacity
                onPress={() => {
                  setColorModalVisible(true);
                  setServiceId(woId);
                  setEquipmentId(item?.equipment_id);
                }}>
                <View style={EquipmentStyles.tagImgView}>
                  <Text style={EquipmentStyles.tagImgTxt}>{Strings.TAGS}</Text>
                  <Image
                    source={require('../../../assets/Images/addround.png')}
                    style={EquipmentStyles.addImgWhite}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>

          <View style={EquipmentStyles.eqCardRowView}>
            <View style={EquipmentStyles.eqSnoView}>
              <Text style={EquipmentStyles.serNoText}>Serial No :</Text>
              <Text style={EquipmentStyles.serNoValText}>
                {item?.serial_number}
              </Text>
            </View>
            <View style={EquipmentStyles.modelView}>
              <Text style={EquipmentStyles.modelText}>Modal No # :</Text>
              <Text style={EquipmentStyles.modelTextVal}>
                {item?.model_number}
              </Text>
            </View>
          </View>

          <View style={Workorderstyles.tagView}>
            {tagsArr?.slice(0, 4).map((it, index2) => (
              <TagItems
                key={it.id}
                it={it}
                item={item}
                handlerClick={handlerClick}
                handlerLongClick={handlerLongClick}
              />
            ))}
            {tagsArr?.length > 4 && !tagViewExpanded && (
              <TouchableOpacity onPress={() => settagViewExpanded(true)}>
                <Image
                  source={require('../../../assets/Images/elipsehorizontal.png')}
                  style={Workorderstyles.threedots}
                />
              </TouchableOpacity>
            )}
          </View>

          {tagViewExpanded && tagsArr?.length > 1 && (
            <View style={Workorderstyles.tagFirstView}>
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
                  {rowIndex === chunkArray(tagsArr?.slice(4), 4).length - 1 && (
                    <TouchableOpacity onPress={() => settagViewExpanded(false)}>
                      <Icon
                        name="chevron-up-outline"
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                        style={Workorderstyles.ChevronupIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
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
                      style={Workorderstyles.imgthreedots}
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
                            style={Workorderstyles.imageStyle}
                          />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ),
              )}
              {imageViewExpanded === true && (
                <TouchableOpacity onPress={() => setimageViewExpanded(false)}>
                  <Icon
                    name="chevron-up-outline"
                    size={IconSizes.MEDIUM}
                    color={Colors.black2}
                    style={Workorderstyles.imgLstIcon}
                  />
                </TouchableOpacity>
              )}
            </View>
          )}

          <View style={EquipmentStyles.tagsBottomMargin} />
          <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
            serviceId={serviceId}
            equipmentId={equipmentId}
            onNewTagPush={handleNewTagPush}
            handleClearAction={handleClearAction}
          />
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
        </View>
      </TouchableOpacity>
    </View>
  );
};

export default EquipmentCard;
