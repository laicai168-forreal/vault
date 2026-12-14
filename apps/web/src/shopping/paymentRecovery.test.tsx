import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PaymentRecoveryPage from './PaymentRecoveryPage';
import { listPaymentRecovery, retryPaymentRecovery, refreshPaymentFinancialReview } from '../api/commerceApi';
jest.mock('../api/commerceApi', () => ({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}), listPaymentRecovery: jest.fn(), retryPaymentRecovery: jest.fn(), refreshPaymentFinancialReview: jest.fn(), commerceError: (e: Error) => e.message }));
const item = {paymentId:'payment-one',orderId:'order-one',state:'review',reason:'verification_requires_review',failures:8,revision:11,nextAttemptAt:'2026-11-24T00:00:00Z',lastCheckedAt:null};
beforeEach(() => { jest.resetAllMocks(); });
function view() { return render(<MemoryRouter><PaymentRecoveryPage /></MemoryRouter>); }

test('owner must confirm retry; saved revision is submitted and queue refreshed', async () => {
    (listPaymentRecovery as jest.Mock).mockResolvedValueOnce({items:[item]}).mockResolvedValue({items:[]});
    (retryPaymentRecovery as jest.Mock).mockResolvedValue(undefined);
    view();
    fireEvent.click(await screen.findByRole('button', {name:'Retry saved operation'}));
    expect(retryPaymentRecovery).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', {name:'Confirm recovery retry'}));
    await waitFor(() => expect(retryPaymentRecovery).toHaveBeenCalledWith(item));
    expect(await screen.findByText('No items in this queue.')).toBeInTheDocument();
    expect(screen.queryByRole('button', {name:/mark paid|approve shipment/i})).not.toBeInTheDocument();
});

test('access rejection shows English error without owner actions', async () => {
    (listPaymentRecovery as jest.Mock).mockRejectedValue(new Error('Only the configured store owner can review payment recovery'));
    view();
    expect(await screen.findByRole('alert')).toHaveTextContent('Only the configured store owner');
    expect(screen.queryByRole('button', {name:'Retry saved operation'})).not.toBeInTheDocument();
});

test('stale revision remains visible for refresh without silently retrying again', async () => {
    (listPaymentRecovery as jest.Mock).mockResolvedValue({items:[item]});
    (retryPaymentRecovery as jest.Mock).mockRejectedValue(new Error('Recovery changed. Refresh before retrying.'));
    view();fireEvent.click(await screen.findByRole('button', {name:'Retry saved operation'}));
    fireEvent.click(screen.getByRole('button', {name:'Confirm recovery retry'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Recovery changed');
    expect(retryPaymentRecovery).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', {name:'Refresh'}));
    await waitFor(() => expect(listPaymentRecovery).toHaveBeenCalledTimes(2));
});

test('financial refresh rechecks provider status without authorizing or dismissing money actions', async () => {
    const financialReview={requiresReview:true,capturedCents:6000,refundedCents:1000};
    (listPaymentRecovery as jest.Mock).mockResolvedValue({items:[{...item,financialReview}]});
    (refreshPaymentFinancialReview as jest.Mock).mockResolvedValue(financialReview);
    view();fireEvent.click(await screen.findByRole('button', {name:'Refresh provider financial status'}));
    await waitFor(() => expect(refreshPaymentFinancialReview).toHaveBeenCalledWith(item.paymentId));
    await waitFor(() => expect(listPaymentRecovery).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('alert')).toHaveTextContent('Delivery is paused');
    expect(retryPaymentRecovery).not.toHaveBeenCalled();
});
