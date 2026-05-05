import React from 'react';
import { View, ActivityIndicator, Pressable } from 'react-native';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import Colors from '../../utils/Colors';
import { modal_test_ids } from '../../utils/AutomationTestId';
import { UseAppContext } from '../../screens/AppContextLogin/LoginAppContext';
import { WoDetailsStyles } from '../../screens/workorderdetails/WoDetailsStyles';
import { scale } from '../../utils/Responsive';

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
    <View style={WoDetailsStyles.aiHandle}>
      {isConnected && subscribedPackages?.hasAI && (
        <View>
          {aiLoading ? (
            <ActivityIndicator size="small" color={Colors.blue7} />
          ) : (
            <Pressable
            testID={modal_test_ids.multi_modal_ai_icon}
            accessible={true}
            accessibilityLabel={modal_test_ids.multi_modal_ai_icon}
            onPress={aiHandler} disabled={disabled}
             style={WoDetailsStyles.touchWrapper}>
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
        testID={modal_test_ids.multi_modal_close_icon}
        accessible={true}
        accessibilityLabel={modal_test_ids.multi_modal_close_icon}
        style={WoDetailsStyles.touchWrapper}
        onPress={handleCancelButton}>
          <CloseIcon width={iconSizeValue} height={iconSizeValue} />
        </Pressable>
      )}
    </View>
  );
};

export default AiEnableDisableHandler;
