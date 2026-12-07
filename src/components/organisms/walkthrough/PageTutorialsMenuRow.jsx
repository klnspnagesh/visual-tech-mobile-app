import React, {useCallback} from 'react';
import {StyleSheet, Switch, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {useWalkthroughStore} from '../../../store/walkthroughStore';
import {walkthrough_test_ids} from '../../../utils/AutomationTestId';
import {WALKTHROUGH_LABELS} from './walkthroughText';

/**
 * "Page Tutorials" on/off row for a header ⋮ menu: the same switch as the
 * settings drawer's, saved in the user's settings (see store/walkthroughStore.js).
 *
 * rowStyle / textStyle: the host menu's own row and label styles, so the row
 * matches the others. onTurnedOn: called after switching tutorials on, e.g. to
 * close the menu so the page's tour can open (a tour never opens over the menu).
 */
const PageTutorialsMenuRow = ({rowStyle, textStyle, iconSize, onTurnedOn}) => {
  const tutorialsOn = useWalkthroughStore(state => state.enabled);
  const setTutorialsOn = useWalkthroughStore(state => state.setEnabled);

  const handleChange = useCallback(
    value => {
      setTutorialsOn(value);
      if (value) onTurnedOn?.();
    },
    [setTutorialsOn, onTurnedOn],
  );

  return (
    <View style={[rowStyle, styles.row]}>
      <Icon name="help-circle-outline" size={iconSize} color={Colors.black3} />
      {/* <Text style={[textStyle, styles.label]}>{WALKTHROUGH_LABELS.MENU_TITLE}</Text> */}
      {/* <Text style={textStyle}>{WALKTHROUGH_LABELS.MENU_TITLE}</Text> */}
      <Text style={textStyle}>{WALKTHROUGH_LABELS.MENU_TITLE_SHORT}</Text>
      <View style={styles.gap} />
      <Switch
        testID={walkthrough_test_ids.menu_switch}
        accessible={true}
        accessibilityLabel={walkthrough_test_ids.menu_switch}
        value={tutorialsOn}
        onValueChange={handleChange}
        trackColor={{false: Colors.gray4, true: Colors.blue7}}
        thumbColor={Colors.white}
      />
    </View>
  );
};

export default React.memo(PageTutorialsMenuRow);

const styles = StyleSheet.create({
  row: {alignItems: 'center'},
  // OLD: flex: 1 gave the label a zero basis, so in the menu's content-sized
  // popover it got only the width the other rows left and broke mid-word.
  // label: {flex: 1},
  // The label keeps its own width (the menu widens to fit the row); this gap
  // takes any spare width, so the switch sits at the end.
  gap: {flexGrow: 1, minWidth: theme.spacing.md},
});
