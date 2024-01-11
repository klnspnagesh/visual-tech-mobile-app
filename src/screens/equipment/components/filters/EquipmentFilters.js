import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../../components/atoms/CustomButton';
import {EquipmentFilterStyles} from './EquipmentFilterStyles';
import Strings from '../../../../utils/Strings';

const FilterImg = '../../../../assets/Images/FilterStatus.jpg';
const CalendarImg = '../../../../assets/Images/Calender.png';
const FilterMain = '../../../../assets/Images/FilterIcon.png';

const EquipmentFilters = ({
  handleWOnumberfilter,
  handleWODatefilter,
  handleStatusFilter,
}) => {
  return (
    <View style={EquipmentFilterStyles.container}>
      <CustomButton
        btnStyle={EquipmentFilterStyles.filterViewWono}
        text={'Equipment Name'}
        textStyle={EquipmentFilterStyles.txtStyle}
        onClick={handleWOnumberfilter}
        imageUrl={require(FilterImg)}
        imageStyle={EquipmentFilterStyles.IconStyle}
      />
      <CustomButton
        btnStyle={EquipmentFilterStyles.filterViewWono}
        text={'Serial Number'}
        textStyle={EquipmentFilterStyles.txtStyle}
        onClick={handleWOnumberfilter}
        imageUrl={require(FilterImg)}
        imageStyle={EquipmentFilterStyles.IconStyle}
      />
      <CustomButton
        btnStyle={EquipmentFilterStyles.filterViewWono}
        text={'Modal'}
        textStyle={EquipmentFilterStyles.txtStyle}
        onClick={handleWOnumberfilter}
        imageUrl={require(FilterImg)}
        imageStyle={EquipmentFilterStyles.IconStyle}
      />
    </View>
  );
};

export default EquipmentFilters;
