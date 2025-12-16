import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import CustomIcon from '../../../../components/atoms/CustomIcon'; 
const SyncImg = require('../../../../assets/Images/syncImg.png');

const CommonSyncIcon = ({
  isConnected,
  onPress,
  containerStyle,
}) => {
  if (isConnected) {
    return <View />;   // keep same behavior
  }

  return (
    <View style={containerStyle}>
      <TouchableOpacity
        onPress={onPress}
        disabled={!onPress}
      >
        <CustomIcon imageUrl={SyncImg} />
      </TouchableOpacity>
    </View>
  );
};

export default React.memo(CommonSyncIcon);
