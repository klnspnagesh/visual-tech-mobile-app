import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../components/atoms/CustomButton';
import {CommunicationFiltersStyle} from './CommunicationFiltersStyle';
import Strings from '../../../utils/Strings';

const FilterImg = '../../../assets/Images/FilterIcon.png';
const CalendarImg = '../../../assets/Images/Calender.png';

const CommunicationFilters = ({
  handleCTypefilter,
  handleCDatefilter,
  handleCStatusFilter,
}) => {
  return (
    <View style={CommunicationFiltersStyle.container}>
      <CustomButton
        btnStyle={CommunicationFiltersStyle.ctype_filterView}
        text={Strings.COMMUNICATION_TYPE}
        textStyle={CommunicationFiltersStyle.txtStyle}
        onClick={handleCTypefilter}
        imageUrl={require(FilterImg)}
        imageStyle={CommunicationFiltersStyle.IconStyle}
      />
      <CustomButton
        btnStyle={CommunicationFiltersStyle.cdate_filterView}
        text={Strings.DATE}
        textStyle={CommunicationFiltersStyle.txtStyle}
        onClick={handleCDatefilter}
        imageUrl={require(CalendarImg)}
        imageStyle={CommunicationFiltersStyle.IconStyle}
      />
      <CustomButton
        btnStyle={CommunicationFiltersStyle.cstatus_filterView}
        text={Strings.STATUS}
        textStyle={CommunicationFiltersStyle.txtStyle}
        onClick={handleCStatusFilter}
        imageUrl={require(FilterImg)}
        imageStyle={CommunicationFiltersStyle.IconStyle}
      />
    </View>
  );
};

export default CommunicationFilters;
