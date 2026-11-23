import React, { useContext } from 'react';
import { View, ActivityIndicator, Pressable } from 'react-native';
import { SvgTint, SvgTintContext } from '../../theme/SvgTint';
import MoleculeIcon from '../../assets/Images/Molecule.svg';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import Colors from '../../utils/Colors';
import { modal_test_ids } from '../../utils/AutomationTestId';
import { WoDetailsStyles } from '../../screens/workorderdetails/WoDetailsStyles';
import { scale } from '../../utils/Responsive';
import { useSubscribedPackagesStore } from '../../store/globalStore';

const AiEnableDisableHandler = ({
  isConnected,
  aiLoading,
  aiHandler,
  handleCancelButton,
  iconSizeValue = 24,
  showCloseButton = true,
  disabled 
}) => {
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);
  // On a themed bar (ModalHeader's `right`), the bar's text colour.
  const tint = useContext(SvgTintContext);

  return (
    <View style={WoDetailsStyles.aiHandle}>
      {isConnected && subscribedPackages?.hasAI && (
        <View>
          {aiLoading ? (
            <ActivityIndicator size="small" color={tint?.color || Colors.blue7} />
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
          {/* The circled close icon carries its own disc, so it is kept as
              drawn on a themed bar too - same as ModalHeader's close. */}
          <SvgTint color={null}>
            <CloseIcon width={iconSizeValue} height={iconSizeValue} />
          </SvgTint>
        </Pressable>
      )}
    </View>
  );
};

export default AiEnableDisableHandler;
