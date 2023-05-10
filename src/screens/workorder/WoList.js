import {
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import Workorderstyles from './WorkorderStyles';

const WoList = ({item}) => {
  const [woViewExpanded, setwoViewExpanded] = React.useState(true);

  return (
    <View style={Workorderstyles.listPageMainView}>
      <View key={item.id}>
        <View>
          <View
            style={Workorderstyles.woCustNameMainView}>
            <View style={Workorderstyles.iconandWoNameView}>
              <TouchableOpacity
                onPress={() => setwoViewExpanded(!woViewExpanded)}>
                <View>
                  <Icon
                    name={
                      woViewExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={22}
                    color={'#787a7c'}
                  />
                </View>
              </TouchableOpacity>
              <View>
                <Text
                  style={Workorderstyles.woNameText}>
                  Work Order Name#{item.id}
                </Text>
              </View>
            </View>
            <View>
              <Text
                numberOfLines={1}
                style={Workorderstyles.customerText}>
                {item.Customer.name}
              </Text>
            </View>
          </View>

          <View
            style={Workorderstyles.statusMainView}>
            <View
              style={{
                // backgroundColor: '#def2ed',
                backgroundColor:
                  item.status === 'Completed'
                    ? '#DEF2ED'
                    : item.status === 'In Progress'
                    ? '#FFEBEC'
                    : 'red',
                marginLeft: 3,
                height: 20,
                width: 96,
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: 5,
              }}>
              <Text
                style={{
                  color:
                    item.status === 'Completed'
                      ? '#26A688'
                      : item.status === 'InProgress'
                      ? '#F02E2E'
                      : 'red',
                  fontSize: 10,
                  fontFamily: 'Sofia Pro Regular',
                  letterSpacing: 1.5,
                  fontWeight: 'bold',
                }}>
                {item.status.toUpperCase()}
              </Text>
            </View>
            <View style={Workorderstyles.reqDateView}>
              <Text
                style={Workorderstyles.reqDate}>
                {moment(item.request_date).format('MM/DD/YYYY')}
              </Text>
              <TouchableOpacity>
                <Icon
                  name="person"
                  size={18}
                  color={'#3a3d41'}
                  style={Workorderstyles.iconsStyle}
                />
              </TouchableOpacity>
              <TouchableOpacity>
                <Icon
                  name="location"
                  size={18}
                  color={'#3a3d41'}
                  style={Workorderstyles.iconsStyle}
                />
              </TouchableOpacity>
              <TouchableOpacity>
                <Icon
                  name="share-social"
                  size={18}
                  color={'#3a3d41'}
                  style={Workorderstyles.iconsStyle}
                />
              </TouchableOpacity>
            </View>
          </View>
          {woViewExpanded === true && (
            <View>
              <View
                style={Workorderstyles.tagsMainView}>
                <View
                  style={Workorderstyles.tag1View}>
                  <Text
                    style={Workorderstyles.tagText}>
                    TAG 1
                  </Text>
                </View>
                <View
                  style={Workorderstyles.tag2View}>
                  <Text
                    style={Workorderstyles.tagText}>
                    TAG 2
                  </Text>
                </View>
                <View
                  style={Workorderstyles.tag2View}>
                  <Text
                    style={Workorderstyles.tagText}>
                    TAG 3
                  </Text>
                </View>

                <View
                  style={Workorderstyles.tag2View}>
                  <Text
                    style={Workorderstyles.tagText}>
                    TAG 4
                  </Text>
                </View>

                <View
                  style={Workorderstyles.tag2View}>
                  <Text
                    style={Workorderstyles.tagText}>
                    TAG 5
                  </Text>
                </View>
                <Icon name="chevron-forward" size={22} color={'#787a7c'} />
              </View>

              <View
                style={Workorderstyles.woEquipLibMainView}>
                <TouchableOpacity>
                  <View
                    style={Workorderstyles.woEqipLibInsideView}>
                    <Icon
                      name="settings"
                      size={18}
                      color={'#787a7d'}
                      style={Workorderstyles.iconStyle}
                    />
                    <Text
                      style={Workorderstyles.WoEquipLibText}>
                      Workflow (1)
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity>
                  <View
                    style={Workorderstyles.woEqipLibInsideView}>
                    <Icon
                      name="calendar"
                      size={18}
                      color={'#787a7d'}
                      style={Workorderstyles.iconsStyle}
                    />
                    <Text
                      style={Workorderstyles.WoEquipLibText}>
                      Equipment ({item.Equipments.length})
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity>
                  <View
                    style={Workorderstyles.woEqipLibInsideView}>
                    <Icon
                      name="options"
                      size={18}
                      color={'#787a7d'}
                      style={Workorderstyles.iconStyle}
                    />
                    <Text
                      style={Workorderstyles.WoEquipLibText}>
                      Library (13)
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={Workorderstyles.descriptionView}>
                <Text
                  style={Workorderstyles.descTextView}>
                  This Work Order will be completed on an Ac uni located towards
                  the back of the house
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

export default WoList;
