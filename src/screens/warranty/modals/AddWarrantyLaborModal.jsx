import React, { useRef, useState } from 'react';
// import {
  // Modal,
  // View,
  // Text,
  // StyleSheet,
  // Pressable,
  // KeyboardAvoidingView,
  // ScrollView,
  // Platform,
// } from 'react-native';
import {
  Modal,
  View,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import Colors from '../../../utils/Colors';
import { theme } from '../../../theme';
import CustomSearchDropdown from '../../../components/CustomSearchDropdown';
import CustomTextInputField from '../../../components/CustomTextInputField';
import DynamicButton from '../../../components/DynamicButton';
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CloseSVGIcon from '../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import { getTechnicianAync } from '../../../services/TechnicianService';
import WorkOrderErrorModal from '../../workorder/workorder/modals/WorkOrderErrorModal';
import { add_warranty_labor_modal_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const AddWarrantyLaborModal = ({ visible, onClose, onSave }) => {
  const [technicianList, setTechnicianList] = useState([]);
  const [technicianLoading, setTechnicianLoading] = useState(false);
  const [technician, setTechnician] = useState(null);
  const [hours, setHours] = useState('');
  const [rate, setRate] = useState('');
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [technicianError, setTechnicianError] = useState('');
  const [hoursError, setHoursError] = useState('');
  const [rateError, setRateError] = useState('');
  const [errorModal, setErrorModal] = useState(false);
  const [modalErrors, setModalErrors] = useState([]);
  const techniciansFetchedRef = useRef(false);

  const handleDropdownActive = id => {
    setActiveDropdownId(id);
    if (techniciansFetchedRef.current) {
      return;
    }
    techniciansFetchedRef.current = true;
    setTechnicianLoading(true);
    console.log('[AddWarrantyLaborModal] fetching technicians...');
    getTechnicianAync()
      .then(res => {
        const list = res?.data ?? res ?? [];
        setTechnicianList(list);
      })
      .catch(error => {
        console.error('[AddWarrantyLaborModal] technicians fetch error:', error?.message);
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
    setTechnicianError('');
    setHoursError('');
    setRateError('');
    setModalErrors([]);
    setErrorModal(false);
  };

  const handleCancel = () => {
    resetFields();
    onClose();
  };

  const HandleCloseErrorModal = () => {
    setErrorModal(false);
    setModalErrors([]);
  };

  const handleSave = () => {
    const nextTechnicianError = technician ? '' : 'Technician is required';
    const nextHoursError = Number(hours) > 0 ? '' : 'Hours must be greater than 0';
    const nextRateError = rate !== '' && Number(rate) >= 0 ? '' : 'Rate is required';

    setTechnicianError(nextTechnicianError);
    setHoursError(nextHoursError);
    setRateError(nextRateError);

    const missingFieldNames = [
      nextTechnicianError && 'Technician',
      nextHoursError && 'Hours',
      nextRateError && 'Rate',
    ].filter(Boolean);

    if (missingFieldNames.length > 0) {
      setModalErrors(missingFieldNames);
      setErrorModal(true);
      return;
    }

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
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.container}>
          <ModalHeader
            title="Add Labor"
            onClose={handleCancel}
            closeDisabled={Boolean(activeDropdownId)}
            closeTestID={add_warranty_labor_modal_test_ids.close_button}
            radius={10}
            style={styles.headerBar}
          />
          {/* <View style={styles.header}> */}
          {/*   <Text style={styles.headerText}>Add Labor</Text> */}
          {/*   <Pressable */}
          {/*     onPress={handleCancel} */}
          {/*     disabled={Boolean(activeDropdownId)} */}
          {/*     hitSlop={8} */}
          {/*     // style={styles.closeButton} */}
          {/*     testID={add_warranty_labor_modal_test_ids.close_button} */}
          {/*     accessible={true} */}
          {/*     accessibilityLabel={add_warranty_labor_modal_test_ids.close_button} */}
          {/*   > */}
          {/*     <CloseIcon width={24} height={24} /> */}
          {/*   </Pressable> */}
          {/* </View> */}

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.dropdownSection}>
              <CustomSearchDropdown
                data={technicianList}
                dropDownLabel="Technician"
                isRequired
                isLabelRequired
                placeholder={technicianLoading ? 'Loading...' : 'Select Technician'}
                dropdownNameLabel="name"
                dropdownIdLabel="technician_code"
                value={technician?.name ?? ''}
                onItemSelect={item => {
                  setTechnician(item);
                  setTechnicianError('');
                }}
                onDropDownActive={handleDropdownActive}
                activeDropdownId={activeDropdownId}
                setActiveDropdownId={setActiveDropdownId}
                pointerEvents={Boolean(activeDropdownId)}
                dropdownContainerStyle={{ height: 220, maxHeight: 220 }}
                fieldError={technicianError}
              />
            </View>

            <View style={styles.dimWrapper}>
              <CustomTextInputField
                label="Hours"
                required
                placeholder="Enter Hours"
                value={hours}
                onChangeText={text => {
                  setHours(text.replace(/[^0-9.]/g, ''));
                  setHoursError('');
                }}
                keyboardType="numeric"
                multiline={false}
                errorBorder={!!hoursError}
                editable={!activeDropdownId}
                testID={add_warranty_labor_modal_test_ids.hours_input}
              />

              <CustomTextInputField
                label="Rate"
                required
                placeholder="Enter Rate"
                value={rate}
                onChangeText={text => {
                  setRate(text.replace(/[^0-9.]/g, ''));
                  setRateError('');
                }}
                keyboardType="numeric"
                multiline={false}
                errorBorder={!!rateError}
                editable={!activeDropdownId}
                testID={add_warranty_labor_modal_test_ids.rate_input}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <DynamicButton
              title="Cancel"
              Icon={CloseSVGIcon}
              btnSizeValue={16}
              onPress={handleCancel}
              disabled={Boolean(activeDropdownId)}
              style={styles.cancelButton}
              testID={add_warranty_labor_modal_test_ids.cancel_button}
            />
            <DynamicButton
              title="Save"
              Icon={SaveIcon}
              btnSizeValue={16}
              onPress={handleSave}
              disabled={Boolean(activeDropdownId)}
              style={styles.saveButton}
              testID={add_warranty_labor_modal_test_ids.save_button}
            />
          </View>
        </View>
      </KeyboardAvoidingView>

      {errorModal && (
        <WorkOrderErrorModal
          errorModal={errorModal}
          HandleCloseErrorModal={HandleCloseErrorModal}
          modalErrors={modalErrors}
          onErrorPress={HandleCloseErrorModal}
        />
      )}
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
    padding:10,
    // backgroundColor: Colors.blue7,
    // backgroundColor: Colors.modalHeaderBg,
    // paddingVertical: 14,
    // paddingHorizontal: 16,
  },
  // ModalHeader override: keep the old header's padding, no gap below.
  headerBar: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginBottom: 0,
  },
  headerText: {
    flexShrink: 1,
    color: Colors.black,
    // color: Colors.modalHeaderText,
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
    // padding: 16,
  },
  dropdownSection: {
    padding: 10,
    paddingBottom: 0,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  dimWrapper: {
    padding: 10,
  },
  cancelButton: {
    flex: 1,
    width: undefined,
    paddingHorizontal: 16,
  },
  saveButton: {
    flex: 1,
    width: undefined,
    paddingHorizontal: 16,
  },
});
