import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator, Dimensions, Pressable } from 'react-native';
import {theme} from '../../theme';
import {
  alignProps,
  FlexProps,
  JustifyContentProps,
  scaleIconBox,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { useFontSize } from '../../components/FontSizeContext';
import WorkflowSaveLoader from '../workflow/WorkFlowModals/WorkflowSaveLoader';
import { HandleModeChange } from '../../utils/OrientationChange';
import { getCustomerDataFromDb } from '../../utils/CustomerNameById';
import useIsConnected from '../../components/atoms/useIsConnected';
import SaveIcon from '../../assets/Images/save.svg';
import ArrowIcon from '../../assets/Images/arrow.svg';
import CameraIcon from '../../assets/Images/Camera.svg';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import DataSyncModal from '../../components/organisms/DataSyncModal';
import CommonSyncIcon from '../workorder/workorder/createWo/CommonSyncIcon';
import { equipment_test_ids } from '../../utils/AutomationTestId';
import { renameText } from '../../Hooks/usePageNames';
import { getRolePermission } from '../../utils/rolePermissions';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { CREATE_EQUIPMENT_TOUR_ID } from './CreateEquipmentWalkthrough';
const CreateEQHeader = ({
  route,
  title,
  handleBackFun,
  handleSaveFun,
  spinnerSave,
  handleScanDataFun,
  isDropodownOpen,
}) => {
   const { eqptScanLoading} = useTabData();
  const { fontSize, iconSize } = useFontSize();
  const canUploadEquipmentScan = getRolePermission('equipment.list.upload');
  const scanTourRef = useWalkthroughTarget(CREATE_EQUIPMENT_TOUR_ID, 'scan');
  const saveTourRef = useWalkthroughTarget(CREATE_EQUIPMENT_TOUR_ID, 'save');
  const [custNameFromdb, setcustNameFromdb] = React.useState('');
    const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  let orientation = HandleModeChange();

  const isConnected = useIsConnected();
const { width } = Dimensions.get("window");

// Icon boxes scale by screen width automatically
const ICON_BOX = Math.min(Math.max(width * 0.08, 36), 52); // 8% width, min 36 max 52
const ICON_GAP = ICON_BOX * 0.3; // proportional gap
const RIGHT_WIDTH = ICON_BOX * 2 + ICON_GAP; 
  const getcustName = async () => {
    try {
      const customerNameFromDb = await getCustomerDataFromDb(
        route?.equipObj?.customer_id,
      );
      setcustNameFromdb(customerNameFromDb?.name || renameText('Unknown Customer')); // Use the name field
    } catch (error) { }
  };

  React.useEffect(() => {
    getcustName();
  }, []);
   const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}
  return (
    <View style={{ width: '100%' }}>
      <View
        style={styles.headerDetails(orientation)}
        pointerEvents={isDropodownOpen ? 'none' : 'auto'}>
        <View style={styles.threeViews(orientation)}>
          <View style={styles.leftSideView}>
            <View
              pointerEvents={spinnerSave ? 'none' : 'auto'}
              style={{ opacity: spinnerSave ? 0.5 : 1,flexDirection:'row' }} 
            >
              <Pressable
                testID={equipment_test_ids.equipment_create}
                accessible={true}
                accessibilityLabel={equipment_test_ids.equipment_create}
                onPress={handleBackFun}
                disabled={eqptScanLoading}
                style={({ pressed }) => ({
                  opacity: pressed ? 0.6 : 1,
                })}
                hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
              </Pressable>
               {!isConnected&&<CommonSyncIcon
                          SyncErrorMsgModal={handleSyncPress}
                        /> }   
            </View>
          </View>

          <View style={styles.titleView}>
            <Text
              style={styles.titleColor(fontSize)}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}>
              <Text style={styles.titleColor(fontSize)}>
                {title ? (
                  title
                ) : route?.equipObj?.equipment_type ? (
                  <>
                    {route.equipObj.equipment_type}
                    {route?.equipObj?.unit_reference ? (
                      <Text style={{ fontSize: theme.fontSize.md, marginBottom: 2 }}>
                        {''} ({route?.equipObj?.unit_reference})
                      </Text>
                    ) : null}
                  </>
                ) : null}
              </Text>
            </Text>

          </View>
          <View style={styles.rightSideView(orientation)}>
            <View style={styles.rightSideIconButton}>
        {eqptScanLoading ?
                <View style={{ justifyContent: 'center', alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={Colors.blue7} />
                </View> :
                canUploadEquipmentScan && <Pressable
                  ref={scanTourRef}
                  testID={equipment_test_ids.equipment_create_header_camera}
                  accessible={true}
                  accessibilityLabel={equipment_test_ids.equipment_create_header_camera}
                  onPress={handleScanDataFun}
                   hitSlop={{ top:10, bottom: 10, left: 10, right: 0 }}
                  style={styles.rightSideViewStyle}>
                  <CameraIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
                </Pressable>}
            </View>
            <View style={styles.rightSideButton}>
              { !spinnerSave ? (
                <Pressable
                 ref={saveTourRef}
                 testID={equipment_test_ids.equipment_save}
                 accessible={true}
                 accessibilityLabel={equipment_test_ids.equipment_save}
                  onPress={handleSaveFun}
                   disabled={eqptScanLoading}
                    hitSlop={{ top:10, bottom: 10, left: 0, right: 10 }}>
                  <SaveIcon
                    width={theme.iconSize.px26}
                    height={theme.iconSize.px26}
                    style={styles.backbuttonsave(iconSize)}
                  />
                </Pressable>
              ) : (
                <View style={styles.saveLoader}>
                  <WorkflowSaveLoader />
                </View>
              )}
            </View>
          </View>
        </View>
        <View style={styles.eqinfoDetails}>
          <Text style={styles.eqinfoDetailsText(fontSize)}>
            {route?.customerName ? route?.customerName : custNameFromdb}
          </Text>
        </View>
        <View style={styles.bottomLine(orientation)} />
      </View>
       {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
    </View>
  );
};
export default CreateEQHeader;

const styles = StyleSheet.create({
  // minWidth, not width: the icons grow with the icon scale and a fixed
  // box let the camera and save icons overlap.
  rightSideButton: {
    minWidth: 35,
    flexShrink: 0,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },

  rightSideIconButton: {
    minWidth: 35,
    flexShrink: 0,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leftSideView: {
    // width: 35,
    flexDirection:'row',
    flexShrink: 0,
    alignItems: 'center',
  },
  rightSideViewStyle: { marginRight: 0 },
  bottomLine: orientation => ({
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
  }),
  eqinfoDetails: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.FLEXEND,
    marginTop: 5,
    paddingHorizontal:5
  },
  titleView: {
    flexDirection: 'row',
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    marginHorizontal: 4,
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
  },
  eqinfoDetailsText: fontSize => ({
    flexShrink: 1,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.INBLACK,
  }),
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
  }),
  direction: { flexDirection: FlexProps.DIRECTIONROW },
  backbuttonsave: iconSize => ({   
    resizeMode: 'contain',
    width: scaleIconBox(theme.iconSize.px22),
    height: scaleIconBox(theme.iconSize.px22),
  }),
  headerDetails: orientation => ({
    width: '100%',
  }),
  threeViews: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal:5,
    // width: '100%',
    // alignSelf: 'center',
    alignItems: 'center',
  }),
  saveLoader: {
    flex: 1,
    marginTop: 3,
  },
  rightSideView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    flexShrink: 0,
    gap: 8,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems:'center'
  }),
});
