import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as api from "../api/commerceApi";
import TestPaymentSummary from "./TestPaymentSummary";

jest.mock('../api/commerceApi', () => ({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}), refreshStripeTestAccounting: jest.fn(), commerceError: (e: Error) => e.message }));
const accounting: api.StripeTestAccounting = { state: 'ready', reason: null, currency: 'CAD', commissionCents: 0, capturedCents: 6000, processingFeeCents: 204, paymentNetCents: 5796, refundedCents: 0, refundFeeCents: 0, refundBalanceImpactCents: 0, balanceImpactCents: 5796, chargeFundsStatus: 'pending', checkedAt: '2026-11-24T12:00:00Z' };
function order(value: api.StripeTestAccounting | null = null): api.MarketplaceOrder {
    return { id: 'order-1', viewerRole: 'selling', stripeTest: { attemptId: 'attempt-1', state: 'succeeded', accounting: value } } as api.MarketplaceOrder;
}
beforeEach(() => jest.resetAllMocks());

test('buyer does not see the seller fee panel or fetch fee details', () => {
    render(<TestPaymentSummary order={{ ...order(accounting), viewerRole: 'buying' }} onUpdated={jest.fn()} />);
    expect(screen.queryByText('Seller payment summary')).not.toBeInTheDocument();
    expect(api.refreshStripeTestAccounting).not.toHaveBeenCalled();
});

test('seller explicitly loads provider fee details for the bound payment attempt', async () => {
    const saved=order(accounting);const update=jest.fn();
    (api.refreshStripeTestAccounting as jest.Mock).mockResolvedValue(saved);
    render(<TestPaymentSummary order={order()} onUpdated={update} />);
    expect(screen.getByText(/Missing fees are not treated as zero/)).toBeInTheDocument();
    expect(api.refreshStripeTestAccounting).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'Check Stripe fee details'}));
    await waitFor(() => expect(update).toHaveBeenCalledWith(saved));
    expect(api.refreshStripeTestAccounting).toHaveBeenCalledWith('order-1','attempt-1');
});

test('async missing fee displays unconfirmed instead of invented zero', () => {
    render(<TestPaymentSummary order={order({ ...accounting, state: 'pending', processingFeeCents: null, paymentNetCents: null, balanceImpactCents: null })} onUpdated={jest.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Waiting for Stripe');
    expect(screen.getByText('Stripe processing fee').nextElementSibling).toHaveTextContent('Not confirmed');
    expect(screen.getByText(/This is not confirmation of a bank deposit/)).toBeInTheDocument();
});

test('full refund may show negative balance impact without claiming a payout', () => {
    render(<TestPaymentSummary order={order({ ...accounting, refundedCents:6000, refundBalanceImpactCents:-6000, balanceImpactCents:-204 })} onUpdated={jest.fn()} />);
    expect(screen.getByText('Combined Stripe balance change').nextElementSibling).toHaveTextContent('-');
    expect(screen.getByText('Combined Stripe balance change').nextElementSibling).toHaveTextContent('2.04');
    expect(screen.getByText(/Postage, packaging and other business costs have not been deducted/)).toBeInTheDocument();
});

test('provider failure identifies the displayed snapshot as an earlier saved check', async () => {
    (api.refreshStripeTestAccounting as jest.Mock).mockRejectedValue(new Error('Stripe unavailable'));
    render(<TestPaymentSummary order={order(accounting)} onUpdated={jest.fn()} />);
    fireEvent.click(screen.getByRole('button',{name:'Check Stripe fee details'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('earlier saved check');
    expect(screen.getByText('Stripe processing fee').nextElementSibling).toHaveTextContent('2.04');
});

test('external refund or dispute hides an unverified combined balance', () => {
    render(<TestPaymentSummary order={order({ ...accounting,state:'review',reason:'external_refund',balanceImpactCents:null })} onUpdated={jest.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('needs review');
    expect(screen.getByText('Combined Stripe balance change').nextElementSibling).toHaveTextContent('Not confirmed');
});
