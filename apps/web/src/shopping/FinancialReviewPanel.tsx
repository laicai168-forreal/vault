import { PaymentFinancialReview } from '../api/commerceApi';
import { money } from './listings';

export default function FinancialReviewPanel({ value }: { value?: PaymentFinancialReview | null }) {
    if (!value) return null;
    return <section aria-label="Verified financial history">
        <h3>Payment and refund review</h3>
        {value.resolution && <p>Last owner decision: {value.resolution.action === 'keep_paused' ? 'Kept paused' : value.resolution.action === 'resume_delivery' ? 'Order actions permitted after verification' : 'Full refund recorded; this decision did not release inventory'}.</p>}
        {value.requiresReview && <p role="alert">Delivery is paused for administrator review. The original receipt and stock history are retained. A refund or closed dispute does not automatically make items available again.</p>}
        {value.capturedCents != null && <p>Original capture: {money(value.capturedCents, 'CAD')}</p>}
        {value.refundedCents != null && <p>Provider-confirmed refunds: {money(value.refundedCents, 'CAD')}</p>}
        {!!value.pendingRefundCents && <p>Refunds still processing: {money(value.pendingRefundCents, 'CAD')}</p>}
        {value.refunds?.map(r => <p key={r.id}>{r.source === 'app' ? 'Garajoy refund' : 'Unmatched refund'}: {money(r.amountCents, 'CAD')} · {r.status.replace(/_/g, ' ')}</p>)}
        {value.disputes?.map(d => <div key={d.id}>
            <p>Dispute: {money(d.amountCents, 'CAD')} · {d.status.replace(/_/g, ' ')}</p>
            {d.dueBy && ['needs_response','warning_needs_response','appeal_needs_response'].includes(d.status) && <p>Response deadline: {new Date(d.dueBy * 1000).toLocaleString('en-CA', {timeZoneName:'short'})}</p>}
        </div>)}
        <p>Last verified: {value.checkedAt ? new Date(value.checkedAt).toLocaleString('en-CA') : 'Verification pending'}. These amounts are not a bank payout.</p>
    </section>;
}
