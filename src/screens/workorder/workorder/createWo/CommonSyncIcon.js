import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import CustomIcon from '../../../../components/atoms/CustomIcon'; 
const SyncImg = require('../../../../assets/Images/syncImg.png');

const CommonSyncIcon = ({
  SyncErrorMsgModal,
  containerStyle,
}) => {
  return (
    <View style={containerStyle}>
      <TouchableOpacity
        onPress={SyncErrorMsgModal}>
        <CustomIcon imageUrl={SyncImg} />
      </TouchableOpacity>
    </View>
  );
};
const styles = StyleSheet.create({
        SyncImg: {
 paddingHorizontal: 5, width: 30
  }
})
export default React.memo(CommonSyncIcon);
