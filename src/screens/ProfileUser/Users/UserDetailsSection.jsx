import React, { useState } from 'react';
import { View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import PenIcon from '../../../assets/Images/signature.svg';
import CustomTextInputField from '../../../components/CustomTextInputField';
import SignatureScreen from '../../../components/signature/signature';
import Colors from '../../../utils/Colors';

const DETAILS_FIELDS = [
  { key: 'firstName', label: 'First Name', required: true },
  { key: 'lastName', label: 'Last Name', required: true },
  { key: 'email', label: 'Email', keyboardType: 'email-address' },
  { key: 'phoneNumber', label: 'Phone Number', keyboardType: 'phone-pad' },
  { key: 'address', label: 'Address' },
];

const UserDetailsSection = ({ formValues, onChange, expanded, loading }) => {
  const [signatureModalVisible, setSignatureModalVisible] = useState(false);

  const handleSignatureSave = async signature => {
    onChange('signature', signature);
    setSignatureModalVisible(false);
  };

  if (!expanded) return null;

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.blue7} />
      </View>
    );
  }

  return (
    <View style={styles.section}>
      {DETAILS_FIELDS.map(field => (
        <CustomTextInputField
          key={field.key}
          label={field.label}
          required={field.required}
          placeholder={field.placeholder ?? 'Input Value'}
          value={formValues[field.key] ?? ''}
          onChangeText={val => onChange(field.key, val)}
          keyboardType={field.keyboardType}
          editable={field.editable ?? true}
          multiline={false}
        />
      ))}
      <Pressable onPress={() => setSignatureModalVisible(true)}>
        <CustomTextInputField
          label="Signature"
          placeholder="Tap to sign"
          value={formValues.signature ? 'Signed' : ''}
          onChangeText={() => {}}
          multiline={false}
          editable={false}
          rightIconRequire
          LogoComponent={() => <PenIcon width={20} height={20} />}
        />
      </Pressable>

      {signatureModalVisible && (
        <SignatureScreen
          isVisible={signatureModalVisible}
          onClose={() => setSignatureModalVisible(false)}
          onSave={handleSignatureSave}
          signatureData={{ name: 'Profile', step_instructions: '' }}
          signatureType={{ master_form: true }}
          existingSignatureUri={formValues.signature ?? ''}
        />
      )}
    </View>
  );
};

export default UserDetailsSection;

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
  },
  loaderContainer: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
