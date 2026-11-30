import React from 'react';
import { View, Text, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LaborIcon from '../../../../assets/Images/Technician.svg';
import LockIcon from '../../../../assets/Images/lock_main.svg';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import { scaleIconBox } from '../../../../utils/Values';
import { useFontSize } from '../../../../components/FontSizeContext';
import { create_warranty_screen_test_ids } from '../../../../utils/AutomationTestId';
import SectionHeader from './SectionHeader';
import { styles } from '../../WarrantyStyles';
import { renameText } from '../../../../Hooks/usePageNames';

// 26 at the default size, growing by as much as the clock icon inside it.
const iconCircleSize = () => {
  const size = 26 + scaleIconBox(theme.iconSize.xs) - theme.iconSize.xs;
  return { width: size, height: size, borderRadius: size / 2 };
};

// The name takes what the circle and the amount/hours column leave, so at a
// large text size it ellipsizes instead of pushing them off the card.
const laborNameFill = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 };
const laborFixed = { flexShrink: 0 };

// Exported for WarrantyInfo's read-only Labor list.
export const LaborLineSection = React.memo(function LaborLineSection({ line, activeDropdownId, onRemove, readOnly }) {
  // Re-renders on an icon size change so the circle keeps fitting its icon.
  useFontSize();
  const removeTestID = create_warranty_screen_test_ids.labor_remove_button(
    line.work_order_timesheet_id ?? line.interface_number,
  );
  return (
    <View style={styles.dimWrapper}>
      <View style={styles.laborCard}>
        <View style={[styles.laborIconCircle, iconCircleSize(), laborFixed]}>
          <Icon name="time-outline" size={theme.iconSize.xs} color={Colors.black3} />
        </View>
        <Text style={[styles.laborInterfaceNumber, laborNameFill]} numberOfLines={1} ellipsizeMode="tail">
          {line.technician_name || line.interface_number}
        </Text>
        <View style={[styles.laborValuesCol, laborFixed]}>
          <Text style={styles.laborAmount}>
            $ {Number(line.charge_amount || 0).toFixed(2)}
          </Text>
          <Text style={styles.laborHours}>
            {Number(line.work_hours || 0).toFixed(2)} hrs
          </Text>
        </View>
        {!readOnly && (
          <Pressable
            testID={removeTestID}
            accessible={true}
            accessibilityLabel={removeTestID}
            style={[styles.laborDeleteButton, laborFixed]}
            onPress={() => onRemove(line.work_order_timesheet_id)}
            disabled={Boolean(activeDropdownId)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon name="trash-outline" size={theme.iconSize.sm} color={Colors.black} />
          </Pressable>
        )}
      </View>
      {activeDropdownId && <View style={styles.dimOverlay} pointerEvents="auto" />}
    </View>
  );
});

const LaborSection = React.memo(function LaborSection({
  laborLines,
  laborExpanded,
  onToggleExpand,
  activeDropdownId,
  canEditWarrantyInfo,
  onAddLabor,
  onRemove,
  // Saved claim in view mode: no remove.
  readOnly = false,
}) {
  return (
    <View style={styles.section}>
      <SectionHeader
        Icon={LaborIcon}
        title="Labor"
        showAdd={canEditWarrantyInfo}
        onAddPress={onAddLabor}
        expanded={laborExpanded}
        onToggle={onToggleExpand}
        disabled={Boolean(activeDropdownId)}
      />
      {laborExpanded && (
        laborLines.length === 0 ? (
          <View style={styles.equipmentEmptyCard}>
            <LockIcon width={48} height={48} />
            <Text style={styles.equipmentEmptyTitle}>{renameText('No labor entries')}</Text>
            <Text style={styles.equipmentEmptySubtitle}>
              {renameText('Time sheet entries for this work order will appear here.')}
            </Text>
          </View>
        ) : (
          laborLines.map(line => (
            <LaborLineSection
              key={line.work_order_timesheet_id ?? line.interface_number}
              line={line}
              activeDropdownId={activeDropdownId}
              onRemove={onRemove}
              readOnly={readOnly}
            />
          ))
        )
      )}
    </View>
  );
});

export default LaborSection;
