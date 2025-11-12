import React from 'react';
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import Colors from '../../utils/Colors';

const AiEnableDisableHandler = ({
  isConnected,
  aiEnable,
  aiLoading,
  aiHandler,
  handleCancelButton,
  iconSizeValue = 24,
  showCloseButton = true,
  disabled 
}) => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
      {isConnected && aiEnable && (
        <View>
          {aiLoading ? (
            <ActivityIndicator size="small" color={Colors.blue7} />
          ) : (
            <TouchableOpacity onPress={aiHandler} testID="aiMemory" disabled={disabled}>
              <MoleculeIcon width={iconSizeValue} height={iconSizeValue} />
            </TouchableOpacity>
          )}
        </View>
      )}
      {showCloseButton && (
        <TouchableOpacity onPress={handleCancelButton} testID="memoryCancel" >
          <CloseIcon width={iconSizeValue} height={iconSizeValue} />
        </TouchableOpacity>
      )}
    </View>
  );
};

export default AiEnableDisableHandler;
