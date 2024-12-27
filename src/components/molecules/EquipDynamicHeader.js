import React, {useEffect, useState} from 'react';
import {
  // SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import {getStatusColor} from '../../utils/StatusColors';
import {
  FontsValues,
  FontsFamily,
  FlexProps,
  FontWeight,
  SearchDimensions,
  JustifyContentProps,
  AttachmentDimensions,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import {
  CREATEEQUIPMENT,
  ENTERPIN,
  Status,
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  WORK_FLOW,
  equipement_type,
  equipmentHeader_values,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import SoStatusModal from './SoStatusModal';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
import WorkFlowFilterModal from '../../screens/workflow/WorkFlowModals/WoStatusUpdateModal';
import LibraryFilterModal from '../../screens/library/modals/LibraryFilterModal';
import {useIsFocused} from '@react-navigation/native';
import {SubNavigation} from '../../navigation/SubNavigation';
import {useFontSize} from '../FontSizeContext';
import Strings from '../../utils/Strings';
import {SafeAreaView} from 'react-native-safe-area-context';
import db from '../../sqlDatabase/SqliteMainDb';
import {Uuid} from '../../services/Uuid';
import {getCustomerDataFromDb} from '../../utils/CustomerNameById';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import {hasUserSetPinCode} from '@haskkor/react-native-pincode';

const EquipDynamicHeader = ({route, navigation, title, onSave, scrName}) => {
  console.log(route, 'EquipDynamicHeaderEquipDynamicHeader');
  const {saveFlagForTabRender} = useTabData();
  const {fontSize, iconSize} = useFontSize();
  const [isInSelection, setIsInSelection] = React.useState(false);
  const [prevStatus, setPrevStatus] = React.useState(
    route?.jobStatus ? route?.jobStatus : route?.params?.status,
  );
  const [action, setAction] = React.useState(false ? action : true);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] =
    React.useState(false);
  const [workFlowsHeaderModalVisable, setWorkFlowsHeaderModalVisable] =
    React.useState(false);
  const [libraryHeaderModalVisable, setLibraryHeaderModalVisable] =
    React.useState(false);
  const [filterHeaderModalVisable, setFilterHeaderModalVisable] =
    React.useState(false);
  const [custNameFromdb, setcustNameFromdb] = React.useState('');
  const isFocused = useIsFocused();
  const uuid = Uuid();
  const handleNewStatusPush = newStatus => {
    setPrevStatus(newStatus);
  };
  const getEquipType = value => {
    return equipement_type?.find(item => item.equipment_type_id === value)
      ?.equipment_type_name;
  };
  let orientation = HandleModeChange();
  const getColor = () => {
    return getStatusColor(prevStatus);
  };

  const handlePinManager = async () => {
    const hasPinApp = await hasUserSetPinCode();
    if (hasPinApp) {
      SubNavigation({
        to: ENTERPIN,
        params: Strings.PINMANAGER,
        navigation: navigation,
      });
    }
  };

  const getcustName = async () => {
    const customerNameFromDb = await getCustomerDataFromDb(
      route?.params?.equipObj?.customer_id,
    );
    setcustNameFromdb(customerNameFromDb);
  };

  React.useEffect(() => {
    getcustName();
  }, []);

  React.useEffect(() => {
    prevStatus === Status.TO_DO ? setAction(true) : setAction(false);
    setPrevStatus(route?.jobStatus ? route?.jobStatus : route?.params?.status);
  }, [prevStatus, isFocused, title, route?.jobStatus, route?.params?.status]);

  const refreshnewEquipment = equipement => {
    navigation.goBack();
  };

  const handleCreateButton = () => {
    const params = route?.route ? route?.route?.params : route?.params;
    console.log(params, 'handleCreateButtonparams');
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: params?.sono,
        jobStatus: params?.jobStatus ? params?.jobStatus : params?.status,
        custNo: params?.custNo ? params?.custNo : params?.custnum,
        // custNo: params?.custNo,
        interfacenumber: params?.interfacenumber,
        customerName: params?.customerName
          ? params?.customerName
          : params?.custName,
        work_order_workflow_id: 0,
        workorder_step_id: 0,
        equipObj: route?.params?.equipObj,
        pageName: params?.pageName,
        // refreshnewEquipment: refreshnewEquipment,

        type: 'Edit',
      },
    });
  };

  // const handleBackButton = () => {
  //   const params = route?.route ? route?.route?.params : route?.params;

  //   if (params?.pageName) {
  //     if (params?.pageName === 'workorder') {
  //       saveFlagForTabRender(true);
  //       SubNavigation({
  //         to: TOP_TABS_NAVIGATION,
  //         screen: Strings.DETAILS,
  //         params: {
  //           sono: route?.params?.route?.params?.sono,
  //           interfacenumber: route?.params?.route?.params?.interfacenumber,
  //           custNo: route?.params?.route?.params?.custNo,
  //           customerName: route?.params?.route?.params?.customerName,
  //           customerDesc: route?.params?.route?.params?.customerDesc,
  //           jobStatus: route?.params?.route?.params?.jobStatus,
  //           // cookies: params?.cookies,
  //           // attachment: route?.params?.custItem?.attachments,
  //           // woObject: route?.params?.custItem,
  //         },
  //         navigation: navigation,
  //       });
  //     } else if (route?.params?.pageName === 'workflows') {
  //       saveFlagForTabRender(true);
  //       SubNavigation({
  //         to: TOP_TABS_NAVIGATION,
  //         params: {
  //           sono: route?.params?.route?.params?.sono,
  //           interfacenumber: route?.params?.route?.params?.interfacenumber,
  //           custNo: route?.params?.route?.params?.custNo,
  //           customerName: route?.params?.route?.params?.customerName,
  //           customerDesc: route?.params?.route?.params?.customerDesc,
  //           jobStatus: route?.params?.route?.params?.jobStatus,
  //           screen: WORK_FLOW,
  //           // cookies: params?.cookies,
  //           // attachment: route?.params?.custItem?.attachments,
  //           // woObject: route?.params?.custItem,
  //         },
  //         navigation: navigation,
  //       });
  //     }
  //   } else {
  //     navigation.goBack();
  //   }
  // };

  const handleBackButton = () => {
    const params = route?.route ? route?.route?.params : route?.params;
    console.log(params, 'handleBackButtonparams');

    if (params?.pageName) {
      if (params?.pageName === 'workorder') {
        saveFlagForTabRender(true);
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          screen: Strings.DETAILS,
          params: {
            sono: route?.params?.route?.params?.sono,
            interfacenumber: route?.params?.route?.params?.interfacenumber,
            custNo: route?.params?.route?.params?.custNo,
            customerName: route?.params?.route?.params?.customerName,
            customerDesc: route?.params?.route?.params?.customerDesc,
            jobStatus: route?.params?.route?.params?.jobStatus,
            // cookies: params?.cookies,
            // attachment: route?.params?.custItem?.attachments,
            woObject: route?.params?.custItem,
          },
          navigation: navigation,
        });
        // SubNavigation({
        //   to: TOP_TABS_NAVIGATION,
        //   screen: Strings.DETAILS,
        //   params: {
        //     sono: route?.params?.route?.params?.sono,
        //     interfacenumber: route?.params?.route?.params?.interfacenumber,
        //     custNo: route?.params?.route?.params?.custNo,
        //     customerName: route?.params?.route?.params?.customerName,
        //     customerDesc: route?.params?.route?.params?.customerDesc,
        //     jobStatus: route?.params?.route?.params?.jobStatus,
        //     // cookies: params?.cookies,
        //     // attachment: route?.params?.custItem?.attachments,
        //     // woObject: route?.params?.custItem,
        //   },
        //   navigation: navigation,
        // });
      } else if (route?.params?.pageName === 'workflows') {
        saveFlagForTabRender(true);
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          params: {
            sono: route?.params?.route?.params?.sono,
            interfacenumber: route?.params?.route?.params?.interfacenumber,
            custNo: route?.params?.route?.params?.custNo,
            customerName: route?.params?.route?.params?.customerName,
            customerDesc: route?.params?.route?.params?.customerDesc,
            jobStatus: route?.params?.route?.params?.jobStatus,
            screen: WORK_FLOW,
            // cookies: params?.cookies,
            // attachment: route?.params?.custItem?.attachments,
            // woObject: route?.params?.custItem,
          },
          navigation: navigation,
        });
      } else if (params?.pageName === 'Customer') {
        navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
          screen: Strings.TITLECUSTEQUIPMENTS,
          custItem: params?.route?.custItem
            ? params?.route?.custNo
              ? params?.route?.custNo
              : params?.route?.custItem
            : route?.params?.route?.params?.custNo,
          wonum: params?.route?.wonum
            ? params?.route?.wonum
            : route?.params?.route?.params?.sono,
          status: params?.route?.status
            ? params?.route?.status
            : route?.params?.route?.params?.jobStatus,
          interfacenumber: params?.route?.interfacenumber
            ? params?.route?.interfacenumber
            : route?.params?.route?.params?.interfacenumber,
          custName: params?.route?.custName
            ? params?.route?.custName
            : route?.params?.route?.params?.customerName,
          pageName: 'Customer',
          // setCustName(route?.Customer?.name),
          //    setCustDesc(route?.Customer?.description)
          //    setcustPhone(route?.Customer?.phone)
          //   setLatitude(route?.Customer?.latitude || '38.8951')
          //    setLongitude(route?.Customer?.longitude || '-77.0364')
          // params: {
          //   ...props,
          // },
        });
        // navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
        //   screen: Strings.TITLECUSTEQUIPMENTS,
        //   custItem: params?.route?.custItem
        //     ? params?.route?.custItem
        //     : route?.params?.route?.params?.custNo,
        //   wonum: params?.route?.wonum
        //     ? params?.route?.wonum
        //     : route?.params?.route?.params?.sono,
        //   status: params?.route?.status
        //     ? params?.route?.status
        //     : route?.params?.route?.params?.jobStatus,
        //   interfacenumber: params?.route?.interfacenumber
        //     ? params?.route?.interfacenumber
        //     : route?.params?.route?.params?.interfacenumber,
        //   custName: params?.route?.custName
        //     ? params?.route?.custName
        //     : route?.params?.route?.params?.customerName,
        //   pageName: 'Customer',

        //   // setCustName(route?.Customer?.name),
        //   //    setCustDesc(route?.Customer?.description)
        //   //    setcustPhone(route?.Customer?.phone)
        //   //   setLatitude(route?.Customer?.latitude || '38.8951')
        //   //    setLongitude(route?.Customer?.longitude || '-77.0364')
        //   // params: {
        //   //   ...props,
        //   // },
        // }
        // );
      } else {
        navigation.goBack();
      }
    } else {
      navigation.goBack();
    }
  };
  return (
    <View style={{width: '100%'}}>
      <View style={styles.threeViews(orientation)}>
        <View style={styles.backButtonView}>
          <TouchableOpacity onPress={handleBackButton}>
            <Image
              source={require('../../assets/Images/BackArrow.png')}
              style={styles.backButtonIcon(iconSize)}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.titleView}>
          <Text style={styles.titleColor(fontSize)}>
            {route?.params?.equipmentName
              ? route?.params?.equipmentName
              : 'Equipment'}
          </Text>
        </View>

        <View style={styles.cameraIcon}>
          {route?.params?.status !== 'Completed' && scrName && (
            <TouchableOpacity
              onPress={handleCreateButton}
              style={styles.rightIcon}>
              <Image
                source={require('../../assets/Images/EditIcon.png')}
                style={styles.editIconStyle(iconSize)}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <View style={styles.eqinfoDetails}>
        <Text numberOfLines={1} style={styles.eqinfoDetailsText(fontSize)}>
          {route?.customerName ||
            route?.params?.route?.customerName ||
            route?.custName ||
            custNameFromdb?.name ||
            route?.params?.custName}
        </Text>
      </View>
      {/* <View style={[styles.bottomLine, {borderBottomColor: getColor()}]} /> */}
      <View style={[styles.bottomLine]} />
      <WorkFlowHeaderModal
        handleWorkFlowHeaderModal={() => setWorkFlowsHeaderModalVisable(false)}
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
      <SoStatusModal
        props={() => setIsInSelection(false)}
        props3={isInSelection}
        status={route?.jobStatus}
        navigation={navigation}
        sono={route?.sono}
        handleNewStatusPush={handleNewStatusPush}
      />
    </View>
  );
};
export default EquipDynamicHeader;

