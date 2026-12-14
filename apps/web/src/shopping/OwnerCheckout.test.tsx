import {redirectCheckout} from './checkoutRedirect';
jest.mock('./checkoutRedirect',()=>({redirectCheckout:jest.fn()}));
import { fireEvent,render,screen,waitFor } from "@testing-library/react";
import * as api from "../api/commerceApi";
import OwnerCheckout,{OwnerDelivery} from "./OwnerCheckout";
import { orderDisplayStatus } from "./OrdersPage";

jest.mock('../api/commerceApi',()=>({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}),startOwnerCheckout:jest.fn(),getMarketplaceOrder:jest.fn(),ownerCheckoutAction:jest.fn(),updateOwnerDelivery:jest.fn(),commerceError:(e:Error)=>e.message}));
function order(): api.MarketplaceOrder {
    return {id:'order-1',status:'quoted',viewerRole:'buying',quoteRevision:1,deliveryMethod:'shipping',items:[],currency:'CAD',buyer:{id:'buyer',username:'Buyer'},seller:{id:'seller',username:'Seller'},destination:{country:'CA',province:'ON',postalCode:'M5V 2T6'},itemSubtotalCents:4500,shippingCents:1500,taxCents:null,payableTotalCents:null,paymentsEnabled:false,quoteNote:'',quoteExpiresAt:null,reservedUntil:null,createdAt:'2026-11-24T12:00:00Z',updatedAt:'2026-11-24T12:00:00Z',ownerCheckout:{enabled:true,mode:'test',paymentId:null,state:null,cancelRequested:false,taxPolicy:'sandbox_zero_tax',totalCents:null,taxCents:null,errorCode:null,refund:null,fulfillment:null,accounting:null}};
}
beforeEach(()=>jest.resetAllMocks());

test('seller-connected storefronts do not expose the old administrator recovery tools',()=>{
    const value=order();value.viewerRole='selling';value.ownerCheckout={...value.ownerCheckout!,routeType:'connected',state:'paid',paymentId:'payment-1'};
    render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    expect(screen.queryByRole('link',{name:'Owner recovery queue'})).not.toBeInTheDocument();
});

test('a pending financial check prevents reopening checkout',()=>{
    const value=order();value.ownerCheckout!.financialReview={requiresReview:true};
    render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    expect(screen.queryByRole('button',{name:'Open connected test checkout'})).not.toBeInTheDocument();
});

test('rollout restrictions explain unavailable checkout before a provider request',()=>{
    const value=order();value.ownerCheckout={...value.ownerCheckout!,mode:'live',taxPolicy:'reviewed_no_tax',checkoutAllowed:false,checkoutUnavailableReason:'This order is outside the current beta.'};
    render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    expect(screen.queryByRole('button',{name:'Continue to secure checkout'})).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('outside the current beta');
    expect(api.startOwnerCheckout).not.toHaveBeenCalled();
});

test('paused collection hides new checkout while preserving status reconciliation',()=>{
    const value=order();value.ownerCheckout!.collectionEnabled=false;
    render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    expect(screen.queryByRole('button',{name:'Open connected test checkout'})).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('New checkout is temporarily paused');
    expect(screen.getByRole('button',{name:'Check connected payment status'})).toBeEnabled();
});

test('pausing new checkout does not remove an existing seller refund action',()=>{
    const value=order();value.viewerRole='selling';value.ownerCheckout={...value.ownerCheckout!,collectionEnabled:false,paymentId:'payment-1',state:'paid',totalCents:6000};
    render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    expect(screen.getByRole('button',{name:'Refund full test payment'})).toBeEnabled();
});

test('a collection pause removes a previously prepared Stripe continuation link',async()=>{
    const value=order();(api.startOwnerCheckout as jest.Mock).mockResolvedValue({url:'https://checkout.stripe.com/c/pay/cs_test_fixture',mode:'test',sessionId:'cs_test_fixture'});
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue(value);
    const view=render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    fireEvent.click(screen.getByRole('button',{name:'Open connected test checkout'}));
    expect(await screen.findByRole('link',{name:'Continue on Stripe'})).toBeInTheDocument();
    view.rerender(<OwnerCheckout order={{...value,ownerCheckout:{...value.ownerCheckout!,collectionEnabled:false}}} onUpdated={jest.fn()}/>);
    expect(screen.queryByRole('link',{name:'Continue on Stripe'})).not.toBeInTheDocument();
    expect(api.startOwnerCheckout).toHaveBeenCalledTimes(1);
});

test('buyer can use a fresh quote after verified expiry without reopening the cancelled session',()=>{
    const value=order();value.ownerCheckout={...value.ownerCheckout!,state:'expired',paymentId:'old-payment',cancelRequested:true,canStartNewCheckout:true};
    render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    expect(screen.getByRole('button',{name:'Open connected test checkout'})).toBeEnabled();
    expect(screen.queryByText(/Ask the seller for a new quote/)).not.toBeInTheDocument();
});

test('opens through the connected route and refreshes its saved identity',async()=>{
    const value=order();(api.startOwnerCheckout as jest.Mock).mockResolvedValue({url:'https://checkout.stripe.com/c/pay/cs_test_fixture',mode:'test',sessionId:'cs_test_fixture'});
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue(value);const update=jest.fn();render(<OwnerCheckout order={value} onUpdated={update}/>);
    fireEvent.click(screen.getByRole('button',{name:'Open connected test checkout'}));
    expect(await screen.findByRole('link',{name:'Continue on Stripe'})).toHaveAttribute('href','https://checkout.stripe.com/c/pay/cs_test_fixture');
    expect(api.startOwnerCheckout).toHaveBeenCalledWith('order-1',1);expect(redirectCheckout).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/cs_test_fixture');
});

