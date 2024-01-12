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
  alignProps,
  FlexProps,
  FontWeight,
  IconSizes,
  IconNames,
  SearchDimensions,
  JustifyContentProps,
} from '../../utils/Values';

import {Image} from 'react-native';
import {BOTTOM_TAB_NAVIGATION, Status} from '../../utils/constants';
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

const EquipDynamicHeader = ({route, navigation, title}) => {
  console.log(route, 'routeEquipDynamicHeader');
  const [isInSelection, setIsInSelection] = React.useState(false);
  const [prevStatus, setPrevStatus] = React.useState(route?.jobStatus);
  const [action, setAction] = React.useState(false ? action : true);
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
  const handleNewStatusPush = newStatus => {
    setPrevStatus(newStatus);
  };

  const getColor = () => {
    return getStatusColor(prevStatus);
  };
  const getActionOnHeader = () => {
    title === Strings.WODETAIL
      ? setDetailsHeaderModalVisable(true)
      : title === Strings.WOWORKFLOW
      ? setWorkFlowsHeaderModalVisable(true)
      : title === Strings.WOLIBRARY && setLibraryHeaderModalVisable(true);
  };

  React.useEffect(() => {
    prevStatus === Status.TO_DO ? setAction(true) : setAction(false);
    setFilterIconVisable(
      title === Strings.WOWORKFLOW
        ? true
        : title === Strings.WOLIBRARY
        ? false
        : title === Strings.WODETAIL
        ? (setDetailsHeaderModalVisable(false), false)
        : false,
    );
    setPrevStatus(route?.jobStatus);
  }, [prevStatus, isFocused, title, route?.jobStatus]);

  return (
    <SafeAreaView>
      <View style={styles.headerDetails}>
        <View style={styles.threeViews}>
          <TouchableOpacity
            onPress={() => {
              navigation.goBack();
              // SubNavigation({
              //   to: BOTTOM_TAB_NAVIGATION,
              //   params: '',
              //   navigation: navigation,
              // });
            }}>
            <Image
              source={require('../../assets/Images/BackArrow.png')}
              style={styles.backbutton}
            />
          </TouchableOpacity>
          <View style={styles.titleView}>
            <Text style={styles.titleColor}>{title}</Text>
          </View>
          <View style={styles.cameraIcon}>
            {!route?.params?.isCameraIconNotRequiard && (
              <Image
                source={require('../../assets/Images/camera.png')}
                color={Colors.shadow}
              />
            )}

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
        </View>
        <View style={styles.eqinfoDetails}>
          <Text numberOfLines={1} style={styles.eqinfoDetailsText}>
            {route?.params?.equipmentName}
          </Text>
          <Text numberOfLines={1} style={styles.eqinfoDetailsText2}>
            Work Order #
            {route?.params?.route?.params
              ? route?.params?.route?.params?.sono
              : route?.params?.route?.sono}
          </Text>
          <Text numberOfLines={1} style={styles.eqinfoDetailsText}>
            {route?.params?.route?.params
              ? route?.params?.route?.params?.customerName
              : route?.params?.route?.customerName}
          </Text>
        </View>
        <View style={[styles.bottomLine, {borderBottomColor: getColor()}]} />
        <WorkFlowHeaderModal
          handleWorkFlowHeaderModal={() =>
            setWorkFlowsHeaderModalVisable(false)
          }
          handleWorkflowHeaderCloseModal={workFlowsHeaderModalVisable}
          navigation={navigation}
          route={route}
        />
        <DetailHeaderModal
          handleWorkFlowHeaderModal={() => setDetailsHeaderModalVisable(false)}
          handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
          navigation={navigation}
          route={route}
          isFocused={isFocused}
        />
        <WorkFlowFilterModal
          modalVisible={filterHeaderModalVisable}
          handleModal={() => setFilterHeaderModalVisable(false)}
          navigation={navigation}
        />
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
export default EquipDynamicHeader;

const styles = StyleSheet.create({
  bottomLine: {
    borderBottomWidth: 2,
    width: SearchDimensions.WIDTH100,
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
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    marginTop: 5,
  },
  eqinfoDetails: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  titleView: {
    marginLeft: 15,
  },
  cameraIcon: {
    marginLeft: 20,
    flexDirection: FlexProps.DIRECTIONROW,
  },
  eqinfoDetailsText: {
    fontWeight: FontWeight.BOLD,
    color: Colors.INBLACK,
    width: 100,
  },
  eqinfoDetailsText2: {
    fontWeight: FontWeight.BOLD,
    color: Colors.INBLACK,
  },
  titleColor: {
    color: Colors.black3,
    fontSize: FontsValues.SEMILARGE,
    fontWeight: FontWeight.BOLD,
  },
  direction: {flexDirection: FlexProps.DIRECTIONROW},
  backbutton: {marginTop: 2},
  headerDetails: {marginTop: 40},
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 10,
    marginTop: 1,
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
