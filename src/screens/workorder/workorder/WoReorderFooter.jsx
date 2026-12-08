import React from 'react';
import {StyleSheet, View} from 'react-native';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import DynamicButton from '../../../components/DynamicButton';
import ResetIcon from '../../../assets/Images/Refresh.svg';

// Under the list in reorder mode: Reset puts the rows back in schedule order.
// Save and Cancel are in the header (WoReorderHeader).
const WoReorderFooter = ({onReset}) => (
  <View style={styles.footer}>
    <DynamicButton
      testID={work_order_test_ids.work_order_list_reorder_reset}
      title={Strings.WO_REORDER_RESET}
      Icon={ResetIcon}
      btnSizeValue={theme.iconSize.sm}
      onPress={onReset}
    />
  </View>
);

export default React.memo(WoReorderFooter);

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.gray4,
    backgroundColor: Colors.white,
  },
});
