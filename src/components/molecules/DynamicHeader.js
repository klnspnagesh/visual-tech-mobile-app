import React from 'react';

import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {getStatusColor} from '../../utils/StatusColors';

import {Image} from 'react-native';
import {BOTTOM_TAB_NAVIGATION, WINDOWWIDTH} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Colors from '../../utils/Colors';
import {FontsFamily, FontsValues, IconSizes} from '../../utils/Values';
import Strings from '../../utils/Strings';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';

const DynamicHeader = ({route, navigation, title}) => {
  const [WorkflowheaderModalVisible, setWorkflowheaderModalVisible] =
    React.useState(false);
  const getColor = () => {
    const jobStatus = route?.params?.jobStatus;
    const color = getStatusColor(jobStatus);
    return color;
  };

  return (
    <SafeAreaView>
      <View style={styles.headerDetails}>
        <View style={styles.threeViews}>
          <TouchableOpacity
            onPress={() => {
              SubNavigation({
                to: BOTTOM_TAB_NAVIGATION,
                params: '',
                navigation: navigation,
              });
            }}>
            <Image
              source={require('../../assets/Images/BackArrow.png')}
              style={styles.backbutton}
            />
          </TouchableOpacity>

          <Text style={styles.titleColor}>{title}</Text>

          <TouchableOpacity onPress={() => setWorkflowheaderModalVisible(true)}>
            <Icon
              name={'ellipsis-vertical'}
              size={IconSizes.SMALL}
              style={{color: Colors.black}}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.woView}>
          <View style={styles.direction}>
            <Text style={styles.wotxtStyle}>
              {Strings.WORKORDER3}
              {route.params.sono}
            </Text>
            <Text numberOfLines={1} style={styles.custName}>
              .{route.params.customerName}
            </Text>
          </View>
          <View>
            <Text style={[styles.jobStatusStyle, {color: getColor()}]}>
              {route.params.jobStatus}
            </Text>
          </View>
        </View>
        <View style={[styles.bottomLine, {borderBottomColor: getColor()}]} />
        <WorkFlowHeaderModal
          handleWorkFlowHeaderModal={() => setWorkflowheaderModalVisible(false)}
          handleWorkflowHeaderCloseModal={WorkflowheaderModalVisible}
          navigation={navigation}
          route={route}
        />
      </View>
    </SafeAreaView>
  );
};
export default DynamicHeader;

const styles = StyleSheet.create({
  bottomLine: {
    borderBottomWidth: 2,
    width: WINDOWWIDTH,
  },
  jobStatusStyle: {
    alignSelf: 'flex-end',
    marginRight: 1,
    marginTop: 8,
  },
  custName: {
    fontSize: FontsValues.MEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    marginLeft: 5,
    width: 80,
  },
  wotxtStyle: {
    fontSize: FontsValues.MEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  },
  woView: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    marginTop: 2,
    justifyContent: 'space-between',
  },
  titleColor: {
    color: Colors.black3,
    fontSize: FontsValues.SEMILARGE,
    fontWeight: 'bold',
  },
  direction: {flexDirection: 'row'},
  backbutton: {marginTop: 2},
  headerDetails: {marginTop: 45},
  threeViews: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginTop: 2,
  },
});
