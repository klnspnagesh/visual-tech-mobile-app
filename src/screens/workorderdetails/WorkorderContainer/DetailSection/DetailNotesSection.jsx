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

const DetailNotesSection = memo(({ route, navigation, id }) => {
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);
  const [createEqpenable, setCreateEqpenable] = useState(false);
  const [equipList, setEquipList] = useState(0);
  const workOrder = useWorkOrderDetailsStore(state => state.workOrder);
  const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
  const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);
  const woDetails = workOrder?.WorkOrderDetails || {};
  useEffect(() => {

  }, []);




  return (
    <>
      <Collapse
        isExpanded={!collapseStates.contacts}
        onToggle={() => toggleCollapse('contacts')}>

      </Collapse>

    </>
  );
});

export default DetailNotesSection;

