// Real payment-gateway integration (Fortis card tokenization, PayPal, Payra), mirroring
// visual-tech-web's src/services/payments_service.js but built on this app's middlewareApi client
// instead of raw axios, so auth header / base URL switching / 401 refresh come for free.
import { middlewareApi } from './ApiClient';

export const APPROVED_STATUS_CODES = ['101', '102', '111', '121', '131', '201'];

export const readableReason = reason => {
  const match = /^ERP returned (\d+):\s*([\s\S]*)$/.exec(reason ?? '');
  if (!match) return reason;
  try {
    const error = JSON.parse(match[2]);
    return error?.meta?.message || error?.detail || error?.title || reason;
  } catch {
    return match[2]?.trim() || reason;
  }
};

export const toPaymentResult = body => ({
  ok: body?.success === true,
  data: body?.data ?? null,
  reason: body?.success === true ? null : readableReason(body?.reason) || 'Payment request failed.',
});

const call = async (method, path, data) => {
  console.log(`[PaymentGatewayService] -> ${method.toUpperCase()} ${path}`, data ?? '');
  try {
    const response =
      method === 'get' ? await middlewareApi.get(path) : await middlewareApi.post(path, data);
    const result = toPaymentResult(response?.data);
    console.log(`[PaymentGatewayService] <- ${method.toUpperCase()} ${path}`, result);
    return result;
  } catch (err) {
    const body = err?.response?.data;
    const result =
      body && typeof body === 'object'
        ? toPaymentResult(body)
        : { ok: false, data: null, reason: err?.message || 'Payment request failed.' };
    console.log(`[PaymentGatewayService] x- ${method.toUpperCase()} ${path}`, result);
    return result;
  }
};

const erp = (method, vtMethodName, data, provider) =>
  call(method, `/integrations/erp/${vtMethodName}`, provider ? { ...(data ?? {}), provider } : data);

const toCents = amount =>
  amount === null || amount === undefined ? null : Math.round(Number(amount) * 100);

const firstItem = data =>
  Array.isArray(data) ? data[0] ?? null : Array.isArray(data?.data) ? data.data[0] ?? null : data;

const mapped = (result, normalize) =>
  result.ok ? { ...result, data: normalize(firstItem(result.data)) } : result;

const toTransaction = row => {
  const statusCode = row?.status_code != null ? String(row.status_code) : null;
  return {
    id: row?.interface_number ?? null,
    status_code: statusCode,
    verbiage: row?.verbiage ?? null,
    auth_code: row?.approval_code ?? null,
    last_four: row?.last_four ?? null,
    account_type: row?.account_type ?? null,
    account_holder_name: row?.account_holder_name ?? null,
    token_id: row?.token_id ?? null,
    approved: statusCode != null && APPROVED_STATUS_CODES.includes(statusCode),
  };
};

const transactionResult = result => {
  const normalized = mapped(result, toTransaction);
  if (normalized.ok && !normalized.data?.approved)
    return {
      ok: false,
      data: normalized.data,
      reason: normalized.data?.verbiage || 'The payment was declined.',
    };
  return normalized;
};

export const getPaymentIntegrations = () => call('get', '/Payments/integrations');

export const getPaymentConfig = async provider =>
  mapped(await erp('post', 'payment_config', {}, provider), config => config ?? {});

export const createTransactionIntention = async ({
  action = 'sale',
  amount,
  saveAccount = false,
  contactId = null,
  provider,
}) =>
  mapped(
    await erp(
      'post',
      'payment_transaction_intention',
      {
        action,
        amount: toCents(amount),
        save_account: saveAccount,
        contact_id: contactId,
      },
      provider,
    ),
    item => ({ client_token: item?.data?.client_token ?? null }),
  );

export const createCardIntention = provider =>
  createTransactionIntention({ action: 'avs-only', saveAccount: true, provider });

