import React, { useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import CustomSearchDropdown from '../../components/CustomSearchDropdown';
import CustomTextInputField from '../../components/CustomTextInputField';
import DynamicButton from '../../components/DynamicButton';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import CloseSVGIcon from '../../assets/Images/CloseMain.svg';
import SaveIcon from '../../assets/Images/save.svg';
import { getTechnicianAync } from '../../services/TechnicianService';

const AddWarrantyLaborModal = ({ visible, onClose, onSave }) => {
  const [technicianList, setTechnicianList] = useState([]);
  const [technicianLoading, setTechnicianLoading] = useState(false);
  const [technician, setTechnician] = useState(null);
  const [hours, setHours] = useState('');
  const [rate, setRate] = useState('');
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const techniciansFetchedRef = useRef(false);

  const handleDropdownActive = id => {
    setActiveDropdownId(id);
    if (techniciansFetchedRef.current) {
      console.log('[AddWarrantyLaborModal] technicians already fetched, count:', technicianList.length);
      return;
    }
    techniciansFetchedRef.current = true;
    setTechnicianLoading(true);
    console.log('[AddWarrantyLaborModal] fetching technicians...');
    getTechnicianAync()
      .then(res => {
        const list = res?.data ?? res ?? [];
        console.log('[AddWarrantyLaborModal] technicians fetched, count:', list.length, JSON.stringify(list).slice(0, 500));
        setTechnicianList(list);
      })
      .catch(error => {
        console.log('[AddWarrantyLaborModal] technicians fetch error:', error?.message);
        techniciansFetchedRef.current = false;
        setTechnicianList([]);
      })
      .finally(() => setTechnicianLoading(false));
  };

  const resetFields = () => {
    setTechnician(null);
    setHours('');
    setRate('');
    setActiveDropdownId(null);
  };

  const handleCancel = () => {
    resetFields();
    onClose();
  };

  const isValid = !!technician && Number(hours) > 0 && rate !== '' && Number(rate) >= 0;

  const handleSave = () => {
    if (!isValid) return;
    const numericHours = Number(hours);
    const numericRate = Number(rate);
    onSave({
      work_order_timesheet_id: `local-labor-${Date.now()}`,
      technician_name: technician.name,
      interface_number: technician.technician_code,
      work_hours: numericHours,
      charge_rate: numericRate,
      charge_amount: numericHours * numericRate,
    });
    resetFields();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.headerText}>Add Labor</Text>
            <Pressable
              onPress={handleCancel}
              hitSlop={8}
              style={styles.closeButton}
            >
              <CloseIcon width={16} height={16} />
            </Pressable>
          </View>

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            <CustomSearchDropdown
              data={technicianList}
              dropDownLabel="Technician"
              isRequired
              isLabelRequired
              placeholder={technicianLoading ? 'Loading...' : 'Select Technician'}
              dropdownNameLabel="name"
              dropdownIdLabel="technician_code"
              value={technician?.name ?? ''}
              onItemSelect={item => setTechnician(item)}
              onDropDownActive={handleDropdownActive}
              activeDropdownId={activeDropdownId}
              setActiveDropdownId={setActiveDropdownId}
              dropdownContainerStyle={{ height: 220, maxHeight: 220 }}
            />

            <CustomTextInputField
              label="Hours"
              required
              placeholder="Enter Hours"
              value={hours}
              onChangeText={text => setHours(text.replace(/[^0-9.]/g, ''))}
              keyboardType="numeric"
              multiline={false}
            />

            <CustomTextInputField
              label="Rate"
              required
              placeholder="Enter Rate"
              value={rate}
              onChangeText={text => setRate(text.replace(/[^0-9.]/g, ''))}
              keyboardType="numeric"
              multiline={false}
            />
          </ScrollView>

          <View style={styles.footer}>
            <DynamicButton
              title="Cancel"
              Icon={CloseSVGIcon}
              btnSizeValue={16}
              onPress={handleCancel}
              style={styles.cancelButton}
              titleStyle={styles.footerButtonText}
            />
            <DynamicButton
              title="Save"
              Icon={SaveIcon}
              btnSizeValue={16}
              onPress={handleSave}
              disabled={!isValid}
              style={styles.saveButton}
              titleStyle={styles.footerButtonText}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default AddWarrantyLaborModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  container: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    backgroundColor: Colors.white,
    borderRadius: 10,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.blue7,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  headerText: {
    color: Colors.white,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
  },
  closeButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: {
    flexGrow: 0,
    flexShrink: 1,
    padding: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  cancelButton: {
    width: undefined,
    paddingHorizontal: 16,
    backgroundColor: Colors.blue7,
    borderColor: Colors.blue7,
  },
  saveButton: {
    width: undefined,
    paddingHorizontal: 16,
    backgroundColor: Colors.blue7,
    borderColor: Colors.blue7,
  },
  footerButtonText: {
    color: Colors.white,
  },
});
