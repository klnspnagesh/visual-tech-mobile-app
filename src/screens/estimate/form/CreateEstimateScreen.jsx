import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {KeyboardAwareScrollView} from 'react-native-keyboard-controller';
import {FormScreenHeader, FormScrollContext, useFormFieldScroll} from '../../../components/form';
import MapModal from '../../../components/molecules/MapModal';
import PartsCancelDiscardModal from '../../Parts/modal/PartsCancelDiscardModal';
import WorkOrderErrorModal from '../../workorder/workorder/modals/WorkOrderErrorModal';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {SubNavigation, replaceNavigation} from '../../../navigation/SubNavigation';
import {disableBackButton, enableBackButton} from '../../../utils/BackButtonHandler';
import {saveEstimate, ESTIMATE_SAVE_FAILED_MESSAGE} from '../../../services/EstimateService';
import {generateUuidV32} from '../../../services/Uuid';
import {useLoginDetailsStore} from '../../../store/globalStore';
import toEstimateRequestData from './toEstimateRequestData';
import {storeServerEstimate} from '../data/estimateLocalData';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {theme, useThemeColors} from '../../../theme';
import {scale} from '../../../utils/Responsive';
import {create_estimate_test_ids} from '../../../utils/AutomationTestId';
import EstimateFormInfoSection from './sections/EstimateFormInfoSection';
import EstimateFormAdditionalFieldsSection from './sections/EstimateFormAdditionalFieldsSection';
import useCreateEstimateState from './hooks/useCreateEstimateState';
import useCreateEstimateOptions from './hooks/useCreateEstimateOptions';
import useAddressMapPicker from './hooks/useAddressMapPicker';
import validateCreateEstimate, {getCustomerFieldError} from './validateCreateEstimate';
import usePhoneRegion from '../../../Hooks/usePhoneRegion';
import {formatPhone, isBlank} from '../../../utils/formValidators';
import {EMPTY_ESTIMATE, CREATE_ESTIMATE_MODE, estimateFieldKey} from '../estimateConstants';
import {getAdditionalFieldDefaults} from './config/estimateAdditionalFields';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import {
  useWalkthroughScroller,
  useWalkthroughTarget,
} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {CREATE_ESTIMATE_TOUR_ID, CREATE_ESTIMATE_WALKTHROUGH_STEPS} from './CreateEstimateWalkthrough';

const TITLES = {
  [CREATE_ESTIMATE_MODE.CREATE]: 'Create Estimate',
  [CREATE_ESTIMATE_MODE.EDIT]: 'Edit Estimate',
};

/**
 * Create / edit estimate.
 *
 * route.params:
 *   mode:          CREATE_ESTIMATE_MODE.CREATE (default) | CREATE_ESTIMATE_MODE.EDIT
 *   estimateId:    server estimate_id when editing
 *   initialValues: form values to start from when editing (toEstimateFormValues)
 *   uuid:          the estimate's uuid_id when editing, kept on save
 */
