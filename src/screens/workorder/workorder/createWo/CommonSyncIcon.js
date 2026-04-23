import React from 'react';
import {StyleSheet, Pressable } from 'react-native';
import CustomIcon from '../../../../components/atoms/CustomIcon'; 
const SyncImg = require('../../../../assets/Images/syncImg.png');

const CommonSyncIcon = ({
  SyncErrorMsgModal,
}) => {
  return (
      <Pressable style={styles.containerStyle}
        onPress={SyncErrorMsgModal}>
        <CustomIcon imageUrl={SyncImg} />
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