import {
  Text,
  TouchableOpacity,
  Linking,
  Share,
  View,
  Image,
} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import Workorderstyles from './WorkorderStyles';
import {SubNavigation} from '../../navigation/SubNavigation';
import {shareFun} from '../../services/WorkOrderService';
import {
  TO_DO,
  IN_PROGRESS,
  COMPLITED,
  CUSTOMER,
  WORKFLOW,
  EQUIPMENT,
  LIBRARY,
} from '../../utils/constants';

const WoList = ({item, navigation}) => {
  const [woViewExpanded, setwoViewExpanded] = React.useState(true);

  return (
    <View style={Workorderstyles.listPageMainView}>
      <View key={item.id}>
        <View>
          <View style={Workorderstyles.woCustNameMainView}>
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
                <Text style={Workorderstyles.woNameText}>
                  Work Order Name#{item.id}
                </Text>
              </View>
            </View>
            <View>
              <Text numberOfLines={1} style={Workorderstyles.customerText}>
                {item.Customer.name}
              </Text>
            </View>
          </View>

          <View style={Workorderstyles.statusMainView}>
            <View
              style={
                item.status === COMPLITED
                  ? Workorderstyles.statusCompleted
                  : item.status === IN_PROGRESS
                  ? Workorderstyles.statusInProgress
                  : item.status === TO_DO
                  ? Workorderstyles.statusToDo
                  : Workorderstyles.statusHold
              }>
              <Text
                style={{
                  color:
                    item.status === COMPLITED
                      ? 'red'
                      : item.status === IN_PROGRESS
                      ? 'green'
                      : item.status === TO_DO
                      ? 'yellow'
                      : 'blue',
                  fontSize: 10,
                  fontFamily: 'Sofia Pro Regular',
                  letterSpacing: 1.5,
                  fontWeight: 'bold',
                }}>
                {item.status.toUpperCase()}
              </Text>
            </View>
            <View style={Workorderstyles.reqDateView}>
              <Text style={Workorderstyles.reqDate}>
                {moment(item.request_date).format('MM/DD/YYYY')}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  SubNavigation({
                    to: CUSTOMER,
                    params: '',
                    navigation: navigation,
                  });
                }}>
                <Icon
                  name="person"
                  size={18}
                  color={'#3a3d41'}
                  style={Workorderstyles.iconsStyle}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  Linking.openURL(
                    `google.navigation:q=${item.Customer.latitude}+${item.Customer.longitude}`,
                  )
                }>
                <Icon
                  name="location"
                  size={18}
                  color={'#3a3d41'}
                  style={Workorderstyles.iconsStyle}
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => shareFun(item)}>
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
              <View style={Workorderstyles.tagsMainView}>
                <View style={Workorderstyles.tag1View}>
                  <Text style={Workorderstyles.tagText}>TAG 1</Text>
                </View>
                <View style={Workorderstyles.tag2View}>
                  <Text style={Workorderstyles.tagText}>TAG 2</Text>
                </View>
                <View style={Workorderstyles.tag2View}>
                  <Text style={Workorderstyles.tagText}>TAG 3</Text>
                </View>

                <View style={Workorderstyles.tag2View}>
                  <Text style={Workorderstyles.tagText}>TAG 4</Text>
                </View>

                <View style={Workorderstyles.tag2View}>
                  <Text style={Workorderstyles.tagText}>TAG 5</Text>
                </View>
                <Icon name="chevron-forward" size={22} color={'#787a7c'} />
              </View>

              <View style={Workorderstyles.woEquipLibMainView}>
                <TouchableOpacity
                  onPress={() => {
                    SubNavigation({
                      to: WORKFLOW,
                      params: '',
                      navigation: navigation,
                    });
                  }}>
                  <View style={Workorderstyles.woEqipLibInsideView}>
                    <Image
                      source={require('../../assets/Images/wrench.png')}
                      style={{height: 22, width: 20}}
                    />
                    {/* <Icon
                      name="settings"
                      size={18}
                      color={'#787a7d'}
                      style={Workorderstyles.iconStyle}
                    /> */}
                    <Text style={Workorderstyles.WoEquipLibText}>
                      Workflow (1)
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    SubNavigation({
                      to: EQUIPMENT,
                      params: '',
                      navigation: navigation,
                    });
                  }}>
                  <View style={Workorderstyles.woEqipLibInsideView}>
                    <Image
                      source={require('../../assets/Images/Vector.png')}
                      style={{height: 18, width: 22}}
                    />
                    {/* <Icon
                      name="calendar"
                      size={18}
                      color={'#787a7d'}
                      style={Workorderstyles.iconsStyle}
                    /> */}
                    <Text style={Workorderstyles.WoEquipLibText}>
                      Equipment ({item.Equipments.length})
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    SubNavigation({
                      to: LIBRARY,
                      params: '',
                      navigation: navigation,
                    });
                  }}>
                  <View style={Workorderstyles.woEqipLibInsideView}>
                    <Image
                      source={require('../../assets/Images/Library.png')}
                      style={{height: 22, width: 11}}
                    />
                    {/* <Icon
                      name="options"
                      size={18}
                      color={'#787a7d'}
                      style={Workorderstyles.iconStyle}
                    /> */}
                    <Text style={Workorderstyles.WoEquipLibText}>
                      Library (13)
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={Workorderstyles.descriptionView}>
                <Text style={Workorderstyles.descTextView}>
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