const styles = StyleSheet.create({
  bottomLine: {
    borderBottomWidth: 2,
    width: SearchDimensions.WIDTH100,
    borderBottomColor: Colors.blue7,
  },
  jobStatusStyle: {
    alignSelf: 'flex-end',
    marginRight: 1,
    marginTop: 8,
  },
  eqinfoDetails: {
    flexDirection: 'row',
    marginLeft: 5,
    justifyContent: 'space-between',
  },
  titleView: {
    width: '85%',
    alignItems: 'center',
  },
  cameraIcon: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '10%',
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
  },
  eqinfoDetailsText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.INBLACK,
    letterSpacing: 0.14,
    paddingHorizontal: 5,
  }),
  eqinfoDetailsText2: {
    fontWeight: FontWeight.BOLD,
    color: Colors.INBLACK,
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontWeight: FontWeight.BOLD,
    // width: (WINDOWWIDTH * 60) / 100,
  }),
  backButtonIcon: iconSize => ({
    marginTop: 2,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  headerDetails: {
    marginTop: 40,
  },
  threeViews: orientation => ({
    // height:
    //   orientation === Varaitions.LANDSCAPE
    //     ? (WINDOWWIDTH * 70) / 100
    //     : (WINDOWHEIGHT * 80) / 100,
    width: '100%',
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // alignItems: 'center',
    // alignSelf: 'center',
    paddingHorizontal: 5,
    marginTop: 1,
    // backgroundColor: 'red',
  }),
  filterMain: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  filterMainTop: {
    flexDirection: 'row',
  },
  editIconStyle: iconSize => ({
    marginTop: 2,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: 'contain',
  }),
  backButtonView: {
    width: '5%',
  },
});
