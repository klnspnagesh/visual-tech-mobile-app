import React from 'react';
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import Colors from '../../utils/Colors';
import { ModalTestIds } from '../../utils/AutomationTestId';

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
            <TouchableOpacity testID={ModalTestIds.multiModalAiIcon} onPress={aiHandler} disabled={disabled}>
              <MoleculeIcon width={iconSizeValue} height={iconSizeValue} />
            </TouchableOpacity>
          )}
        </View>
      )}
      {showCloseButton && (
        <TouchableOpacity testID={ModalTestIds.multiModalCloseIcon} onPress={handleCancelButton}>
          <CloseIcon width={iconSizeValue} height={iconSizeValue} />
        </TouchableOpacity>
      )}
    </View>
  );
};

export default AiEnableDisableHandler;
