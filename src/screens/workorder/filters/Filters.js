import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../components/atoms/CustomButton';
import {FilterStyles} from './FilterStyles';
import Strings from '../../../utils/Strings';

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
        text={Strings.WONumber}
        textStyle={FilterStyles.txtStyle}
        onClick={handleWOnumberfilter}
        imageUrl={require(FilterImg)}
        imageStyle={FilterStyles.IconStyle}
      />
      <CustomButton
        btnStyle={FilterStyles.filterView}
        text={Strings.date}
        textStyle={FilterStyles.txtStyle}
        onClick={handleWODatefilter}
        imageUrl={require(CalendarImg)}
        imageStyle={FilterStyles.IconStyle}
      />
      <CustomButton
        btnStyle={FilterStyles.filterView}
        text={Strings.status}
        textStyle={FilterStyles.txtStyle}
        onClick={handleStatusFilter}
        imageUrl={require(FilterImg)}
        imageStyle={FilterStyles.IconStyle}
      />
    </View>
  );
};

export default Filters;
