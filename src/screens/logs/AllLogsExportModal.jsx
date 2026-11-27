import React, {useEffect, useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import EyeIcon from '../../assets/Images/Eye.svg';
import DownloadIcon from '../../assets/Images/download.svg';
import ModalHeader from '../../components/molecules/ModalHeader';
import DynamicButton from '../../components/DynamicButton';
import DynamicButtonGroup from '../../components/molecules/DynamicButtonGroup';
import {theme, Surface, useThemeColors} from '../../theme';
import {ScaleLimit, HEADER_SCALE_LIMIT} from '../../theme/ScaleLimit';
import Colors from '../../utils/Colors';
import {moderateScale, scale} from '../../utils/Responsive';
import {all_logs_test_ids} from '../../utils/AutomationTestId';
import {EXPORT_COLUMNS, defaultExportColumnKeys} from './generateActivityLogPdf';
import {ACTIVITY_LOG} from './activityLogStrings';

const ScopeButton = ({testID, label, selected, onPress}) => {
  const themeColors = useThemeColors();
  const text = (
    <Text
      style={[styles.scopeText, selected && {color: themeColors.tertiaryText, fontFamily: theme.fontFamily.bold}]}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.5}>
      {label}
    </Text>
  );
  return (
    <Pressable
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      accessibilityRole="button"
      accessibilityState={{selected}}
      onPress={onPress}
      style={[styles.scope, selected && {backgroundColor: themeColors.tertiary, borderColor: themeColors.tertiary}]}>
      {selected ? <Surface color={themeColors.tertiary}>{text}</Surface> : text}
    </Pressable>
  );
};

