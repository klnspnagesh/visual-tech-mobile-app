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
  ActivityIndicator,
} from 'react-native';
import Colors from '../utils/Colors';
import { scale } from '../utils/Responsive';
import CloseIcon from '../assets/Images/CloseOverlay.svg';
import CloseRoundIcon from '../assets/Images/CloseRound.svg';
import SaveIcon from '../assets/Images/save.svg';
import DynamicButton from '../components/DynamicButton';
import MultiSelectDropDown from '../components/MultiSelectDropDown';
import ShowMessageModal from '../screens/workflow/WorkFlowModals/ShowMessageModal';
import { getWarehouseListByTech } from '../services/PartsService';
import { useLoginDetailsStore } from '../store/globalStore';
import Strings from '../utils/Strings';
import { parts_test_ids } from '../utils/AutomationTestId';



const PartsFilterModal = ({ visible, onClose, onApply }) => {
  const [partNumber, setPartNumber] = useState('');
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [selectedWarehouses, setSelectedWarehouses] = useState([]);
  const [warehouseData, setWarehouseData] = useState([]);
  const [warehouseLoading, setWarehouseLoading] = useState(false);
  const [validationVisible, setValidationVisible] = useState(false);
  const warehouseFetchedRef = useRef(false);

  useEffect(() => {
    if (visible && !warehouseFetchedRef.current) {
      warehouseFetchedRef.current = true;
      setWarehouseLoading(true);
      getWarehouseListByTech()
        .then(res => {
          const mapped = [
            { id: null, name: 'All Warehouses' },
            ...(res ?? []).map(item => ({
              id: item.WhsCode,
              name: `${item.WhsCode} - ${item.Description}`,
            })),
          ];
          setWarehouseData(mapped);
        })
        .catch(() => {
          warehouseFetchedRef.current = false;
        })
        .finally(() => {
          setWarehouseLoading(false);
        });
    }
  }, [visible]);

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

  const handleApply = () => {
    if (selectedWarehouses.length === 0 && partNumber.trim() === '') {
      setValidationVisible(true);
      return;
    }
    const whsCode = useLoginDetailsStore.getState()[Strings.WAREHOUSECODE];
    const codes = selectedWarehouses.map(w => w.id).filter(Boolean);
    const warehouseCode = codes.length > 0 ? codes.join(',') : whsCode;
    onApply && onApply({
      partNumber,
      warehouseList: true,
      WarehouseCode: warehouseCode,
      selectedWarehouses,
    });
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
          <View style={styles.header}>
            <Text style={styles.title}>Filters</Text>
            <Pressable
              testID={parts_test_ids.parts_filter_modal_close}
              accessible={true}
              accessibilityLabel={parts_test_ids.parts_filter_modal_close}
              onPress={onClose}
              hitSlop={8}>
              <CloseIcon width={scale(24)} height={scale(24)} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">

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
                color="#4c7bd9"
                style={{ marginVertical: scale(8) }}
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

            <Text style={[styles.label, { marginTop: scale(16) }]}>Part Number:</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter Part Number #"
              value={partNumber}
              onChangeText={setPartNumber}
              placeholderTextColor={Colors.black}
            />

            <View style={{ height: scale(20) }} />
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <DynamicButton
              testID={parts_test_ids.parts_filter_modal_cancel}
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
              testID={parts_test_ids.parts_filter_modal_apply}
              title={'Save'}
              Icon={SaveIcon}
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
      </KeyboardAvoidingView>
      {validationVisible && (
        <ShowMessageModal
          messageModalVisible={validationVisible}
          showMessage="Fields should not be empty"
          primaryResponseButton="OK"
          handleMessageModal={() => setValidationVisible(false)}
        />
      )}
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
  title: {
    fontSize: scale(18),
    fontWeight: '600',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scale(4),
  },
  label: {
    fontSize: scale(13),
    color: '#444',
  },
  resetText: {
    fontSize: scale(13),
    color: '#4c7bd9',
    fontWeight: '500',
  },
  textInput: {
    height: scale(42),
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: scale(8),
    paddingHorizontal: scale(12),
    color: '#333',
    fontSize: scale(13),
    marginTop: scale(4),
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cancelBtn: {
    padding: scale(10),
  },
  buttonText2: {},
});
