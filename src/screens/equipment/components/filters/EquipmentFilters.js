import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../../components/atoms/CustomButton';
import {EquipmentFilterStyles} from './EquipmentFilterStyles';
import {EquipmentFilters_values} from '../../../../utils/constants';

const FilterImg = '../../../../assets/Images/FilterStatus.jpg';

const EquipmentFilters = ({
  handleWOnumberfilter,
  handleWODatefilter,
  handleStatusFilter,
}) => {
  const [serNobool, setSerNoBool] = React.useState(false);
  const handleWONfilter = bool => {
    handleWOnumberfilter(!bool);
    setSerNoBool(!bool);
  };
  const handleModelfilter = bool => {
    handleWODatefilter(!bool);
    setSerNoBool(!bool);
  };
  const handleEqTypeFilter = bool => {
    handleStatusFilter(!bool);
    setSerNoBool(!bool);
  };
  return (
    <View style={EquipmentFilterStyles.container}>
      <CustomButton
        btnStyle={EquipmentFilterStyles.filterViewWono}
        text={EquipmentFilters_values.Equipment_Id}
        textStyle={EquipmentFilterStyles.txtStyle}
        // onClick={() => handleWONfilter(serNobool)}
        imageUrl={require(FilterImg)}
        imageStyle={EquipmentFilterStyles.IconStyle}
      />
      <CustomButton
        btnStyle={EquipmentFilterStyles.filterViewWono}
        text={EquipmentFilters_values.Equipment_Type}
        textStyle={EquipmentFilterStyles.txtStyle}
        // onClick={() => handleEqTypeFilter(serNobool)}
        imageUrl={require(FilterImg)}
        imageStyle={EquipmentFilterStyles.IconStyle}
      />
      <CustomButton
        btnStyle={EquipmentFilterStyles.filterViewWono}
        text={EquipmentFilters_values.Modal}
        textStyle={EquipmentFilterStyles.txtStyle}
        // onClick={() => handleModelfilter(serNobool)}
        imageUrl={require(FilterImg)}
        imageStyle={EquipmentFilterStyles.IconStyle}
      />
    </View>
  );
};

export default EquipmentFilters;
