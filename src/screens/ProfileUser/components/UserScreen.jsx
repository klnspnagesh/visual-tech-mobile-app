import React, { useRef, useState, useEffect, useCallback } from 'react';
import { View, Text, Image, StyleSheet, Pressable, Animated, FlatList, Dimensions, Switch } from 'react-native';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import PenIcon from '../../../assets/Images/signature.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import PersonsIcon from '../../../assets/Images/Persons.svg';
import CalendarIcon from '../../../assets/Images/calendarFilled.svg';
import Colors from '../../../utils/Colors';
import {theme, useThemeColors} from '../../../theme';
import { ScaleLimit, HEADER_SCALE_LIMIT } from '../../../theme/ScaleLimit';
import { dynamic_screen_header_test_ids, user_profile_test_ids } from '../../../utils/AutomationTestId';
import { useFontSize } from '../../../components/FontSizeContext';
import { scaleIconBox } from '../../../utils/Values';
import UserDetailsScreen from './tabScreens/UserDetailsScreen';
import UserSchedulesScreen from './tabScreens/UserSchedulesScreen';
import { UserMainHeader } from './utils/UserMainHeader';
import { getUserSettingAsync } from '../../../services/UserService';
import { getImageUri } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';

const { width } = Dimensions.get('window');
const AVATAR_HEADER_HEIGHT = 180;
const AVATAR_HEADER_FINAL_HEIGHT = 70;
const AVATAR_SIZE = 100;
const AVATAR_EDIT_BADGE_SIZE = 24;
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

const LIST_DATA = [
  { id: 'detailsHeader' },
  { id: 'detailsBody' },
  { id: 'scheduleHeader' },
  { id: 'scheduleBody' },
];
const STICKY_HEADER_INDICES = [0, 2];
const keyExtractor = item => item.id;
const AUTO_CLOCK_IN_TRACK_COLOR = { true: Colors.blue7 };

