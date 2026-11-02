jest.mock('../src/services/ApiClient', () => ({
  middlewareApi: { get: jest.fn(), post: jest.fn() },
}));

import { middlewareApi } from '../src/services/ApiClient';
import {
  toPaymentResult,
  chargeStoredCard,
  createPayPalOrder,
  getWorkOrderPaymentContext,
  getPaymentIntegrations,
} from '../src/services/PaymentGatewayService';

beforeEach(() => {
  middlewareApi.get.mockReset();
  middlewareApi.post.mockReset();
});

describe('toPaymentResult', () => {
  it('returns the data of a successful envelope', () => {
    expect(toPaymentResult({ success: true, data: { id: 't1' }, reason: null })).toEqual({
      ok: true,
      data: { id: 't1' },
      reason: null,
    });
  });

  it('keeps the server reason when the call failed', () => {
    expect(toPaymentResult({ success: false, data: null, reason: 'Permission denied' })).toEqual({
      ok: false,
      data: null,
      reason: 'Permission denied',
    });
  });
});

describe('chargeStoredCard', () => {
  it('posts to payment_sale with the amount converted to cents', async () => {
    middlewareApi.post.mockResolvedValue({
      data: {
        success: true,
        data: [
          {
            interface_number: 'tx1',
            status_code: 101,
            approval_code: 'A1',
            last_four: '1111',
            account_type: 'visa',
          },
        ],
      },
    });

    const result = await chargeStoredCard({
      tokenId: 'tok1',
      amount: 12.5,
      orderNumber: '401617',
      contactInterfaceNumber: '191396',
      customerInterfaceNumber: '*14907',
    });

    expect(middlewareApi.post).toHaveBeenCalledWith('/integrations/erp/payment_sale', {
      token_id: 'tok1',
      method: 'card',
      amount: 1250,
      order_number: '401617',
      description: null,
      receipt_email: null,
      contact_interface_number: '191396',
      customer_interface_number: '*14907',
    });
    expect(result.ok).toBe(true);
    expect(result.data).toMatchObject({ id: 'tx1', approved: true, auth_code: 'A1', last_four: '1111' });
  });

  it('fails a declined charge even though the request itself succeeded', async () => {
    middlewareApi.post.mockResolvedValue({
      data: {
        success: true,
        data: [{ interface_number: 'tx2', status_code: 203, verbiage: 'Insufficient funds' }],
      },
    });

    const result = await chargeStoredCard({ tokenId: 'tok1', amount: 10 });

    expect(result.ok).toBe(false);
    expect(result.reason).toBe('Insufficient funds');
  });
});

describe('createPayPalOrder', () => {
  it('posts the work order id and amount in dollars', async () => {
    middlewareApi.post.mockResolvedValue({ data: { success: true, data: { order_id: 'O1' } } });

    const result = await createPayPalOrder({ workOrderId: '401617', amount: 12.5 });

    expect(middlewareApi.post).toHaveBeenCalledWith('/Payments/paypal/orders', {
      work_order_id: 401617,
      amount: 12.5,
    });
    expect(result).toEqual({ ok: true, data: { order_id: 'O1' }, reason: null });
  });
});

describe('getWorkOrderPaymentContext / getPaymentIntegrations', () => {
  it('reads from the Payments endpoints', async () => {
    middlewareApi.get.mockResolvedValue({ data: { success: true, data: { method_types: [] } } });
    await getWorkOrderPaymentContext('401617');
    expect(middlewareApi.get).toHaveBeenCalledWith('/Payments/work-orders/401617');

    middlewareApi.get.mockResolvedValue({ data: { success: true, data: { integrations: [] } } });
    await getPaymentIntegrations();
    expect(middlewareApi.get).toHaveBeenCalledWith('/Payments/integrations');
  });
});

describe('error handling', () => {
  it('falls back to the thrown error message when the response has no body', async () => {
    middlewareApi.get.mockRejectedValue(new Error('Network down'));
    const result = await getPaymentIntegrations();
    expect(result).toEqual({ ok: false, data: null, reason: 'Network down' });
  });

  it('maps a rejected axios error carrying an envelope body', async () => {
    middlewareApi.get.mockRejectedValue({ response: { data: { success: false, reason: 'Not authorized' } } });
    const result = await getPaymentIntegrations();
    expect(result).toEqual({ ok: false, data: null, reason: 'Not authorized' });
  });
});