const CreateEstimateScreen = ({route, navigation}) => {
  const themeColors = useThemeColors();
  const mode = route?.params?.mode ?? CREATE_ESTIMATE_MODE.CREATE;
  const estimateId = mode === CREATE_ESTIMATE_MODE.EDIT ? route?.params?.estimateId ?? 0 : 0;
  // An edit keeps the estimate's own uuid; a new estimate gets one at save
  const editUuid = mode === CREATE_ESTIMATE_MODE.EDIT ? route?.params?.uuid : undefined;

  const isConnected = useIsConnected();
  const phoneRegion = usePhoneRegion();
  const {
    callTypeOptions,
    statusOptions,
    additionalFields,
    browseOptions,
    isLoading: isOptionsLoading,
  } = useCreateEstimateOptions(mode, route?.params?.initialValues?.statusId);

  // Fixed for the life of the screen; additional fields start at their defaults.
  const [initialValues] = useState(
    () =>
      route?.params?.initialValues ?? {
        ...EMPTY_ESTIMATE,
        additionalFields: getAdditionalFieldDefaults(additionalFields),
      },
  );
  const initialValuesRef = useRef(initialValues);

  const {
    values,
    billing,
    errors,
    setErrors,
    setFieldError,
    isDirty,
    setField,
    setCustomerField,
    applyCustomer,
    setAddress,
    setAdditionalField,
  } = useCreateEstimateState(initialValuesRef.current);
  const formScroll = useFormFieldScroll();
  const {scrollRef, contentRef, registerField, scrollToField} = formScroll;

  // Page tour: the header here, the fields in the sections (inside this scroll
  // view, which the tour scrolls to reach them).
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(CREATE_ESTIMATE_TOUR_ID, scrollRef, tourScrollYRef);
  const headerTourRef = useWalkthroughTarget(CREATE_ESTIMATE_TOUR_ID, 'header');
  const handleTourScroll = useCallback(event => {
    tourScrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  // Lets stable callbacks read the latest values without re-creating on
  // every keystroke (which would re-render every memoised section).
  const valuesRef = useRef(values);
  valuesRef.current = values;

  // ---------- address via map ----------
  const addressCustomerTypeRef = useRef(null);
  const addressPicker = useAddressMapPicker(
    useCallback(details => setAddress(addressCustomerTypeRef.current, details), [setAddress]),
  );
  const openAddressPicker = addressPicker.open;
  const handlePickAddress = useCallback(
    customerType => {
      addressCustomerTypeRef.current = customerType;
      openAddressPicker(valuesRef.current[customerType]?.addressDetails);
    },
    [openAddressPicker],
  );

  // ---------- customer picker (shared AllCustomers screen) ----------
  const handlePickCustomer = useCallback(
    customerType => {
      SubNavigation({
        to: Strings.ALL_CUSTOMERS,
        params: {
          getUserFromStorage: customer => applyCustomer(customerType, customer),
          IsConnected: isConnected,
        },
        navigation,
      });
    },
    [applyCustomer, isConnected, navigation],
  );

  // ---------- leaving with unsaved changes ----------
  // Covers the close icon, Android back and the iOS swipe alike.
  const [pendingLeaveAction, setPendingLeaveAction] = useState(null);
  const leaveConfirmedRef = useRef(false);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', event => {
        if (!isDirty || leaveConfirmedRef.current) {
          return;
        }
        event.preventDefault();
        setPendingLeaveAction(event.data.action);
      }),
    [navigation, isDirty],
  );

  const handleDiscard = useCallback(() => {
    const action = pendingLeaveAction;
    setPendingLeaveAction(null);
    leaveConfirmedRef.current = true;
    navigation.dispatch(action);
  }, [navigation, pendingLeaveAction]);

  const handleClose = useCallback(() => navigation.goBack(), [navigation]);

  // ---------- on-blur format check (same as CustomerCreation) ----------
  // Leaving telephone / email flags a bad format right away; blanks wait for
  // Save. A valid phone is reformatted to the national format.
  const handleCustomerFieldBlur = useCallback(
    (customerType, field) => {
      const value = valuesRef.current[customerType]?.[field];
      if (isBlank(value)) {
        return;
      }
      const error = getCustomerFieldError(customerType, field, value, phoneRegion);
      setFieldError(estimateFieldKey.customer(customerType, field), error?.inline);
      if (!error && field === 'telephone') {
        const formatted = formatPhone(value, phoneRegion);
        if (formatted !== value) {
          setCustomerField(customerType, field, formatted);
        }
      }
    },
    [phoneRegion, setFieldError, setCustomerField],
  );

  // ---------- validation errors (same modal + scroll as CreateWorkOrderUi) ----------
  const [errorMessages, setErrorMessages] = useState([]);
  const fieldKeyByMessage = useMemo(
    () => Object.fromEntries(errorMessages.map(({message, fieldKey}) => [message, fieldKey])),
    [errorMessages],
  );

  const closeErrorModal = useCallback(() => setErrorMessages([]), []);
  const handleErrorPress = useCallback(
    message => {
      closeErrorModal();
      const fieldKey = fieldKeyByMessage[message];
      if (fieldKey) {
        scrollToField(fieldKey);
      }
    },
    [closeErrorModal, fieldKeyByMessage, scrollToField],
  );

  // ---------- save ----------
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const handleSave = useCallback(async () => {
    if (isSavingRef.current) {
      return;
    }
    const current = valuesRef.current;
    // A throw here would end the async handler silently and Save would look dead.
    let validation;
    try {
      validation = validateCreateEstimate({values: current, additionalFields, phoneRegion});
    } catch (error) {
      console.error('Error validating estimate:', error);
      Alert.alert('Error', ESTIMATE_SAVE_FAILED_MESSAGE);
      return;
    }
    setErrors(validation.errors);
    if (validation.messages.length > 0) {
      setErrorMessages(validation.messages);
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);
    disableBackButton(navigation);
    let result;
    try {
      const uuid = editUuid || (await generateUuidV32());
      const data = toEstimateRequestData({
        values: current,
        callType: callTypeOptions.find(option => option.value === current.callTypeId)?.raw,
        status: statusOptions.find(option => option.value === current.statusId)?.raw,
        additionalFields,
        estimateId,
        uuid,
        userId: useLoginDetailsStore.getState()?.[Strings.USER_ID],
      });
      result = await saveEstimate({data, uuid});
      console.log(result, '/CommonIntegrations/Estimate/CommonIntegrations/Estimate/CommonIntegrations/Estimate');
      if (result?.success && result.data) {
        // Same as work orders: write the server copy locally so the list
        // shows it straight away. The server save already succeeded, so a
        // local failure is logged, not shown as a save error.
        await storeServerEstimate(result.data).catch(error =>
          console.error('Error storing saved estimate locally:', error),
        );
      }
    } catch (error) {
      console.error('Error saving estimate:', error);
      result = {success: false, message: ESTIMATE_SAVE_FAILED_MESSAGE};
    } finally {
      enableBackButton(navigation);
      isSavingRef.current = false;
      setIsSaving(false);
    }

    if (result?.success) {
      // Runs after `finally`, so the back-button lock is already released, and
      // leaveConfirmedRef stops the unsaved-changes guard from blocking.
      leaveConfirmedRef.current = true;
      const savedEstimateId = result.data?.estimate_id;
      if (savedEstimateId != null && mode !== CREATE_ESTIMATE_MODE.EDIT) {
        // Replace (not push) the form, so back from Details goes to the list.
        // An edit was opened from that Details screen: back to it (goBack below).
        replaceNavigation({
          to: Strings.ESTIMATE_DETAILS,
          params: {estimateId: savedEstimateId, screen: Strings.DETAILS},
          navigation,
        });
      } else {
        navigation.goBack();
      }
    } else {
      Alert.alert('Error', result?.message || ESTIMATE_SAVE_FAILED_MESSAGE);
    }
  }, [
    estimateId,
    editUuid,
    mode,
    navigation,
    additionalFields,
    phoneRegion,
    callTypeOptions,
    statusOptions,
    setErrors,
  ]);

  return (
    // App.tsx already insets top/left/right for every screen; only the bottom
    // (home indicator / gesture bar) is left to the screen.
    // SafeAreaView is not a body-colour wrapper: painted here, or a dark body
    // leaves the screen white under body-coloured text.
    <SafeAreaView style={[styles.screen, {backgroundColor: themeColors.body}]} edges={['bottom']}>
      <View ref={headerTourRef} collapsable={false}>
        <FormScreenHeader
          title={TITLES[mode]}
          onClose={handleClose}
          onSave={handleSave}
          isSaving={isSaving}
          closeTestID={create_estimate_test_ids.close_button}
          saveTestID={create_estimate_test_ids.save_button}
        />
      </View>

      {/* Lets dropdowns scroll themselves to the top when opened. */}
      <FormScrollContext.Provider value={formScroll}>
      <KeyboardAwareScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        bottomOffset={scale(theme.spacing.base)}
        onScroll={handleTourScroll}
        contentContainerStyle={styles.content}>
        <View ref={contentRef} collapsable={false} style={styles.sections}>
          <EstimateFormInfoSection
            values={values}
            billing={billing}
            errors={errors}
            callTypeOptions={callTypeOptions}
            statusOptions={statusOptions}
            isOptionsLoading={isOptionsLoading}
            registerField={registerField}
            setField={setField}
            setCustomerField={setCustomerField}
            onPickCustomer={handlePickCustomer}
            onPickAddress={handlePickAddress}
            onBlurCustomerField={handleCustomerFieldBlur}
          />
          <EstimateFormAdditionalFieldsSection
            fields={additionalFields}
            browseOptions={browseOptions}
            values={values.additionalFields}
            errors={errors}
            registerField={registerField}
            onChange={setAdditionalField}
          />
        </View>
      </KeyboardAwareScrollView>
      </FormScrollContext.Provider>

      {addressPicker.isVisible && (
        <MapModal
          visible={addressPicker.isVisible}
          location={addressPicker.location}
          onMapSave={addressPicker.save}
          onClose={addressPicker.close}
        />
      )}

      {errorMessages.length > 0 && (
        <WorkOrderErrorModal
          errorModal={errorMessages.length > 0}
          HandleCloseErrorModal={closeErrorModal}
          modalErrors={errorMessages.map(({message}) => message)}
          onErrorPress={handleErrorPress}
        />
      )}

      {pendingLeaveAction && (
        <PartsCancelDiscardModal
          visible={!!pendingLeaveAction}
          onDiscard={handleDiscard}
          onCancel={() => setPendingLeaveAction(null)}
        />
      )}

      <Walkthrough
        tourId={CREATE_ESTIMATE_TOUR_ID}
        steps={CREATE_ESTIMATE_WALKTHROUGH_STEPS}
        ready={!isOptionsLoading}
      />
    </SafeAreaView>
  );
};

export default CreateEstimateScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingTop: scale(theme.spacing.md),
  },
  content: {
    // Figma "Spacer": room to scroll the last field clear of the home indicator.
    paddingBottom: scale(100),
  },
  sections: {
    gap: scale(theme.spacing.xs),
  },
});
