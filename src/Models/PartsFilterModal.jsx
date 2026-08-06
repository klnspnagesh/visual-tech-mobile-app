import React, { useState, useRef, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

import Colors from '../utils/Colors';
import { scale } from '../utils/Responsive';
import CloseIcon from '../assets/Images/CloseOverlay.svg';
import CloseRoundIcon from '../assets/Images/CloseRound.svg';
import SaveIcon from '../assets/Images/save.svg';
import CustomSearchDropdown from '../components/CustomSearchDropdown';
import DynamicButton from '../components/DynamicButton';
import { getWarehouseListByTech } from '../services/PartsService';
import { useLoginDetailsStore } from '../store/globalStore';
import Strings from '../utils/Strings';
import { FontsFamily, FontsValues } from '../utils/Values';

const TRACK_WIDTH = 48;
const TRACK_HEIGHT = 28;
const THUMB_SIZE = 22;
const THUMB_MARGIN = 3;

const ToggleSwitch = ({ value, onValueChange }) => {
  const translateX = useRef(new Animated.Value(value ? TRACK_WIDTH - THUMB_SIZE - THUMB_MARGIN : THUMB_MARGIN)).current;
  const colorAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: value ? TRACK_WIDTH - THUMB_SIZE - THUMB_MARGIN : THUMB_MARGIN,
        useNativeDriver: true,
        bounciness: 4,
      }),
      Animated.timing(colorAnim, {
        toValue: value ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  }, [value]);

  const trackColor = colorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#D1D1D6', Colors.blue7],
  });

  return (
    <Pressable onPress={() => onValueChange?.(!value)} hitSlop={8}>
      <Animated.View style={[toggleStyles.track, { backgroundColor: trackColor }]}>
        <Animated.View style={[toggleStyles.thumb, { transform: [{ translateX }] }]} />
      </Animated.View>
    </Pressable>
  );
};

const toggleStyles = StyleSheet.create({
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
});

const PartsFilterModal = ({ visible, onClose, onApply }) => {
  const [sortBy, setSortBy] = useState('parts');
  const [partNumber, setPartNumber] = useState('');
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);
  const [warehouseData, setWarehouseData] = useState([]);
  const [warehouseLoading, setWarehouseLoading] = useState(false);
  const [specificFiltersEnabled, setSpecificFiltersEnabled] = useState(false);
  const warehouseFetchedRef = useRef(false);

  const handleApply = () => {
    const whsCode = useLoginDetailsStore.getState()[Strings.WAREHOUSECODE];
    const warehouseCode = specificFiltersEnabled && selectedWarehouse !== null
      ? selectedWarehouse?.id
      : whsCode;
    onApply && onApply({
      partNumber,
      warehouseList: true,
      WarehouseCode: warehouseCode,
    });
  };

  const handleWarehouseDropdownActive = async (label) => {
    console.log('handleWarehouseDropdownActive called', { label, fetched: warehouseFetchedRef.current });
    if (label !== null && !warehouseFetchedRef.current) {
      warehouseFetchedRef.current = true;
      setWarehouseLoading(true);
      try {
        const res = await getWarehouseListByTech();
        console.log(res,'asdhkajshdajs')
        const mapped = [
          { id: null, name: 'All Warehouses' },
          ...(res ?? []).map(item => ({
            id: item.WhsCode,
            name: `${item.WhsCode} - ${item.Description}`,
          })),
        ];
        setWarehouseData(mapped);
      } catch (e) {
        warehouseFetchedRef.current = false;
      } finally {
        setWarehouseLoading(false);
      }
    }
  };

  const handleReset = () => {
    setSortBy('parts');
    setPartNumber('');
    setSelectedWarehouse(null);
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
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.overlay}>
        <View style={styles.container}>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Filters</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <CloseIcon width={scale(24)} height={scale(24)} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>

            {/* Sort */}
            <Text style={styles.sectionTitle}>Sort by</Text>
            <View style={styles.chipRow}>
              {renderChip('Parts Catalog', 'parts')}
              {/* {renderChip('Labors Catalog', 'labors')}
              {renderChip('Miscellaneous', 'misc')} */}
            </View>

            {/* Filters */}
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>Specific Filters</Text>
              <View>
                <ToggleSwitch
                  value={specificFiltersEnabled}
                  onValueChange={setSpecificFiltersEnabled}
                />
              </View>
            </View>

            {specificFiltersEnabled && (
              <>
                <Text style={styles.label}>Warehouse:</Text>
                <CustomSearchDropdown
                  data={warehouseData}
                  dropDownLabel="Warehouse"
                  dropdownIdLabel="id"
                  dropdownNameLabel="name"
                  value={selectedWarehouse?.name ?? null}
                  placeholder={warehouseLoading ? 'Loading...' : 'Select Warehouse'}
                  activeDropdownId={activeDropdownId}
                  setActiveDropdownId={setActiveDropdownId}
                  dropdownMargin={8}
                  isDisabled={warehouseLoading}
                  onItemSelect={(item) => setSelectedWarehouse(item)}
                  onDropDownActive={handleWarehouseDropdownActive}
                  dropdownContainerStyle={{ borderWidth: 1, borderColor: '#ddd' }}
                />

                <Text style={styles.label}>Part Number:</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter part #"
                  value={partNumber}
                  onChangeText={setPartNumber}
                  placeholderTextColor="#aaa"
                />
              </>
            )}

            {/* Category */}
            {/* <Text style={styles.label}>Category</Text> */}
            {/* <TextInput
              style={styles.textInput}
              placeholder="Enter a category"
              value={category}
              onChangeText={setCategory}
              placeholderTextColor="#aaa"
            /> */}

            {/* SKU */}
            {/* <Text style={styles.label}>SKU</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter SKU"
              value={sku}
              onChangeText={setSku}
              placeholderTextColor="#aaa"
            /> */}

            <View style={{ height: scale(20) }} />
          </ScrollView>

          {/* Footer */}
          <View>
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
                        Icon={CloseRoundIcon}
                        btnSizeValue={20}
                        style={{
                            container: styles.cancelBtn,
                            text: styles.buttonText2,
                            icon: { marginLeft: 8 },
                        }}
                    />

                    <DynamicButton
                        title={'Save'}
                        Icon={SaveIcon}
                        btnSizeValue={20}
                        onPress={handleApply}
                        disabled={!specificFiltersEnabled}
                        style={{
                            container: styles.cancelBtn,
                            text: styles.buttonText2,
                            icon: { marginLeft: 8 },
                        }}
                    />
                </View>
          </View>

        </View>
      </KeyboardAvoidingView>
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
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: scale(8),
  },
  warehouseBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: scale(8),
    paddingVertical: scale(6),
    paddingHorizontal: scale(10),
    backgroundColor: Colors.white,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  warehouseLabel: {
    fontSize: scale(14),
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  sectionTitle: {
    padding: scale(4),
    fontSize: scale(14),
    fontWeight: '600',
    fontFamily: FontsFamily.SOFIAPROMEDIUM
    // marginTop: scale(8),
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
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.4,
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
    // marginTop: scale(10),
    // paddingTop: scale(10),
    // borderTopWidth: 1,
    // borderTopColor: '#f0f0f0',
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