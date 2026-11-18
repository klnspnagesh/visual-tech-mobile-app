import React from 'react';
import {StyleSheet, Pressable } from 'react-native';
import CustomIcon from '../../../../components/atoms/CustomIcon';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
const SyncImg = require('../../../../assets/Images/syncImg.png');

const CommonSyncIcon = ({
  SyncErrorMsgModal,
  // On a themed surface (the header bar), the surface's text colour.
  tintColor,
}) => {
  return (
      <Pressable style={styles.containerStyle}
        testID={work_order_test_ids.common_sync_icon_button}
        accessible={true}
        accessibilityLabel={work_order_test_ids.common_sync_icon_button}
        onPress={SyncErrorMsgModal}>
        <CustomIcon imageUrl={SyncImg} imageStyle={tintColor ? {tintColor} : undefined} />
      </Pressable>
  );
};
export default React.memo(CommonSyncIcon);
const styles = StyleSheet.create({
 containerStyle: {
 paddingHorizontal: 5, width: 30,
//  backgroundColor:'green'
  }
})