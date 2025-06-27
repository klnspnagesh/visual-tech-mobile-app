import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Pressable,
  Image,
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

import {
  ADD_WORKFLOW_PAGE,
  DYNAMICHEADER,
  WINDOWWIDTH,
  Status,
  Varaitions,
  notesTagsTypes,
  TOP_CUST_TABS_NAVIGATION,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';

import SoStatusModal from './SoStatusModal';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
const FilterMain = '../../assets/Images/Addimg.png';
import {useIsFocused} from '@react-navigation/native';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomerModal from '../../screens/workorder/modals/customermodal/CustomerModal';
import {EventRegister} from 'react-native-event-listeners';
import {useFontSize} from '../FontSizeContext';
import {saveUserInLocalStorageAsync} from '../../services/LocalStorage';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import db from '../../sqlDatabase/SqliteMainDb';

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
  const [statusData, setStatusData] = React.useState('');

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

  // const getColor = () => {
  //   const color = getStatusColor();
  //   return color;
  // };

  const getStatusData = newStatus => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM status where status = ?',
        [newStatus],
        async (_, results) => {
          if (results.rows.length > 0) {
            const statusData = [];
            for (let i = 0; i < results.rows.length; i++) {
              statusData.push(results.rows.item(i));
            }
            setStatusData(statusData[0]?.color);
          } else {
            setStatusData('');
          }
        },
        (_, error) => {
          console.error('Error fetching status:', error);
          return true;
        },
      );
    });
  };

  React.useEffect(() => {
    getStatusData(route?.jobStatus);
  }, [route?.jobStatus]);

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

  const handleCloseDetailHeaderModal = () => {
    setDetailsHeaderModalVisable(false);
  };

  const handleCloseWorkflowModal = () => {
    setWorkFlowsHeaderModalVisable(false);
  };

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
              if (route.screen === Strings.CUSTOMER) {
                navigation.navigate(TOP_CUST_TABS_NAVIGATION, {
                  screen: 'Work Orders',
                  custItem: route?.route?.custItem,
                  wonum: route?.route?.wonum,
                  status: route?.route?.status,
                  interfacenumber:
                    route?.route?.interfacenumber ||
                    route?.route?.interface_number,
                  custName: route?.route?.custName,
                  params: {
                    screen: 'Work Orders',
                    custItem: route?.route?.custItem,
                    wonum: route?.route?.wonum,
                    status: route?.route?.status,
                    interfacenumber:
                      route?.route?.interfacenumber ||
                      route?.route?.interface_number,
                    custName: route?.route?.custName,
                    from_screen: route?.from_screen,
                  },
                  navigation: navigation,
                });
                // navigation.navigate(TOP_CUST_TABS_NAVIGATION, {
                //   screen: 'Work Orders',
                //   custItem: route?.custNo,
                //   wonum: route.sono,
                //   status: route.jobStatus,
                //   interfacenumber: route.interfacenumber,
                //   custName: route.customerName,
                //   params: {
                //     screen: 'Work Orders',
                //     custItem: route?.custNo,
                //     wonum: route.sono,
                //     status: route.jobStatus,
                //     interfacenumber: route.interfacenumber,
                //     custName: route.customerName,
                //     from_screen: route?.from_screen,
                //   },
                //   navigation: navigation,
                // });
              } else if (route.screen === Strings.EQUIPMENT_WORKORDERS) {
                SubNavigation({
                  to: Strings.TOP_EQUIP_TABS_NAVIGATION,
                  navigation: navigation,
                  params: {
                    screen: 'Work Orders',
                    custItem: route?.route?.custNo || route?.route?.custItem,
                    equipmentName: route?.route?.equipmentName,
                    equipmentId: route?.route?.equipmentId,
                    id: route?.route?.id,
                    route: {...route?.route, screen: ''},
                    equipObj: route?.route?.equipObj,
                    editable: false,
                    sono: route?.route?.sono,
                    pageName: route?.route?.pageName,
                    from_screen: route?.from_screen,
                    interfacenumber: route?.route?.interfacenumber,
                    customerDesc: route?.route?.customerDesc,
                    jobStatus: route?.route?.status,
                    custName: route?.route?.custName,
                  },
                });
              } else {
                navigation.navigate('BottomtabsNavigation', {
                  screen: 'work order',
                  params: {},
                  navigation: navigation,
                });
              }
            }}>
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
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.filterMainTop}>
          <View>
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
              <View />
            )}
          </View>

          <Pressable onPress={() => getActionOnHeader()}>
            <View
              style={{
                height: 30,
                width: 30,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Image
                source={require('../../assets/Images/Ellipse.png')}
                style={{height: 20, width: 20, resizeMode: 'contain'}}
              />
            </View>
          </Pressable>
        </View>
      </View>

      <View style={styles.woView}>
        <View style={styles.direction}>
          <TouchableOpacity
            onPress={() => {
              resetState();
              navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                screen: 'INFO_CUSTOMER',
                custItem: route?.custNo || route?.custId,
                wonum: route?.sono,
                status: route?.jobStatus,
                interfacenumber: route?.interfacenumber,
                custName: route?.customerName,
              });
            }}>
            <Text
              numberOfLines={1}
              style={styles.custName(orientation, fontSize)}>
              {route?.customerName || route?.custName}
            </Text>
          </TouchableOpacity>
        </View>
        <View>
          <Text
            style={{
              alignSelf: alignProps.FLEXEND,
              marginRight: 1,
              marginTop: 3,
              fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
              color: !statusData ? Colors.blue7 : statusData,
            }}>
            {route?.jobStatus}
          </Text>
        </View>
      </View>
      <View style={[styles.bottomLine(orientation)]} />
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
        handleWorkFlowHeaderModal={handleCloseWorkflowModal}
        handleWorkflowHeaderCloseModal={workFlowsHeaderModalVisable}
        navigation={navigation}
        route={route}
        status={route?.jobStatus}
        sono={route?.sono}
        title={title}
        handleNewStatusPush={handleNewStatusPush}
      />
      <DetailHeaderModal
        handleWorkFlowHeaderModal={handleCloseDetailHeaderModal}
        handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
        navigation={navigation}
        route={route}
        isFocused={isFocused}
        isSearch={Strings.GLOBALSEARCH}
        handleNewStatusPush={handleNewStatusPush}
        title={title}
        reference_type={notesTagsTypes.work_order}
        reference_id={route?.sono}
      />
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
    width: orientation === Varaitions.LANDSCAPE ? '100%' : WINDOWWIDTH,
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
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTHAUTO
        : (WINDOWWIDTH * 65) / 100,
  }),
  woView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  titleColor: (fontSize, _orientation) => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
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
    width: (WINDOWWIDTH * 10) / 100,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backButtonView: {
    width: (WINDOWWIDTH * 5) / 100,
  },
  titileView: {
    width: (WINDOWWIDTH * 75) / 100,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
