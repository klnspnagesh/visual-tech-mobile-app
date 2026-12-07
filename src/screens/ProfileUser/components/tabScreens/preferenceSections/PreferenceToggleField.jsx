import React from 'react';
import { View, Text, Switch } from 'react-native';
import Colors from '../../../../../utils/Colors';
import { styles } from './PreferenceStyles';
import { user_profile_test_ids } from '../../../../../utils/AutomationTestId';
import { useRenamedText } from '../../../../../Hooks/usePageNames';

export const PreferenceToggleField = ({ field, value, onChange }) => {

  const rt = useRenamedText();
  return (
  <View style={styles.toggleRow}>
    <View style={styles.toggleTextBlock}>
      <Text style={styles.toggleTitle}>{rt(field.title)}</Text>
      <Text style={styles.toggleSubtitle}>{rt(field.subtitle)}</Text>
    </View>
    <Switch
      value={!!value}
      onValueChange={val => onChange(field.key, val)}
      trackColor={{ true: Colors.blue7 }}
      style={styles.toggleSwitch}
      testID={user_profile_test_ids.preference_toggle(field.key)}
      accessible={true}
      accessibilityLabel={user_profile_test_ids.preference_toggle(field.key)}
    />
  </View>
  );
};

export default PreferenceToggleField;