const UserScreen = ({ navigation }) => {
  // Re-renders on a size-setting change so the edit badge (scaleIconBox) tracks its icon.
  useFontSize();
  const themeColors = useThemeColors();
  const [formValues, setFormValues] = useState({});
  const [nameTextWidth, setNameTextWidth] = useState(0);
  const [detailsExpanded, setDetailsExpanded] = useState(true);
  const [scheduleExpanded, setScheduleExpanded] = useState(true);
  const [scheduleLoading, setScheduleLoading] = useState(true);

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

  const handleChange = useCallback((key, value) => setFormValues(prev => ({ ...prev, [key]: value })), []);

  const handleSave = useCallback(() => {
    console.log(formValues, 'UserScreen - save pressed');
  }, [formValues]);

  const handleScheduleChange = useCallback(
    (day, field, value) =>
      setFormValues(prev => ({
        ...prev,
        schedule: {
          ...prev.schedule,
          [day]: {
            ...prev.schedule?.[day],
            [field]: value,
          },
        },
      })),
    [],
  );

  const toggleDetailsExpanded = useCallback(() => setDetailsExpanded(v => !v), []);
  const toggleScheduleExpanded = useCallback(() => setScheduleExpanded(v => !v), []);
  const handleAutoClockInChange = useCallback(val => handleChange('autoClockInEnabled', val), [handleChange]);

  const displayName = `${formValues.firstName ?? ''} ${formValues.lastName ?? ''}`.trim() || 'Your Name';
  const initials = getInitials(displayName === 'Your Name' ? 'Y N' : displayName);
  const editBadgeSize = scaleIconBox(AVATAR_EDIT_BADGE_SIZE);
  const editBadgeBox = { width: editBadgeSize, height: editBadgeSize, borderRadius: editBadgeSize / 2 };

  const renderAvatarHeader = () => (
    // Animated.View is not a body-colour wrapper: painted here so the header
    // isn't a white strip on a coloured body.
    <Animated.View style={[styles.avatarHeader, { height: avatarHeaderHeight, backgroundColor: themeColors.body }]}>
      <Animated.View
        style={[
          styles.avatarCircle,
          { transform: [{ translateY: translateAvatarY }, { translateX: translateAvatarX }, { scale: scaleAvatar }] },
        ]}
      >
        {formValues.userImage ? (
          <Image source={{ uri: getImageUri(formValues.userImage) }} style={styles.avatarImage} />
        ) : (
          // Initials sit in the fixed photo circle: shrink to fit it at a large text size.
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.avatarInitials}>
            {initials}
          </Text>
        )}
        <View style={[styles.avatarEditBadge, editBadgeBox]}>
          <PenIcon width={theme.iconSize.px14} height={theme.iconSize.px14} />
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

  // The bar grows with the size settings only up to HEADER_SCALE_LIMIT, like the
  // app's other screen headers.
  const renderProfileHeader = () => (
    <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          testID={dynamic_screen_header_test_ids.back_button}
          accessible={true}
          accessibilityLabel={dynamic_screen_header_test_ids.back_button}
        >
          <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
        </Pressable>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.headerTitle}>
          Profile
        </Text>
        <Pressable
          onPress={handleSave}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
          testID={dynamic_screen_header_test_ids.save_button}
          accessible={true}
          accessibilityLabel={dynamic_screen_header_test_ids.save_button}
        >
          <SaveIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </Pressable>
      </View>
    </ScaleLimit>
  );

  const renderItem = useCallback(
    ({ item }) => {
      if (item?.id === 'detailsHeader')
        return (
          <View style={styles.sectionHeaderWrapper}>
            <UserMainHeader
              Icon={PersonsIcon}
              title="Details"
              showAdd={false}
              expanded={detailsExpanded}
              onToggle={toggleDetailsExpanded}
            />
          </View>
        );
      if (item?.id === 'detailsBody')
        return (
          <UserDetailsScreen
            formValues={formValues}
            onChange={handleChange}
            expanded={detailsExpanded}
          />
        );
      if (item?.id === 'scheduleHeader')
        return (
          <View style={styles.sectionHeaderWrapper}>
            <UserMainHeader
              Icon={CalendarIcon}
              title="Schedule"
              showAdd={false}
              expanded={scheduleExpanded}
              onToggle={toggleScheduleExpanded}
              rightAccessory={
                <View style={styles.autoClockInRow}>
                  <Text style={styles.autoClockInLabel}>Auto Clock In</Text>
                  <Switch
                    value={!!formValues.autoClockInEnabled}
                    onValueChange={handleAutoClockInChange}
                    trackColor={AUTO_CLOCK_IN_TRACK_COLOR}
                    testID={user_profile_test_ids.schedule_auto_clock_in_switch}
                    accessible={true}
                    accessibilityLabel={user_profile_test_ids.schedule_auto_clock_in_switch}
                  />
                </View>
              }
            />
          </View>
        );
      if (item?.id === 'scheduleBody')
        return (
          <UserSchedulesScreen
            schedule={formValues.schedule ?? {}}
            onChange={handleScheduleChange}
            expanded={scheduleExpanded}
            loading={scheduleLoading}
            autoClockInEnabled={formValues.autoClockInEnabled}
            onAutoClockInChange={handleAutoClockInChange}
          />
        );
      return null;
    },
    [
      formValues,
      detailsExpanded,
      scheduleExpanded,
      scheduleLoading,
      handleChange,
      handleScheduleChange,
      toggleDetailsExpanded,
      toggleScheduleExpanded,
      handleAutoClockInChange,
    ],
  );

  return (
    <View style={styles.container}>
      {renderProfileHeader()}
      {renderAvatarHeader()}

      <FlatList
        data={LIST_DATA}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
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
    flexShrink: 1,
  },
  autoClockInLabel: {
    flexShrink: 1,
    marginRight: 8,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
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
    flexShrink: 0,
  },
  saveButton: {
    padding: 5,
    marginRight: 5,
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.5,
  },
  headerTitle: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.xl,
    fontFamily: theme.fontFamily.medium,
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
    fontFamily: theme.fontFamily.bold,
    fontSize: 28,
  },
  avatarImage: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  // width/height/borderRadius come from scaleIconBox at render time.
  avatarEditBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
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
    fontSize: theme.fontSize.xl,
    color: Colors.black3,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 1,
  },
});
