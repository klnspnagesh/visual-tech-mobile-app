import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import CustomIcon from '../../../../components/atoms/CustomIcon'; 
const SyncImg = require('../../../../assets/Images/syncImg.png');

const CommonSyncIcon = ({
  SyncErrorMsgModal,
}) => {
  return (
      <TouchableOpacity style={styles.containerStyle}
        onPress={SyncErrorMsgModal}>
        <CustomIcon imageUrl={SyncImg} />
      </TouchableOpacity>
  );
};
export default React.memo(CommonSyncIcon);
const styles = StyleSheet.create({
        containerStyle: {
 paddingHorizontal: 5, width: 30
  }
})