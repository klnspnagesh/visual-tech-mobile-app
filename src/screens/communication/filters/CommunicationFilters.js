import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../components/atoms/CustomButton';
import {CommunicationFiltersStyle} from './CommunicationFiltersStyle';
import Strings from '../../../utils/Strings';
import {FilterStyles} from '../../workorder/filters/FilterStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import {communication_test_ids} from '../../../utils/AutomationTestId';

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
        textStyle={[
          FilterStyles.commtxtStyle(fontSize),
          CommunicationFiltersStyle.filterText,
        ]}
        onClick={handleCTypefilter}
        testID={communication_test_ids.communication_filter_type}
        imageUrl={require('../../../assets/Images/FilterNewIcon.png')}
        imageStyle={CommunicationFiltersStyle.IconStyle}
      />
      <CustomButton
        btnStyle={CommunicationFiltersStyle.cdate_filterView}
        text={Strings.DATE}
        textStyle={[
          FilterStyles.commtxtStyle(fontSize),
          CommunicationFiltersStyle.filterText,
        ]}
        onClick={handleCDatefilter}
        testID={communication_test_ids.communication_filter_date}
        imageUrl={require('../../../assets/Images/Calender.png')}
        imageStyle={CommunicationFiltersStyle.iconStyle3}
      />
      <CustomButton
        btnStyle={CommunicationFiltersStyle.cstatus_filterView}
        text={Strings.STATUS}
        textStyle={[
          FilterStyles.commtxtStyle(fontSize),
          CommunicationFiltersStyle.filterText,
        ]}
        onClick={handleCStatusFilter}
        testID={communication_test_ids.communication_filter_status}
        imageUrl={require('../../../assets/Images/Status.png')}
        imageStyle={CommunicationFiltersStyle.IconStyle2}
      />
    </View>
  );
};

export default CommunicationFilters;
