import {View} from 'react-native';
import React from 'react';
import CustomButton from '../../../../components/atoms/CustomButton';
import {TopTabsStyles} from './TopTabsStyles';
import {
  ADD_MEMBERS,
  CURRENT_CHATS,
  RECENT_CALLS,
} from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';

const TopTabs = ({
  addMemembers,
  recentCalls,
  onClickRecentCalls,
  onClickAddMembers,
  typeOfCommunication,
}) => {
  return (
    <View style={TopTabsStyles.container}>
      <CustomButton
        btnStyle={TopTabsStyles.recentbtnStyle(recentCalls)}
        text={
          typeOfCommunication === Strings.CHAT ? CURRENT_CHATS : RECENT_CALLS
        }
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
