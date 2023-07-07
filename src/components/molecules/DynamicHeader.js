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
import {
  FontsValues,
  FontsFamily,
  paddingValues,
  alignProps,
  FlexProps,
  JustifyContentProps,
  FontWeight,
  IconSizes,
} from '../../utils/Values';

import {Image} from 'react-native';
import {
  BOTTOM_TAB_NAVIGATION,
  Status,
  WINDOWWIDTH,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import SoStatusModal from './SoStatusModal';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';

const DynamicHeader = ({route, navigation, title}) => {
  const params = route.params.params !== undefined ?route.params.params:route.params;
  const [isInSelection, setIsInSelection] = React.useState(false);
  const [prevStatus, setPrevStatus] = React.useState(route?.params?.jobStatus);
  const [action, setAction] = React.useState(false);
  const [WorkflowheaderModalVisible, setWorkflowheaderModalVisible] =
  React.useState(false);

  const handleNewStatusPush = newStatus => {
    setPrevStatus(newStatus);
  };

  const getColor = () => {
    const color = getStatusColor(prevStatus);
    return color;
  };

  React.useEffect(() => {
    prevStatus === Status.TO_DO ? setAction(true) : setAction(false);
  }, [prevStatus]);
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
              {params.sono}
            </Text>
            <Text numberOfLines={1} style={styles.custName}>
              • {params.customerName}
            </Text>
          </View>
          {action ? (
            <TouchableOpacity onPress={() => setIsInSelection(true)}>
              <Text style={[styles.jobStatusStyle, {color: getColor()}]}>
                {prevStatus}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity>
              <Text style={[styles.jobStatusStyle, {color: getColor()}]}>
                {prevStatus}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={[styles.bottomLine, {borderBottomColor: getColor()}]} />
        <WorkFlowHeaderModal
          handleWorkFlowHeaderModal={() => setWorkflowheaderModalVisible(false)}
          handleWorkflowHeaderCloseModal={WorkflowheaderModalVisible}
          navigation={navigation}
          route={route}
        />
      </View>
      <SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
        status={route?.params?.jobStatus}
        navigation={navigation}
        sono={route?.params?.sono}
        handleNewStatusPush={handleNewStatusPush}
      />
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
    alignSelf: alignProps.FLEXEND,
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
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  titleColor: {
    color: Colors.black3,
    fontSize: FontsValues.SEMILARGE,
    fontWeight: FontWeight.BOLD,
  },
  direction: {flexDirection: FlexProps.DIRECTIONROW},
  backbutton: {marginTop: 2},
  headerDetails: {marginTop: 45},
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
  },
});
