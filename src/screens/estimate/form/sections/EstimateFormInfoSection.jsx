import React, {useCallback} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {
  FormCheckbox,
  FormDateTimeInput,
  FormField,
  FormSection,
  FormSelect,
  FormTextInput,
  formColors,
  formTextStyles,
} from '../../../../components/form';
import EstimateFormCustomerFields from './EstimateFormCustomerFields';
import {
  ESTIMATE_CUSTOMER_TYPE,
  ESTIMATE_NAME_MAX_LENGTH,
  estimateFieldKey,
} from '../../estimateConstants';
import {ESTIMATE_REQUIRED_FIELDS} from '../config/estimateValidationRules';
import {create_estimate_test_ids} from '../../../../utils/AutomationTestId';
import {theme} from '../../../../theme';
import {moderateScale, scale} from '../../../../utils/Responsive';
import ListIcon from '../../../../assets/Images/list.svg';
import {useWalkthroughTarget} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {CREATE_ESTIMATE_TOUR_ID} from '../CreateEstimateWalkthrough';

/** One callback ref feeding both the form's field scroll and the page tour. */
const useBothRefs = (fieldRef, tourRef) =>
  useCallback(
    node => {
      fieldRef(node);
      tourRef(node);
    },
    [fieldRef, tourRef],
  );

/**
 * "Info" section, in the Figma "Estimate / Create" order: name, site customer,
 * billing, call type, status, scheduled date / time, description.
 */
