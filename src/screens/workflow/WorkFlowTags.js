import React from 'react';
import {View, Text, TouchableOpacity, Image} from 'react-native';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';

const WorkFlowTags = ({item}) => {
  console.log(item, 'test');
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);

  return (
    <View>
      
      <TouchableOpacity
                          style={Workorderstyles.tagNameView}
                          key={item.id}>
                          <View>
                            <Text
                              style={[
                                Workorderstyles.tagnameColorStyle,
                                {backgroundColor: item.color},
                              ]}>
                              {item.name && item.name.length > 8
                                ? item.name.substring(0, 8) + '...'
                                : item.name || 'Empty'}
                            </Text>
                          </View>
                        </TouchableOpacity>
    </View>
  );
};

export default WorkFlowTags;

{
  /* <TouchableOpacity
                      style={{flex:1,flexDirection:'row',paddingHorizontal:15}}
                     >
                      <View>
                        <Text
                          style={[
                            Workorderstyles.tagnameColorStyle,
                            {backgroundColor: item.color},
                          ]}>
                          {item.name && item.name.length > 8
                            ? item.name.substring(0, 8) + '...'
                            : item.name || 'Empty'}
                        </Text>
                      </View>
                    </TouchableOpacity> */
}

{
  /* {item.length > 4 && !tagViewExpanded && (
                    <TouchableOpacity onPress={() => settagViewExpanded(true)}>
                      <Image
                        source={require('../../assets/Images/elipsehorizontal.png')}
                        style={Workorderstyles.threedots}
                      />
                    </TouchableOpacity>
                  )} */
}

{
  /* {tagViewExpanded && item.length > 1 && (
                  <View style={Workorderstyles.tagFirstView}>
                    {chunkArray(item.slice(4), 4).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.threeIconsRow}>
                          {chunk.map((it, index) => (
                            <View
                              style={Workorderstyles.tagNameView}
                              key={it.id}>
                              <Text
                                style={[
                                  Workorderstyles.tagnameColorStyle,
                                  {backgroundColor: it.color},
                                ]}>
                                {it.name && it.name.length > 8
                                  ? it.name.substring(0, 8) + '...'
                                  : it.name || 'Empty'}
                              </Text>
                            </View>
                          ))}
                          {rowIndex ===
                            chunkArray(item.slice(4), 4).length - 1 && (
                            <TouchableOpacity
                              onPress={() => settagViewExpanded(false)}>
                              <Icon
                                name="chevron-up-outline"
                                size={22}
                                color={Colors.black2}
                                style={Workorderstyles.ChevronupIcon}
                              />
                            </TouchableOpacity>
                          )}
                        </View>
                      ),
                    )}
                  </View>
                )} */
}
