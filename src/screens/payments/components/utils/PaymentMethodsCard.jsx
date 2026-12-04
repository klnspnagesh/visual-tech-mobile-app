import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, Platform } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import Colors from '../../../../utils/Colors';
import { theme } from '../../../../theme';
import DynamicButton from '../../../../components/DynamicButton';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import { showKeyboardDone, hideKeyboardDone } from '../../../../components/KeyboardDoneOverlay';
import { useRolePermission, useRolePermissionsReady } from '../../../../utils/rolePermissions';
import FortisCardForm from '../gateway/FortisCardForm';
import PayPalButtonsPanel from '../gateway/PayPalButtonsPanel';
import PayraCheckoutPanel from '../gateway/PayraCheckoutPanel';
import PaymentGatewayLogo from '../gateway/PaymentGatewayLogo';
import {
  getWorkOrderPaymentContext,
  getPaymentIntegrations,
  getPayPalConfig,
  getPayraConfig,
  createTransactionIntention,
  createCardIntention,
  chargeStoredCard,
  recordCardTransaction,
  saveContactCard,
  markPayPalOrderRecorded,
  markPayraCheckoutRecorded,
} from '../../../../services/PaymentGatewayService';
import { renameText } from '../../../../Hooks/usePageNames';

const COLLECTABLE_CATEGORIES = ['card', 'cash', 'check'];

// Payment gateway certification is still pending: after choosing Done (fromDone), card / PayPal /
// Venmo / Payra are shown dimmed and disabled, so only Cash or Check can be collected.
// Set to false once the gateways are live.
const GATEWAY_PAYMENTS_PENDING = true;

const HOSTED_CHECKOUT = {
  paypal: { loadConfig: getPayPalConfig, title: 'PayPal' },
  payra: { loadConfig: getPayraConfig, title: 'Payra' },
};

const METHOD_TYPE_LABELS = { card: 'Credit Card', cash: 'Cash', check: 'Check' };

const labelForCategory = (types, category) =>
  types.find(type => type.category === category)?.name ?? METHOD_TYPE_LABELS[category] ?? category;

const methodOptionsFrom = types =>
  COLLECTABLE_CATEGORIES.filter(category => types.some(type => type.category === category)).map(
    category => ({
      key: category,
      label: labelForCategory(types, category),
    }),
  );

const withCardNo = (label, cardNo) => (cardNo ? `${label} ${cardNo}` : label);

const codeForCategory = (types, category) => types.find(type => type.category === category)?.code ?? null;

const codeForCard = (types, accountType) => {
  const brand = String(accountType ?? '').toLowerCase();
  const match =
    types.find(type => brand && type.gateway_account_type === brand) ??
    types.find(type => type.category === 'card');
  return match?.code ?? '';
};

const fortisRecord = result => result?.data ?? result ?? {};

const cardLabel = card => `${card?.card_type || 'Card'} ****${card?.last_four ?? ''}`;

const toSavedMethod = card => ({
  id: card.token_id,
  tokenId: card.token_id,
  label: card.nickname ? `${cardLabel(card)} (${card.nickname})` : cardLabel(card),
  holderName: card.name_on_card || card.contact_name || '',
});

const formatAmount = n => `$ ${(Number(n) || 0).toFixed(2)}`;
const toAmount = value => parseFloat(String(value).replace(/[$,]/g, '')) || 0;

