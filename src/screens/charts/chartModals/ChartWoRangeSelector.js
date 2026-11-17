import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import {theme} from '../../../theme';
import {scale} from '../../../utils/Responsive';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CancelIcon from '../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import Colors from '../../../utils/Colors';
import MultiSelectDropDown from '../../../components/MultiSelectDropDown';
import CustomSearchDropdown from '../../../components/CustomSearchDropdown';
import {charts_test_ids} from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const ChartWoRangeSelector = ({
  visible,
  fromWo,
  toWo,
  selectedWos = [],
  workOrders = [],
  onApply,
  onClose,
  fontSize,
}) => {
  const [localFromWo, setLocalFromWo] = useState(fromWo ?? '');
  const [localToWo, setLocalToWo] = useState(toWo ?? '');
  const [localSelectedWos, setLocalSelectedWos] = useState(selectedWos ?? []);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [resetKey, setResetKey] = useState(0);
  const [fromWoError, setFromWoError] = useState(null);
  const [toWoError, setToWoError] = useState(null);
  const [pendingWoCount, setPendingWoCount] = useState(0);
  const uniqueWorkOrders = useMemo(() => {
    const seen = new Set();
    return workOrders
      .filter(item => {
        if (!item?.work_order_id || seen.has(item.work_order_id)) return false;
        seen.add(item.work_order_id);
        return true;
      })
      .map(item => ({...item, wo_number: String(item.work_order_id)}));
  }, [workOrders]);

  const matchWos = useCallback((wos) => {
    if (!wos?.length) return [];
    return wos.map(sw =>
      uniqueWorkOrders.find(u => String(u.work_order_id) === String(sw.work_order_id)) ?? sw
    );
  }, [uniqueWorkOrders]);

  useEffect(() => {
    if (!visible) return;
    setLocalFromWo(fromWo ?? '');
    setLocalToWo(toWo ?? '');
    setLocalSelectedWos(matchWos(selectedWos));
    setResetKey(k => k + 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleReset = useCallback(() => {
    setLocalFromWo('');
    setLocalToWo('');
    setLocalSelectedWos([]);
    setPendingWoCount(0);
    setResetKey(k => k + 1);
    setFromWoError(null);
    setToWoError(null);
  }, []);

  const handleClose = useCallback(() => {
    setLocalFromWo(fromWo ?? '');
    setLocalToWo(toWo ?? '');
    setLocalSelectedWos(matchWos(selectedWos));
    setFromWoError(null);
    setToWoError(null);
    onClose();
  }, [onClose, fromWo, toWo, selectedWos, matchWos]);

  const handleSave = useCallback(() => {
    if (localSelectedWos.length === 0) {
      const missingFrom = !localFromWo;
      const missingTo = !localToWo;
      if (missingFrom && !missingTo) {
        setFromWoError('Select a value in From Work Order field.');
        setToWoError(null);
        return;
      }
      if (!missingFrom && missingTo) {
        setToWoError('Select a value in To Work Order field.');
        setFromWoError(null);
        return;
      }
    }
    setFromWoError(null);
    setToWoError(null);
    onApply({
      fromWo: localFromWo,
      toWo: localToWo,
      selectedWos: localSelectedWos,
    });
  }, [onApply, localFromWo, localToWo, localSelectedWos]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          {/* Header */}
          {/* <View style={styles.header}> */}
            {/* <Text style={styles.headerTitle(fontSize)}> */}
              {/* Work Order Range Selection */}
            {/* </Text> */}
            {/* <Pressable */}
              {/* testID={charts_test_ids.chart_wo_selector_close} */}
              {/* accessible={true} */}
              {/* accessibilityLabel={charts_test_ids.chart_wo_selector_close} */}
              {/* onPress={handleClose} hitSlop={8}> */}
              {/* <CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} /> */}
            {/* </Pressable> */}
          {/* </View> */}
          <ModalHeader
            title="Work Order Range Selection"
            numberOfLines={2}
            onClose={handleClose}
            closeTestID={charts_test_ids.chart_wo_selector_close}
            closeIcon={
              <CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} />
            }
            radius={12}
            style={styles.modalHeaderBar}
          />

          {/* Body */}
          <View style={styles.body}>
            {/* From / To WO inputs */}
            <ScrollView contentContainerStyle={styles.woRow} style={{ }}>
              <View style={[styles.woCol, (localSelectedWos.length > 0 || pendingWoCount > 0) && styles.woColDisabled]}>
                <Text style={styles.fieldLabel(fontSize)}>From Work Order #</Text>
                <CustomSearchDropdown
                  key={`from-${resetKey}`}
                  data={uniqueWorkOrders}
                  dropDownLabel="fromWorkOrder"
                  dropdownIdLabel="work_order_id"
                  dropdownNameLabel="work_order_id"
                  placeholder="Search WO #"
                  value={localFromWo}
                  onItemSelect={item => { setLocalFromWo(String(item?.work_order_id ?? '')); setFromWoError(null); }}
                  activeDropdownId={activeDropdownId}
                  setActiveDropdownId={setActiveDropdownId}
                  onDropDownActive={setActiveDropdownId}
                  isLabelRequired={false}
                  preferancesVisibilty={true}
                  heightHandlerValues={{ spaceBelow:200 }}
                  disabledIds={localToWo ? [localToWo] : []}
                  isDisabled={localSelectedWos.length > 0 || pendingWoCount > 0}
                />
                {fromWoError ? <Text style={styles.errorText(fontSize)}>{fromWoError}</Text> : null}
              </View>

              <View style={[styles.woCol, (localSelectedWos.length > 0 || pendingWoCount > 0) && styles.woColDisabled]}>
                <Text style={styles.fieldLabel(fontSize)}>To Work Order #</Text>
                <CustomSearchDropdown
                  key={`to-${resetKey}`}
                  data={uniqueWorkOrders}
                  dropDownLabel="toWorkOrder"
                  dropdownIdLabel="work_order_id"
                  dropdownNameLabel="wo_number"
                  placeholder="Search WO #"
                  value={localToWo}
                  onItemSelect={item => { setLocalToWo(String(item?.work_order_id ?? '')); setToWoError(null); }}
                  activeDropdownId={activeDropdownId}
                  setActiveDropdownId={setActiveDropdownId}
                  onDropDownActive={setActiveDropdownId}
                  isLabelRequired={false}
                  preferancesVisibilty={true}
                  disabledIds={localFromWo ? [localFromWo] : []}
                  isDisabled={localSelectedWos.length > 0 || pendingWoCount > 0}
                />
                {toWoError ? <Text style={styles.errorText(fontSize)}>{toWoError}</Text> : null}
              </View>
            </ScrollView>

            {/* Specific WO multi-select */}
           <Text style={styles.fieldLabel(fontSize)}>
              Or Select specific work orders
            </Text>
            <MultiSelectDropDown
              key={resetKey}
              data={uniqueWorkOrders}
              dropdownIdLabel="work_order_id"
              dropdownNameLabel="wo_number"
              dropDownLabel="Select Specific Workorders"
              placeholder="Please select specific workorders"
              value={localSelectedWos}
              onItemSelect={items => {
                setLocalSelectedWos(items);
                setPendingWoCount(items.length);
                if (items.length > 0) {
                  setLocalFromWo('');
                  setLocalToWo('');
                }
              }}
              onPendingSelectionChange={items => setPendingWoCount(items.length)}
              activeDropdownId={activeDropdownId}
              setActiveDropdownId={setActiveDropdownId}
              onDropDownActive={setActiveDropdownId}
              preferancesVisibilty={true}
              isDisabled={!!(localFromWo || localToWo)}
            /> 
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Pressable
              testID={charts_test_ids.chart_wo_selector_reset}
              accessible={true}
              accessibilityLabel={charts_test_ids.chart_wo_selector_reset}
              style={styles.resetBtn} onPress={handleReset}>
              <Text style={styles.resetText(fontSize)}>Reset</Text>
              <MaterialIcons name="refresh" size={theme.iconSize.xs} color={Colors.blue7} />
            </Pressable>

            <View style={styles.footerRight}>
              <Pressable
                testID={charts_test_ids.chart_wo_selector_cancel}
                accessible={true}
                accessibilityLabel={charts_test_ids.chart_wo_selector_cancel}
                style={styles.cancelBtn} onPress={handleClose}>
                <Text style={styles.cancelText(fontSize)}>Cancel</Text>
                <CancelIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
              </Pressable>
              <Pressable
                testID={charts_test_ids.chart_wo_selector_save}
                accessible={true}
                accessibilityLabel={charts_test_ids.chart_wo_selector_save}
                style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveText(fontSize)}>Save</Text>
                <SaveIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default ChartWoRangeSelector;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    width: '88%',
    maxWidth: 420,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.gray5,
    // backgroundColor: Colors.modalHeaderBg,
  },
  modalHeaderBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 0,
  },
  headerTitle: fontSize => ({
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.lg,
    color: Colors.black,
    // color: Colors.modalHeaderText,
  }),
  body: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  woRow: {
    flexDirection: 'row',
    flexGrow:1,
    gap: 12,
    marginBottom: 14,
  },
  woCol: {
    flex: 1,
  },
  woColDisabled: {
    opacity: 0.4,
  },
  fieldLabel: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray10,
    marginBottom: 4,
  }),
  errorText: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.red,
    marginTop: 4,
  }),
  orLabel: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xxs,
    color: Colors.gray10,
    marginBottom: 6,
  }),
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  resetText: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
  }),
  footerRight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: scale(6),
    borderRadius: 6,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: Colors.gray4,
  },
  cancelText: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.black2,
  }),
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: scale(6),
    borderRadius: 6,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: Colors.gray4,
    paddingHorizontal: scale(10),
  },
  saveText: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.black2,
  }),
});
