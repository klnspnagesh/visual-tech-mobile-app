import React, {useState} from 'react';
import {View, Text, TouchableOpacity, Image} from 'react-native';
import TagItems from '../../workorder/workorder/tags/TagItems';
import EquipmentStyles from '../EquipmentStyles';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {equipement_type} from '../../../utils/constants';
import Strings from '../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconSizes} from '../../../utils/Values';
import Colors from '../../../utils/Colors';

const EquipmentCard = ({
  item,
  index,
  woViewExpanded,
  handlerClick,
  handlerLongClick,
}) => {
  const [colorModalVisible, setColorModalVisible] = useState(false);
  const [equipmentId, setEquipmentId] = useState(item?.alternate_equipment);
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);
  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;

    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }

    return chunkedArr;
  }
  console.log('LoggerNew', item);
  return (
    <View key={index} style={EquipmentStyles.eqCardStyles}>
      <View style={EquipmentStyles.eqptMainView}>
        <View>
          <Text numberofLines={1} style={EquipmentStyles.EqHeaderText}>
            {equipement_type[item?.equipment_type + 1]?.value}
          </Text>
        </View>
        <View style={EquipmentStyles.srNoView}>
          <TouchableOpacity
            onPress={() => {
              setColorModalVisible(true);
              setEquipmentId(item?.alternate_equipment);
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
          <Text style={EquipmentStyles.modelTextVal}>{item?.model_number}</Text>
        </View>
      </View>

      {woViewExpanded === true && (
        <View>
          <View style={Workorderstyles.tagViewEqpt}>
            {item?.tags?.slice(0, 4).map(it => (
              <TagItems
                key={it.id}
                it={it}
                item={item}
                handlerClick={handlerClick}
                handlerLongClick={handlerLongClick}
              />
            ))}
            {item?.tags?.length > 4 && !tagViewExpanded && (
              <TouchableOpacity onPress={() => settagViewExpanded(true)}>
                <Image
                  source={require('../../../assets/Images/elipsehorizontal.png')}
                  style={Workorderstyles.threedots}
                />
              </TouchableOpacity>
            )}
          </View>
          {tagViewExpanded && item?.tags?.length > 1 && (
            <View style={Workorderstyles.tagFirstView}>
              {chunkArray(item?.tags?.slice(4), 4).map((chunk, rowIndex) => (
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
                    chunkArray(item?.tags?.slice(4), 4).length - 1 && (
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
        </View>
      )}
      <View style={EquipmentStyles.tagsBottomMargin}></View>
    </View>
  );
};

export default EquipmentCard;
