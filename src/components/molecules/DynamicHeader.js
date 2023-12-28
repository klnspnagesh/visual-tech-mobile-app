import React from 'react';

import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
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
  IconNames,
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
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
const FilterMain = '../../assets/Images/FilterIcon.png';
import WorkFlowFilterModal from '../../screens/workflow/WorkFlowModals/WoStatusUpdateModal';
import LibraryFilterModal from '../../screens/library/modals/LibraryFilterModal';
import {useIsFocused} from '@react-navigation/native';
import { HandleModeChange } from '../../utils/OrientationChange';



const DynamicHeader = ({route, navigation, title, handleWoStatusFun}) => {
  const [isInSelection, setIsInSelection] = React.useState(false);
  const [prevStatus, setPrevStatus] = React.useState(route?.jobStatus);
  const [action, setAction] = React.useState(false);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] =
    React.useState(false);
  const [workFlowsHeaderModalVisable, setWorkFlowsHeaderModalVisable] =
    React.useState(false);
  const [libraryHeaderModalVisable, setLibraryHeaderModalVisable] =
    React.useState(false);
  const [filterIconVisable, setFilterIconVisable] = React.useState(false);
  const [filterHeaderModalVisable, setFilterHeaderModalVisable] =
    React.useState(false);
  const isFocused = useIsFocused();
  let orientation = HandleModeChange();

  const handleNewStatusPush = newStatus => {
    setPrevStatus(newStatus.data.status);
    handleWoStatusFun(newStatus);
  };

  const getColor = () => {
    const color = getStatusColor(route?.jobStatus);
    return color;
  };
  const getActionOnHeader = () => {
    if (title === Strings.WODETAIL) {
      setDetailsHeaderModalVisable(true);
    }
    if (title === Strings.WOWORKFLOW) {
      setWorkFlowsHeaderModalVisable(true);
    }
    if (title === Strings.WOLIBRARY) {
      setLibraryHeaderModalVisable(true);
    }
  };

  React.useEffect(() => {
    route?.jobStatus === Status.TO_DO ? setAction(true) : setAction(false);

    if (title === Strings.WOWORKFLOW) {
      setFilterIconVisable(true);
    }
    if (title === Strings.WOLIBRARY) {
      setFilterIconVisable(false);
    }
    if (title === Strings.WODETAIL) {
      setFilterIconVisable(false);
      setDetailsHeaderModalVisable(false);
    }
  }, [prevStatus, isFocused, title, route?.jobStatus]);

  // React.useEffect(() => {
  //   prevStatus === Status.TO_DO ? setAction(true) : setAction(false);
  // }, [prevStatus, route?.jobStatus]);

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
          <View style={styles.filterMainTop}>
            {filterIconVisable && (
              <View>
                <TouchableOpacity
                  onPress={() => setFilterHeaderModalVisable(true)}>
                  <Image
                    style={styles.filterMain}
                    source={filterIconVisable && require(FilterMain)}
                    color={Colors.shadow}
                  />
                </TouchableOpacity>
              </View>
            )}
            {title !== Strings.WOLIBRARY ? (
              <View>
                <TouchableOpacity onPress={() => getActionOnHeader()}>
                  <Icon
                    name={IconNames.ELLIPSISVERTICAL}
                    size={IconSizes.SMALL}
                    style={{color: Colors.black}}
                  />
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <TouchableOpacity onPress={() => getActionOnHeader()}>
                  <Image
                    style={styles.filterMain}
                    source={require(FilterMain)}
                    color={Colors.shadow}
                  />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        <View style={styles.woView}>
          <View style={styles.direction}>
            <Text style={styles.wotxtStyle}>
              {Strings.WORKORDER3}
              {route?.sono}
            </Text>
            <Text numberOfLines={1} style={styles.custName}>
              • {route?.customerName}
            </Text>
          </View>
          {action ? (
            <TouchableOpacity onPress={() => setIsInSelection(true)}>
              <Text style={[styles.jobStatusStyle, {color: getColor()}]}>
                {route?.jobStatus}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity>
              <Text style={[styles.jobStatusStyle, {color: getColor()}]}>
                {route?.jobStatus}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={[styles.bottomLine(orientation), {borderBottomColor: getColor()}]} />
        <WorkFlowHeaderModal
          handleWorkFlowHeaderModal={() =>
            setWorkFlowsHeaderModalVisable(false)
          }
          handleWorkflowHeaderCloseModal={workFlowsHeaderModalVisable}
          navigation={navigation}
          route={route}
          status={route?.jobStatus}
          sono={route?.sono}
          handleNewStatusPush={handleNewStatusPush}
        />
        <DetailHeaderModal
          handleWorkFlowHeaderModal={() => setDetailsHeaderModalVisable(false)}
          handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
          navigation={navigation}
          route={route}
          isFocused={isFocused}
          isSearch={'GLOBAL_SEARCH'}
        />
        {/* <WorkFlowFilterModal
          modalVisible={filterHeaderModalVisable}
          handleModal={() => setFilterHeaderModalVisable(false)}
          navigation={navigation}
        /> */}
        <LibraryFilterModal
          ModalVisible={() => setLibraryHeaderModalVisable(false)}
          handleModal={libraryHeaderModalVisable}
          navigation={navigation}
        />
      </View>
      <SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
        status={route?.jobStatus}
        navigation={navigation}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
      />
    </SafeAreaView>
  );
};
export default DynamicHeader;

const styles = StyleSheet.create(
  {
  bottomLine:(orientation)=>({
    borderBottomWidth: 2,
    width:  HandleModeChange() === 'LANDSCAPE' ? Dimensions.get('window').width : WINDOWWIDTH,
  }),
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
  backbutton: {marginTop:2},
  headerDetails: {marginTop: 45},
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
  },
  filterMain: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  filterMainTop: {flexDirection: FlexProps.DIRECTIONROW},
});
