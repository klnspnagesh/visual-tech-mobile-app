import React from 'react';
import {View, Text, ScrollView, StyleSheet} from 'react-native';
import {Avatar} from 'react-native-paper';
import moment from 'moment';
import Colors from '../utils/Colors';
import {FontsFamily, FontsValues} from '../utils/Values';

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
const formatAssignmentTime = stime => {
  if (typeof stime === 'string' && stime.includes(':')) {
    const parsed = moment(stime, 'HH:mm:ss');
    return parsed.isValid() ? parsed.format('h:mm A') : '';
  }
  const hour = Number(stime);
  if (!Number.isFinite(hour)) return '';
  return moment({hour}).format('h:mm A');
};

// Horizontal row of per-technician assignment cards for a work order card.
// Rendered as a sibling of the card's tappable area (never nested inside a
// Pressable/TouchableHighlight) — a horizontal ScrollView nested inside a
// tappable ancestor has to win the touch responder away from it on every
// drag, which is unreliable. As a sibling, drags here never contend with
// the card's own tap gesture.
const WoAssignmentsRow = ({assignments}) => {
  if (!assignments?.length) return null;
  return (
    <ScrollView
      horizontal
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}>
      {assignments.map((assignment, i) => (
        <View key={assignment?.assignment_id ?? i} style={styles.card}>
          <View style={styles.headerRow}>
            <Avatar.Text
              size={26}
              label={getTechnicianInitials(assignment?.technician_name, assignment?.technician_code)}
              style={styles.avatar}
              labelStyle={styles.avatarLabel}
            />
            <Text style={styles.tech} numberOfLines={1}>
              {assignment?.technician_name ?? assignment?.technician_code ?? '-'}
            </Text>
          </View>
          <Text style={styles.detail}>
            {assignment?.sdate ? moment(assignment.sdate).format('MM/DD/YY') : '-'}
            {assignment?.stime != null ? `  ${formatAssignmentTime(assignment.stime)}` : ''}
          </Text>
          {!!assignment?.bill_comment && (
            <Text style={styles.detail} numberOfLines={1}>
              {assignment.bill_comment}
            </Text>
          )}
        </View>
      ))}
    </ScrollView>
  );
};

// Memoized so a parent card re-rendering (e.g. toggling its own fetching
// spinner) doesn't re-render this row too, as long as its `assignments`
// prop is the same reference — which it is in all three callers, since
// each builds its work order list through a useMemo/state array that only
// produces a new `assignments` array when the underlying data actually changes.
export default React.memo(WoAssignmentsRow);

const styles = StyleSheet.create({
  scrollContent: {
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  card: {
    minWidth: 140,
    maxWidth: 200,
    paddingHorizontal: 6,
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
  },
  avatarLabel: {
    fontSize: FontsValues.VERYSMALL,
    color: Colors.white,
  },
  tech: {
    flex: 1,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    fontSize: FontsValues.SEMISMALL,
  },
  detail: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray3,
    fontSize: FontsValues.VERYSMALL,
    marginTop: 4,
    marginLeft: 6,
  },
});
