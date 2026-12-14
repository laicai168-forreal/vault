import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import BundleChatContext from './BundleChatContext';
import OrderReturns from './OrderReturns';
import * as api from '../api/commerceApi';
jest.mock('../api/commerceApi',()=>({getMarketplaceOrder:jest.fn(),updateOrderReturn:jest.fn(),commerceError:()=> 'Unable to save'}));
jest.mock('./useListings',()=>({useListings:()=>({posts:[],loading:false,error:'',missing:[],refresh:jest.fn()})}));
beforeEach(()=>{jest.clearAllMocks();Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:()=> '33333333-3333-4333-8333-333333333333'}});});
function paidOrder(){return {id:'order',status:'paid',viewerRole:'selling',seller:{id:'seller',username:'Seller'},buyer:{id:'buyer',username:'Buyer'},items:[{postId:'item',title:'Diecast car',priceCents:50}],fundedReceipt:{totalCents:50},ownerCheckout:{state:'paid',paymentId:'payment',mode:'live',refund:null,errorCode:null,financialReview:null,fulfillment:{state:'awaiting_dispatch'}}} as unknown as api.MarketplaceOrder;}
test('paid seller chat points directly to shipment rather than another quote',async()=>{
 (api.getMarketplaceOrder as jest.Mock).mockResolvedValue(paidOrder());
 render(<MemoryRouter><BundleChatContext value="item" sellerId="buyer" viewerId="seller" orderId="order" emptyDraft onDraft={()=>{}}/></MemoryRouter>);
 expect(await screen.findByRole('link',{name:'Proceed to ship items'})).toHaveAttribute('href','/purchases/order#order-delivery');
 expect(screen.queryByRole('link',{name:/shipping quote/})).not.toBeInTheDocument();
});
test('buyer return request requires a reason and confirmation, without claiming bank funds are frozen',async()=>{
 const o=paidOrder();o.viewerRole='buying';o.ownerCheckout!.returnPolicy={eligible:true,reason:'within_return_window',deliveredAt:'2026-12-03T00:00:00Z',expiresAt:'2027-01-02T00:00:00Z',confirmedBy:'buyer'};o.ownerCheckout!.fulfillment={state:'shipped'} as api.StripeTestFulfillment;
 (api.updateOrderReturn as jest.Mock).mockResolvedValue({...o,ownerCheckout:{...o.ownerCheckout,returnRequest:{state:'requested',revision:1}}});const updated=jest.fn();
 render(<OrderReturns order={o} onUpdated={updated}/>);
 expect(screen.getByRole('button',{name:'Request a return'})).toBeDisabled();
 fireEvent.change(screen.getByRole('textbox'),{target:{value:'The item arrived damaged in transit.'}});fireEvent.click(screen.getByRole('button',{name:'Request a return'}));
 expect(api.updateOrderReturn).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Confirm return action'}));
 await waitFor(()=>expect(updated).toHaveBeenCalled());expect(api.updateOrderReturn).toHaveBeenCalledWith('order',expect.objectContaining({action:'request',expectedRevision:0,note:'The item arrived damaged in transit.'}));
 expect(screen.getByText(/bank payouts/i)).toBeInTheDocument();
});

test('undelivered items cannot request a return but can report a missing parcel',()=>{
 const o=paidOrder();o.viewerRole='buying';o.ownerCheckout!.fulfillment={state:'shipped'} as api.StripeTestFulfillment;
 o.ownerCheckout!.returnPolicy={eligible:false,reason:'awaiting_delivery',deliveredAt:null,expiresAt:null,confirmedBy:null};
 render(<OrderReturns order={o} onUpdated={()=>{}}/>);
 expect(screen.queryByRole('button',{name:'Request a return'})).not.toBeInTheDocument();expect(screen.getByRole('link',{name:'Report an order concern'})).toHaveAttribute('href','#order-safety');
});
test('expired return window hides new requests and shows the deadline',()=>{
 const o=paidOrder();o.viewerRole='buying';o.ownerCheckout!.fulfillment={state:'received'} as api.StripeTestFulfillment;
 o.ownerCheckout!.returnPolicy={eligible:false,reason:'return_window_expired',deliveredAt:'2026-10-01T00:00:00Z',expiresAt:'2026-10-31T00:00:00Z',confirmedBy:'buyer'};
 render(<OrderReturns order={o} onUpdated={()=>{}}/>);expect(screen.queryByRole('button',{name:'Request a return'})).not.toBeInTheDocument();expect(screen.getByText(/Return window ended/)).toBeInTheDocument();
});
