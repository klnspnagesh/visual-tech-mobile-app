import React from 'react';
import { View, Text } from 'react-native';
import RegistryIcon from '../../../../assets/Images/CartFilled.svg';
import LockIcon from '../../../../assets/Images/lock_main.svg';
import { theme } from '../../../../theme';
import PartsCatalogCard from '../../../Parts/PartsCatalogCard';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { PARTSDETAILS } from '../../../../utils/constants';
import SectionHeader from './SectionHeader';
import { styles } from '../../WarrantyStyles';
import { renameText } from '../../../../Hooks/usePageNames';

const RegistryRowSection = React.memo(function RegistryRowSection({
  part,
  partslogo,
  activeDropdownId,
  isSerialOpen,
  navigation,
  onDelete,
  onToggleSerial,
  readOnly,
}) {
  return (
    <View style={styles.dimWrapper}>
      <PartsCatalogCard
        product={part}
        value={part.line_item_count}
        partslogo={partslogo}
        screenName="Registry"
        handleAddPress={() => {}}
        handleDecrement={() => {}}
        handleIncrement={() => {}}
        handleManualChange={() => {}}
        onDeletePress={() => onDelete(part.line_item_id)}
        showDeleteWhenReadOnly={!readOnly}
        navigateToPartsDetails={p => SubNavigation({ to: PARTSDETAILS, params: { ...p, partslogo }, navigation })}
        handleBarcodeScan={() => {}}
        onToggleSerialParts={() => onToggleSerial(part.line_item_id)}
        disbleToggleSerialParts={!(part?.data?.length > 0)}
        readOnly
        editingPartNumber={null}
        setEditingPartNumber={() => {}}
        serialData={part.data ?? []}
        isSerialOpen={isSerialOpen}
        partSerialChecksApiData={{}}
        onSerialCheck={() => {}}
        onEditCost={() => {}}
        section={part}
        sectionId={part.line_item_id}
      />
      {activeDropdownId && <View style={styles.dimOverlay} pointerEvents="auto" />}
    </View>
  );
});

const RegistrySection = React.memo(function RegistrySection({
  registryParts,
  partsExpanded,
  onToggleExpand,
  activeDropdownId,
  partslogo,
  navigation,
  registryOpenSerialParts,
  onAddParts,
  onDelete,
  onToggleSerial,
  // Saved claim in view mode: no add / delete.
  readOnly = false,
}) {
  return (
    <View style={styles.section}>
      <SectionHeader
        Icon={RegistryIcon}
        title="Registry"
        showAdd={!readOnly}
        onAddPress={onAddParts}
        expanded={partsExpanded}
        onToggle={onToggleExpand}
        disabled={Boolean(activeDropdownId)}
      />
      {partsExpanded && (
        registryParts.length === 0 ? (
          <View style={styles.equipmentEmptyCard}>
            <LockIcon width={theme.iconSize.huge} height={theme.iconSize.huge} />
            <Text style={styles.equipmentEmptyTitle}>{renameText('No parts in registry')}</Text>
            <Text style={styles.equipmentEmptySubtitle}>
              {renameText('Parts added to the registry will appear here.')}
            </Text>
          </View>
        ) : (
          registryParts.map(part => (
            <RegistryRowSection
              key={String(part.line_item_id)}
              part={part}
              partslogo={partslogo}
              activeDropdownId={activeDropdownId}
              navigation={navigation}
              isSerialOpen={!!registryOpenSerialParts[part.line_item_id]}
              onDelete={onDelete}
              onToggleSerial={onToggleSerial}
              readOnly={readOnly}
            />
          ))
        )
      )}
    </View>
  );
});

export default RegistrySection;
