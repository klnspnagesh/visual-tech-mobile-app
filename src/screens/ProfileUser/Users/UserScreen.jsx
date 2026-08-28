import React, { useRef, useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, Pressable, Animated, FlatList, Dimensions, Switch } from 'react-native';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import PenIcon from '../../../assets/Images/signature.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import PersonsIcon from '../../../assets/Images/Persons.svg';
import CalendarIcon from '../../../assets/Images/calendarFilled.svg';
import Colors from '../../../utils/Colors';
import { FontsFamily } from '../../../utils/Values';
import { dynamic_screen_header_test_ids } from '../../../utils/AutomationTestId';
import UserDetailsScreen from './UserDetailsScreen';
import UserSchedulesScreen from './UserSchedulesScreen';
import { SectionHeader } from '../../warranty/CreateWarrantyScreen';
import { getUserSettingAsync } from '../../../services/UserService';
import { loginUserDataAsync } from '../../../services/AuthService';
import { useLoginDetailsStore } from '../../../store/globalStore';
import Strings from '../../../utils/Strings';

const { width } = Dimensions.get('window');
const AVATAR_HEADER_HEIGHT = 180;
const AVATAR_HEADER_FINAL_HEIGHT = 70;
const AVATAR_SIZE = 100;
const AVATAR_TOP_PADDING = 30;
const NAME_DOWN_OFFSET = 16;
const NAME_LEFT_GAP = 16;
const AVATAR_SCROLL_OFFSET = AVATAR_HEADER_HEIGHT - AVATAR_HEADER_FINAL_HEIGHT;

const DAY_KEY_MAP = [
  ['monday', 'Monday'],
  ['tuesday', 'Tuesday'],
  ['wednesday', 'Wednesday'],
  ['thursday', 'Thursday'],
  ['friday', 'Friday'],
  ['saturday', 'Saturday'],
  ['sunday', 'Sunday'],
];

const getInitials = name => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.map(part => part[0]).join('').substring(0, 2).toUpperCase();
};