const AllLogsExportModal = ({visible, onClose, onGenerate, busy, error, pageRowCount, totalCount}) => {
  const [scope, setScope] = useState('page');
  const [selected, setSelected] = useState(defaultExportColumnKeys);
  useEffect(() => {
    if (!visible) return;
    setScope('page');
    setSelected(defaultExportColumnKeys());
  }, [visible]);
  const toggle = key =>
    setSelected(prev => (prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]));
  const columns = EXPORT_COLUMNS.filter(c => selected.includes(c.key));
  const run = mode => onGenerate({mode, scope, columns});

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={busy ? undefined : onClose}>
      <View style={styles.root}>
        <View style={styles.card}>
          <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
            <ModalHeader
              title={ACTIVITY_LOG.EXPORT_TITLE}
              titleTestID={all_logs_test_ids.export_title}
              closeTestID={all_logs_test_ids.export_close_icon}
              closeDisabled={!!busy}
              radius={theme.radius.lg}
              onClose={onClose}
            />
          </ScaleLimit>
          <ScrollView contentContainerStyle={styles.content}>
            {/* <Text style={styles.label}>{ACTIVITY_LOG.EXPORT_ROWS}</Text> */}
            <ScopeButton
              testID={all_logs_test_ids.export_scope_all}
              // totalCount is null when the count isn't known (a record's log with other rows dropped).
              label={totalCount == null ? ACTIVITY_LOG.EXPORT_ALL : `${ACTIVITY_LOG.EXPORT_ALL} (${totalCount})`}
              selected={scope === 'all'}
              onPress={() => setScope('all')}
            />
            <ScopeButton
              testID={all_logs_test_ids.export_scope_page}
              label={`${ACTIVITY_LOG.EXPORT_PAGE_ONLY} (${pageRowCount})`}
              selected={scope === 'page'}
              onPress={() => setScope('page')}
            />

            <View style={styles.columnsHead}>
              <Text style={[styles.label, styles.grow]}>
                {`${ACTIVITY_LOG.EXPORT_COLUMNS} (${columns.length}/${EXPORT_COLUMNS.length})`}
              </Text>
              <Pressable
                testID={all_logs_test_ids.export_select_all}
                accessible={true}
                accessibilityLabel={all_logs_test_ids.export_select_all}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setSelected(EXPORT_COLUMNS.map(c => c.key))}>
                <Text style={styles.link}>{ACTIVITY_LOG.EXPORT_SELECT_ALL}</Text>
              </Pressable>
              <Pressable
                testID={all_logs_test_ids.export_clear}
                accessible={true}
                accessibilityLabel={all_logs_test_ids.export_clear}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setSelected([])}>
                <Text style={styles.link}>{ACTIVITY_LOG.EXPORT_CLEAR}</Text>
              </Pressable>
            </View>
            {EXPORT_COLUMNS.map(c => {
              const checked = selected.includes(c.key);
              const testID = `${all_logs_test_ids.export_column}_${c.key}`;
              return (
                <Pressable
                  key={c.key}
                  testID={testID}
                  accessible={true}
                  accessibilityLabel={testID}
                  accessibilityRole="checkbox"
                  accessibilityState={{checked}}
                  onPress={() => toggle(c.key)}
                  style={styles.option}>
                  <Icon
                    name={checked ? 'checkbox' : 'square-outline'}
                    size={theme.iconSize.xs}
                    color={Colors.black3}
                    style={styles.noShrink}
                  />
                  <Text style={styles.optionText}>{c.label}</Text>
                </Pressable>
              );
            })}
            {columns.length === 0 && <Text style={styles.error}>{ACTIVITY_LOG.EXPORT_PICK_COLUMN}</Text>}
            <Text style={styles.note}>{ACTIVITY_LOG.EXPORT_PRIVACY_NOTE}</Text>
            {error ? (
              <Text testID={all_logs_test_ids.export_error} style={styles.error}>
                {error}
              </Text>
            ) : null}
          </ScrollView>
          <DynamicButtonGroup style={styles.footer}>
            {/* The button tints each icon to its text colour. */}
            {/* OLD: footer Close - the header's X closes the modal.
            <DynamicButton
              testID={all_logs_test_ids.export_close}
              title={ACTIVITY_LOG.EXPORT_CLOSE}
              Icon={CloseMainIcon}
              btnSizeValue={theme.iconSize.sm}
              onPress={onClose}
              disabled={!!busy}
            /> */}
            <DynamicButton
              testID={all_logs_test_ids.export_preview}
              title={busy === 'preview' ? ACTIVITY_LOG.EXPORT_GENERATING : ACTIVITY_LOG.EXPORT_PREVIEW}
              Icon={EyeIcon}
              btnSizeValue={theme.iconSize.sm}
              onPress={() => run('preview')}
              disabled={!!busy || columns.length === 0}
            />
            <DynamicButton
              testID={all_logs_test_ids.export_download}
              title={busy === 'download' ? ACTIVITY_LOG.EXPORT_GENERATING : ACTIVITY_LOG.EXPORT_DOWNLOAD}
              Icon={DownloadIcon}
              btnSizeValue={theme.iconSize.sm}
              onPress={() => run('download')}
              disabled={!!busy || columns.length === 0}
            />
          </DynamicButtonGroup>
        </View>
      </View>
    </Modal>
  );
};

export default AllLogsExportModal;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    padding: moderateScale(16),
    backgroundColor: Colors.modalbgColor,
  },
  card: {
    maxHeight: '90%',
    borderRadius: theme.radius.lg,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  content: {
    padding: scale(12),
    gap: moderateScale(8),
  },
  label: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  grow: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  scope: {
    minHeight: moderateScale(40),
    paddingHorizontal: scale(10),
    paddingVertical: moderateScale(8),
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: theme.radius.base,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scopeText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  columnsHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: moderateScale(12),
    marginTop: moderateScale(4),
  },
  link: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.gray2,
    textDecorationLine: 'underline',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: moderateScale(8),
    minHeight: moderateScale(36),
  },
  noShrink: {
    flexShrink: 0,
  },
  optionText: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray1,
  },
  note: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
  },
  error: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.errorText,
  },
  footer: {
    padding: scale(12),
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
  },
});
