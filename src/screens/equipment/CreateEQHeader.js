import React from 'react';

import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import {
  FontsValues,
  FontsFamily,
  alignProps,
  FlexProps,
  FontWeight,
  JustifyContentProps,
  increaseIconSize,
  IconSizes,
  increaseFontSize,
} from '../../utils/Values';
import { Varaitions} from '../../utils/constants';
import Colors from '../../utils/Colors';
import { useFontSize } from '../../components/FontSizeContext';
import WorkflowSaveLoader from '../workflow/WorkFlowModals/WorkflowSaveLoader';
import { HandleModeChange } from '../../utils/OrientationChange';
import { getCustomerDataFromDb } from '../../utils/CustomerNameById';
import useIsConnected from '../../components/atoms/useIsConnected';
import SaveIcon from '../../assets/Images/save.svg';
import ArrowIcon from '../../assets/Images/arrow.svg';
import CameraIcon from '../../assets/Images/Camera.svg';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';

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
  const [custNameFromdb, setcustNameFromdb] = React.useState('');
  let orientation = HandleModeChange();

  const isConnected = useIsConnected();

  const getcustName = async () => {
    try {
      const customerNameFromDb = await getCustomerDataFromDb(
        route?.equipObj?.customer_id,
      );
      setcustNameFromdb(customerNameFromDb?.name || 'Unknown Customer'); // Use the name field
    } catch (error) { }
  };

  React.useEffect(() => {
    getcustName();
  }, []);

  return (
    <View style={{ width: '100%' }}>
      <View
        style={styles.headerDetails(orientation)}
        pointerEvents={isDropodownOpen ? 'none' : 'auto'}>
        <View style={styles.threeViews(orientation)}>
          <View style={styles.leftSideView}>
            <View
              pointerEvents={spinnerSave ? 'none' : 'auto'}
              style={{ opacity: spinnerSave ? 0.5 : 1 }} 
            >
              <TouchableOpacity onPress={handleBackFun} testID='createEqpt' disabled={eqptScanLoading}>
                <ArrowIcon width={28} height={28} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.titleView}>
            <Text style={styles.titleColor(fontSize)}>
              <Text style={styles.titleColor(fontSize)}>
                {title ? (
                  title
                ) : route?.equipObj?.equipment_type ? (
                  <>
                    {route.equipObj.equipment_type}
                    {route?.equipObj?.unit_reference ? (
                      <Text style={{ fontSize: 15, marginBottom: 2 }}>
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
                <TouchableOpacity onPress={() => {
                  if (!isConnected) {
                    Alert.alert('Network unavailable');
                  } else {
                    handleScanDataFun();
                  }
                }}
                  style={styles.rightSideViewStyle}>
                  <CameraIcon width={28} height={28} />
                </TouchableOpacity>}
            </View>
            <View style={styles.rightSideButton}>
              { !spinnerSave ? (
                <TouchableOpacity onPress={handleSaveFun}   testID='EquipSave' disabled={eqptScanLoading}>
                  <SaveIcon
                    width={26}
                    height={26}
                    style={styles.backbuttonsave(iconSize)}
                  />
                </TouchableOpacity>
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
    </View>
  );
};
export default CreateEQHeader;

const styles = StyleSheet.create({
  rightSideButton: {
    width: '2%',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: '20%',
  },

  rightSideIconButton: {
    width: '2%',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: '70%',
    flexDirection: 'row',
  },
  leftSideView: {
    width: '10%',
    paddingLeft: 5,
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
    marginLeft: 5,
  },
  titleView: {
    flexDirection: 'row',
    width: '75%',
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
  },
  eqinfoDetailsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.INBLACK,
    paddingHorizontal: 5,
  }),
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontWeight: FontWeight.BOLD,
    marginLeft: 30,
  }),
  direction: { flexDirection: FlexProps.DIRECTIONROW },
  backbuttonsave: iconSize => ({
    marginTop: 2,
    resizeMode: 'contain',
    marginRight: 12,
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  headerDetails: orientation => ({
    width: '100%',
  }),
  threeViews: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginTop: 1,
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
  }),
  saveLoader: {
    flex: 1,
    marginTop: 3,
    marginRight: 10,
  },
  rightSideView: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    width: '10%',
    width: orientation === Varaitions.LANDSCAPE ? '10%' : '15%',
    alignSelf: 'center',
    justifyContent: 'space-around',
  }),
});
