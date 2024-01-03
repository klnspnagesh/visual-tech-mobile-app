import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../components/atoms/CustomButton';
import {FilterStyles} from './FilterStyles';
import Strings from '../../../utils/Strings';
import SelectDateModal from '../workorder/modals/SelectDateModal';
import { HandleModeChange } from '../../../utils/OrientationChange';

 const FilterImg = '../../../assets/Images/FilterStatus.jpg';
 const CalendarImg = '../../../assets/Images/Calender.png';
 const FilterMain = '../../../assets/Images/FilterIcon.png';

const Filters = ({
  handleWOnumberfilter,
  handleWODatefilter,
  handleStatusFilter,
}) => {

  let orientation = HandleModeChange();

  return (
    <View style={FilterStyles.container}>
      <CustomButton
        btnStyle={FilterStyles.filterView(orientation)}
        text={Strings.WONUMBER}
        textStyle={FilterStyles.txtStyle}
        onClick={handleWOnumberfilter}
        imageUrl={require(FilterImg)}
        imageStyle={FilterStyles.IconStyle}
      />
      <CustomButton
        btnStyle={FilterStyles.filterView(orientation)}
        text={Strings.DATE}
        textStyle={FilterStyles.txtStyle}
        onClick={handleWODatefilter}
        imageUrl={require(CalendarImg)}
        imageStyle={FilterStyles.calenderIconStyle}
      />
      <CustomButton
        btnStyle={FilterStyles.filterView(orientation)}
        text={Strings.STATUS}
        textStyle={FilterStyles.txtStyle}
        onClick={handleStatusFilter}
        imageUrl={require(FilterMain)}
        imageStyle={FilterStyles.filterIconStyle}
      />


    </View>
  );
};

export default Filters;
