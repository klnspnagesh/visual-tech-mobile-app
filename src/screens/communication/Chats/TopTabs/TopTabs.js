import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../../components/atoms/CustomButton';
import {TopTabsStyles} from './TopTabsStyles';
import {ADD_MEMBERS, RECENT_CALLS} from '../../../../utils/constants';

const TopTabs = ({
  addMemembers,
  recentCalls,
  onClickRecentCalls,
  onClickAddMembers,
}) => {
  return (
    <View style={TopTabsStyles.container}>
      <CustomButton
        btnStyle={TopTabsStyles.recentbtnStyle(recentCalls)}
        text={RECENT_CALLS}
        textStyle={TopTabsStyles.recenttextStyle(recentCalls)}
        onClick={onClickRecentCalls}
      />
      <CustomButton
        btnStyle={TopTabsStyles.addbtnStyle(addMemembers)}
        text={ADD_MEMBERS}
        textStyle={TopTabsStyles.addtextStyle(addMemembers)}
        onClick={onClickAddMembers}
      />
    </View>
  );
};

export default TopTabs;
