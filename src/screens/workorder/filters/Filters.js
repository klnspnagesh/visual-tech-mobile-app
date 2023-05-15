import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../components/atoms/CustomButton';
import {FilterStyles} from './FilterStyles';

 const FilterImg = '../../../assets/Images/FilterIcon.png';
 const CalendarImg = '../../../assets/Images/CalendarIcon.png';

const Filters = ({
  handleWOnumberfilter,
  handleWODatefilter,
  handleStatusFilter,
}) => {
  return (
    <View style={FilterStyles.container}>
      <CustomButton
        btnStyle={FilterStyles.filterView}
        text={'WO Number'}
        textStyle={FilterStyles.txtStyle}
        onClick={handleWOnumberfilter}
        imageUrl={require(FilterImg)}
        imageStyle={FilterStyles.IconStyle}
      />
      <CustomButton
        btnStyle={FilterStyles.filterView}
        text={'Date'}
        textStyle={FilterStyles.txtStyle}
        onClick={handleWODatefilter}
        imageUrl={require(CalendarImg)}
        imageStyle={FilterStyles.IconStyle}
      />
      <CustomButton
        btnStyle={FilterStyles.filterView}
        text={'Status'}
        textStyle={FilterStyles.txtStyle}
        onClick={handleStatusFilter}
        imageUrl={require(FilterImg)}
        imageStyle={FilterStyles.IconStyle}
      />
    </View>
  );
};

export default Filters;
