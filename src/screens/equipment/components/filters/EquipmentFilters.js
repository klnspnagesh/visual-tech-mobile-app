import {Pressable, Text, View} from 'react-native';
import {theme} from '../../../../theme';
import React from 'react';
import {EquipmentFilterStyles} from './EquipmentFilterStyles';
import {EquipmentFilters_values} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import SortIcon from '../../../../assets/Images/SortList.svg';
import { equipment_test_ids } from '../../../../utils/AutomationTestId';
import { useWalkthroughTarget } from '../../../../components/organisms/walkthrough/walkthroughRegistry';


const EquipmentFilters = ({
  handleWOnumberfilter,
  handleWODatefilter,
  handleStatusFilter,
  // Page tour whose 'sort' step points at these buttons; null registers nothing.
  walkthroughTourId = null,
}) => {
  const sortTourRef = useWalkthroughTarget(walkthroughTourId, 'sort');
  const {fontSize, iconSize} = useFontSize();
  const [serNobool, setSerNoBool] = React.useState(false);
  const [eqtypebool, seteqtypebool] = React.useState(false);
  const [eqmodalbool, setmodalbool] = React.useState(false);
  let orientation = HandleModeChange();
  const handleWONfilter = bool => {
    handleWOnumberfilter(!bool);
    setSerNoBool(!bool);
  };
  const handleModelfilter = bool => {
    handleWODatefilter(!bool);
    seteqtypebool(!bool);
  };
  const handleEqTypeFilter = bool => {
    handleStatusFilter(!bool);
    setmodalbool(!bool);
  };
  return (
    <View ref={sortTourRef} collapsable={false} style={EquipmentFilterStyles.container(orientation)}>
       <Pressable
        testID={equipment_test_ids.equipment_filter_id_sort}
        accessible={true}
        accessibilityLabel={equipment_test_ids.equipment_filter_id_sort}
        style={EquipmentFilterStyles.filterViewWono}
        onPress={() => handleWONfilter(serNobool)}
      >
        <View style={EquipmentFilterStyles.ViewStyle}>
          <Text style={EquipmentFilterStyles.txtStyle(fontSize)}>
            {EquipmentFilters_values.Equipment_Id}
          </Text>
          <SortIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </View>
      </Pressable>
 
      <Pressable
        testID={equipment_test_ids.equipment_filter_type_sort}
        accessible={true}
        accessibilityLabel={equipment_test_ids.equipment_filter_type_sort}
        style={EquipmentFilterStyles.filterViewWono}
        onPress={() => handleModelfilter(eqtypebool)}
      >
        <View style={EquipmentFilterStyles.ViewStyle}>
          <Text style={EquipmentFilterStyles.txtStyle(fontSize)}>
            {EquipmentFilters_values.Equipment_Type}
          </Text>
           <SortIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </View>
      </Pressable>
 
      <Pressable
        testID={equipment_test_ids.equipment_filter_model_sort}
        accessible={true}
        accessibilityLabel={equipment_test_ids.equipment_filter_model_sort}
        style={EquipmentFilterStyles.filterViewWono}
        onPress={() => handleEqTypeFilter(eqmodalbool)}
      >
        <View style={EquipmentFilterStyles.ViewStyle}>
          <Text style={EquipmentFilterStyles.txtStyle(fontSize)}>
            {EquipmentFilters_values.Modal}
          </Text>
           <SortIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </View>
      </Pressable>
    </View>
  );
};

export default EquipmentFilters;
