import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  useWindowDimensions,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { scale } from '../../../utils/Responsive';
import Colors from '../../../utils/Colors';

const PartsFilterModal = ({ visible, onClose, onApply }) => {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [selectedSort, setSelectedSort] = useState('Parts Catalog');

  const handleApply = () => {
    onApply?.({ sort: selectedSort });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>

        {/* Bottom Sheet */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.sheetContainer,
            {
              maxHeight: isLandscape ? '95%' : '85%',
              width: '100%',
            },
          ]}
        >

          {/* HEADER */}
          <View style={styles.header}>
            <Text style={styles.title}>Filters</Text>
            <Pressable onPress={onClose}>
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>

          {/* CONTENT */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: scale(20) }}
          >

            {/* Sort By */}
            <Text style={styles.sectionTitle}>Sort by</Text>
            <View style={styles.chipRow}>
              {['Parts Catalog', 'Labors Catalog', 'Miscellaneous'].map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setSelectedSort(item)}
                  style={[
                    styles.chip,
                    selectedSort === item && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedSort === item && styles.chipTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Specific Filters */}
            <Text style={styles.sectionTitle}>Specific Filters</Text>

            {renderInput('Mfr Part #', 'Select an option')}
            {renderInput('Model', 'Select a model')}
            {renderInput('Part Number', 'Enter part #')}
            {renderInput('Category', 'Enter a category')}
            {renderInput('SKU', 'Enter SKU')}

          </ScrollView>

          {/* FOOTER */}
          <View style={styles.footer}>
            <Pressable style={styles.resetBtn}>
              <Text style={styles.resetText}>Reset</Text>
            </Pressable>

            <Pressable style={styles.applyBtn} onPress={handleApply}>
              <Text style={styles.applyText}>Apply</Text>
            </Pressable>
          </View>

        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

export default React.memo(PartsFilterModal);


// 🔹 Reusable Input Field
const renderInput = (label, placeholder) => (
  <View style={{ marginTop: scale(10) }}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.input}>
      <Text style={styles.placeholder}>{placeholder}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end', // 🔥 bottom sheet
  },

  sheetContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: scale(16),
    paddingTop: scale(12),
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  title: {
    fontSize: scale(16),
    fontWeight: '600',
  },

  close: {
    fontSize: scale(18),
  },

  sectionTitle: {
    marginTop: scale(14),
    marginBottom: scale(6),
    fontSize: scale(14),
    fontWeight: '600',
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(8),
  },

  chip: {
    paddingVertical: scale(6),
    paddingHorizontal: scale(12),
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },

  chipActive: {
    backgroundColor: '#4A90E2',
    borderColor: '#4A90E2',
  },

  chipText: {
    fontSize: scale(12),
    color: '#333',
  },

  chipTextActive: {
    color: '#fff',
  },

  label: {
    fontSize: scale(12),
    color: '#555',
    marginBottom: scale(4),
  },

  input: {
    height: scale(42),
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    justifyContent: 'center',
    paddingHorizontal: scale(10),
  },

  placeholder: {
    color: '#999',
    fontSize: scale(12),
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: scale(12),
    borderTopWidth: 1,
    borderColor: '#eee',
  },

  resetBtn: {
    justifyContent: 'center',
  },

  resetText: {
    color: '#666',
    fontSize: scale(14),
  },

  applyBtn: {
    backgroundColor: '#4A90E2',
    paddingVertical: scale(8),
    paddingHorizontal: scale(20),
    borderRadius: 8,
  },

  applyText: {
    color: '#fff',
    fontWeight: '600',
  },
});