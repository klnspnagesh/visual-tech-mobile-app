import React from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import moment from 'moment';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {moderateScale, scale} from '../../../utils/Responsive';
import {work_order_test_ids} from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';
import {openMapWithDestination} from '../../../components/molecules/MapUtil';
import LocationIcon from '../../../assets/Images/location.svg';
import {formatTaskAddress, formatTaskScheduled, getTaskTitle, TaskStatusBadge} from '../components/list/WoTaskCard';

const formatDateTime = value => {
  if (!value) return '';
  const m = moment(value);
  return m.isValid() ? m.local().format('MM/DD/YYYY h:mm A') : String(value);
};

const formatYesNo = value => {
  if (value === null || value === undefined || value === '') return '';
  return value === true || value === 'true' || value === 1 ? 'Yes' : 'No';
};

const formatText = value => (value === null || value === undefined ? '' : String(value).trim());

// Every field GetTasks / CreateTask carry, grouped as sections. Empty values
// are left out, and a section with nothing left in it is not drawn.
const TASK_SECTIONS = [
  {
    title: 'Schedule',
    fields: [
      {key: 'scheduled', label: 'Scheduled', format: (_, task) => formatTaskScheduled(task)},
      {key: 'time_slot', label: 'Time Slot'},
      {key: 'ettc', label: 'ETTC'},
      {key: 'schedule_type_code', label: 'Task Type'},
      {key: 'reference_type', label: 'Reference Type'},
      {key: 'reference_id', label: 'Reference ID'},
    ],
  },
  {
    title: 'Location',
    fields: [
      {key: 'address', label: 'Address', format: (_, task) => formatTaskAddress(task)},
      {key: 'country', label: 'Country'},
    ],
  },
  {
    title: 'Details',
    fields: [
      {key: 'name', label: 'Name'},
      {key: 'note', label: 'Description'},
      {key: 'interface_number', label: 'Work Order'},
      {key: 'technician_name', label: 'Technician'},
      {key: 'technician_code', label: 'Technician Code'},
      {key: 'transaction_id', label: 'Transaction ID'},
    ],
  },
  {
    title: 'Progress',
    fields: [
      {key: 'received', label: 'Received', format: formatYesNo},
      {key: 'traveling_at', label: 'Travelling At', format: formatDateTime},
      {key: 'arrived', label: 'Arrived', format: formatYesNo},
      {key: 'started_at', label: 'Started At', format: formatDateTime},
      {key: 'done_at', label: 'Done At', format: formatDateTime},
      {key: 'departed', label: 'Departed', format: formatYesNo},
    ],
  },
  {
    title: 'Record',
    fields: [
      {key: 'created_date', label: 'Created', format: formatDateTime},
      {key: 'created_by', label: 'Created By'},
      {key: 'modified_date', label: 'Modified', format: formatDateTime},
      {key: 'modified_by', label: 'Modified By'},
    ],
  },
];

const buildSections = task =>
  TASK_SECTIONS.map(section => ({
    title: section.title,
    rows: section.fields
      .map(field => ({
        key: field.key,
        label: field.label,
        value: (field.format || formatText)(task?.[field.key], task),
      }))
      .filter(row => row.value),
  })).filter(section => section.rows.length);

