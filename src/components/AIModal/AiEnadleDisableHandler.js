import React from 'react';
import { View, ActivityIndicator, Pressable } from 'react-native';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import Colors from '../../utils/Colors';
import { ModalTestIds } from '../../utils/AutomationTestId';
import { UseAppContext } from '../../screens/AppContextLogin/LoginAppContext';

const AiEnableDisableHandler = ({
  isConnected,
  aiLoading,
  aiHandler,
  handleCancelButton,
  iconSizeValue = 24,
  showCloseButton = true,
  disabled 
}) => {
  const {subscribedPackages} = UseAppContext()

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
      {isConnected && subscribedPackages?.hasAI && (
        <View>
          {aiLoading ? (
            <ActivityIndicator size="small" color={Colors.blue7} />
          ) : (
            <Pressable 
                hitSlop={{ top: 25, bottom: 25, left: 25, right: 0}} 
            testID={ModalTestIds.multiModalAiIcon} 
            onPress={aiHandler} disabled={disabled}>
                {subscribedPackages?.hasAI &&
                  <MoleculeIcon width={iconSizeValue} height={iconSizeValue} />
                }
            </Pressable>
          )}
        </View>
      )}
      {showCloseButton && (
        <Pressable 
         hitSlop={{ top: 25, bottom: 25, left: 10, right: 25}} 
        testID={ModalTestIds.multiModalCloseIcon} 
        onPress={handleCancelButton}>
          <CloseIcon width={iconSizeValue} height={iconSizeValue} />
        </Pressable>
      )}
    </View>
  );
};

export default AiEnableDisableHandler;
