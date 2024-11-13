import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../../components/atoms/CustomButton';
import {EquipmentFilterStyles} from './EquipmentFilterStyles';
import {EquipmentFilters_values} from '../../../../utils/constants';
import {useFontSize} from '../../../../components/FontSizeContext';
import {HandleModeChange} from '../../../../utils/OrientationChange';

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
    //type
    handleWODatefilter(!bool);
    // setSerNoBool(!bool);
    seteqtypebool(!bool);
  };
  const handleEqTypeFilter = bool => {
    handleStatusFilter(!bool);
    setmodalbool(!bool);
    // setSerNoBool(!bool);
  };
  return (
    <View style={EquipmentFilterStyles.container(orientation)}>
      <CustomButton
        btnStyle={EquipmentFilterStyles.filterViewWono}
        text={EquipmentFilters_values.Equipment_Id}
        textStyle={EquipmentFilterStyles.txtStyle(fontSize)}
        onClick={() => handleWONfilter(serNobool)}
        imageUrl={require(FilterImg)}
        imageStyle={EquipmentFilterStyles.IconStyle(iconSize)}
      />
      <CustomButton
        btnStyle={EquipmentFilterStyles.filterViewWono}
        text={EquipmentFilters_values.Equipment_Type}
        textStyle={EquipmentFilterStyles.txtStyle(fontSize)}
        onClick={() => handleModelfilter(eqtypebool)}
        // onClick={() => handleEqTypeFilter(serNobool)}
        imageUrl={require(FilterImg)}
        imageStyle={EquipmentFilterStyles.IconStyle(iconSize)}
      />
      <CustomButton
        btnStyle={EquipmentFilterStyles.filterViewWono}
        text={EquipmentFilters_values.Modal}
        textStyle={EquipmentFilterStyles.txtStyle(fontSize)}
        onClick={() => handleEqTypeFilter(eqmodalbool)}
        // onClick={() => handleModelfilter(serNobool)}
        imageUrl={require(FilterImg)}
        imageStyle={EquipmentFilterStyles.IconStyle(iconSize)}
      />
    </View>
  );
};

export default EquipmentFilters;
