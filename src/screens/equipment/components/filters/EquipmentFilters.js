import {Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import CustomButton from '../../../../components/atoms/CustomButton';
import {EquipmentFilterStyles} from './EquipmentFilterStyles';
import {EquipmentFilters_values} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import SortIcon from '../../../../assets/Images/SortList.svg';

const FilterImg = '../../../../assets/Images/FilterStatus.jpg';

const EquipmentFilters = ({
  handleWOnumberfilter,
  handleWODatefilter,
  handleStatusFilter,
}) => {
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
    <View style={EquipmentFilterStyles.container(orientation)}>
       <TouchableOpacity
        style={EquipmentFilterStyles.filterViewWono}
        onPress={() => handleWONfilter(serNobool)}
      >
        <View style={EquipmentFilterStyles.ViewStyle}>
          <Text style={EquipmentFilterStyles.txtStyle(fontSize)}>
            {EquipmentFilters_values.Equipment_Id}
          </Text>
          <SortIcon width={24} height={24} />
        </View>
      </TouchableOpacity>
 
      <TouchableOpacity
        style={EquipmentFilterStyles.filterViewWono}
        onPress={() => handleModelfilter(eqtypebool)}
      >
        <View style={EquipmentFilterStyles.ViewStyle}>
          <Text style={EquipmentFilterStyles.txtStyle(fontSize)}>
            {EquipmentFilters_values.Equipment_Type}
          </Text>
           <SortIcon width={24} height={24} />
        </View>
      </TouchableOpacity>
 
      <TouchableOpacity
        style={EquipmentFilterStyles.filterViewWono}
        onPress={() => handleEqTypeFilter(eqmodalbool)}
      >
        <View style={EquipmentFilterStyles.ViewStyle}>
          <Text style={EquipmentFilterStyles.txtStyle(fontSize)}>
            {EquipmentFilters_values.Modal}
          </Text>
           <SortIcon width={24} height={24} />
        </View>
      </TouchableOpacity>
    </View>
  );
};

export default EquipmentFilters;
