import React, {useEffect, useState} from 'react';
import {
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
  IconSizes,
  IconNames,
  AttachmentDimensions,
  SearchDimensions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import {Status, WINDOWHEIGHT} from '../../utils/constants';

import {Image} from 'react-native';
import {
  ADD_WORKFLOW_PAGE,
  BOTTOM_TAB_NAVIGATION,
  DYNAMICHEADER,
  WINDOWWIDTH,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {Varaitions} from '../../utils/constants';
import SoStatusModal from './SoStatusModal';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
const FilterMain = '../../assets/Images/Addimg.png';
import LibraryFilterModal from '../../screens/library/modals/LibraryFilterModal';
import {useIsFocused} from '@react-navigation/native';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomerModal from '../../screens/workorder/modals/customermodal/CustomerModal';
import {EventRegister} from 'react-native-event-listeners';
import {useFontSize} from '../FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import db from '../../sqlDatabase/SqliteMainDb';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';

const DynamicHeader = ({
  route,
  navigation,
  title,
  handleWoStatusFun,
  EsLintIssue,
}) => {
  const {fontSize, iconSize} = useFontSize();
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
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [CustName, setCustName] = React.useState('');
  const [CustDesc, setCustDesc] = React.useState('');
  const [custPhone, setcustPhone] = React.useState('');
  const [latitude, setLatitude] = React.useState('');
  const [longitude, setLongitude] = React.useState('');
  const [sono, setSono] = useState();
  const [isWorkflowTitleOpacity, setIsWorkflowTitleOpacity] =
    React.useState(false);
  const [nam, setNam] = useState('');

  const {resetState} = useTabData();
  let orientation;

  EsLintIssue && CustName;
  const isFocused = useIsFocused();
  orientation = HandleModeChange();
  const BACK_ICON = require('../../assets/Images/Backimg.png');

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
      setIsWorkflowTitleOpacity(false);
      setDetailsHeaderModalVisable(true);
    }
    if (title === Strings.WOWORKFLOW) {
      setIsWorkflowTitleOpacity(true);
      setWorkFlowsHeaderModalVisable(true);
    }
    if (title === Strings.MEDIACENTER2) {
      setIsWorkflowTitleOpacity(false);
      setDetailsHeaderModalVisable(true);
      // setLibraryHeaderModalVisable(true);
    }
  };

  React.useEffect(() => {
    route?.jobStatus === Status.TO_DO ? setAction(true) : setAction(false);

    if (title === Strings.WOWORKFLOW) {
      setIsWorkflowTitleOpacity(true);
      setFilterIconVisable(true);
      saveUserInLocalStorageAsync(route?.jobStatus, 'PrevS');
    }
    if (title === Strings.MEDIACENTER2) {
      setIsWorkflowTitleOpacity(false);
      setFilterIconVisable(false);
    }
    if (title === Strings.WODETAIL) {
      setIsWorkflowTitleOpacity(false);
      setFilterIconVisable(false);
      setDetailsHeaderModalVisable(false);
    }
  }, [prevStatus, isFocused, title, route?.jobStatus]);

  const expandAllWorkflowsHandle = async () => {
    EventRegister.emit('EXPANDED_ALL_WORKFLOWS', true);
  };

  const expandAllWorkOrderDetailsHandle = async () => {
    EventRegister.emit('EXPANDED_ALL_WORKORDER_DETAILS', true);
  };

  return (
    <View style={{width: '100%'}}>
      <View style={styles.threeViews(orientation)}>
        <View style={styles.backButtonView}>
          <TouchableOpacity
            onPress={() => {
              if (
                route.screen === Strings.CUSTOMER ||
                route.screen === Strings.EQUIPMENTS
              ) {
                navigation.goBack();
              } else {
                navigation.navigate('BottomtabsNavigation', {
                  screen: 'work order',
                  params: {},
                  navigation: navigation,
                });
              }
            }}
            // SubNavigation({
            //   to: Strings.WORKORDERS,
            //   screen: Strings.WORKORDERS,
            //   params: {},
            //   navigation: navigation,
            // });
          >
            <Image source={BACK_ICON} style={styles.backbutton(iconSize)} />
          </TouchableOpacity>
        </View>
        <View style={styles.titileView}>
          {isWorkflowTitleOpacity ? (
            <TouchableOpacity onPress={() => expandAllWorkflowsHandle()}>
              <Text
                numberOfLines={1}
                style={[
                  styles.titleColor(fontSize, orientation),
                  nam === 'Media Center' ? {marginLeft: 0} : {marginLeft: 0},
                  nam === 'Workflow' ? {marginLeft: 0} : {marginLeft: 0},
                ]}>
                {Strings.WORKORDER3}
                {/* {route?.sono ? route.sono : route?.interfacenumber} */}
                {route?.interfacenumber}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => expandAllWorkOrderDetailsHandle()}>
              <Text
                numberOfLines={1}
                style={[
                  styles.titleColor(fontSize, orientation),
                  nam === Strings.DETAILS ? {marginLeft: 0} : {marginLeft: 0},
                ]}>
                {Strings.WORKORDER3}
                {route?.interfacenumber}
                {/* {route?.sono ? route.sono : route?.interfacenumber}
                {route?.interfacenumber ? route?.interfacenumber : route.sono} */}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.filterMainTop}>
          {filterIconVisable && (
            <View
              pointerEvents={
                route?.jobStatus === Status.COMPLETED ? 'none' : 'auto'
              }>
              <TouchableOpacity
                onPress={() => {
                  SubNavigation({
                    to: ADD_WORKFLOW_PAGE,
                    params: route,
                    navigation: navigation,
                  });
                }}
                style={{paddingRight: 7}}>
                <Image
                  style={styles.filterMain(
                    iconSize,
                    route?.jobStatus === Status.COMPLETED ? true : false,
                  )}
                  source={filterIconVisable && require(FilterMain)}
                  color={Colors.shadow}
                />
              </TouchableOpacity>
            </View>
          )}
          {title === Strings.WODETAIL ? (
            <View
              style={{
                flexDirection: 'row',
                marginRight: 10,
                // backgroundColor: 'orange',
              }}>
              {route?.jobStatus === Status.COMPLETED ? (
                ''
              ) : (
                <TouchableOpacity
                  onPress={() => {
                    SubNavigation({
                      to: 'CreateWorkOrderUi',
                      params: {...route, type: 'Edit', uuid_id: sono},
                      navigation: navigation,
                    });
                  }}>
                  <Icon
                    name={IconNames.PENCIL}
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                    style={styles.ellipsStyle(iconSize)}
                  />
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View>
              {/* //Commented Code is required for future */}
              {/* <TouchableOpacity onPress={() => getActionOnHeader()}>
                  <Image
                    style={styles.filterMain}
                    source={require(FilterMain)}
                    color={Colors.shadow}
                  />
                </TouchableOpacity> */}
            </View>
          )}
          <TouchableOpacity onPress={() => getActionOnHeader()}>
            <Icon
              name={IconNames.ELLIPSISVERTICAL}
              size={increaseIconSize(IconSizes.SMALL, iconSize)}
              style={{color: Colors.black}}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.woView}>
        <View style={styles.direction}>
          <TouchableOpacity
            onPress={() => {
              resetState();
              navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                screen: 'INFO_CUSTOMER',
                custItem: route?.custNo,
                wonum: route.sono,
                status: route.jobStatus,
                interfacenumber: route.interfacenumber,
                custName: route.customerName,

                // setCustName(route?.Customer?.name),
                //    setCustDesc(route?.Customer?.description)
                //    setcustPhone(route?.Customer?.phone)
                //   setLatitude(route?.Customer?.latitude || '38.8951')
                //    setLongitude(route?.Customer?.longitude || '-77.0364')
                // params: {
                //   ...props,
                // },
              });
            }}
            // onPress={() => {
            //   setCustomerModalVisible(true);
            //   setCustName(route?.Customer?.name);
            //   setCustDesc(route?.Customer?.description);
            //   setcustPhone(route?.Customer?.phone);
            //   setLatitude(route?.Customer?.latitude || '38.8951');
            //   setLongitude(route?.Customer?.longitude || '-77.0364');
            // }}
          >
            <Text
              numberOfLines={1}
              style={styles.custName(orientation, fontSize)}>
              {route?.customerName}
            </Text>
          </TouchableOpacity>
        </View>
        <View>
          {/* <Text style={[styles.jobStatusStyle(fontSize), {color: getColor()}]}> */}
          <Text
            style={{
              alignSelf: alignProps.FLEXEND,
              marginRight: 1,
              marginTop: 3,
              fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
              color: Colors.blue7,
            }}>
            {route?.jobStatus}
          </Text>
        </View>
        {/* {action ? (
          <TouchableOpacity onPress={() => setIsInSelection(true)}>
            <Text
              style={[styles.jobStatusStyle(fontSize), {color: getColor()}]}>
              {route?.jobStatus}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity>
            <Text
              style={[styles.jobStatusStyle(fontSize), {color: getColor()}]}>
              {route?.jobStatus}
            </Text>
          </TouchableOpacity>
        )} */}
      </View>
      <View
        style={[
          styles.bottomLine(orientation),
          // {borderBottomColor: getColor()},
        ]}
      />
      <SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
        status={route?.jobStatus}
        navigation={navigation}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
      />
      <CustomerModal
        closeCustomerModal={() => setCustomerModalVisible(false)}
        custModalVisible={CustomerModalVisible}
        custItem={route?.woObject}
        customerName={route?.customerName}
        customerdesc={CustDesc}
        custNo={route?.custNo}
        Phone={custPhone}
        latitude={latitude}
        longitude={longitude}
        params={DYNAMICHEADER}
      />
      <WorkFlowHeaderModal
        handleWorkFlowHeaderModal={() => setWorkFlowsHeaderModalVisable(false)}
        handleWorkflowHeaderCloseModal={workFlowsHeaderModalVisable}
        navigation={navigation}
        route={route}
        status={route?.jobStatus}
        sono={route?.sono}
        title={title}
        handleNewStatusPush={handleNewStatusPush}
      />
      <DetailHeaderModal
        handleWorkFlowHeaderModal={() => setDetailsHeaderModalVisable(false)}
        handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
        navigation={navigation}
        route={route}
        isFocused={isFocused}
        isSearch={Strings.GLOBALSEARCH}
        handleNewStatusPush={handleNewStatusPush}
        title={title}
      />
      {/* This code is required for future
        <WorkFlowFilterModal
          modalVisible={filterHeaderModalVisable}
          handleModal={() => setFilterHeaderModalVisable(false)}
          navigation={navigation}
        /> */}
      {/* <LibraryFilterModal
          ModalVisible={() => setLibraryHeaderModalVisable(false)}
          handleModal={libraryHeaderModalVisable}
          navigation={navigation}
        /> */}
    </View>
  );
};
export default DynamicHeader;

