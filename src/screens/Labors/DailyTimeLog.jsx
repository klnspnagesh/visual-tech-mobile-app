import React, { memo, useCallback, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import { scale } from '../../utils/Responsive';
import LaborTypeTime from './LaborTypeTime';
import LaborTypeWO from './LaborTypeWO';
import LaborTypeActivity from './LaborTypeActivity';
import { LABORTIMESHEET } from '../../utils/constants';
import { labor_test_ids } from '../../utils/AutomationTestId';
import { renameText } from '../../Hooks/usePageNames';

const NOOP_EDIT = () => {};
const NOOP = () => {};
const EMPTY_FLAGGED_IDS = new Set();

const CardHeader = memo(({ isExpanded, label, onToggle, onNavigate }) => (
  <Pressable
    testID={labor_test_ids.labor_daily_card_toggle(label)}
    accessible={true}
    accessibilityLabel={labor_test_ids.labor_daily_card_toggle(label)}
    style={timeLogCardStyles.timeLogCardHeader}
    onPress={onToggle}>
    <Icon name={isExpanded ? 'chevron-down' : 'chevron-forward'} size={theme.iconSize.xs} color={Colors.gray1} />
    <Text style={[timeLogCardStyles.timeLogCardTitle, { flex: 1, marginLeft: 6 }]}>{label}</Text>
    <Pressable
      testID={labor_test_ids.labor_daily_card_navigate(label)}
      accessible={true}
      accessibilityLabel={labor_test_ids.labor_daily_card_navigate(label)}
      onPress={onNavigate}>
      <Icon name="arrow-forward" size={theme.iconSize.xs} color={Colors.gray1} />
    </Pressable>
  </Pressable>
));

export const TimeLogCards = memo(({ timeLogData, woSections, activitySections, navigation }) => {
  const [expanded, setExpanded] = useState({ time: true, workOrder: true, activity: true });
  const [expandedWoWorkflows, setExpandedWoWorkflows] = useState(new Set());
  const [expandedActivityWorkflows, setExpandedActivityWorkflows] = useState(new Set());

  const toggleCard = useCallback((key) => {
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const toggleWoWorkflow = useCallback((key) => {
    setExpandedWoWorkflows(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const toggleActivityWorkflow = useCallback((key) => {
    setExpandedActivityWorkflows(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const onToggleTime = useCallback(() => toggleCard('time'), [toggleCard]);
  const onToggleWO = useCallback(() => toggleCard('workOrder'), [toggleCard]);
  const onToggleActivity = useCallback(() => toggleCard('activity'), [toggleCard]);

  const onNavigateTime = useCallback(
    () => navigation.navigate(LABORTIMESHEET, { initialFilterType: 'time' }),
    [navigation],
  );
  const onNavigateWO = useCallback(
    () => navigation.navigate(LABORTIMESHEET, { initialFilterType: 'work_order' }),
    [navigation],
  );
  const onNavigateActivity = useCallback(
    () => navigation.navigate(LABORTIMESHEET, { initialFilterType: 'activities' }),
    [navigation],
  );

  return (
    <View style={{ paddingHorizontal: scale(8), paddingBottom: scale(8), gap: scale(10) }}>
      {!!timeLogData?.length && (
        <View style={timeLogCardStyles.timeLogCard}>
          <CardHeader
            isExpanded={expanded.time}
            label="Time"
            onToggle={onToggleTime}
            onNavigate={onNavigateTime}
          />
          {expanded.time && (
            <LaborTypeTime
              sortedData={timeLogData}
              onEdit={NOOP_EDIT}
              orientation="portrait"
              flaggedIds={EMPTY_FLAGGED_IDS}
              isLocked={true}
              isTotalTimeEditable={false}
              refreshing={false}
              onRefresh={NOOP}
              scrollEnabled={false}
              showHeader={false}
              showCard={false}
            />
          )}
        </View>
      )}
      {!!woSections?.length && (
        <View style={timeLogCardStyles.timeLogCard}>
          <CardHeader
            isExpanded={expanded.workOrder}
            label={renameText('Work Order')}
            onToggle={onToggleWO}
            onNavigate={onNavigateWO}
          />
          {expanded.workOrder && (
            <LaborTypeWO
              timeLogSections={woSections}
              expandedWorkflows={expandedWoWorkflows}
              toggleWorkflow={toggleWoWorkflow}
              onEdit={NOOP_EDIT}
              flaggedIds={EMPTY_FLAGGED_IDS}
              refreshing={false}
              onRefresh={NOOP}
              scrollEnabled={false}
              showHeader={false}
            />
          )}
        </View>
      )}
      {!!activitySections?.length && (
        <View style={timeLogCardStyles.timeLogCard}>
          <CardHeader
            isExpanded={expanded.activity}
            label="Activity"
            onToggle={onToggleActivity}
            onNavigate={onNavigateActivity}
          />
          {expanded.activity && (
            <LaborTypeActivity
              activitySections={activitySections}
              expandedWorkflows={expandedActivityWorkflows}
              toggleWorkflow={toggleActivityWorkflow}
              onEdit={NOOP_EDIT}
              flaggedIds={EMPTY_FLAGGED_IDS}
              refreshing={false}
              onRefresh={NOOP}
              scrollEnabled={false}
              showHeader={false}
            />
          )}
        </View>
      )}
    </View>
  );
});

const timeLogCardStyles = StyleSheet.create({
  timeLogCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.gray5,
    overflow: 'hidden',
  },
  timeLogCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Colors.gray6_5,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  timeLogCardTitle: {
    fontSize: theme.fontSize.px13,
    fontFamily: theme.fontFamily.bold,
    color: Colors.gray1,
  },
});

