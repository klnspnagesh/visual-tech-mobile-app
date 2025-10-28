import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../components/atoms/CustomButton';
import {CommunicationFiltersStyle} from './CommunicationFiltersStyle';
import Strings from '../../../utils/Strings';
import {FilterStyles} from '../../workorder/filters/FilterStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import FilterIcon from '../../../assets/Images/FilterIcon.png'
import Calender from '../../../assets/Images/Calender.png'
import Status from '../../../assets/Images/Status.png'

const FilterImg = '../../../assets/Images/FilterIcon.png';
const CalendarImg = '../../../assets/Images/Calender.png';
const StatusImg = '../../../assets/Images/Status.png';

const CommunicationFilters = ({
  handleCTypefilter,
  handleCDatefilter,
  handleCStatusFilter,
}) => {
  const {fontSize} = useFontSize();
  return (
    <View style={CommunicationFiltersStyle.container}>
      <CustomButton
        btnStyle={CommunicationFiltersStyle.ctype_filterView}
        text={Strings.COMMUNICATION_TYPE}
        textStyle={FilterStyles.commtxtStyle(fontSize)}
        onClick={handleCTypefilter}
        imageUrl={require(FilterIcon)}
        imageStyle={CommunicationFiltersStyle.IconStyle}
      />
      <CustomButton
        btnStyle={CommunicationFiltersStyle.cdate_filterView}
        text={Strings.DATE}
        textStyle={FilterStyles.commtxtStyle(fontSize)}
        onClick={handleCDatefilter}
        imageUrl={require(Calender)}
        imageStyle={CommunicationFiltersStyle.iconStyle3}
      />
      <CustomButton
        btnStyle={CommunicationFiltersStyle.cstatus_filterView}
        text={Strings.STATUS}
        textStyle={FilterStyles.commtxtStyle(fontSize)}
        onClick={handleCStatusFilter}
        imageUrl={require(Status)}
        imageStyle={CommunicationFiltersStyle.IconStyle2}
      />
    </View>
  );
};

export default CommunicationFilters;
