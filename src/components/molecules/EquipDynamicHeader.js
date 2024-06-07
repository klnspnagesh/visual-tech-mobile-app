import React from 'react';

import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {getStatusColor} from '../../utils/StatusColors';
import {
  FontsValues,
  FontsFamily,
  alignProps,
  FlexProps,
  FontWeight,
  SearchDimensions,
  JustifyContentProps,
  AttachmentDimensions,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';

import {Image} from 'react-native';
import {
  CREATEEQUIPMENT,
  Status,
  WINDOWWIDTH,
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

const EquipDynamicHeader = ({route, navigation, title, onSave, scrName}) => {
  const {fontSize, iconSize} = useFontSize();
  const [isInSelection, setIsInSelection] = React.useState(false);
  const [prevStatus, setPrevStatus] = React.useState(
    route?.jobStatus ? route?.jobStatus : route.params.status,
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
  const isFocused = useIsFocused();
  const handleNewStatusPush = newStatus => {
    setPrevStatus(newStatus);
  };
  const getEquipType = value => {
    return equipement_type?.find(item => item.equipment_type_id === value)
      ?.equipment_description;
  };

  const getColor = () => {
    return getStatusColor(prevStatus);
  };

  React.useEffect(() => {
    prevStatus === Status.TO_DO ? setAction(true) : setAction(false);
    setPrevStatus(route?.jobStatus ? route?.jobStatus : route?.params?.status);
  }, [prevStatus, isFocused, title, route?.jobStatus, route?.params?.status]);

  // React.useEffect(() => {
  //   prevStatus === Status.TO_DO ? setAction(true) : setAction(false);
  //   setPrevStatus(route?.params.status);
  // }, [prevStatus, isFocused, title, route?.params.status]);

  const refreshnewEquipment = equipement => {
    navigation.goBack();
  };
  const handleCreateButton = () => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: route?.params?.sono,
        jobStatus: route?.params?.jobStatus,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName
          ? route?.params?.customerName
          : route?.params?.custName,
        work_order_workflow_id: 0,
        workorder_step_id: 0,
        equipObj: route?.params?.equipObj,
        refreshnewEquipment: refreshnewEquipment,
      },
    });
  };

  return (
    <SafeAreaView>
      <View style={styles.headerDetails}>
        <View style={styles.threeViews}>
          <View style={styles.backButtonView}>
            <TouchableOpacity
              onPress={() => {
                navigation.goBack();
              }}>
              <Image
                source={require('../../assets/Images/BackArrow.png')}
                style={styles.backbutton(iconSize)}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.titleView}>
            <Text style={styles.titleColor(fontSize)}>
              {route?.params?.equipmentName
                ? getEquipType(route?.params?.equipmentName)
                : 'Equipment'}
              {/* {route?.params?.equipObj?.equipment_id} */}
              {/* {route?.params?.equipObj?.equipment_type} */}
            </Text>
          </View>

          <View style={styles.cameraIcon}>
            {route?.params?.status !== 'Completed' && scrName && (
              <TouchableOpacity onPress={handleCreateButton}>
                <Image
                  source={require('../../assets/Images/EditIcon.png')}
                  color={Colors.shadow}
                  style={styles.editIconStyle(iconSize)}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
        <View style={styles.eqinfoDetails}>
          {/* <Text numberOfLines={1} style={styles.eqinfoDetailsText}>
            {route?.params?.equipObj?.name}
          </Text>
          <Text numberOfLines={1} style={styles.eqinfoDetailsText2}>
            {equipmentHeader_values.WONAME}
            {route?.sono ? route?.sono : route?.params?.route?.sono}
          </Text> */}
          {/* <Text numberOfLines={1} style={styles.eqinfoDetailsText}>
            {route?.customerName
              ? route?.customerName
              : route?.params?.route?.customerName}
          </Text> */}

          <Text numberOfLines={1} style={styles.eqinfoDetailsText(fontSize)}>
            {route?.customerName ||
              route?.params?.route?.customerName ||
              route?.params?.custName}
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
  eqinfoDetails: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginLeft: 5,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  titleView: {
    width: (WINDOWWIDTH * 85) / 100,
    alignItems: 'center',
    flexGrow: 1,
  },
  cameraIcon: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: (WINDOWWIDTH * 20) / 100,
  },
  eqinfoDetailsText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.INBLACK,
    letterSpacing: 0.14,
  }),
  eqinfoDetailsText2: {
    fontWeight: FontWeight.BOLD,
    color: Colors.INBLACK,
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontWeight: FontWeight.BOLD,
  }),
  direction: {flexDirection: FlexProps.DIRECTIONROW},
  backbutton: iconSize => ({
    marginTop: 2,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  headerDetails: {marginTop: 40},
  threeViews: {
    width: WINDOWWIDTH,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 10,
    marginTop: 1,
  },
  filterMain: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: 20,
    height: 20,
  },
  filterMainTop: {flexDirection: FlexProps.DIRECTIONROW},
  editIconStyle: iconSize => ({
    marginTop: 2,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: 'contain',
  }),
  backButtonView: {
    width: (WINDOWWIDTH * 5) / 100,
  },
});