const EstimateFormInfoSection = ({
  values,
  billing,
  errors,
  callTypeOptions,
  statusOptions,
  isOptionsLoading,
  registerField,
  setField,
  setCustomerField,
  onPickCustomer,
  onPickAddress,
  onBlurCustomerField,
}) => {
  // Page tour (CreateEstimateWalkthrough) targets.
  const nameRef = useBothRefs(
    registerField(estimateFieldKey.NAME),
    useWalkthroughTarget(CREATE_ESTIMATE_TOUR_ID, 'name'),
  );
  const siteCustomerRef = useBothRefs(
    registerField(estimateFieldKey.customer(ESTIMATE_CUSTOMER_TYPE.SITE, 'customer')),
    useWalkthroughTarget(CREATE_ESTIMATE_TOUR_ID, 'customer'),
  );
  const callTypeRef = useBothRefs(
    registerField(estimateFieldKey.CALL_TYPE),
    useWalkthroughTarget(CREATE_ESTIMATE_TOUR_ID, 'callType'),
  );
  const billingTourRef = useWalkthroughTarget(CREATE_ESTIMATE_TOUR_ID, 'billing');
  const scheduleTourRef = useWalkthroughTarget(CREATE_ESTIMATE_TOUR_ID, 'schedule');

  return (
  <FormSection
    title="Info"
    Icon={ListIcon}
    style={styles.section}
    testID={create_estimate_test_ids.info_section}>
    <FormField
      ref={nameRef}
      label="Estimate Name"
      required={ESTIMATE_REQUIRED_FIELDS.name}>
      <FormTextInput
        value={values.name}
        onChangeText={text => setField(estimateFieldKey.NAME, text)}
        placeholder="Add name"
        maxLength={ESTIMATE_NAME_MAX_LENGTH}
        hasError={!!errors[estimateFieldKey.NAME]}
        testID={create_estimate_test_ids.name}
      />
    </FormField>

    <EstimateFormCustomerFields
      customerType={ESTIMATE_CUSTOMER_TYPE.SITE}
      customerDetails={values[ESTIMATE_CUSTOMER_TYPE.SITE]}
      errors={errors}
      registerField={registerField}
      customerRef={siteCustomerRef}
      onPickCustomer={onPickCustomer}
      onPickAddress={onPickAddress}
      onChangeField={setCustomerField}
      onBlurField={onBlurCustomerField}
    />

    {/* Hugs the checkbox (alignSelf as on its own row) so the tour ring does too. */}
    <View ref={billingTourRef} collapsable={false} style={styles.billingCheckbox}>
      <FormCheckbox
        checked={values.useSiteForBilling}
        onChange={checked => setField('useSiteForBilling', checked)}
        label="Use same details for billing"
        testID={create_estimate_test_ids.same_billing_checkbox}
      />
    </View>

    {/* Figma "Billing" group: 8 above the block, then the usual 4 between fields.
        Hidden while billing mirrors site; a "Same" tag below Date & Time says so. */}
    {!values.useSiteForBilling && (
      <View style={styles.billing}>
        <EstimateFormCustomerFields
          customerType={ESTIMATE_CUSTOMER_TYPE.BILLING}
          customerDetails={billing}
          errors={errors}
          registerField={registerField}
          onPickCustomer={onPickCustomer}
          onPickAddress={onPickAddress}
          onChangeField={setCustomerField}
          onBlurField={onBlurCustomerField}
        />
      </View>
    )}

    <FormField
      ref={callTypeRef}
      label="Call Type"
      labelBold
      required={ESTIMATE_REQUIRED_FIELDS.callTypeId}>
      <FormSelect
        value={values.callTypeId}
        options={callTypeOptions}
        onChange={value => setField(estimateFieldKey.CALL_TYPE, value)}
        placeholder="Select Type"
        searchable
        searchPlaceholder="Search call types"
        isLoading={isOptionsLoading}
        hasError={!!errors[estimateFieldKey.CALL_TYPE]}
        testID={create_estimate_test_ids.call_type}
      />
    </FormField>

    <FormField
      ref={registerField(estimateFieldKey.STATUS)}
      label="Status"
      labelBold
      required={ESTIMATE_REQUIRED_FIELDS.statusId}>
      <FormSelect
        value={values.statusId}
        options={statusOptions}
        onChange={value => setField(estimateFieldKey.STATUS, value)}
        placeholder="Select Status"
        searchable
        searchPlaceholder="Search statuses"
        isLoading={isOptionsLoading}
        hasError={!!errors[estimateFieldKey.STATUS]}
        testID={create_estimate_test_ids.status}
      />
    </FormField>

    {/* Figma "Date&Time": two equal columns, 300 wide. */}
    <View ref={scheduleTourRef} collapsable={false} style={styles.dateTimeRow}>
      <FormField
        ref={registerField(estimateFieldKey.SCHEDULED_DATE)}
        label="Scheduled Date"
        required={ESTIMATE_REQUIRED_FIELDS.scheduledDate}
        style={styles.dateTimeColumn}>
        <FormDateTimeInput
          mode="date"
          value={values.scheduledDate}
          onChange={value => setField(estimateFieldKey.SCHEDULED_DATE, value)}
          hasError={!!errors[estimateFieldKey.SCHEDULED_DATE]}
          testID={create_estimate_test_ids.scheduled_date}
        />
      </FormField>
      <FormField
        ref={registerField(estimateFieldKey.SCHEDULED_TIME)}
        label="Time"
        required={ESTIMATE_REQUIRED_FIELDS.scheduledTime}
        style={styles.dateTimeColumn}>
        <FormDateTimeInput
          mode="time"
          value={values.scheduledTime}
          onChange={value => setField(estimateFieldKey.SCHEDULED_TIME, value)}
          hasError={!!errors[estimateFieldKey.SCHEDULED_TIME]}
          testID={create_estimate_test_ids.scheduled_time}
        />
      </FormField>
    </View>

    {values.useSiteForBilling && (
      <View style={styles.billingSame}>
        <Text style={styles.billingSameLabel}>Billing Details</Text>
        <View
          style={styles.sameTag}
          testID={create_estimate_test_ids.billing_same_tag}
          accessible={true}
          accessibilityLabel={create_estimate_test_ids.billing_same_tag}>
          <Text style={styles.sameTagText}>Same</Text>
        </View>
      </View>
    )}

    <FormField
      ref={registerField(estimateFieldKey.DESCRIPTION)}
      label="Description"
      labelBold
      required={ESTIMATE_REQUIRED_FIELDS.description}>
      <FormTextInput
        value={values.description}
        onChangeText={text => setField(estimateFieldKey.DESCRIPTION, text)}
        placeholder="Add description"
        multiline
        hasError={!!errors[estimateFieldKey.DESCRIPTION]}
        testID={create_estimate_test_ids.description}
      />
    </FormField>
  </FormSection>
  );
};

export default React.memo(EstimateFormInfoSection);

const styles = StyleSheet.create({
  section: {
    paddingBottom: scale(theme.spacing.base),
  },
  billingCheckbox: {
    alignSelf: 'flex-start',
  },
  billing: {
    gap: scale(theme.spacing.xs),
    paddingTop: scale(theme.spacing.xs),
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: scale(theme.spacing.sm),
    width: scale(300),
  },
  dateTimeColumn: {
    flex: 1,
  },
  billingSame: {
    gap: scale(theme.spacing.xs),
    alignItems: 'flex-start',
  },
  billingSameLabel: {
    ...formTextStyles.sub,
    fontFamily: theme.fontFamily.bold,
    color: formColors.label,
  },
  sameTag: {
    paddingHorizontal: scale(theme.spacing.md),
    paddingVertical: scale(theme.spacing.xxs),
    borderWidth: 1,
    borderColor: formColors.border,
    borderRadius: moderateScale(theme.radius.pill),
    backgroundColor: formColors.surface,
  },
  sameTagText: {
    ...formTextStyles.sub,
    fontSize: theme.fontSize.xxs,
    lineHeight: 16,
    color: formColors.value,
  },
});
