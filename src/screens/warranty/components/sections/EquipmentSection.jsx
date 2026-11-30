import React from 'react';
import { View, Text, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import EquipmentIcon from '../../../../assets/Images/equipment.svg';
import LockIcon from '../../../../assets/Images/lock_main.svg';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import SectionHeader from './SectionHeader';
import { styles } from '../../WarrantyStyles';
import { create_warranty_screen_test_ids } from '../../../../utils/AutomationTestId';
import { renameText } from '../../../../Hooks/usePageNames';

const EquipmentSection = React.memo(function EquipmentSection({
  selectedEquipment,
  canAddWarrantyEquipment,
  canRemoveWarrantyEquipment,
  equipmentExpanded,
  onToggleExpand,
  activeDropdownId,
  onAddEquipment,
  onRemoveEquipment,
}) {
  return (
    <View style={styles.section}>
      <SectionHeader
        Icon={EquipmentIcon}
        title="Equipment"
        showAdd={canAddWarrantyEquipment}
        onAddPress={onAddEquipment}
        expanded={equipmentExpanded}
        onToggle={onToggleExpand}
        disabled={Boolean(activeDropdownId)}
      />
      {equipmentExpanded && (
        Object.keys(selectedEquipment || {}).length > 0 ? (
          <View style={styles.equipCardContainer}>
            <View style={styles.equipCardInfo}>
              <Text style={styles.equipCardTitle}>
                {selectedEquipment?.equipment_type}
                {selectedEquipment?.manufacturer_code
                  ? ` / ${selectedEquipment.manufacturer_code}`
                  : ''}
              </Text>
              {selectedEquipment?.model_number ? (
                <Text style={styles.equipCardDetail}>
                  Model: {selectedEquipment.model_number}
                </Text>
              ) : null}
              {selectedEquipment?.serial_number ? (
                <Text style={styles.equipCardDetail}>
                  Serial No: {selectedEquipment.serial_number}
                </Text>
              ) : null}
            </View>
            {canRemoveWarrantyEquipment && (
              <Pressable
                testID={create_warranty_screen_test_ids.equipment_remove_button}
                accessible={true}
                accessibilityLabel={create_warranty_screen_test_ids.equipment_remove_button}
                style={styles.equipCardRemove}
                onPress={onRemoveEquipment}
                disabled={Boolean(activeDropdownId)}
              >
                <Icon name="trash" size={theme.iconSize.px22} color={Colors.black2} />
              </Pressable>
            )}
          </View>
        ) : (
          <View style={styles.equipmentEmptyCard}>
            <LockIcon width={theme.iconSize.huge} height={theme.iconSize.huge} />
            <Text style={styles.equipmentEmptyTitle}>
              {renameText('Add equipment to enter warranty details')}
            </Text>
            <Text style={styles.equipmentEmptySubtitle}>
              {renameText('Serial Number and vendor auto-fill from the linked equipment.')}
            </Text>
          </View>
        )
      )}
    </View>
  );
});

export default EquipmentSection;
