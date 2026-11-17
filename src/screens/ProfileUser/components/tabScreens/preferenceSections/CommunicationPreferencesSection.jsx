import React from 'react';
import { View } from 'react-native';
import ChatIcon from '../../../../../assets/Images/ChatOutline.svg';
import CustomTextInputField from '../../../../../components/CustomTextInputField';
import { UserMainHeader } from '../../utils/UserMainHeader';
import { styles } from './PreferenceStyles';
import { user_profile_test_ids } from '../../../../../utils/AutomationTestId';

export const CommunicationPreferencesSection = ({ formValues, onChange, expanded, onToggle }) => (
  <View style={styles.section}>
    <UserMainHeader
      Icon={ChatIcon}
      title="Communication Preferences"
      showAdd={false}
      expanded={expanded}
      onToggle={onToggle}
    />
    {expanded && (
      <>
        <CustomTextInputField
          testID={user_profile_test_ids.notification_email_input}
          label="Default Workflow notification Email"
          placeholder="Input Value"
          value={formValues.notificationEmail}
          onChangeText={val => onChange('notificationEmail', val)}
          keyboardType="email-address"
          multiline={false}
        />
        <CustomTextInputField
          testID={user_profile_test_ids.notification_prompt_input}
          label="Default Workflows Notification Prompt"
          placeholder="Hello! Steps XYZ have been completed. Please review Work Order #.work_order_id when you get a chance."
          value={formValues.notificationPrompt}
          onChangeText={val => onChange('notificationPrompt', val)}
          multiline
        />
      </>
    )}
  </View>
);

export default CommunicationPreferencesSection;
