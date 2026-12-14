import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import ConnectedOperationsPage,{ConnectedOperationCard} from './ConnectedOperationsPage';
import * as api from '../api/connectOperationsApi';
jest.mock('../api/connectOperationsApi',()=>({listConnectedOperations:jest.fn(),refreshConnectedOperation:jest.fn(),decideConnectedOperation:jest.fn()}));
jest.mock('../api/commerceApi',()=>({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}),commerceError:(e:Error)=>e.message}));
function item():api.ConnectedOperation{return {paymentId:'payment-1',orderId:'order-1',sellerId:'seller',connectedAccountId:'acct_original',mode:'test',state:'review',paymentState:'paid',revision:7,failures:0,reason:'dispute_requires_review',requiresReview:true,financial:{requiresReview:true,capturedCents:6000,refundedCents:0,pendingRefundCents:0,disputes:[{id:'dp_one',amountCents:6000,status:'won',dueBy:null}]},checkedAt:'2026-11-27T12:00:00Z',deliveryRevision:1,deliveryState:'awaiting_dispatch',allowedActions:['keep_paused','resume_delivery'],inventory:{allowedActions:[],released:false},history:[]};}
beforeEach(()=>{jest.resetAllMocks();Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:jest.fn().mockReturnValue('11111111-1111-4111-8111-111111111111')}});});

test('administrator decision needs explicit review and sends saved revisions without a payment amount',async()=>{
    (api.decideConnectedOperation as jest.Mock).mockResolvedValue({});const update=jest.fn();render(<ConnectedOperationCard item={item()} onUpdated={update}/>);
    fireEvent.click(screen.getByRole('button',{name:'Permit normal order actions'}));
    expect(screen.getByRole('button',{name:'Confirm administrator decision'})).toBeDisabled();
    fireEvent.click(screen.getByLabelText('I reviewed the current payment, refund and delivery information.'));
    fireEvent.click(screen.getByRole('button',{name:'Confirm administrator decision'}));
    await waitFor(()=>expect(api.decideConnectedOperation).toHaveBeenCalledWith('payment-1',{requestId:'11111111-1111-4111-8111-111111111111',action:'resume_delivery',expectedRevision:7,expectedDeliveryRevision:1,confirmReview:true}));
    expect(update).toHaveBeenCalledTimes(1);
});

test('ambiguous decision failure retains the same request identity for retry',async()=>{
    (api.decideConnectedOperation as jest.Mock).mockRejectedValueOnce(new Error('Please retry')).mockResolvedValueOnce({});
    render(<ConnectedOperationCard item={item()} onUpdated={jest.fn()}/>);
    fireEvent.click(screen.getByRole('button',{name:'Keep payment paused'}));fireEvent.click(screen.getByLabelText('I reviewed the current payment, refund and delivery information.'));
    fireEvent.click(screen.getByRole('button',{name:'Confirm administrator decision'}));
    expect(await screen.findByText('Please retry')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Confirm administrator decision'}));
    await waitFor(()=>expect(api.decideConnectedOperation).toHaveBeenCalledTimes(2));
    const calls=(api.decideConnectedOperation as jest.Mock).mock.calls;expect(calls[0]).toEqual(calls[1]);
});

test('inventory release requires all confirmations and the exact complete bundle',async()=>{
    const value=item();value.allowedActions=[];value.inventory={released:false,allowedActions:['returned'],inventoryHash:'a'.repeat(64),items:[{postId:'one',title:'First find',condition:'Used'},{postId:'two',title:'Second find',condition:'New'}]};
    (api.decideConnectedOperation as jest.Mock).mockResolvedValue({});render(<ConnectedOperationCard item={value} onUpdated={jest.fn()}/>);
    fireEvent.click(screen.getByRole('button',{name:'Record complete return and release bundle'}));
    expect(screen.getByText(/First find/)).toBeInTheDocument();expect(screen.getByText(/Second find/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('I reviewed the current payment, refund and delivery information.'));
    fireEvent.click(screen.getByLabelText('The seller has every item in this complete original bundle.'));
    expect(screen.getByRole('button',{name:'Confirm administrator decision'})).toBeDisabled();
    fireEvent.click(screen.getByLabelText('Every listing accurately describes the item’s current condition.'));
    fireEvent.click(screen.getByRole('button',{name:'Confirm administrator decision'}));
    await waitFor(()=>expect(api.decideConnectedOperation).toHaveBeenCalledWith('payment-1',expect.objectContaining({action:'returned',itemIds:['one','two'],expectedInventoryHash:'a'.repeat(64),confirmCompleteCustody:true,confirmListingAccuracy:true})));
});

test('unsafe actions absent from the server choices are never offered',()=>{
    render(<ConnectedOperationCard item={{...item(),allowedActions:['keep_paused']}} onUpdated={jest.fn()}/>);
    expect(screen.queryByRole('button',{name:'Permit normal order actions'})).not.toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Record verified full refund'})).not.toBeInTheDocument();
    expect(screen.queryByRole('button',{name:/release bundle/i})).not.toBeInTheDocument();
});

test('financial refresh only requests the original saved payment revision',async()=>{
    const value=item();(api.refreshConnectedOperation as jest.Mock).mockResolvedValue(value);const update=jest.fn();render(<ConnectedOperationCard item={value} onUpdated={update}/>);
    fireEvent.click(screen.getByRole('button',{name:'Refresh original Stripe financial history'}));
    await waitFor(()=>expect(api.refreshConnectedOperation).toHaveBeenCalledWith(value));expect(api.decideConnectedOperation).not.toHaveBeenCalled();
});

test('queue shows access denial without payment data and allows retry',async()=>{
    (api.listConnectedOperations as jest.Mock).mockRejectedValueOnce(new Error('Only the configured marketplace administrator can review connected payments')).mockResolvedValueOnce({items:[]});
    render(<MemoryRouter><ConnectedOperationsPage/></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Only the configured marketplace administrator');
    expect(screen.queryByText(/acct_original/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Refresh queue'}));
    expect(await screen.findByText('No connected payments in this recovery state.')).toBeInTheDocument();
});

test('queue scopes state changes and shows immutable decision history',async()=>{
    const value=item();value.history=[{id:'decision',action:'keep_paused',actorId:'operator',createdAt:'2026-11-27T12:00:00Z'}];
    (api.listConnectedOperations as jest.Mock).mockResolvedValue({items:[value]});render(<MemoryRouter><ConnectedOperationsPage/></MemoryRouter>);
    expect(await screen.findByText(/Original Stripe account acct_original/)).toBeInTheDocument();
    expect(screen.getByText(/Administrator operator/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Recovery status'),{target:{value:'resolved'}});
    await waitFor(()=>expect(api.listConnectedOperations).toHaveBeenLastCalledWith('resolved',0));
});
