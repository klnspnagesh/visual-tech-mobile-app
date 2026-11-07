import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';

// Stands in for the search row while the tech reorders the list. The Reset,
// Cancel and Save buttons sit under the list (WoReorderFooter).
const WoReorderBar = () => (
  <View style={styles.bar}>
    <Text style={styles.hint}>{Strings.WO_REORDER_HINT}</Text>
  </View>
);

export default React.memo(WoReorderBar);

const styles = StyleSheet.create({
  bar: {marginTop: 6, marginHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.sm},
  hint: {
    textAlign: 'center',
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
  },
});
