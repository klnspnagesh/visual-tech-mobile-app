import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../components/atoms/CustomButton';
import {FilterStyles} from './FilterStyles';
import Strings from '../../../utils/Strings';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {useFontSize} from '../../../components/FontSizeContext';

const FilterImg = '../../../assets/Images/FilterStatus.jpg';
const CalendarImg = '../../../assets/Images/Calender.png';
const FilterMain = '../../../assets/Images/FilterIcon.png';

const Filters = ({
  handleWOnumberfilter,
  handleWODatefilter,
  handleStatusFilter,
}) => {
  const {fontSize, iconSize} = useFontSize();
  let orientation = HandleModeChange();
  return (
    <View style={FilterStyles.container}>
      <CustomButton
        btnStyle={FilterStyles.filterViewWono(orientation)}
        text={Strings.WONUMBER}
        textStyle={FilterStyles.txtStyle(fontSize)}
        onClick={handleWOnumberfilter}
        imageUrl={require(FilterImg)}
        imageStyle={FilterStyles.IconStyle(iconSize)}
      />
      <CustomButton
        btnStyle={FilterStyles.filterViewDate}
        text={Strings.DATE}
        textStyle={FilterStyles.txtStyle(fontSize)}
        onClick={handleWODatefilter}
        imageUrl={require(CalendarImg)}
        imageStyle={FilterStyles.calenderIconStyle(iconSize)}
      />
      <CustomButton
        btnStyle={FilterStyles.filterViewStatus(orientation)}
        text={Strings.STATUS}
        textStyle={FilterStyles.txtStyle(fontSize)}
        onClick={handleStatusFilter}
        imageUrl={require(FilterMain)}
        imageStyle={FilterStyles.filterIconStyle(iconSize)}
      />
    </View>
  );
};

export default Filters;
