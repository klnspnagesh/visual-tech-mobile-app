import React from 'react';
import {View, Text, ScrollView, StyleSheet} from 'react-native';
import Avatar from './atoms/Avatar';
import Icon from 'react-native-vector-icons/MaterialIcons';
import moment from 'moment';
import Colors from '../utils/Colors';
import {theme} from '../theme';
import {BACKEND_TO_UI, ICONS} from '../utils/constants';
import ThumbIcon from '../assets/Images/thumb_up_outline.svg';

const getAssignmentStatusIcon = assignment_status => {
  const uiLabel = BACKEND_TO_UI[assignment_status?.toUpperCase?.()];
  return uiLabel ? ICONS[uiLabel] : undefined;
};

const getTechnicianInitials = (name, code) => {
  const source = name || code || '';
  return source
    .trim()
    .split(/\s+/)
    .map(part => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
};

// stime is either an hour-of-day integer from the online API (e.g. 15 -> 3 PM)
// or an "HH:mm:ss" string from the local assignment table's scheduled_time.

export const formatAssignmentTime = stime => {
  if (typeof stime === 'string' && stime.includes(':')) {
    const parsed = moment(stime, 'HH:mm:ss');
    return parsed.isValid() ? parsed.format('h:mm A') : '';
  }
  const hour = Number(stime);
  if (!Number.isFinite(hour)) return '';
  return moment({hour}).format('h:mm A');
};

// One assignment card. Exported on its own so pickers (e.g. the Global Search
// assignment picker) can show the same card the row does.
export const WoAssignmentCard = ({assignment, style}) => {
  const statusIconName = getAssignmentStatusIcon(
    assignment?.assignment_status ?? assignment?.assign_status ?? assignment?.status,
  );
  return (
    <View style={[styles.card, style]}>
      <View style={styles.headerRow}>
        <Avatar.Text
          size={25}
          label={getTechnicianInitials(assignment?.technician_name, assignment?.technician_code)}
          style={styles.avatar}
          labelStyle={styles.avatarLabel}
        />
        <Text style={styles.tech} numberOfLines={1}>
          {assignment?.technician_name ?? assignment?.technician_code ?? '-'}
        </Text>
        {statusIconName && (
          <Icon name={statusIconName} size={theme.iconSize.px22} color={Colors.gray2} />
        )}
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detail} numberOfLines={1}>
          {assignment?.sdate ? moment(assignment.sdate).format('MM/DD/YY') : '-'}
        </Text>
        <View style={styles.badgesRow}>
          {assignment?.stime != null && (
            <View style={styles.timeBadge}>
              <Text style={styles.timeText}>{formatAssignmentTime(assignment.stime)}</Text>
            </View>
          )}
          {!!assignment?.duration && (
            <View style={styles.durationBadge}>
              <Text style={styles.durationText}>{assignment.duration}</Text>
            </View>
          )}
        </View>
      </View>
      {!!assignment?.bill_comment && (
        <Text style={[styles.detail, styles.comment]} numberOfLines={1}>
          {assignment.bill_comment}
        </Text>
      )}
    </View>
  );
};

const WoAssignmentsRow = ({assignments}) => {
  if (!assignments?.length) return null;
  return (
    <ScrollView
      horizontal
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}>
      {assignments?.map((assignment, i) => (
        <WoAssignmentCard key={assignment?.assignment_id ?? i} assignment={assignment} />
      ))}
    </ScrollView>
  );
};

export default React.memo(WoAssignmentsRow);

const styles = StyleSheet.create({
  scrollContent: {
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  card: {
    minWidth: 220,
    maxWidth: 300,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.gray5,
    backgroundColor: Colors.white,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  avatar: {
    backgroundColor: Colors.blue7,
    height: 30, width: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center',  
  },
  avatarLabel: {
    fontSize: theme.fontSize.px13,
    color: Colors.white,
    fontFamily:theme.fontFamily.medium,
    textAlign: 'center',
    // lineHeight: undefined,
  },
  tech: {
    flex: 1,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    fontSize: theme.fontSize.xs,
  },
  detailRow: {
    flexDirection: 'row',
    // The time/duration badges drop below the date when the card runs out
    // of width at a large text size.
    flexWrap: 'wrap',
    rowGap: 4,
    columnGap: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  detail: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.gray3,
    fontSize: theme.fontSize.px13,
  },
  comment: {
    marginTop: 4,
  },
  badgesRow: {
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  timeBadge: {
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: Colors.gray5,
  },
  timeText: {
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray2,
    fontSize: theme.fontSize.xxs,
  },
  durationBadge: {
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: Colors.gray6_5,
  },
  durationText: {
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray2,
    fontSize: theme.fontSize.xxs,
  },
});