export const chargeStoredCard = async ({
  tokenId,
  amount,
  orderNumber,
  description,
  receiptEmail,
  contactInterfaceNumber,
  customerInterfaceNumber,
  authOnly = false,
  provider,
}) =>
  transactionResult(
    await erp(
      'post',
      authOnly ? 'payment_auth_only' : 'payment_sale',
      {
        token_id: tokenId,
        method: 'card',
        amount: toCents(amount),
        order_number: orderNumber ?? null,
        description: description ?? null,
        receipt_email: receiptEmail ?? null,
        contact_interface_number: contactInterfaceNumber ?? null,
        customer_interface_number: customerInterfaceNumber ?? null,
      },
      provider,
    ),
  );

export const recordCardTransaction = async ({
  transactionId,
  orderNumber,
  contactInterfaceNumber,
  customerInterfaceNumber,
  action = 'sale',
  provider,
}) =>
  mapped(
    await erp(
      'post',
      'payment_get_transaction',
      {
        transaction_id: transactionId,
        order_number: orderNumber ?? null,
        contact_interface_number: contactInterfaceNumber ?? null,
        customer_interface_number: customerInterfaceNumber ?? null,
        method: 'card',
        action,
      },
      provider,
    ),
    toTransaction,
  );

export const saveContactCard = (contactInterfaceNumber, { token_id, nickname } = {}, provider) =>
  erp(
    'post',
    'payment_card_save',
    {
      token_id,
      contact_interface_number: contactInterfaceNumber,
      nickname: nickname ?? null,
    },
    provider,
  );

export const deleteStoredCard = tokenId => erp('post', 'payment_card_delete', { token_id: tokenId });

export const completeAuthorization = async (transactionId, amount) =>
  transactionResult(
    await erp('post', 'payment_auth_complete', { transaction_id: transactionId, amount: toCents(amount) }),
  );

export const refundTransaction = async (transactionId, amount) =>
  transactionResult(await erp('post', 'payment_refund', { transaction_id: transactionId, amount: toCents(amount) }));

export const voidTransaction = async transactionId =>
  transactionResult(await erp('post', 'payment_void', { transaction_id: transactionId }));

export const getWorkOrderPaymentContext = workOrderId =>
  call('get', `/Payments/work-orders/${encodeURIComponent(workOrderId)}`);

// PayPal (and Venmo, a PayPal funding source): the middleware creates and captures the order with
// the sponsor's PayPal credentials; the app only gets the public client ID for PayPal's buttons.
export const getPayPalConfig = () => call('get', '/Payments/paypal/config');

export const createPayPalOrder = ({ workOrderId, amount }) =>
  call('post', '/Payments/paypal/orders', {
    work_order_id: Number(workOrderId),
    amount: toCents(amount) / 100,
  });

export const capturePayPalOrder = orderId =>
  call('post', `/Payments/paypal/orders/${encodeURIComponent(orderId)}/capture`);

export const markPayPalOrderRecorded = orderId =>
  call('post', `/Payments/paypal/orders/${encodeURIComponent(orderId)}/recorded`);

// Payra hosted checkout: the middleware opens a checkout session with the sponsor's Payra secret key,
// the customer pays on Payra's page, and the session is read back until it is complete.
export const getPayraConfig = () => call('get', '/Payments/payra/config');

export const createPayraCheckout = ({ workOrderId, amount, returnUrl }) =>
  call('post', '/Payments/payra/checkout', {
    work_order_id: Number(workOrderId),
    amount: toCents(amount) / 100,
    return_url: returnUrl,
  });

export const getPayraCheckout = sessionId =>
  call('get', `/Payments/payra/checkout/${encodeURIComponent(sessionId)}`);

export const expirePayraCheckout = sessionId =>
  call('post', `/Payments/payra/checkout/${encodeURIComponent(sessionId)}/expire`);

export const markPayraCheckoutRecorded = sessionId =>
  call('post', `/Payments/payra/checkout/${encodeURIComponent(sessionId)}/recorded`);