// Full info for one task, opened from a WoTaskCard in the Tasks list.
const WoTaskDetailsModal = ({task, onClose}) => {
  if (!task) return null;
  const sections = buildSections(task);
  const address = formatTaskAddress(task);
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          testID={work_order_test_ids.work_order_task_details_backdrop}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_task_details_backdrop}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View testID={work_order_test_ids.work_order_task_details_modal} style={styles.card}>
          <ModalHeader
            title={getTaskTitle(task)}
            onClose={onClose}
            closeTestID={work_order_test_ids.work_order_task_details_close}
            radius={moderateScale(theme.radius.lg)}
          />
          <ScrollView contentContainerStyle={styles.body}>
            {/* OLD: outlined green pill on its own line above the sections:
            {task?.status ? (
              <View style={styles.statusPill}>
                <Text testID={work_order_test_ids.work_order_task_details_field('status')} style={styles.statusText}
                  numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
                  {task.status}
                </Text>
              </View>
            ) : null} */}
            {/* OLD: status alone at the top right, above the fields - left an empty band above Scheduled:
            <View style={styles.statusRow}>
              <TaskStatusBadge
                task={task}
                testID={work_order_test_ids.work_order_task_details_field('status')}
              />
            </View> */}
            {/* Status as the first label/value row, lined up with the fields under it. */}
            <View style={styles.row}>
              <Text style={styles.label}>Status</Text>
              <View style={styles.statusValue}>
                <TaskStatusBadge
                  task={task}
                  testID={work_order_test_ids.work_order_task_details_field('status')}
                />
              </View>
            </View>
            {sections.map(section => (
              // OLD: <View key={section.title} style={styles.section}> - groups split by blank gap only.
              <View key={section.title} style={[styles.section, styles.sectionDivider]}>
                {/* OLD: section heading (Schedule, Location, Details, Progress, Record), the first
                    one with the status badge at its right edge:
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  {sectionIndex === 0 ? (
                    <TaskStatusBadge task={task} testID={work_order_test_ids.work_order_task_details_field('status')} />
                  ) : null}
                </View> */}
                {section.rows.map(row => (
                  <View key={row.key} style={styles.row}>
                    <Text style={styles.label}>{row.label}</Text>
                    <View style={styles.valueRow}>
                      <Text
                        testID={work_order_test_ids.work_order_task_details_field(row.key)}
                        style={styles.value}
                        selectable>
                        {row.value}
                      </Text>
                      {row.key === 'address' && address ? (
                        <Pressable
                          testID={work_order_test_ids.work_order_task_details_map}
                          accessible={true}
                          accessibilityLabel={work_order_test_ids.work_order_task_details_map}
                          accessibilityRole="button"
                          hitSlop={10}
                          style={styles.mapButton}
                          onPress={() => openMapWithDestination(address)}>
                          <LocationIcon width={theme.iconSize.base} height={theme.iconSize.base} />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default WoTaskDetailsModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: scale(16),
    backgroundColor: Colors.modalbgColor,
  },
  card: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '85%',
    borderRadius: moderateScale(theme.radius.lg),
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  body: {
    padding: scale(theme.spacing.md),
    gap: scale(theme.spacing.md),
  },
  statusPill: {
    alignSelf: 'flex-start',
    maxWidth: '70%',
    borderWidth: 1,
    borderColor: Colors.green,
    borderRadius: moderateScale(theme.radius.pill),
    paddingHorizontal: scale(theme.spacing.md),
    paddingVertical: scale(theme.spacing.xxs),
  },
  statusText: {
    color: Colors.green,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
  },
  section: {
    // OLD: gap: scale(theme.spacing.xs),
    gap: scale(theme.spacing.sm),
  },
  // A hairline above each group (and so under Status) now the headings are gone.
  sectionDivider: {
    paddingTop: scale(theme.spacing.md),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.TXTINPT,
  },
  // Badge keeps its own width inside the value column.
  statusValue: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    alignItems: 'flex-start',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scale(theme.spacing.sm),
    paddingBottom: scale(theme.spacing.xxs),
    // OLD: borderBottomWidth: 1, borderBottomColor: Colors.TXTINPT - underline under each heading.
  },
  sectionTitle: {
    flexShrink: 1,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black2,
    // OLD: paddingBottom, borderBottomWidth: 1, borderBottomColor: Colors.TXTINPT (now on sectionHeader)
  },
  // OLD: row: {gap: scale(theme.spacing.xxs)} - label stacked above its value.
  // Label and value side by side; a long value wraps under itself.
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: scale(theme.spacing.sm),
  },
  // OLD: label had no width (full row above the value).
  label: {
    width: '38%',
    flexShrink: 0,
    // OLD: fontSize: theme.fontSize.sm - same size as the value now they share a line.
    // OLD: fontSize: theme.fontSize.base, color: Colors.gray6,
    // Same as EquipInfoModal's label.
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  // OLD: valueRow was only {flexDirection: 'row', alignItems: 'flex-start', gap}.
  valueRow: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: scale(theme.spacing.sm),
  },
  value: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    // OLD: fontSize: theme.fontSize.base, color: Colors.black2,
    // Same as EquipInfoModal's value.
    fontSize: theme.fontSize.px13,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray1,
    letterSpacing: 0.5,
  },
  mapButton: {
    flexShrink: 0,
  },
});
