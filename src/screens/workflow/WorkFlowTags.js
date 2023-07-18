import React from 'react';
import {View, Text, TouchableOpacity, Image} from 'react-native';
import {WorkFlowStyles} from './WorkFlowStyles';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {IconSizes} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';

const WorkFlowTags = ({route, item, addedTag, isTagAdded}) => {
  const [tagViewExpanded, setTagViewExpanded] = React.useState({});
  const [tagsArr, setTagsArr] = React.useState([item]);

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

  return (
    <View>
      <View style={WorkFlowStyles.tagsView}>
        {tagsArr.slice(0, 4).map(tagnames => (
          <TouchableOpacity>
            <View style={WoDetailsStyles.tagNameView} key={tagnames.id}>
              <Text
                style={[
                  WoDetailsStyles.tagnameColorStyle,
                  {backgroundColor: tagnames.color},
                ]}>
                {tagnames.name && tagnames.name.length > 8
                  ? tagnames.name.substring(0, 8)
                  : tagnames.name || 'Empty'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
        {tagsArr.length > 4 && !tagViewExpanded[item.workflow_id] && (
          <TouchableOpacity>
            <Image
              source={require('../../assets/Images/elipsehorizontal.png')}
              style={WoDetailsStyles.threedots}
            />
          </TouchableOpacity>
        )}
      </View>
      {tagViewExpanded[item.workflow_id] && tagsArr.length > 4 && (
        <View style={WorkFlowStyles.tagsexpand}>
          {chunkArray(tagsArr.slice(4), 4).map((chunk, rowIndex) => (
            <View key={rowIndex} style={WoDetailsStyles.detailsTags}>
              {chunk.map(it => (
                <TouchableOpacity>
                  <View style={WoDetailsStyles.tagNameView} key={it.id}>
                    <Text
                      style={[
                        WoDetailsStyles.tagnameColorStyle,
                        {backgroundColor: it.color},
                      ]}>
                      {it.name && it.name.length > 8
                        ? it.name.substring(0, 8)
                        : it.name || 'Empty'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
              {/* {!tagViewExpanded[it.workflow_id] && it.tags.length > 4 && ( */}
              {rowIndex === chunkArray(tagsArr.slice(4), 4).length - 1 && (
                <TouchableOpacity>
                  <Icon
                    name={Strings.CHEVRONUPOUTLINE}
                    size={IconSizes.MEDIUM}
                    color={Colors.black2}
                    style={WoDetailsStyles.chevronUpIcon}
                  />
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
};
export default WorkFlowTags;
