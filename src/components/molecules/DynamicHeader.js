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
  IconSizes,
  IconNames,
  AttachmentDimensions,
  SearchDimensions,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';

import {Image} from 'react-native';
import {
  BOTTOM_TAB_NAVIGATION,
  DYNAMICHEADER,
  Status,
  WINDOWWIDTH,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {Varaitions} from '../../utils/constants';
import SoStatusModal from './SoStatusModal';
import WorkFlowHeaderModal from '../../screens/workflow/WorkFlowModals/WorkFlowHeaderModal';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
const FilterMain = '../../assets/Images/FilterIcon.png';
import LibraryFilterModal from '../../screens/library/modals/LibraryFilterModal';
import {useIsFocused} from '@react-navigation/native';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomerModal from '../../screens/workorder/modals/customermodal/CustomerModal';
import {useFontSize} from '../FontSizeContext';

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
  EsLintIssue && CustName;
  const isFocused = useIsFocused();
  let orientation = HandleModeChange();
  const BACK_ICON = require('../../assets/Images/BackArrow.png');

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
            <Image source={BACK_ICON} style={styles.backbutton(iconSize)} />
          </TouchableOpacity>

          <Text style={styles.titleColor(fontSize)}>
            {Strings.WORKORDER3}
            {route?.sono}
          </Text>
          <View style={styles.filterMainTop}>
            {filterIconVisable && (
              <View>
                <TouchableOpacity>
                  <Image
                    style={styles.filterMain(iconSize)}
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
                    style={styles.ellipsStyle(iconSize)}
                  />
                </TouchableOpacity>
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
          </View>
        </View>

        <View style={styles.woView}>
          <View style={styles.direction}>
            {/* //Commented Code is required for future */}
            {/* <Text style={styles.wotxtStyle}>
              {Strings.WORKORDER3}
              {route?.sono}
            </Text> */}
            <TouchableOpacity
              onPress={() => {
                setCustomerModalVisible(true);
                setCustName(route?.Customer?.name);
                setCustDesc(route?.Customer?.description);
                setcustPhone(route?.Customer?.phone);
                // Set latitude and longitude item value or default
                setLatitude(route?.Customer?.latitude || '38.8951');
                setLongitude(route?.Customer?.longitude || '-77.0364');
              }}>
              <Text
                numberOfLines={1}
                style={styles.custName(orientation, fontSize)}>
                {route?.customerName}
              </Text>
            </TouchableOpacity>
          </View>
          {action ? (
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
          )}
        </View>
        <View
          style={[
            styles.bottomLine(orientation),
            {borderBottomColor: getColor()},
          ]}
        />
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
          isSearch={Strings.GLOBALSEARCH}
        />
        {/* This code is required for future
        <WorkFlowFilterModal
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
      <CustomerModal
        props={() => setCustomerModalVisible(false)}
        props3={CustomerModalVisible}
        customerName={route?.customerName}
        customerdesc={CustDesc}
        custNo={route?.custNo}
        Phone={custPhone}
        latitude={latitude}
        longitude={longitude}
        params={DYNAMICHEADER}
      />
    </SafeAreaView>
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
  }),
  jobStatusStyle: fontSize => ({
    alignSelf: alignProps.FLEXEND,
    marginRight: 1,
    marginTop: 8,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
  }),
  custName: (orientation, fontSize) => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.LibText,
    marginTop: 5,
    marginLeft: 5,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTHAUTO
        : (WINDOWWIDTH * 60) / 100,
  }),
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
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  direction: {flexDirection: FlexProps.DIRECTIONROW},
  backbutton: iconSize => ({
    marginTop: 2,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  headerDetails: {marginTop: 45},
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
  },
  filterMain: iconSize => ({
    marginTop: 2,
    marginRight: 3,
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  filterMainTop: {flexDirection: FlexProps.DIRECTIONROW},
});