const styles = StyleSheet.create({
  ellipsStyle: iconSize => ({
    color: Colors.black,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  bottomLine: orientation => ({
    borderBottomWidth: 2,
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
    borderBottomColor: Colors.blue7,
  }),
  jobStatusStyle: fontSize => ({
    alignSelf: alignProps.FLEXEND,
    marginRight: 1,
    marginTop: 3,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.blue7,
  }),
  custName: (orientation, fontSize) => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.LibText,
    // marginTop: 5,
    // marginLeft: 5,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTHAUTO
        : (WINDOWWIDTH * 60) / 100,
  }),
  woView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    // marginTop: 2,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  titleColor: (fontSize, orientation) => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,

    // backgroundColor: 'red',
    // width:
    //   orientation === Varaitions.LANDSCAPE
    //     ? (WINDOWHEIGHT * 70) / 100
    //     : (WINDOWWIDTH * 70) / 100,
    // width: (WINDOWWIDTH * 70) / 100,
  }),
  direction: {flexDirection: FlexProps.DIRECTIONROW},
  backbutton: iconSize => ({
    marginTop: 3,
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  headerDetails: {marginTop: 45},

  threeViews: orientation => ({
    width: orientation === Varaitions.LANDSCAPE ? '100%' : WINDOWWIDTH,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 5,
    marginTop: 2,
  }),
  filterMain: (iconSize, flag) => ({
    marginTop: 4,
    marginRight: 3,
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    height: increaseIconSize(IconSizes.LITTLESMALL, iconSize),
    tintColor: flag && Colors.G979797,
  }),
  filterMainTop: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: (WINDOWWIDTH * 12) / 100,
    justifyContent: 'flex-end',
  },
  backButtonView: {
    width: (WINDOWWIDTH * 5) / 100,
  },
  titileView: {
    width: (WINDOWWIDTH * 80) / 100,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