const PaymentMethodsCard = ({
  // The ERP's internal work order id — used for the payment context lookup and PayPal/Payra order
  // creation. Distinct from orderNumber (the human-facing "Work Order #", i.e. the interface number)
  // used to tag Fortis card transactions, same split as visual-tech-web's workOrderId/
  // workOrderInterfaceNumber.
  workOrderId,
  orderNumber,
  currentAmount,
  amountError = '',
  checkError = '',
  disabled = false,
  onCashCheckDetailsChange,
  onGatewayPaymentComplete,
  // True only when opened from the labour Done status (completeDoneOnPayment).
  fromDone = false,
  onMethodTypeChange,
}) => {
  const gatewaysLocked = GATEWAY_PAYMENTS_PENDING && fromDone;
  const permissionsReady = useRolePermissionsReady();
  const chargeCardPermission = useRolePermission('workOrders.details.paymentCollection.collect');
  const saveCardPermission = useRolePermission('customers.details.creditCard.create');
  const canChargeCard = permissionsReady && chargeCardPermission;
  const canSaveCard = permissionsReady && saveCardPermission;

  const [expanded, setExpanded] = useState(true);
  const [contextLoading, setContextLoading] = useState(false);
  const [contextError, setContextError] = useState('');
  const [paymentContext, setPaymentContext] = useState(null);
  const [paymentIntegrations, setPaymentIntegrations] = useState([]);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [selectedMethodType, setSelectedMethodType] = useState(null);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [checkNo, setCheckNo] = useState('');
  const [checkDate, setCheckDate] = useState(moment().format('MM/DD/YYYY'));
  const [storeNewCard, setStoreNewCard] = useState(false);
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [cardChargeOpen, setCardChargeOpen] = useState(false);
  const [cardError, setCardError] = useState('');
  const [storedCharging, setStoredCharging] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);
  const [hostedConfig, setHostedConfig] = useState(null);

  const amount = toAmount(currentAmount);

  const methodTypes = useMemo(() => paymentContext?.method_types ?? [], [paymentContext]);
  const methodOptions = useMemo(() => methodOptionsFrom(methodTypes), [methodTypes]);
  const savedMethods = useMemo(
    () => (paymentContext?.cards ?? []).map(toSavedMethod),
    [paymentContext],
  );
  const savedMethod = savedMethods.find(m => m.id === selectedCardId) ?? savedMethods[0] ?? null;
  const contactInterfaceNumber =
    paymentContext?.work_order?.contact_interface_number ??
    paymentContext?.customer?.contact_interface_number ??
    null;
  const customerInterfaceNumber = paymentContext?.customer?.interface_number ?? null;
  const canStoreCard = canSaveCard && !!contactInterfaceNumber;

  const refreshPaymentContext = useCallback(async () => {
    const res = await getWorkOrderPaymentContext(workOrderId);
    if (res.ok) setPaymentContext(res.data);
    return res;
  }, [workOrderId]);

  useEffect(() => {
    if (!workOrderId) {
      setPaymentContext(null);
      setContextError(renameText('No work order reference — cannot load payment details.'));
      return;
    }
    let cancelled = false;
    setContextLoading(true);
    setContextError('');
    setSelectedMethodType(null);
    setSelectedCardId(null);
    setPaymentDone(false);
    (async () => {
      const [res, integrations] = await Promise.all([
        getWorkOrderPaymentContext(workOrderId),
        getPaymentIntegrations(),
      ]);
      if (cancelled) return;
      const connected = integrations.ok ? integrations.data?.integrations ?? [] : [];
      setPaymentIntegrations(connected);
      setSelectedProvider(
        connected.find(integration => integration.provider === 'paypal')?.provider ??
          connected[0]?.provider ??
          null,
      );
      setContextLoading(false);
      setPaymentContext(res.ok ? res.data : null);
      setContextError(res.ok ? '' : res.reason);
    })();
    return () => {
      cancelled = true;
    };
  }, [workOrderId]);

  useEffect(() => {
    if (contextLoading || contextError || selectedMethodType) return;
    if (gatewaysLocked) {
      // Only Cash / Check can be collected until the gateways are certified.
      const offline = methodOptions.find(option => option.key !== 'card');
      if (offline) setSelectedMethodType(offline.key);
      return;
    }
    if (methodOptions.length > 0) {
      setSelectedMethodType(methodOptions.some(option => option.key === 'card') ? 'card' : methodOptions[0].key);
      return;
    }
    // The ERP didn't return its own cash/check/card method-type codes (or none of them matched the
    // categories mobile expects) — a connected gateway integration is still enough to drive a
    // card/PayPal/Payra charge, so don't block the whole panel on that list being empty.
    if (paymentIntegrations.length > 0) setSelectedMethodType('card');
  }, [contextLoading, contextError, selectedMethodType, methodOptions, paymentIntegrations, gatewaysLocked]);

  useEffect(() => {
    onMethodTypeChange?.(selectedMethodType);
  }, [selectedMethodType, onMethodTypeChange]);

  useEffect(() => {
    const loader = HOSTED_CHECKOUT[selectedProvider];
    if (!canChargeCard || !loader) {
      setHostedConfig(null);
      return undefined;
    }
    let cancelled = false;
    setHostedConfig(null);
    (async () => {
      const res = await loader.loadConfig();
      if (cancelled) return;
      setHostedConfig(res.ok ? res.data : { configured: false, message: res.reason });
    })();
    return () => {
      cancelled = true;
    };
  }, [canChargeCard, selectedProvider]);

  useEffect(() => {
    if (selectedMethodType === 'check') {
      onCashCheckDetailsChange?.({
        methodType: 'check',
        payMethodCode: codeForCategory(methodTypes, 'check'),
        methodLabel: labelForCategory(methodTypes, 'check'),
        checkNo,
        checkDate,
      });
    } else if (selectedMethodType === 'cash') {
      onCashCheckDetailsChange?.({
        methodType: 'cash',
        payMethodCode: codeForCategory(methodTypes, 'cash'),
        methodLabel: labelForCategory(methodTypes, 'cash'),
      });
    }
  }, [selectedMethodType, checkNo, checkDate, methodTypes, onCashCheckDetailsChange]);

  const loadChargeIntention = useCallback(
    () => createTransactionIntention({ action: 'sale', amount, saveAccount: storeNewCard, provider: selectedProvider }),
    [amount, storeNewCard, selectedProvider],
  );
  const loadSaveCardIntention = useCallback(
    () => createCardIntention(selectedProvider),
    [selectedProvider],
  );

  const storeCardOnContact = async tokenId => {
    const res = await saveContactCard(contactInterfaceNumber, { token_id: tokenId }, selectedProvider);
    if (res.ok) {
      await refreshPaymentContext();
      setSelectedCardId(tokenId);
    }
    return res;
  };

  const recordCardPayment = async (result, chargeAmount, tokenId = null) => {
    const transaction = fortisRecord(result);
    const fields = {
      PayMethod: String(codeForCard(methodTypes, transaction.account_type)),
      CCName: transaction.account_holder_name ?? '',
      CardNo: transaction.last_four ? `****${transaction.last_four}` : '',
      CCAcctType: transaction.account_type ?? '',
      CCZip: transaction.billing_address?.postal_code ?? '',
      AuthNo: transaction.auth_code ?? '',
      CCOriginalTransID: transaction.id ?? '',
      CCCustNum: transaction.saved_account?.id ?? tokenId ?? '',
      ApprovalDate: moment().format('MM/DD/YYYY'),
    };
    setPaymentDone(true);
    onGatewayPaymentComplete?.(fields, chargeAmount, {
      methodLabel: withCardNo(transaction.account_type || labelForCategory(methodTypes, 'card'), fields.CardNo),
    });
  };

  const handleCardCharged = async result => {
    const transactionId = fortisRecord(result)?.id;
    if (transactionId)
      await recordCardTransaction({
        transactionId,
        orderNumber: orderNumber ?? null,
        contactInterfaceNumber,
        customerInterfaceNumber,
        provider: selectedProvider,
      });
    const newTokenId = fortisRecord(result)?.saved_account?.id;
    if (storeNewCard && newTokenId && contactInterfaceNumber) {
      const stored = await storeCardOnContact(newTokenId);
      if (!stored.ok) {
        setCardError(`Charged, but the card could not be stored: ${stored.reason}`);
      }
    }
    setCardChargeOpen(false);
    await recordCardPayment(result, amount);
  };

  const handleCardSaved = async result => {
    const saved = fortisRecord(result)?.saved_account;
    setAddCardOpen(false);
    if (!saved?.id || !contactInterfaceNumber) return;
    const res = await storeCardOnContact(saved.id);
    if (!res.ok) setCardError(res.reason);
  };

  const handleStoredCharge = async () => {
    if (!savedMethod || storedCharging || paymentDone || amountBlocked) return;
    setCardError('');
    setStoredCharging(true);
    const res = await chargeStoredCard({
      tokenId: savedMethod.tokenId,
      amount,
      orderNumber: orderNumber ?? null,
      contactInterfaceNumber,
      customerInterfaceNumber,
      provider: selectedProvider,
    });
    setStoredCharging(false);
    if (!res.ok) {
      setCardError(res.reason);
      return;
    }
    await recordCardPayment(res.data, amount, savedMethod.tokenId);
  };

  const handlePayPalDone = capture => {
    setPaymentDone(true);
    const cardNo = capture?.last_four ? `****${capture.last_four}` : '';
    const fundingSource = capture?.funding_source && capture.funding_source !== 'paypal' ? capture.funding_source : '';
    onGatewayPaymentComplete?.(
      {
        PayMethod: String(codeForCategory(methodTypes, 'card') ?? ''),
        CCName: capture?.payer_name ?? '',
        CardNo: cardNo,
        CCAcctType: capture?.card_brand || capture?.funding_source || '',
        AuthNo: capture?.capture_id ?? '',
        CCOriginalTransID: capture?.order_id ?? '',
        ApprovalDate: moment().format('MM/DD/YYYY'),
      },
      Number(capture?.amount) || amount,
      {
        methodLabel: withCardNo(
          [HOSTED_CHECKOUT.paypal.title, capture?.card_brand || fundingSource].filter(Boolean).join(' · '),
          cardNo,
        ),
        payerEmail: capture?.payer_email ?? '',
        markRecorded: capture?.order_id ? () => markPayPalOrderRecorded(capture.order_id) : null,
      },
    );
  };

  const handlePayraDone = checkout => {
    setPaymentDone(true);
    const cardNo = checkout?.last_four ? `****${checkout.last_four}` : '';
    onGatewayPaymentComplete?.(
      {
        PayMethod: String(codeForCard(methodTypes, checkout?.card_brand)),
        CardNo: cardNo,
        CCAcctType: checkout?.card_brand ?? '',
        AuthNo: checkout?.payment_id ?? '',
        CCOriginalTransID: checkout?.session_id ?? '',
        ApprovalDate: moment().format('MM/DD/YYYY'),
      },
      Number(checkout?.amount) || amount,
      {
        methodLabel: withCardNo(
          [HOSTED_CHECKOUT.payra.title, checkout?.card_brand].filter(Boolean).join(' · '),
          cardNo,
        ),
        markRecorded: checkout?.session_id ? () => markPayraCheckoutRecorded(checkout.session_id) : null,
      },
    );
  };

  const amountBlocked = !!amountError || amount <= 0;
  const blockedReason = paymentDone
    ? 'Payment already taken. Do not collect it again.'
    : amountBlocked
      ? amountError || 'Enter a deposit amount first.'
      : null;

  const renderGatewayPicker = () =>
    paymentIntegrations.length > 1 && (
      <View style={styles.gatewayRow}>
        {paymentIntegrations.map(integration => {
          const isSelected = !gatewaysLocked && selectedProvider === integration.provider;
          return (
            <Pressable
              key={integration.third_party_id ?? integration.provider}
              style={[
                styles.gatewayOption,
                isSelected && styles.gatewayOptionSelected,
                gatewaysLocked && styles.optionUnavailable,
              ]}
              disabled={gatewaysLocked}
              accessibilityState={{ disabled: gatewaysLocked }}
              onPress={() => {
                setSelectedProvider(integration.provider);
                setCardError('');
                setCardChargeOpen(false);
                setAddCardOpen(false);
              }}
              testID={payments_test_ids.payment_gateway_option(integration.provider)}
              accessible
              accessibilityLabel={payments_test_ids.payment_gateway_option(integration.provider)}
            >
              <PaymentGatewayLogo provider={integration.provider} />
              <Text style={styles.gatewayOptionText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
                {integration.name}
              </Text>
              {isSelected && <Icon name="checkmark-circle" size={theme.iconSize.sm} color={Colors.blue7} />}
            </Pressable>
          );
        })}
      </View>
    );

  const renderMethodTypePicker = () => (
    <View style={styles.typeGrid}>
      {methodOptions.map(option => {
        const unavailable = gatewaysLocked && option.key === 'card';
        return (
        <Pressable
          key={option.key}
          style={[styles.typeOption, unavailable && styles.optionUnavailable]}
          disabled={unavailable}
          accessibilityState={{ disabled: unavailable }}
          onPress={() => {
            setSelectedMethodType(option.key);
            setCardError('');
            setCardChargeOpen(false);
            setAddCardOpen(false);
          }}
          testID={payments_test_ids.payment_method_type_option(option.key)}
          accessible
          accessibilityLabel={payments_test_ids.payment_method_type_option(option.key)}
        >
          <Icon
            name={selectedMethodType === option.key ? 'radio-button-on' : 'radio-button-off'}
            size={theme.iconSize.sm}
            color={selectedMethodType === option.key ? Colors.blue7 : Colors.gray6}
          />
          <Text style={styles.typeOptionLabel}>{option.label}</Text>
        </Pressable>
        );
      })}
    </View>
  );

  const renderHostedCheckout = () => {
    if (!canChargeCard)
      return <Text style={styles.noteText}>You don't have permission to collect card payments.</Text>;
    if (hostedConfig === null) return <Text style={styles.statusText}>Loading…</Text>;
    if (!hostedConfig.configured)
      return (
        <Text style={styles.errorText} testID={payments_test_ids.payment_gateway_not_configured(selectedProvider)}>
          {hostedConfig.message || `${HOSTED_CHECKOUT[selectedProvider]?.title} is not configured for this account.`}
        </Text>
      );
    return selectedProvider === 'payra' ? (
      <PayraCheckoutPanel workOrderId={workOrderId} amount={amount} blockedReason={blockedReason} onDone={handlePayraDone} />
    ) : (
      <PayPalButtonsPanel
        clientId={hostedConfig.client_id}
        environment={hostedConfig.environment}
        workOrderId={workOrderId}
        amount={amount}
        blockedReason={blockedReason}
        onDone={handlePayPalDone}
      />
    );
  };

  const renderSavedCards = () => (
    <View style={styles.savedCardsBox}>
      {savedMethods.length === 0 ? (
        <Text style={styles.noteText}>{renameText('No saved cards for this customer yet.')}</Text>
      ) : (
        savedMethods.map(method => (
          <Pressable
            key={method.id}
            style={[styles.savedCardRowItem, method.id === savedMethod?.id && styles.savedCardRowSelected]}
            onPress={() => setSelectedCardId(method.id)}
            testID={payments_test_ids.payment_saved_card_row(method.id)}
            accessible
            accessibilityLabel={payments_test_ids.payment_saved_card_row(method.id)}
          >
            <Icon name="card-outline" size={theme.iconSize.px18} color={Colors.black3} />
            <View style={styles.savedCardTextWrap}>
              <Text style={styles.savedCardText}>{method.label}</Text>
              {!!method.holderName && <Text style={styles.savedCardSubText}>{method.holderName}</Text>}
            </View>
          </Pressable>
        ))
      )}
      {canChargeCard && savedMethod && (
        <>
          {!!cardError && <Text style={styles.errorText}>{cardError}</Text>}
          <DynamicButton
            title={storedCharging ? 'Charging…' : `Charge ${formatAmount(amount)}`}
            onPress={handleStoredCharge}
            disabled={storedCharging || paymentDone || amountBlocked}
            testID={payments_test_ids.payment_charge_saved_card_button}
            style={styles.actionBtn}
          />
        </>
      )}
    </View>
  );

  const renderAddCard = () =>
    canStoreCard && (
      <View style={styles.cardActionBox}>
        {addCardOpen ? (
          <>
            <Text style={styles.cardFormTitle}>Add New Card</Text>
            <FortisCardForm
              provider={selectedProvider}
              loadIntention={loadSaveCardIntention}
              onDone={handleCardSaved}
              itemId={payments_test_ids.fortis_add_card_webview}
            />
            <DynamicButton
              title="Cancel"
              onPress={() => setAddCardOpen(false)}
              style={styles.actionBtn}
              testID={payments_test_ids.payment_add_card_cancel_button}
            />
          </>
        ) : (
          <DynamicButton
            title="Add New Card"
            onPress={() => setAddCardOpen(true)}
            style={styles.actionBtn}
            testID={payments_test_ids.payment_add_new_card_button}
          />
        )}
      </View>
    );

  const renderCardChargePanel = () => (
    <View style={styles.cardActionBox}>
      {cardChargeOpen ? (
        <>
          <Text style={styles.cardFormTitle}>{`Charging ${formatAmount(amount)}`}</Text>
          <FortisCardForm provider={selectedProvider} loadIntention={loadChargeIntention} onDone={handleCardCharged} onError={() => {}} />
          {!!cardError && <Text style={styles.errorText}>{cardError}</Text>}
          <DynamicButton
            title="Cancel"
            onPress={() => setCardChargeOpen(false)}
            style={styles.actionBtn}
            testID={payments_test_ids.payment_card_cancel_button}
          />
        </>
      ) : (
        canChargeCard && (
          <>
            {canStoreCard && (
              <Pressable
                style={styles.checkboxRow}
                onPress={() => setStoreNewCard(p => !p)}
                testID={payments_test_ids.payment_save_card_checkbox}
                accessible
                accessibilityLabel={payments_test_ids.payment_save_card_checkbox}
              >
                <Icon
                  name={storeNewCard ? 'checkbox' : 'square-outline'}
                  size={theme.iconSize.px18}
                  color={Colors.black3}
                />
                <Text style={styles.checkboxLabel}>Save this card for future payments</Text>
              </Pressable>
            )}
            <DynamicButton
              title={`Charge ${formatAmount(amount)} with a new card`}
              onPress={() => {
                setCardError('');
                setCardChargeOpen(true);
              }}
              disabled={paymentDone || amountBlocked}
              style={styles.actionBtn}
              testID={payments_test_ids.payment_card_charge_button}
            />
          </>
        )
      )}
    </View>
  );

  const renderCardSection = () => {
    if (HOSTED_CHECKOUT[selectedProvider]) return renderHostedCheckout();
    if (paymentIntegrations.length === 0)
      return <Text style={styles.noteText}>No payment integration is connected for this account.</Text>;
    return (
      <>
        {renderSavedCards()}
        {renderAddCard()}
        {renderCardChargePanel()}
      </>
    );
  };

  const renderCheckSection = () => (
    <View style={styles.cardActionBox}>
      <Text style={styles.fieldLabel}>Check Number</Text>
      <TextInput
        style={styles.fieldInput}
        placeholder="Input Value"
        placeholderTextColor={Colors.gray6}
        value={checkNo}
        onChangeText={setCheckNo}
        onFocus={() => Platform.OS === 'ios' && showKeyboardDone()}
        onBlur={() => Platform.OS === 'ios' && hideKeyboardDone()}
        testID={payments_test_ids.payment_check_number_input}
        accessible
        accessibilityLabel={payments_test_ids.payment_check_number_input}
      />
      {!!checkError && (
        <Text
          style={styles.errorText}
          testID={payments_test_ids.payment_check_number_error}
          accessibilityLabel={payments_test_ids.payment_check_number_error}
        >
          {checkError}
        </Text>
      )}
      <Text style={styles.fieldLabel}>Check Date</Text>
      <TextInput
        style={styles.fieldInput}
        placeholder="MM/DD/YYYY"
        placeholderTextColor={Colors.gray6}
        value={checkDate}
        onChangeText={setCheckDate}
        onFocus={() => Platform.OS === 'ios' && showKeyboardDone()}
        onBlur={() => Platform.OS === 'ios' && hideKeyboardDone()}
        testID={payments_test_ids.payment_check_date_input}
        accessible
        accessibilityLabel={payments_test_ids.payment_check_date_input}
      />
    </View>
  );

  return (
    <View style={styles.paymentSection}>
      <Pressable
        style={styles.header}
        onPress={() => setExpanded(p => !p)}
        testID={payments_test_ids.payment_methods_header_toggle}
        accessible
        accessibilityLabel={payments_test_ids.payment_methods_header_toggle}
      >
        <Text style={styles.headerTitle}>Payment Details</Text>
        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={theme.iconSize.sm} color={Colors.black3} />
      </Pressable>

      {expanded && (
        <View style={styles.savedMethodsBox} pointerEvents={disabled ? 'none' : 'auto'}>
          {renderGatewayPicker()}
          {contextLoading && <Text style={styles.statusText}>Loading payment details…</Text>}
          {!contextLoading && !!contextError && <Text style={styles.errorText}>{contextError}</Text>}
          {!contextLoading && !contextError && !permissionsReady && (
            <Text style={styles.statusText}>Loading permissions…</Text>
          )}
          {!contextLoading && !contextError && permissionsReady && (
            <>
              {methodOptions.length > 0 && renderMethodTypePicker()}
              {selectedMethodType === 'card' && renderCardSection()}
              {selectedMethodType === 'cash' && (
                <View style={styles.noDetailsBox}>
                  <Text style={styles.noDetailsText}>No additional details needed for cash.</Text>
                </View>
              )}
              {selectedMethodType === 'check' && renderCheckSection()}
              {!selectedMethodType && (
                <Text style={styles.noteText}>{renameText('No payment methods are configured for this work order.')}</Text>
              )}
            </>
          )}
        </View>
      )}
    </View>
  );
};

export default PaymentMethodsCard;

const styles = StyleSheet.create({
  paymentSection: {
    marginHorizontal: 6,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 8,
    backgroundColor: Colors.white,
  },
  savedMethodsBox: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  headerTitle: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.black3,
  },
  gatewayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gatewayOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  gatewayOptionSelected: {
    borderColor: Colors.blue7,
  },
  gatewayOptionText: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    maxWidth: 140,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  typeOption: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeOptionLabel: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  savedCardsBox: {
    gap: 8,
  },
  savedCardRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  savedCardRowSelected: {
    borderColor: Colors.blue7,
  },
  savedCardTextWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  savedCardText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  savedCardSubText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
    color: Colors.gray6,
  },
  cardActionBox: {
    gap: 8,
  },
  cardFormTitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkboxLabel: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  actionBtn: {
    width: '100%',
  },
  optionUnavailable: {
    opacity: 0.4,
  },
  noDetailsBox: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  noDetailsText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray6,
  },
  fieldLabel: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    paddingHorizontal: 8,
    height: 38,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    backgroundColor: Colors.white,
  },
  statusText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray6,
  },
  noteText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray6,
  },
  errorText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.red ?? '#d32f2f',
  },
});
