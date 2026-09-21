import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Image, Pressable, ActivityIndicator, StyleSheet, useWindowDimensions } from 'react-native';
import PenIcon from '../../../assets/Images/signature.svg';
import EditIcon from '../../../assets/Images/EditPencil.svg';
import PersonsIcon from '../../../assets/Images/user.svg';
import CustomTextInputField from '../../../components/CustomTextInputField';
import SignatureScreen from '../../../components/signature/signature';
import Colors from '../../../utils/Colors';
import { FontsFamily } from '../../../utils/Values';
import { SectionHeader } from '../../warranty/CreateWarrantyScreen';
import { getUserDetailsAsync } from '../../../services/UserService';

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

const renderPenLogo = () => <PenIcon width={20} height={20} />;
const NOOP = () => {};
const SIGNATURE_DATA = { name: 'Profile', step_instructions: '' };
const SIGNATURE_TYPE = { master_form: true };

const UserDetailsScreen = ({ formValues, onChange, expanded }) => {
  const [signatureModalVisible, setSignatureModalVisible] = useState(false);
  const [fieldsExpanded, setFieldsExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const { height: windowHeight } = useWindowDimensions();

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const resp = await getUserDetailsAsync();
        const user = resp?.data?.user;
        if (user) {
          onChange('firstName', user.first_name ?? '');
          onChange('lastName', user.last_name ?? '');
          onChange('email', user.email_id ?? '');
          onChange('phoneNumber', user.telephone ?? '');
          onChange('userImage', user.user_image ?? '');
        }
      } catch (error) {
        console.log(error, 'UserDetailsScreen - getUserDetailsAsync fetch error');
      } finally {
        setLoading(false);
      }
    };
    fetchUserDetails();
  }, [onChange]);

  const handleSignatureSave = useCallback(
    signature => {
      onChange('signature', signature);
      setSignatureModalVisible(false);
    },
    [onChange],
  );

  const toggleFieldsExpanded = useCallback(() => setFieldsExpanded(v => !v), []);
  const openSignatureModal = useCallback(() => setSignatureModalVisible(true), []);
  const closeSignatureModal = useCallback(() => setSignatureModalVisible(false), []);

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
        onToggle={toggleFieldsExpanded}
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
          <Pressable onPress={openSignatureModal}>
            <CustomTextInputField
              label="Signature"
              placeholder="Tap to sign"
              value={formValues.signature ? 'Signed' : ''}
              onChangeText={NOOP}
              multiline={false}
              editable={false}
              rightIconRequire
              LogoComponent={renderPenLogo}
            />
          </Pressable>
        </>
      )}

      {signatureModalVisible && (
        <SignatureScreen
          isVisible={signatureModalVisible}
          onClose={closeSignatureModal}
          onSave={handleSignatureSave}
          signatureData={SIGNATURE_DATA}
          signatureType={SIGNATURE_TYPE}
          existingSignatureUri={formValues.signature ?? ''}
        />
      )}
    </View>
  );
};

export default React.memo(UserDetailsScreen);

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
