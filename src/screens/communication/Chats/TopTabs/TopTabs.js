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
import {useFontSize} from '../../../../components/FontSizeContext';
import {communication_test_ids} from '../../../../utils/AutomationTestId';

const TopTabs = ({
  addMemembers,
  recentCalls,
  onClickRecentCalls,
  onClickAddMembers,
  typeOfCommunication,
}) => {
  const {fontSize} = useFontSize();
  return (
    <View style={TopTabsStyles.container}>
      <CustomButton
        btnStyle={TopTabsStyles.recentbtnStyle(recentCalls)}
        text={
          typeOfCommunication === Strings.CHAT ? CURRENT_CHATS : RECENT_CALLS
        }
        textStyle={TopTabsStyles.recenttextStyle(recentCalls, fontSize)}
        onClick={onClickRecentCalls}
        testID={communication_test_ids.communication_top_tab_recent}
      />
      <CustomButton
        btnStyle={TopTabsStyles.addbtnStyle(addMemembers)}
        text={ADD_MEMBERS}
        textStyle={TopTabsStyles.addtextStyle(addMemembers, fontSize)}
        onClick={onClickAddMembers}
        testID={communication_test_ids.communication_top_tab_add_members}
      />
    </View>
  );
};

export default TopTabs;
