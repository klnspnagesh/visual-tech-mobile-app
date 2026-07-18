import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
} from 'react-native';

import Colors from '../utils/Colors';
import { scale } from '../utils/Responsive';
import Icon from 'react-native-vector-icons/Ionicons';
import CustomSearchDropdown from '../components/CustomSearchDropdown';
import DynamicButton from '../components/DynamicButton';

const PartsFilterModal = ({ visible, onClose, partsData, onApply }) => {
  const [sortBy, setSortBy] = useState('parts');
  const [partNumber, setPartNumber] = useState('');
  const [category, setCategory] = useState('');
  const [sku, setSku] = useState('');
  const [model, setModel] = useState('');
  const [selectedManufacturer, setSelectedManufacturer] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);

  // Transform partsData into dropdown-compatible format with unique manufacturer codes
  const manufacturerData = useMemo(() => {
    if (!partsData || !Array.isArray(partsData)) return [];
    const seen = new Set();
    return partsData
      .filter(item => {
        if (!item.manufacturer_code || seen.has(item.manufacturer_code)) return false;
        seen.add(item.manufacturer_code);
        return true;
      })
      .map(item => ({
        id: item.manufacturer_code,
        name: `${item.manufacturer_code} - ${item.manufacturer_description ?? ''}`.trim(),
      }));
  }, [partsData]);

  const handleApply = () => {
    const filters = {
      sortBy,
      partNumber,
      category,
      sku,
      model,
      manufacturerCode: selectedManufacturer?.id ?? null,
    };
    onApply && onApply(filters);
  };

  const handleReset = () => {
    setSortBy('parts');
    setPartNumber('');
    setCategory('');
    setSku('');
    setModel('');
    setSelectedManufacturer(null);
    setActiveDropdownId(null);
  };

  const renderChip = (label, value) => (
    <Pressable
      onPress={() => setSortBy(value)}
      style={[styles.chip, sortBy === value && styles.chipActive]}
    >
      <Text style={[styles.chipText, sortBy === value && styles.chipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Filters</Text>
            <View style={styles.headerRight}>
              <Pressable onPress={handleReset} style={styles.resetBtn}>
                <Text style={styles.resetText}>Reset</Text>
              </Pressable>
              <Pressable onPress={onClose}>
                <Icon name="close" size={22} color="#666" />
              </Pressable>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>

            {/* Sort */}
            <Text style={styles.sectionTitle}>Sort by</Text>
            <View style={styles.chipRow}>
              {renderChip('Parts Catalog', 'parts')}
              {renderChip('Labors Catalog', 'labors')}
              {renderChip('Miscellaneous', 'misc')}
            </View>

            {/* Filters */}
            <Text style={styles.sectionTitle}>Specific Filters</Text>

            {/* Manufacturer Code */}
            <Text style={styles.label}>Mftr Part #:</Text>
            <CustomSearchDropdown
              data={manufacturerData}
              dropDownLabel="Manufacturer Code"
              dropdownIdLabel="id"
              dropdownNameLabel="name"
              value={selectedManufacturer}
              placeholder="Select a manufacturer"
              activeDropdownId={activeDropdownId}
              setActiveDropdownId={setActiveDropdownId}
              dropdownMargin={8}
              onSelect={(item) => setSelectedManufacturer(item)}
            />

            {/* Model */}
         

            {/* Part Number */}
            <Text style={styles.label}>Part Number:</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter part #"
              value={partNumber}
              onChangeText={setPartNumber}
              placeholderTextColor="#aaa"
            />

            {/* Category */}
            <Text style={styles.label}>Category</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter a category"
              value={category}
              onChangeText={setCategory}
              placeholderTextColor="#aaa"
            />

            {/* SKU */}
            <Text style={styles.label}>SKU</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter SKU"
              value={sku}
              onChangeText={setSku}
              placeholderTextColor="#aaa"
            />

            <View style={{ height: scale(20) }} />
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            {/* <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.applyBtn} onPress={handleApply}>
              <Text style={styles.applyText}>Apply</Text>
            </Pressable> */}
             <View style={styles.footer}>
                    <DynamicButton
                    onPress={onClose}
                        title={'Cancel'}
                        // Icon={LaborIcon}
                        btnSizeValue={20}
                       
                        style={{
                            container: styles.cancelBtn,
                            text: styles.buttonText2,
                            icon: { marginLeft: 8 },
                        }}
                    />

                    <DynamicButton
                        title={'Save'}
                        // Icon={MiscIcon}
                        btnSizeValue={20}
                        onPress={handleApply}
                        style={{
                            container: styles.cancelBtn,
                            text: styles.buttonText2,
                            icon: { marginLeft: 8 },
                        }}
                    />
                </View>
          </View>

        </View>
      </View>
    </Modal>
  );
};

export default React.memo(PartsFilterModal);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: scale(16),
    borderTopRightRadius: scale(16),
    padding: scale(16),
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scale(12),
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(12),
  },
  title: {
    fontSize: scale(18),
    fontWeight: '600',
  },
  resetBtn: {
    paddingVertical: scale(4),
    paddingHorizontal: scale(8),
  },
  resetText: {
    fontSize: scale(13),
    color: '#4c7bd9',
    fontWeight: '500',
  },
  sectionTitle: {
    padding: scale(4),
    fontSize: scale(14),
    fontWeight: '600',
    marginTop: scale(8),
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(8),
    paddingHorizontal: scale(4),
  },
  chip: {
    paddingVertical: scale(6),
    paddingHorizontal: scale(12),
    borderRadius: scale(20),
    borderWidth: 1,
    borderColor: '#ccc',
  },
  chipActive: {
    backgroundColor: '#4c7bd9',
    borderColor: '#4c7bd9',
  },
  chipText: {
    fontSize: scale(12),
    color: '#444',
  },
  chipTextActive: {
    color: '#fff',
  },
  label: {
    marginTop: scale(12),
    marginBottom: scale(4),
    fontSize: scale(13),
    color: '#444',
  },
  textInput: {
    height: scale(42),
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: scale(8),
    paddingHorizontal: scale(12),
    color: '#333',
    fontSize: scale(13),
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: scale(10),
    paddingTop: scale(10),
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  cancelBtn: {
    padding: scale(10),
  },
  applyBtn: {
    backgroundColor: '#4c7bd9',
    paddingVertical: scale(10),
    paddingHorizontal: scale(28),
    borderRadius: scale(8),
  },
  cancelText: {
    color: '#888',
    fontSize: scale(14),
  },
  applyText: {
    fontWeight: '600',
    color: '#fff',
    fontSize: scale(14),
  },
});