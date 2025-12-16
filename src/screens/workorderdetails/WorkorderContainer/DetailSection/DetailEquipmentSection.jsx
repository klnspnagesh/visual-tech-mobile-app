import React, { memo, useLayoutEffect, useRef, useCallback, useMemo, useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import EquipIcon from '../../../../assets/Images/equipment.svg';
import useWorkOrderDetailsStore from '../WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../WoDetailsStyles';
import { alignProps, equipmentDeleteProp, FlexProps, IconSizes, increaseIconSize, JustifyContentProps } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';
import { ADDEQUIPMENT,  CREATEEQUIPMENT, EQUIPMENT } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import ContactCard from '../../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import ContactDeleteModal from '../../modals/ContactDeleteModal';
import { EquipmentTestIds } from '../../../../utils/AutomationTestId';
import { getUserFromStorageAsync } from '../../../../services/LocalStorage';
import { getCustomerEquipmentCount } from '../../../../services/EquipmentServices';
import { deleteWorkflowEquipFun } from '../../../equipment/workflows/workflowEquipUtils';

const DetailEquipmentSection = memo(({ route, navigation, id }) => {
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);
  const [createEqpenable, setCreateEqpenable] = useState(false);
  const [equipList, setEquipList] = useState(0);
  const workOrder = useWorkOrderDetailsStore(state => state.workOrder);
  const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
  const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);
  const woDetails = workOrder?.WorkOrderDetails || {};
  const woEquipment = woDetails?.equipment || [];
  const statusData = woDetails?.StatusData || {};

  
  useEffect(() => {

    getCustomerEquipmentList()
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    const equipment_enable = await getUserFromStorageAsync('create_equipment');
    setCreateEqpenable(equipment_enable);
  };
  const getCustomerEquipmentList = async () => {
    const count = await getCustomerEquipmentCount(route?.params?.custNo);
    setEquipList(count);
  };


  const navigateToEquipmentScreen = () => {
    const newRoute = { ...route };
    delete newRoute?.params?.attachment;
    delete newRoute?.params?.cookies;
    SubNavigation({
      to: EQUIPMENT,
      params: {
        woId: route?.params?.sono,
        custId: route?.params?.custNo,
        sono: route?.params?.sono,
        jobStatus: route?.params?.jobStatus,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        interfacenumber: route?.params?.interfacenumber,
        equipmentId: '',
        id: id,
        isCameraIconNotRequiard: true,
        route: newRoute,
        pageName: 'equipment',
        from_screen: 'workorder details',
      },
      navigation: navigation,
    });
  }
  const refreshnewEquipment = _equipement => {
    navigation.goBack();
  };



  const equipmentUpdate = (equipId, woWfId) => {
    deleteWorkflowEquipFun(
      equipId,
      woWfId,
      setWorkOrderList,
    );
  };
  const handleEquipmentNavigation = () => {
    if (woEquipment?.length > 0 || equipList > 0) {
      SubNavigation({
        to: ADDEQUIPMENT,
        navigation: navigation,
        params: {
          sono: route?.params?.sono,
          jobStatus: route?.params?.jobStatus,
          custNo: route?.params?.custNo,
          customerName: route?.params?.customerName,
          interfacenumber: route?.params?.interfacenumber,
          customerDesc: route?.params?.customerDesc,
          work_order_workflow_id: 0,
          workorder_step_id: 0,
          pageName: 'workorder',
          onPressing: Strings.CURRENT_EQUIPMENT,
        },
      })
    } else {
      SubNavigation({
        to: CREATEEQUIPMENT,
        navigation: navigation,
        params: {
          equipment_id: 0,
          sono: route?.params?.sono,
          jobStatus: route?.params?.jobStatus,
          custNo: route?.params?.custNo,
          customerName: route?.params?.customerName,
          interfacenumber:
            route?.params?.interfacenumber,
          customerDesc: route?.params?.customerDesc,
          work_order_workflow_id:
            route?.params?.work_order_workflow_id || 0,
          workorder_step_id: 0,
          type: 'Add',
          refreshnewEquipment: refreshnewEquipment,
          pageName: route?.params?.pageName
            ? route?.params?.pageName
            : 'workorder',
        },
      });
    }
  };



  return (
    <>
      <Collapse
        isExpanded={!collapseStates.equipments}
        onToggle={() => toggleCollapse('equipments')}>
        <CollapseHeader>
          <TouchableOpacity
            onPress={() => toggleCollapse('equipments')}
            style={WoDetailsStyles.collapseHeaderView}>
            <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
              <View style={WoDetailsStyles.iconTxtView}>
                <TouchableOpacity
                  testID='EqptList'
                  onPress={navigateToEquipmentScreen}>
                  <View style={WoDetailsStyles.newVectorEqptIcon(iconSize)}>
                    <EquipIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </View>
                </TouchableOpacity>
                <View>
                  <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                    {Strings.EQUIPMENTS}{' '}
                    {woEquipment &&
                      woEquipment.length > 0 &&
                      ` (${woEquipment.length})`}
                  </Text>
                </View>
              </View>
              {statusData?.complete_status == 1 ? (
                ''
              ) : (
                <View style={WoDetailsStyles.eqptViewlatest}>
                  {createEqpenable === true && (
                    <TouchableOpacity testID={EquipmentTestIds.woEquipmentPlus}
                      onPress={handleEquipmentNavigation}>
                      <Icon
                        name={Strings.ADDPLUS}
                        size={increaseIconSize(IconSizes.LARGE, iconSize)}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconStyle}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          </TouchableOpacity>
        </CollapseHeader>
        <CollapseBody>
          <View style={WoDetailsStyles.searchTop}></View>

          {woDetails && woEquipment?.length > 0 ? (
            <View>
              {(woEquipment?.slice(-3) || [])
                .reverse()
                .map((item, index) => (
                  <EquipmentCard
                    key={index}
                    item={item}
                    index={index} woViewExpanded

                    handlerLongClick={handlerLongClick}
                    navigation={navigation}
                    woId={sono}
                    uId={id}
                    route={{
                      ...route,
                      params: {
                        ...route?.params,
                        pageName: 'workorder',
                      },
                    }}
                    mBoardProps={{
                      sono: woDetails?.id,
                      custNo: woDetails?.Customer?.id,
                      customerName:
                        woDetails?.Customer?.name,
                      customerDesc: woDetails?.description,
                      interfacenumber:
                        woDetails?.interfacenumber,
                      WoData: workOrder,
                      work_order_workflow_id:
                        route?.params?.work_order_workflow_id || 0,
                    }}
                    pageName={'workorder'}
                    equipmentUpdate={equipmentUpdate}
                    taglistupdate={value => tagUpdated(value)}
                    deleteProp={equipmentDeleteProp?.workorder}
                  />
                ))}
            </View>
          ) : (
            <Text style={WoDetailsStyles.noeqptTxt(fontSize)}>
              {Strings.NOEQUIPMENTS}
            </Text>
          )}
        </CollapseBody>
      </Collapse>

    </>
  );
});

export default DetailEquipmentSection;