test('unsafe checkout link is rejected',async()=>{
    (api.startOwnerCheckout as jest.Mock).mockResolvedValue({url:'https://attacker.test',mode:'test'});render(<OwnerCheckout order={order()} onUpdated={jest.fn()}/>);
    fireEvent.click(screen.getByRole('button',{name:'Open connected test checkout'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid checkout destination');expect(screen.queryByRole('link',{name:'Continue on Stripe'})).not.toBeInTheDocument();
});

test('cancellation needs explicit confirmation and keeps the saved payment identity',async()=>{
    const value=order();value.ownerCheckout={...value.ownerCheckout!,paymentId:'payment-1',state:'open'};
    (api.ownerCheckoutAction as jest.Mock).mockResolvedValue(value);render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    fireEvent.click(screen.getByRole('button',{name:'Close test checkout'}));expect(api.ownerCheckoutAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'Confirm closing unpaid checkout'}));
    await waitFor(()=>expect(api.ownerCheckoutAction).toHaveBeenCalledWith('order-1','cancel','payment-1'));
});

test('full seller refund confirmation includes captured tax and shipping',async()=>{
    const value=order();value.viewerRole='selling';value.ownerCheckout={...value.ownerCheckout!,paymentId:'payment-1',state:'paid',taxPolicy:'stripe_tax',totalCents:6780,taxCents:780};
    (api.ownerCheckoutAction as jest.Mock).mockResolvedValue(value);render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    fireEvent.click(screen.getByRole('button',{name:'Refund full test payment'}));expect(screen.getByText(/including shipping and recorded tax/)).toHaveTextContent('67.80');
    fireEvent.click(screen.getByRole('button',{name:'Confirm full refund'}));await waitFor(()=>expect(api.ownerCheckoutAction).toHaveBeenCalledWith('order-1','refund','payment-1'));
});

test('refund revision races reconcile the original request without submitting another refund',async()=>{
    const value=order();value.viewerRole='selling';value.ownerCheckout={...value.ownerCheckout!,routeType:'connected',paymentId:'payment-1',state:'paid',totalCents:6000};
    const refunded={...value,ownerCheckout:{...value.ownerCheckout!,state:'refunded' as const,refund:{state:'succeeded',amountCents:6000}}};
    (api.ownerCheckoutAction as jest.Mock).mockRejectedValueOnce({response:{status:503},message:'Refund context changed'}).mockResolvedValueOnce(refunded);
    const update=jest.fn();render(<OwnerCheckout order={value} onUpdated={update}/>);
    fireEvent.click(screen.getByRole('button',{name:'Refund full test payment'}));fireEvent.click(screen.getByRole('button',{name:'Confirm full refund'}));
    await waitFor(()=>expect(update).toHaveBeenCalledWith(refunded));
    expect((api.ownerCheckoutAction as jest.Mock).mock.calls).toEqual([['order-1','refund','payment-1'],['order-1','reconcile']]);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('buyer cannot dispatch or issue a seller refund',()=>{
    const value=order();value.ownerCheckout={...value.ownerCheckout!,paymentId:'payment-1',state:'paid',totalCents:6000};
    render(<><OwnerCheckout order={value} onUpdated={jest.fn()}/><OwnerDelivery order={value} onUpdated={jest.fn()}/></>);
    expect(screen.queryByRole('button',{name:'Refund full test payment'})).not.toBeInTheDocument();expect(screen.queryByLabelText('Carrier')).not.toBeInTheDocument();
});

test('unconfigured tax policy does not enable checkout',()=>{
    const value=order();value.ownerCheckout!.taxPolicy='unconfigured';render(<OwnerCheckout order={value} onUpdated={jest.fn()}/>);
    expect(screen.getByRole('button',{name:'Open connected test checkout'})).toBeDisabled();
});

test.each(['review','expired'] as const)('order list surfaces checkout state %s even without a funded receipt',state=>{
    const value=order();value.ownerCheckout!.state=state;
    expect(orderDisplayStatus(value)).toContain(state==='review'?'Payment needs review':'Checkout closed');
});

test('order list surfaces failed refund review',()=>{
    const value=order();value.ownerCheckout!.errorCode='refund_requires_review';expect(orderDisplayStatus(value)).toContain('Refund needs review');
});

test('payment recovery review pauses delivery actions even with a paid receipt', () => {
    const value=order();value.ownerCheckout!.state='paid';value.ownerCheckout!.errorCode='recovery_requires_review';
    render(<OwnerDelivery order={value} onUpdated={jest.fn()}/>);
    expect(screen.getByRole('alert')).toHaveTextContent('Delivery actions are paused');
    expect(screen.queryByRole('button', {name:/dispatch|receipt|pickup/i})).not.toBeInTheDocument();
});

test('persisted financial hold pauses delivery even if the generic error is absent', () => {
    const value=order();value.ownerCheckout!.state='paid';value.ownerCheckout!.errorCode=null;
    value.ownerCheckout!.financialReview={requiresReview:true};
    render(<OwnerDelivery order={value} onUpdated={jest.fn()}/>);
    expect(screen.getByRole('alert')).toHaveTextContent('Delivery actions are paused');
});