const UserScreen = ({ navigation }) => {
  const [formValues, setFormValues] = useState({});
  const [nameTextWidth, setNameTextWidth] = useState(0);
  const [detailsExpanded, setDetailsExpanded] = useState(true);
  const [scheduleExpanded, setScheduleExpanded] = useState(true);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(true);

  const scrollY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const fetchUserSetting = async () => {
      try {
        const resp = await getUserSettingAsync();
        console.log(resp, 'UserScreen - usersetting fetch raw response');
        const data = resp?.data ?? resp;
        const apiSchedule = data?.setting_data?.schedule;
        if (apiSchedule) {
          const schedule = {};
          DAY_KEY_MAP.forEach(([apiKey, dayKey]) => {
            const shifts = apiSchedule[apiKey];
            if (Array.isArray(shifts) && shifts.length) {
              schedule[dayKey] = {
                enabled: true,
                shifts: shifts.map(shift => ({
                  startTime: shift.startTime ?? '',
                  endTime: shift.stopTime ?? '',
                  breakMinutes: shift.breakTime ?? '',
                  note: shift.note ?? '',
                })),
              };
            }
          });
          setFormValues(prev => ({
            ...prev,
            schedule,
            autoClockInEnabled: apiSchedule.autoClockInEnabled ?? prev.autoClockInEnabled,
          }));
        }
      } catch (error) {
        console.log(error, 'UserScreen - usersetting fetch error');
      } finally {
        setScheduleLoading(false);
      }
    };
    fetchUserSetting();

    const fetchUserData = async () => {
      try {
        const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
        const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
        const resp = await loginUserDataAsync(userId, sponsorId);
        const data = resp?.data;
        console.log({ ...data, user_image: data?.user_image ? '[image omitted]' : data?.user_image }, 'UserScreen - getUserData fetch');
        if (data) {
          setFormValues(prev => ({
            ...prev,
            firstName: data.first_name ?? prev.firstName,
            lastName: data.last_name ?? prev.lastName,
            email: data.email ?? prev.email,
            phoneNumber: data.telephone ?? prev.phoneNumber,
            userImage: data.user_image ?? prev.userImage,
          }));
        }
      } catch (error) {
        console.log(error, 'UserScreen - getUserData fetch error');
      } finally {
        setDetailsLoading(false);
      }
    };
    fetchUserData();
  }, []);

  const avatarHeaderHeight = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET],
    outputRange: [AVATAR_HEADER_HEIGHT, AVATAR_HEADER_FINAL_HEIGHT],
    extrapolate: 'clamp',
  });
  const translateAvatarY = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET],
    outputRange: [
      0,
      AVATAR_HEADER_FINAL_HEIGHT / 2 - AVATAR_TOP_PADDING - AVATAR_SIZE / 2,
    ],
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
    outputRange: [0, 10, -width / 2 + nameTextWidth / 2 + AVATAR_HEADER_FINAL_HEIGHT + NAME_LEFT_GAP],
    extrapolate: 'clamp',
  });
  const translateNameY = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET],
    outputRange: [NAME_DOWN_OFFSET, 0],
    extrapolate: 'clamp',
  });
  const scaleName = scrollY.interpolate({
    inputRange: [0, AVATAR_SCROLL_OFFSET],
    outputRange: [1, 0.8],
    extrapolate: 'clamp',
  });

  const handleChange = (key, value) => setFormValues(prev => ({ ...prev, [key]: value }));

  const handleSave = () => {
    console.log(formValues, 'UserScreen - save pressed');
  };

  const handleScheduleChange = (day, field, value) =>
    setFormValues(prev => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        [day]: {
          ...prev.schedule?.[day],
          [field]: value,
        },
      },
    }));

  const displayName = `${formValues.firstName ?? ''} ${formValues.lastName ?? ''}`.trim() || 'Your Name';
  const initials = getInitials(displayName === 'Your Name' ? 'Y N' : displayName);

  const renderAvatarHeader = () => (
    <Animated.View style={[styles.avatarHeader, { height: avatarHeaderHeight }]}>
      <Animated.View
        style={[
          styles.avatarCircle,
          { transform: [{ translateY: translateAvatarY }, { translateX: translateAvatarX }, { scale: scaleAvatar }] },
        ]}
      >
        {formValues.userImage ? (
          <Image source={{ uri: formValues.userImage }} style={styles.avatarImage} />
        ) : (
          <Text style={styles.avatarInitials}>{initials}</Text>
        )}
        <View style={styles.avatarEditBadge}>
          <PenIcon width={14} height={14} />
        </View>
      </Animated.View>
      <Animated.Text
        onTextLayout={e => setNameTextWidth(e.nativeEvent.lines[0]?.width ?? 0)}
        style={[
          styles.avatarName,
          { transform: [{ translateY: translateNameY }, { translateX: translateName }, { scale: scaleName }] },
        ]}
      >
        {displayName}
      </Animated.Text>
    </Animated.View>
  );

  const renderProfileHeader = () => (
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
      <Pressable
        onPress={handleSave}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
        testID={dynamic_screen_header_test_ids.save_button}
        accessible={true}
        accessibilityLabel={dynamic_screen_header_test_ids.save_button}
      >
        <SaveIcon width={24} height={24} />
      </Pressable>
    </View>
  );

  const DATA = [
    { id: 'detailsHeader' },
    { id: 'detailsBody' },
    { id: 'scheduleHeader' },
    { id: 'scheduleBody' },
  ];
  const STICKY_HEADER_INDICES = [0, 2];

  const renderItem = ({ item }) => {
    if (item.id === 'detailsHeader')
      return (
        <View style={styles.sectionHeaderWrapper}>
          <SectionHeader
            Icon={PersonsIcon}
            title="Details"
            showAdd={false}
            expanded={detailsExpanded}
            onToggle={() => setDetailsExpanded(v => !v)}
          />
        </View>
      );
    if (item.id === 'detailsBody')
      return (
        <UserDetailsScreen
          formValues={formValues}
          onChange={handleChange}
          expanded={detailsExpanded}
          loading={detailsLoading}
        />
      );
    if (item.id === 'scheduleHeader')
      return (
        <View style={styles.sectionHeaderWrapper}>
          <SectionHeader
            Icon={CalendarIcon}
            title="Schedule"
            showAdd={false}
            expanded={scheduleExpanded}
            onToggle={() => setScheduleExpanded(v => !v)}
            rightAccessory={
              <View style={styles.autoClockInRow}>
                <Text style={styles.autoClockInLabel}>Auto Clock In</Text>
                <Switch
                  value={!!formValues.autoClockInEnabled}
                  onValueChange={val => handleChange('autoClockInEnabled', val)}
                  trackColor={{ true: Colors.blue7 }}
                />
              </View>
            }
          />
        </View>
      );
    if (item.id === 'scheduleBody')
      return (
        <UserSchedulesScreen
          schedule={formValues.schedule ?? {}}
          onChange={handleScheduleChange}
          expanded={scheduleExpanded}
          loading={scheduleLoading}
          autoClockInEnabled={formValues.autoClockInEnabled}
          onAutoClockInChange={val => handleChange('autoClockInEnabled', val)}
        />
      );
    return null;
  };

  return (
    <View style={styles.container}>
      {renderProfileHeader()}
      {renderAvatarHeader()}

      <FlatList
        data={DATA}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        stickyHeaderIndices={STICKY_HEADER_INDICES}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: false,
        })}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      />
    </View>
  );
};

export default UserScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  sectionHeaderWrapper: {
    backgroundColor: Colors.white,
    paddingHorizontal: 12,
  },
  autoClockInRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  autoClockInLabel: {
    marginRight: 8,
    fontSize: 14,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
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
  saveButton: {
    padding: 5,
    marginRight: 5,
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
    justifyContent: 'flex-start',
    paddingTop: AVATAR_TOP_PADDING,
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
});
