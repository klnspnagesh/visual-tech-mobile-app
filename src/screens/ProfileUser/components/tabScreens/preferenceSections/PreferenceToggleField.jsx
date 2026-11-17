import React from 'react';
import { View, Text, Switch } from 'react-native';
import Colors from '../../../../../utils/Colors';
import { styles } from './PreferenceStyles';

export const PreferenceToggleField = ({ field, value, onChange }) => (
  <View style={styles.toggleRow}>
    <View style={styles.toggleTextBlock}>
      <Text style={styles.toggleTitle}>{field.title}</Text>
      <Text style={styles.toggleSubtitle}>{field.subtitle}</Text>
    </View>
    <Switch
      value={!!value}
      onValueChange={val => onChange(field.key, val)}
      trackColor={{ true: Colors.blue7 }}
    />
  </View>
);

export default PreferenceToggleField;
