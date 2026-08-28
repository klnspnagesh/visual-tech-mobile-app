import React, { useState } from 'react';
import { View, Text, Image, Pressable, ActivityIndicator, StyleSheet, useWindowDimensions } from 'react-native';
import PenIcon from '../../../assets/Images/signature.svg';
import EditIcon from '../../../assets/Images/EditPencil.svg';
import PersonsIcon from '../../../assets/Images/user.svg';
import CustomTextInputField from '../../../components/CustomTextInputField';
import SignatureScreen from '../../../components/signature/signature';
import Colors from '../../../utils/Colors';
import { FontsFamily } from '../../../utils/Values';
import { SectionHeader } from '../../warranty/CreateWarrantyScreen';

const AVATAR_SIZE = 100;

const DETAILS_FIELDS = [
  { key: 'firstName', label: 'First Name', required: true },
  { key: 'lastName', label: 'Last Name', required: true },
  { key: 'email', label: 'Email', keyboardType: 'email-address' },
  { key: 'phoneNumber', label: 'Phone Number', keyboardType: 'phone-pad' },
  { key: 'address', label: 'Address' },
];

const getInitials = name => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.map(part => part[0]).join('').substring(0, 2).toUpperCase();
};

const UserDetailsScreen = ({ formValues, onChange, expanded, loading }) => {
  const [signatureModalVisible, setSignatureModalVisible] = useState(false);
  const [fieldsExpanded, setFieldsExpanded] = useState(true);
  const { height: windowHeight } = useWindowDimensions();

  const handleSignatureSave = async signature => {
    onChange('signature', signature);
    setSignatureModalVisible(false);
  };

  if (!expanded) return null;

  if (loading) {
    return (
      <View style={[styles.loaderContainer, { height: windowHeight }]}>
        <ActivityIndicator size="large" color={Colors.blue7} />
      </View>
    );
  }

  const displayName = `${formValues.firstName ?? ''} ${formValues.lastName ?? ''}`.trim() || 'Your Name';
  const initials = getInitials(displayName === 'Your Name' ? 'Y N' : displayName);

  return (
    <View style={styles.section}>
      <SectionHeader
        Icon={PersonsIcon}
        title="Details"
        showAdd={false}
        expanded={fieldsExpanded}
        onToggle={() => setFieldsExpanded(v => !v)}
      />
      {fieldsExpanded && (
        <>
          <View style={styles.avatarWrapper}>
            <View style={styles.avatarCircle}>
              {formValues.userImage ? (
                <Image source={{ uri: formValues.userImage }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarInitials}>{initials}</Text>
              )}
              <View style={styles.avatarEditBadge}>
                <EditIcon width={14} height={14} />
              </View>
            </View>
          </View>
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
        </>
      )}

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

export default UserDetailsScreen;

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrapper: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  avatarCircle: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: Colors.blue7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: Colors.white,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: 28,
  },
  avatarImage: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarEditBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
