import React, { useState, useRef, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import Colors from '../utils/Colors';
import {theme} from '../theme';
import { scale, responsiveFont } from '../utils/Responsive';
import CloseRoundIcon from '../assets/Images/CloseRound.svg';
import SaveIcon from '../assets/Images/save.svg';
import DynamicButton from '../components/DynamicButton';
import MultiSelectDropDown from '../components/MultiSelectDropDown';
import CustomTextInputField from '../components/CustomTextInputField';
import { getWarehouseListByTech } from '../services/PartsService';
import { useLoginDetailsStore } from '../store/globalStore';
import Strings from '../utils/Strings';
import { parts_test_ids } from '../utils/AutomationTestId';
import CatalogTypeChips from '../components/catalog/CatalogTypeChips';
import ModalHeader from '../components/molecules/ModalHeader';
import DynamicButtonGroup from '../components/molecules/DynamicButtonGroup';
import { CATALOG_TYPE, CATALOG_TYPES } from '../screens/catalogs/catalogTypes';

const STOCK_OPTIONS = [
  { id: 'in_stock', name: 'In Stock' },
  { id: 'no_stock', name: 'No Stock' },
];


const PartsFilterModal = ({ visible, onClose, onApply, onCatalogSelect, initialFilters }) => {
  // initialFilters: last saved { partNumber, selectedWarehouses, selectedStock }, or null
  const [partNumber, setPartNumber] = useState(initialFilters?.partNumber ?? '');
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [selectedWarehouses, setSelectedWarehouses] = useState(
    initialFilters?.selectedWarehouses ?? [],
  );
  const [warehouseData, setWarehouseData] = useState([]);
  const [warehouseLoading, setWarehouseLoading] = useState(false);
  const [selectedStock, setSelectedStock] = useState(
    initialFilters?.selectedStock ?? [STOCK_OPTIONS[0]],
  );
  // const [validationVisible, setValidationVisible] = useState(false);
  // Inline error under the Warehouse dropdown, shown when Save is pressed with none checked
  const [warehouseError, setWarehouseError] = useState(false);
  const warehouseFetchedRef = useRef(false);
  // Saved filters win over the login-warehouse preselect
  const hasSavedFiltersRef = useRef(initialFilters != null);

  useEffect(() => {
    if (visible && !warehouseFetchedRef.current) {
      warehouseFetchedRef.current = true;
      setWarehouseLoading(true);
      getWarehouseListByTech()
        .then(res => {
          const mapped = [
            { id: null, name: 'All Warehouses' },
            ...(res ?? []).map(item => {
              // Some warehouses come back without a description; show the code alone then
              const description = String(
                item.Description ?? item.WhsName ?? '',
              ).trim();
              const hasDescription =
                description !== '' && description !== 'null' && description !== 'undefined';
              return {
                id: item.WhsCode,
                name: hasDescription
                  ? `${item.WhsCode} - ${description}`
                  : String(item.WhsCode),
              };
            }),
          ];
          setWarehouseData(mapped);
          if (hasSavedFiltersRef.current) {
            // Refresh saved labels from the fresh list so a stale name isn't shown
            setSelectedWarehouses(prev =>
              prev.map(w => mapped.find(m => m.id === w.id) ?? w),
            );
            return;
          }
          // Preselect the logged-in technician's warehouse on first load;
          // with no (or unknown) warehouse code at login, preselect all warehouses
          const rawWhsCode = String(
            useLoginDetailsStore.getState()[Strings.WAREHOUSECODE] ?? '',
          ).trim();
          const loginWhsCode =
            rawWhsCode === 'null' || rawWhsCode === 'undefined' ? '' : rawWhsCode;
          const loginWarehouse = loginWhsCode
            ? mapped.find(w => w.id != null && String(w.id).trim() === loginWhsCode)
            : null;
          // "All Warehouses" alone (empty list) is not a real selection
          const fallback = mapped.length > 1 ? mapped : [];
          setSelectedWarehouses(prev =>
            prev.length > 0 ? prev : loginWarehouse ? [loginWarehouse] : fallback,
          );
        })
        .catch(() => {
          warehouseFetchedRef.current = false;
        })
        .finally(() => {
          setWarehouseLoading(false);
        });
    }
  }, [visible]);

  // Clear the warehouse error as soon as a warehouse is checked
  useEffect(() => {
    if (selectedWarehouses.length > 0) {
      setWarehouseError(false);
    }
  }, [selectedWarehouses]);

  const handleWarehouseSelect = (newItems) => {
    const prevHadAll = selectedWarehouses.some(w => w.id === null);
    const nowHasAll = newItems.some(w => w.id === null);

    if (!prevHadAll && nowHasAll) {
      // "All Warehouses" just selected → select everything
      setSelectedWarehouses(warehouseData);
    } else if (prevHadAll && !nowHasAll) {
      // "All Warehouses" itself was deselected → clear all
      setSelectedWarehouses([]);
    } else if (prevHadAll && nowHasAll) {
      // Individual item deselected while all were selected → drop "All Warehouses", keep rest
      setSelectedWarehouses(newItems.filter(w => w.id !== null));
    } else {
      setSelectedWarehouses(newItems);
    }
  };

  // In Stock and No Stock can both be checked, so the pick is kept as-is
  const handleStockSelect = (newItems) => {
    setSelectedStock(newItems);
  };
  // const handleStockSelect = (newItems) => {
  //   if (newItems.length <= 1) {
  //     setSelectedStock(newItems);
  //     return;
  //   }
  //   const newlyAdded = newItems.find(
  //     item => !selectedStock.some(s => s.id === item.id)
  //   );
  //   setSelectedStock(newlyAdded ? [newlyAdded] : [newItems[newItems.length - 1]]);
  // };

  const handleApply = () => {
    // Save stays enabled; with no warehouse checked, show the inline error instead
    if (selectedWarehouses.length === 0) {
      setWarehouseError(true);
      return;
    }
    const whsCode = useLoginDetailsStore.getState()[Strings.WAREHOUSECODE];
    const codes = selectedWarehouses.map(w => w.id).filter(Boolean);
    const warehouseCode = codes.length > 0 ? codes.join(',') : whsCode;
    // Only "In Stock" narrows the list to parts on hand; "No Stock" or both checked sends false
    const inHandCount =
      selectedStock?.length === 1 && selectedStock[0].id === 'in_stock';
    // const inHandCount = selectedStock?.some(s => s.id === 'in_stock') ?? true;
    const data = {
      partNumber,
      warehouseList: true,
      WarehouseCode: warehouseCode,
      selectedWarehouses,
      selectedStock,
      inHandCount,
    };
    onApply && onApply(data);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <View style={styles.container}>

          {/* Header */}
          <ModalHeader
            title="Filters"
            onClose={onClose}
            closeTestID={parts_test_ids.parts_filter_modal_close}
            inset={scale(10)}
            radius={scale(16)}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">

            {onCatalogSelect ? (
              <View style={styles.sortBy}>
                <Text style={styles.label}>Sort by</Text>
                <CatalogTypeChips
                  catalogs={CATALOG_TYPES}
                  selectedType={CATALOG_TYPE.PARTS}
                  onSelect={onCatalogSelect}
                  testID={parts_test_ids.parts_filter_catalog_type}
                />
              </View>
            ) : null}

            {/* Warehouse section */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.label}>Warehouse:</Text>
              {selectedWarehouses.length > 0 && (
                <Pressable
                  testID={parts_test_ids.parts_filter_modal_reset}
                  accessible={true}
                  accessibilityLabel={parts_test_ids.parts_filter_modal_reset}
                  onPress={() => setSelectedWarehouses([])}
                  hitSlop={8}>
                  <Text style={styles.resetText}>Reset</Text>
                </Pressable>
              )}
            </View>

            {warehouseLoading ? (
              <ActivityIndicator
                size="small"
                color={Colors.blue7}
                // style={{ marginVertical: scale(8) }}
              />
            ) : (
              <MultiSelectDropDown
                data={warehouseData}
                dropDownLabel="Warehouse"
                dropdownIdLabel="id"
                dropdownNameLabel="name"
                value={selectedWarehouses}
                placeholder="Select Warehouse"
                activeDropdownId={activeDropdownId}
                setActiveDropdownId={setActiveDropdownId}
                onItemSelect={handleWarehouseSelect}
                onDropDownActive={label => setActiveDropdownId(label)}
                dropdownMargin={8}
                preferancesVisibilty={true}
                hideActions={true}
              />
            )}

            {warehouseError && (
              <Text
                testID={parts_test_ids.parts_filter_modal_warehouse_error}
                accessible={true}
                accessibilityLabel={parts_test_ids.parts_filter_modal_warehouse_error}
                style={styles.errorText}>
                Please select at least one warehouse
              </Text>
            )}

            <View style={{ height: scale(5) }} />

            <CustomTextInputField
              label="Part Number"
              placeholder="Enter Part Number #"
              value={partNumber}
              onChangeText={setPartNumber}
              multiline={false}
              testID={parts_test_ids.parts_filter_modal_part_number}
            />

            <View style={{ height: scale(5) }} />

            <Text style={styles.label}>Available Stock:</Text>
            <MultiSelectDropDown
              data={STOCK_OPTIONS}
              dropDownLabel="AvailableStock"
              dropdownIdLabel="id"
              dropdownNameLabel="name"
              value={selectedStock}
              placeholder="Select Stock"
              activeDropdownId={activeDropdownId}
              setActiveDropdownId={setActiveDropdownId}
              onItemSelect={handleStockSelect}
              onDropDownActive={label => setActiveDropdownId(label)}
              dropdownMargin={8}
              preferancesVisibilty={true}
              hideActions={true}
            />

            <View style={{ height: scale(10) }} />
          </ScrollView>

          {/* Footer */}

          <DynamicButtonGroup>
            <DynamicButton
              testID={parts_test_ids.parts_filter_modal_cancel}
              onPress={onClose}
              title={'Cancel'}
              Icon={CloseRoundIcon}
              btnSizeValue={20}
            />
            <DynamicButton
              testID={parts_test_ids.parts_filter_modal_apply}
              title={'Save'}
              Icon={SaveIcon}
              btnSizeValue={20}
              onPress={handleApply}
            />
          </DynamicButtonGroup>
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
    padding: scale(10),
    maxHeight: '85%',
  },
  title: {
      fontSize: theme.fontSize.lg,
    fontWeight: '600',
    // color: Colors.modalHeaderText,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // marginBottom: scale(4),
  },
  sortBy: {
    gap: 4,
    marginBottom: 8,
  },
  label: {
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: theme.fontSize.base,
    marginVertical: 4,
  },
  resetText: {
    fontSize: responsiveFont(12),
    color: '#4c7bd9',
    fontWeight: '500',
  },
  errorText: {
    color: Colors.red,
    fontSize: theme.fontSize.px13,
    marginTop: 2,
    marginLeft: 4,
  },
  cancelBtn: {
    padding: scale(10),
  },
  buttonText2: {},
});
