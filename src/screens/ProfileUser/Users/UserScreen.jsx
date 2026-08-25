import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, FlatList, Dimensions } from 'react-native';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import PersonsIcon from '../../../assets/Images/Persons.svg';
import CalendarIcon from '../../../assets/Images/calendarFilled.svg';
import PenIcon from '../../../assets/Images/signature.svg';
import Colors from '../../../utils/Colors';
import { FontsFamily } from '../../../utils/Values';
import { dynamic_screen_header_test_ids } from '../../../utils/AutomationTestId';
import CustomTextInputField from '../../../components/CustomTextInputField';
import SignatureScreen from '../../../components/signature/signature';
import { SectionHeader } from '../../warranty/CreateWarrantyScreen';

const { width } = Dimensions.get('window');
const AVATAR_HEADER_HEIGHT = 200;
const AVATAR_HEADER_FINAL_HEIGHT = 70;
const AVATAR_SIZE = (AVATAR_HEADER_HEIGHT / 3) * 2;
const AVATAR_SCROLL_OFFSET = AVATAR_HEADER_HEIGHT - AVATAR_HEADER_FINAL_HEIGHT;

const DETAILS_FIELDS = [
  { key: 'firstName', label: 'First Name', required: true },
  { key: 'lastName', label: 'Last Name', required: true },
  { key: 'email', label: 'Email', keyboardType: 'email-address' },
  { key: 'phoneNumber', label: 'Phone Number', keyboardType: 'phone-pad' },
  { key: 'address', label: 'Address' },
];

const SCHEDULE_FIELDS = [
  { key: 'shiftStart', label: 'Shift Start' },
  { key: 'shiftEnd', label: 'Shift End' },
  { key: 'workingDays', label: 'Working Days' },
  { key: 'timeZone', label: 'Time Zone' },
  { key: 'shiftStart', label: 'Shift Start' },
  { key: 'shiftEnd', label: 'Shift End' },
  { key: 'workingDays', label: 'Working Days' },
  { key: 'timeZone', label: 'Time Zone' },
];

const getInitials = name => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.map(part => part[0]).join('').substring(0, 2).toUpperCase();
};

const UserScreen = ({ navigation }) => {
  const [formValues, setFormValues] = useState({});
  const [detailsExpanded, setDetailsExpanded] = useState(true);
  const [scheduleExpanded, setScheduleExpanded] = useState(true);
  const [signatureModalVisible, setSignatureModalVisible] = useState(false);
  const [nameTextWidth, setNameTextWidth] = useState(0);

  const scrollY = useRef(new Animated.Value(0)).current;

  const translateHeader = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET],
    outputRange: [0, -AVATAR_SCROLL_OFFSET],
    extrapolate: 'clamp',
  });
  const translateAvatarY = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET],
    outputRange: [0, -(AVATAR_HEADER_FINAL_HEIGHT - AVATAR_HEADER_HEIGHT) / 2],
    extrapolate: 'clamp',
  });
  const translateAvatarX = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET],
    outputRange: [0, -(width / 2) + (AVATAR_SIZE * AVATAR_HEADER_FINAL_HEIGHT) / AVATAR_HEADER_HEIGHT],
    extrapolate: 'clamp',
  });
  const scaleAvatar = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET],
    outputRange: [1, AVATAR_HEADER_FINAL_HEIGHT / AVATAR_HEADER_HEIGHT],
    extrapolate: 'clamp',
  });
  const translateName = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET / 2, AVATAR_SCROLL_OFFSET],
    outputRange: [0, 10, -width / 2 + nameTextWidth / 2 + AVATAR_HEADER_FINAL_HEIGHT],
    extrapolate: 'clamp',
  });
  const scaleName = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET],
    outputRange: [1, 0.8],
    extrapolate: 'clamp',
  });

  const handleChange = (key, value) => setFormValues(prev => ({ ...prev, [key]: value }));

  const handleSignatureSave = async signature => {
    handleChange('signature', signature);
    setSignatureModalVisible(false);
  };

  const displayName = `${formValues.firstName ?? ''} ${formValues.lastName ?? ''}`.trim() || 'Your Name';
  const initials = getInitials(displayName === 'Your Name' ? 'Y N' : displayName);

  const renderAvatarHeader = () => (
    <Animated.View style={[styles.avatarHeader, { transform: [{ translateY: translateHeader }] }]}>
      <Animated.View
        style={[
          styles.avatarCircle,
          { transform: [{ translateY: translateAvatarY }, { translateX: translateAvatarX }, { scale: scaleAvatar }] },
        ]}
      >
        <Text style={styles.avatarInitials}>{initials}</Text>
      </Animated.View>
      <Animated.Text
        onTextLayout={e => setNameTextWidth(e.nativeEvent.lines[0]?.width ?? 0)}
        style={[styles.avatarName, { transform: [{ translateX: translateName }, { scale: scaleName }] }]}
      >
        {displayName}
      </Animated.Text>
    </Animated.View>
  );

  const renderDetailsSection = () => (
    <View style={styles.section}>
      <SectionHeader
        Icon={PersonsIcon}
        title="Details"
        showAdd={false}
        expanded={detailsExpanded}
        onToggle={() => setDetailsExpanded(v => !v)}
      />
      {detailsExpanded && (
        <>
          {DETAILS_FIELDS.map(field => (
            <CustomTextInputField
              key={field.key}
              label={field.label}
              required={field.required}
              placeholder={field.placeholder ?? 'Input Value'}
              value={formValues[field.key] ?? ''}
              onChangeText={val => handleChange(field.key, val)}
              keyboardType={field.keyboardType}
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
    </View>
  );

  const renderScheduleSection = () => (
    <View style={styles.section}>
      <SectionHeader
        Icon={CalendarIcon}
        title="Schedule"
        showAdd={false}
        expanded={scheduleExpanded}
        onToggle={() => setScheduleExpanded(v => !v)}
      />
      {scheduleExpanded && SCHEDULE_FIELDS.map(field => (
        <CustomTextInputField
          key={field.key}
          label={field.label}
          placeholder={field.placeholder ?? 'Input Value'}
          value={formValues[field.key] ?? ''}
          onChangeText={val => handleChange(field.key, val)}
          multiline={false}
        />
      ))}
    </View>
  );

  const DATA = [
    { id: 'avatarHeader' },
    { id: 'details' },
    { id: 'schedule' },
  ];

  const renderItem = ({ item }) => {
    if (item.id === 'avatarHeader') return renderAvatarHeader();
    if (item.id === 'details') return renderDetailsSection();
    if (item.id === 'schedule') return renderScheduleSection();
    return null;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          testID={dynamic_screen_header_test_ids.back_button}
          accessible={true}
          accessibilityLabel={dynamic_screen_header_test_ids.back_button}
        >
          <ArrowIcon width={28} height={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        data={DATA}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        stickyHeaderIndices={[0]}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: false,
        })}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      />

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

export default UserScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
    backgroundColor: Colors.white,
  },
  backButton: {
    padding: 5,
    marginLeft: 5,
  },
  headerSpacer: {
    width: 38,
  },
  pressed: {
    opacity: 0.5,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  scrollContent: {
    paddingBottom: 32,
  },
  avatarHeader: {
    height: AVATAR_HEADER_HEIGHT,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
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
  avatarName: {
    position: 'absolute',
    bottom: 0,
    height: AVATAR_HEADER_FINAL_HEIGHT,
    textAlignVertical: 'center',
    fontSize: 20,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 1,
  },
  section: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
  },
});
