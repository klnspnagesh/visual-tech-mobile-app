import React, { memo, useLayoutEffect, useCallback, useState, useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import EquipIcon from '../../../../assets/Images/equipment.svg';
import AddIconSvg from '../../../../assets/Images/AddIcon.svg';
import useWorkOrderDetailsStore from '../WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../WoDetailsStyles';
import {theme} from '../../../../theme';
import { alignProps, equipmentDeleteProp, FlexProps, JustifyContentProps, SearchDimensions } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';
import { ADDEQUIPMENT,  CREATEEQUIPMENT, EQUIPMENT } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import EmptyListView from '../../../../components/molecules/EmptyListView';
import ContactCard from '../../../workorder/workorder/createWo/CustomCreateUIComponents/ContactCard';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import ContactDeleteModal from '../../modals/ContactDeleteModal';
import { equipment_test_ids, work_order_test_ids } from '../../../../utils/AutomationTestId';
import { getCustomerEquipmentCount } from '../../../../services/EquipmentServices';
import { deleteWorkflowEquipFun } from '../../../equipment/workflows/workflowEquipUtils';
import EquipmentCard from '../../../equipment/components/EquipmentCard';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import { useAssignmentEquipment } from '../AssignSectionData/useAssignSplitData';
import useLabourStore from '../../../../components/TopDetailLabour/LabourStore';
import { useFocusEffect } from '@react-navigation/native';
import Search from '../../../workorder/search/Search';
import useInputFocusScroll from '../../../../Hooks/useInputFocusScroll';
import { useLoginDetailsStore, useSubscribedPackagesStore } from '../../../../store/globalStore';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { useRegisterAiContext } from '../../../../store/AiAssistantStore';
import { useNodeText } from '../../../../Hooks/usePageNames';

const DetailEquipmentSection = memo(({ route, navigation, id, assignmentId, onInputFocus }) => {
  const { containerRef, handleFocus } = useInputFocusScroll(onInputFocus);
  const { fontSize } = useFontSize();
  // Built-in text shows the sponsor's page names (display only).
  // Sponsor's name for the equipment tab node (e.g. "Eqpt"), else "Equipments" with page renames.
  const nt = useNodeText();
  const iconSizeValue = 24;
  const [createEqpenable, setCreateEqpenable] = useState(false);
  const [equipList, setEquipList] = useState(0);
   const [search, setSearch] = useState('');
  const [filteredEquipment, setFilteredEquipment] = useState([]);
  const woDetails = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId]
  );

  const equipmentList = useAssignmentEquipment(assignmentId);

  const customerData = useWorkOrderListStore((state) => state.customersById[state.assignments[assignmentId]?.customerId]);
  const statusData = useLabourStore(state => state.statusData);
  const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
  const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);
  const erpSearch = useLoginDetailsStore(state => state.erp_search);
  const isConnected = useIsConnected();
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);

  // Needs the network for the AI call, and the sponsor has to be on the AI
  // package - same gate every other AI entry point in the app uses.
  // Equipment is not required: without it the assistant still keeps this work
  // order's conversations (diagnosing needs a piece of equipment).
  const canUseAi = isConnected && subscribedPackages?.hasAI && !!route?.params?.sono;
  // The floating AI assistant reads this work order and the equipment on it
  // while this page is open; conversations belong to the work order.
  useRegisterAiContext(
    {
      key: `work_order_${route?.params?.sono}`,
      scope: 'workOrder',
      label: route?.params?.woName,
      workOrder: woDetails,
      equipmentList: equipmentList || [],
      workOrderId: route?.params?.sono,
      customerNumber: route?.params?.custNo,
      workOrderName: route?.params?.woName,
    },
    canUseAi,
  );

  // const getData = useCallback(() => {
  //   getCustomerEquipmentList()

  // },[])
  
  useFocusEffect( useCallback(() => {
    getCustomerEquipmentList()

  },[]));

  const getCustomerEquipmentList = async () => {
    const count = await getCustomerEquipmentCount(route?.params?.custNo);
    const equipment_enable = useLoginDetailsStore.getState()?.create_equipment;
    setCreateEqpenable(equipment_enable);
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

useEffect(() => {
  setFilteredEquipment(equipmentList || []);
}, [equipmentList]);

useEffect(() => {
  if (search.length > 0) {
    handleFocus();
  }
}, [filteredEquipment?.length]);

    const equipmentUpdate = (equipId, woWfId) => {
      deleteWorkflowEquipFun(
        equipId,
        woWfId,
        route?.params?.sono,
      );
    };

     const tagUpdated = value => {
        const tagId = value?.id ? MathTruncHandler(value?.id) : MathTruncHandler(value?.tag_id);
      };

  
    const handleEquipmentNavigation = () => {
      if (equipmentList?.length > 0 || equipList > 0 || (erpSearch && isConnected)) {
        SubNavigation({
          to: ADDEQUIPMENT,
          navigation: navigation,
          params: {
            sono: route?.params?.sono,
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

    // Unused: EquipmentCard handles tag long-press itself (with its own delete
    // modal state), and these setters were never defined here (ReferenceError).
    // const handlerLongClick = useCallback(tag => {
    //   setDeleteTagModalVisible(true);
    //   SetDeleteTag(tag);
    // }, []);

   const searchFilterFunction = (text) => {
  setSearch(text);

  if (text) {
    const searchText = text.toLowerCase();

    const newData = equipmentList.filter(item => {
      const itemData = [
        item?.equipment_type,
        item?.equipment_name,
        item?.name,
        item?.tag_id,
        item?.serial_number,
        item?.note,
        item?.model_number,
      ]
        .join(' ')
        .toLowerCase();

      return itemData.includes(searchText);
    });

    setFilteredEquipment(newData);
  } else {
    setFilteredEquipment(equipmentList);
  }
};

  return (
    <>
      <Collapse
        key={`equipment-${collapseStates[Strings.WODETAILSEQUIPMENTS]}`}
        isExpanded={!collapseStates[Strings.WODETAILSEQUIPMENTS]}
        onToggle={() => toggleCollapse(Strings.WODETAILSEQUIPMENTS)}>
        <CollapseHeader>
          <Pressable
            testID={work_order_test_ids.work_order_details_equipment_toggle}
            // Not accessible: it wraps the header's own icon buttons, and an accessible
            // container hides its children (and their testIDs) from iOS automation.
            accessible={false}
            accessibilityLabel={work_order_test_ids.work_order_details_equipment_toggle}
            onPress={() => toggleCollapse(Strings.WODETAILSEQUIPMENTS)}
            style={WoDetailsStyles.collapseHeaderView}>
            <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
              <View style={WoDetailsStyles.iconTxtView}>
                <Pressable
                  testID={equipment_test_ids.equipment_list}
                  accessible={true}
                  accessibilityLabel={equipment_test_ids.equipment_list}
                  onPress={navigateToEquipmentScreen}
                 >
                  <View  style={WoDetailsStyles.mainSub}>
                    <EquipIcon width={iconSizeValue} height={iconSizeValue} />
                  </View>
                </Pressable>
                <View style={{ flexShrink: 1 }}>
                  <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                    {nt('workOrders.details.tabs.equipment', Strings.DETAILEQUIPMENTS)}{' '}
                    {equipmentList &&
                      equipmentList.length > 0 &&
                      ` (${equipmentList.length})`}
                  </Text>
                </View>
              </View>
              {statusData?.complete_status == 1 ? (
                ''
              ) : (
                <View style={WoDetailsStyles.eqptViewlatest}>
                  {createEqpenable === true && (
                    <Pressable
                      style={WoDetailsStyles.touchWrapper}
                      testID={equipment_test_ids.work_order_equipment_plus}
                      accessible={true}
                      accessibilityLabel={equipment_test_ids.work_order_equipment_plus}
                      onPress={handleEquipmentNavigation}>

                        <AddIconSvg
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                  
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          </Pressable>
        </CollapseHeader>
        <CollapseBody>
        {(equipmentList?.length >= 5 || search.length !== 0) &&
            <View style={{ marginTop: 6 }} ref={containerRef} onTouchStart={handleFocus}>
        <Search
          onChangeText={text => searchFilterFunction(text)}
          placeholder={"Search Equipment"}
          value={search}
          borderWidth={1}          borderColor={Colors.gray4}
          elevation={5}
          width={SearchDimensions.WIDTH98}
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.white}
          inputStyle={{
            fontFamily: theme.fontFamily.medium,
            fontSize: theme.fontSize.md,
            height: 42,
            marginTop: 2,
          }}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
          onFocus={handleFocus}
        />
      </View>
}
          <View style={WoDetailsStyles.searchTop}></View>

          {woDetails && filteredEquipment?.length > 0 ? (
            <View>
             {(filteredEquipment || []).slice().reverse().map((item, index) => (
                <EquipmentCard
                  key={item?.equipment_id ?? index}
                  item={item}
                  index={index}
                  woViewExpanded
                  // handlerLongClick={handlerLongClick} - EquipmentCard ignores this prop
                  navigation={navigation}
                  woId={route?.params?.sono}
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
                    custNo: customerData?.id,
                    customerName: customerData?.name,
                    assignmentId: assignmentId,
                    customerDesc: woDetails?.description,
                    interfacenumber: woDetails?.interfacenumber,
                    WoData: woDetails,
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
            <EmptyListView message={Strings.NOEQUIPMENTS} />
          )}
        </CollapseBody>
      </Collapse>
    </>
  );
});

export default DetailEquipmentSection;

