import { fireEvent,render,screen,waitFor } from '@testing-library/react';
import FinancialResolutionControls from './FinancialResolutionControls';
import { PaymentRecoveryItem,resolveFinancialReview } from '../api/commerceApi';
jest.mock('../api/commerceApi',()=>({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}),resolveFinancialReview:jest.fn(),commerceError:(e:Error)=>e.message}));
const item:PaymentRecoveryItem={paymentId:'payment-one',orderId:'order-one',state:'review',reason:'dispute_requires_review',failures:0,revision:99,nextAttemptAt:'2026-11-24T00:00:00Z',lastCheckedAt:null,financialReview:{requiresReview:true,revision:7,deliveryRevision:2,allowedActions:['keep_paused','resume_delivery','close_refunded']}};
beforeEach(()=>{jest.resetAllMocks();Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:jest.fn(()=> '44444444-4444-4444-8444-444444444444')}});});

test('resolution requires a separate confirmation and uses financial and delivery revisions',async()=>{
    (resolveFinancialReview as jest.Mock).mockResolvedValue({replayed:false});const updated=jest.fn();
    render(<FinancialResolutionControls item={item} onUpdated={updated}/>);
    fireEvent.click(screen.getByRole('button',{name:'Resume order actions'}));
    const confirm=screen.getByRole('button',{name:'Confirm owner decision'});expect(confirm).toBeDisabled();expect(resolveFinancialReview).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));fireEvent.click(confirm);
    await waitFor(()=>expect(updated).toHaveBeenCalledTimes(1));
    expect(resolveFinancialReview).toHaveBeenCalledWith('payment-one',expect.objectContaining({expectedRevision:7,expectedDeliveryRevision:2,action:'resume_delivery',confirmReview:true}));
});

test('an uncertain retry retains the exact decision identity and payload',async()=>{
    (resolveFinancialReview as jest.Mock).mockRejectedValueOnce(new Error('Connection interrupted')).mockResolvedValue({replayed:true});
    render(<FinancialResolutionControls item={item} onUpdated={jest.fn()}/>);
    fireEvent.click(screen.getByRole('button',{name:'Close verified refunded order'}));fireEvent.click(screen.getByRole('checkbox'));fireEvent.click(screen.getByRole('button',{name:'Confirm owner decision'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Connection interrupted');
    fireEvent.click(screen.getByRole('button',{name:'Confirm owner decision'}));
    await waitFor(()=>expect(resolveFinancialReview).toHaveBeenCalledTimes(2));
    expect((resolveFinancialReview as jest.Mock).mock.calls[1]).toEqual((resolveFinancialReview as jest.Mock).mock.calls[0]);
});

test('only server-eligible decisions are offered for a partial refund',()=>{
    render(<FinancialResolutionControls item={{...item,financialReview:{...item.financialReview!,allowedActions:['keep_paused']}}} onUpdated={jest.fn()}/>);
    expect(screen.getByRole('button',{name:'Keep order paused'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Resume order actions'})).not.toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Close verified refunded order'})).not.toBeInTheDocument();
});

test('cleared holds do not show decision controls',()=>{
    render(<FinancialResolutionControls item={{...item,financialReview:{...item.financialReview!,requiresReview:false}}} onUpdated={jest.fn()}/>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
