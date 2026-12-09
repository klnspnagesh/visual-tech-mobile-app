import React, {useCallback, useRef} from 'react';
import {Platform, Pressable, StyleSheet, Text} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {useWalkthroughStore} from '../../../store/walkthroughStore';
import {walkthrough_test_ids} from '../../../utils/AutomationTestId';
import {WALKTHROUGH_LABELS} from './walkthroughText';

/**
 * "Tutorials" for a header ⋮ menu (a Modal): closes the menu and shows this
 * screen's tour straight away (store/walkthroughStore.js requestTour), even if
 * Page Tutorials is off in the settings drawer or the user ticked "Don't show
 * this again". The tour is a Modal too: Android opens it at once, while the
 * menu fades; iOS can't present a Modal while another is still dismissing, so
 * there it is asked for from the menu's onDismiss - the moment the menu is gone.
 *
 *   const tutorials = useTutorialsMenuAction(closeMenu);
 *   <Modal onDismiss={tutorials.onMenuDismiss} ...>
 *     <PageTutorialsMenuRow onPress={tutorials.onPress} ... />
 */
export const useTutorialsMenuAction = closeMenu => {
  const requestTour = useWalkthroughStore(state => state.requestTour);
  const askOnDismissRef = useRef(false);

  const onPress = useCallback(() => {
    closeMenu?.();
    if (Platform.OS === 'ios') askOnDismissRef.current = true;
    else requestTour();
  }, [closeMenu, requestTour]);

  const onMenuDismiss = useCallback(() => {
    if (!askOnDismissRef.current) return;
    askOnDismissRef.current = false;
    requestTour();
  }, [requestTour]);

  return {onPress, onMenuDismiss};
};

/** rowStyle / textStyle: the host menu's own row and label styles, so the row matches the others. */
const PageTutorialsMenuRow = ({rowStyle, textStyle, iconSize, onPress}) => {
  return (
    <Pressable
      testID={walkthrough_test_ids.menu_tutorials}
      accessible={true}
      accessibilityLabel={walkthrough_test_ids.menu_tutorials}
      accessibilityRole="button"
      onPress={onPress}
      style={[rowStyle, styles.row]}>
      <Icon name="help-circle-outline" size={iconSize} color={Colors.black3} />
      <Text style={textStyle}>{WALKTHROUGH_LABELS.MENU_TITLE_SHORT}</Text>
    </Pressable>
  );
};

export default React.memo(PageTutorialsMenuRow);

const styles = StyleSheet.create({
  row: {alignItems: 'center'},
});
