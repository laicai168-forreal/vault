import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as api from "../api/commerceApi";
import OrderSafety from "./OrderSafety";
import OrderReports from "./OrderReports";

jest.mock('../api/commerceApi', () => ({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}), getOwnOrderReport: jest.fn(), reportMarketplaceOrder: jest.fn(), listOrderReports: jest.fn(), reviewOrderReport: jest.fn(), commerceError: (e: Error) => e.message }));
const report: api.OrderReport = { id: 'report-1', orderId: 'order-1', category: 'harassment', details: '<script>untrusted allegation</script>', status: 'open', revision: 1, createdAt: '2026-11-24T01:00:00Z' };
beforeEach(() => jest.resetAllMocks());

test('report is explicit, bounded and renders returned allegations as text', async () => {
    (api.getOwnOrderReport as jest.Mock).mockResolvedValue({ report: null });
    (api.reportMarketplaceOrder as jest.Mock).mockResolvedValue(report);
    const { container } = render(<OrderSafety orderId="order-1" />);
    expect(api.getOwnOrderReport).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Report an order concern' }));
    const details = await screen.findByLabelText('What happened?');
    expect(details).toHaveAttribute('maxLength', '1000');
    expect(screen.getByRole('button', { name: 'Submit report' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Concern'), { target: { value: 'harassment' } });
    fireEvent.change(details, { target: { value: report.details } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit report' }));
    await screen.findByText('Report saved · open');
    expect(api.reportMarketplaceOrder).toHaveBeenCalledWith('order-1', { category: 'harassment', details: report.details });
    expect(container.querySelector('script')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Submit report' })).not.toBeInTheDocument();
});

test('existing report survives reload and cannot be silently overwritten', async () => {
    (api.getOwnOrderReport as jest.Mock).mockResolvedValue({ report });
    render(<OrderSafety orderId="order-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Report an order concern' }));
    await screen.findByText('Report saved · open');
    expect(screen.queryByLabelText('What happened?')).not.toBeInTheDocument();
    expect(api.reportMarketplaceOrder).not.toHaveBeenCalled();
});

test('failed report submission keeps the entered concern for retry', async () => {
    (api.getOwnOrderReport as jest.Mock).mockResolvedValue({ report: null });
    (api.reportMarketplaceOrder as jest.Mock).mockRejectedValue(new Error('Report limit reached'));
    render(<OrderSafety orderId="order-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Report an order concern' }));
    fireEvent.change(await screen.findByLabelText('What happened?'), { target: { value: 'Synthetic concern, please review.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit report' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Report limit reached');
    expect(screen.getByLabelText('What happened?')).toHaveValue('Synthetic concern, please review.');
});

test('owner cannot dismiss a report involving themselves', async () => {
    (api.listOrderReports as jest.Mock).mockResolvedValue({ items: [{ ...report, canReview: false }], total: 1 });
    render(<OrderReports />);
    fireEvent.click(screen.getByRole('button', { name: 'Open report queue' }));
    await screen.findByText(/It stays open for independent review/);
    expect(screen.queryByRole('button', { name: 'Dismiss report' })).not.toBeInTheDocument();
});

test('independent review requires confirmation and sends the saved revision', async () => {
    (api.listOrderReports as jest.Mock).mockResolvedValueOnce({ items: [{ ...report, canReview: true }], total: 1 }).mockResolvedValue({ items: [], total: 0 });
    (api.reviewOrderReport as jest.Mock).mockResolvedValue({ ...report, status: 'reviewed', revision: 2 });
    render(<OrderReports />);
    fireEvent.click(screen.getByRole('button', { name: 'Open report queue' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Mark reviewed' }));
    expect(api.reviewOrderReport).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm review' }));
    await waitFor(() => expect(api.reviewOrderReport).toHaveBeenCalledWith('report-1', 'reviewed', 1));
    await screen.findByText('No open reports.');
});
