import { render,screen } from '@testing-library/react';
import FinancialReviewPanel from './FinancialReviewPanel';

test('partial refund shows verified totals and keeps delivery paused', () => {
    render(<FinancialReviewPanel value={{requiresReview:true,capturedCents:6000,refundedCents:1000,refunds:[{id:'re_test',amountCents:1000,status:'succeeded',source:'external'}]}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Delivery is paused');
    expect(screen.getByText(/Provider-confirmed refunds/)).toHaveTextContent('10.00');
    expect(screen.getByText(/Original capture/)).toHaveTextContent('60.00');
    expect(screen.getByText(/Unmatched refund/)).toBeInTheDocument();
    expect(screen.queryByRole('button', {name:/approve|resume|refund/i})).not.toBeInTheDocument();
});

test('won dispute remains under owner review without requesting an evidence response', () => {
    render(<FinancialReviewPanel value={{requiresReview:true,disputes:[{id:'du_test',amountCents:6000,status:'won',dueBy:1800000000}]}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('closed dispute does not automatically');
    expect(screen.getByText(/Dispute:/)).toHaveTextContent('won');
    expect(screen.queryByText(/Response deadline/)).not.toBeInTheDocument();
});

test('pending verification is distinct from a zero refund', () => {
    render(<FinancialReviewPanel value={{requiresReview:true}} />);
    expect(screen.getByText(/Verification pending/)).toBeInTheDocument();
    expect(screen.queryByText(/Provider-confirmed refunds/)).not.toBeInTheDocument();
});

 test('open dispute shows the provider response deadline', () => {
    render(<FinancialReviewPanel value={{requiresReview:true,disputes:[{id:'du_open',amountCents:6000,status:'needs_response',dueBy:1800000000}]}} />);
    expect(screen.getByText(/Response deadline/)).toBeInTheDocument();
});
