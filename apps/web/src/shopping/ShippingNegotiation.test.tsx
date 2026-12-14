import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import * as api from '../api/commerceApi';
import ShippingNegotiation from './ShippingNegotiation';
jest.mock('../api/commerceApi',()=>({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}),negotiateMarketplaceShipping:jest.fn(),commerceError:(e:Error)=>e.message}));
function order():api.MarketplaceOrder {return {id:'order',status:'quoted',currency:'CAD',buyer:{id:'buyer',username:'Buyer'},seller:{id:'seller',username:'Seller'},viewerRole:'buying',deliveryMethod:'shipping',destination:{country:'CA',province:'BC',postalCode:'V6B 1A1'},itemSubtotalCents:4500,shippingCents:1500,taxCents:null,payableTotalCents:null,paymentsEnabled:false,quoteRevision:2,quoteNote:'',quoteExpiresAt:null,reservedUntil:null,createdAt:'2026-11-27T08:00:00Z',updatedAt:'2026-11-27T08:00:00Z',items:[{postId:'one',title:'One',imageUrl:null,condition:null,priceCents:4500,currency:'CAD'}]};}
beforeEach(()=>jest.resetAllMocks());

test('buyer requests a revised quote only after confirmation, without payment or a self-granted hold',async()=>{
    const o=order(),update=jest.fn();(api.negotiateMarketplaceShipping as jest.Mock).mockResolvedValue({...o,status:'quote_requested',shippingCents:null,quoteRevision:3});
    render(<ShippingNegotiation order={o} locked={false} onUpdated={update}/>);
    expect(screen.queryByRole('button',{name:'Hold complete bundle'})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Request a revised delivery quote'}));expect(api.negotiateMarketplaceShipping).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'Request new quote'}));
    await waitFor(()=>expect(api.negotiateMarketplaceShipping).toHaveBeenCalledWith('order',{action:'request_quote',expectedRevision:2}));
    expect(update).toHaveBeenCalledTimes(1);
});

test('seller explicitly holds the entire bundle for the chosen period',async()=>{
    const o={...order(),viewerRole:'selling' as const};(api.negotiateMarketplaceShipping as jest.Mock).mockResolvedValue(o);
    render(<ShippingNegotiation order={o} locked={false} onUpdated={jest.fn()}/>);
    fireEvent.change(screen.getByLabelText('Hold this bundle for'),{target:{value:'24'}});
    fireEvent.click(screen.getByRole('button',{name:'Hold complete bundle'}));fireEvent.click(screen.getByRole('button',{name:'Confirm hold'}));
    await waitFor(()=>expect(api.negotiateMarketplaceShipping).toHaveBeenCalledWith('order',{action:'hold',expectedRevision:2,holdHours:24}));
});

test('active checkout hides quote and hold mutation controls',()=>{
    render(<ShippingNegotiation order={order()} locked onUpdated={jest.fn()}/>);
    expect(screen.getByText(/Close the unpaid checkout below/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('waiting buyer can return later and is told unheld stock is still available',()=>{
    render(<ShippingNegotiation order={{...order(),status:'quote_requested',shippingCents:null}} locked={false} onUpdated={jest.fn()}/>);
    expect(screen.getByRole('status')).toHaveTextContent('Waiting for the seller');
    expect(screen.getByText(/available to other buyers/)).toBeInTheDocument();
});

test('seller hold release requires confirmation and shows stale-revision errors',async()=>{
    (api.negotiateMarketplaceShipping as jest.Mock).mockRejectedValue(new Error('The quote changed'));
    render(<ShippingNegotiation order={{...order(),viewerRole:'selling',negotiationHoldUntil:'2026-11-28T08:00:00Z'}} locked={false} onUpdated={jest.fn()}/>);
    fireEvent.click(screen.getByRole('button',{name:'Release bundle hold'}));fireEvent.click(screen.getByRole('button',{name:'Confirm release'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('The quote changed');
    expect(api.negotiateMarketplaceShipping).toHaveBeenCalledWith('order',{action:'release_hold',expectedRevision:2});
});

test('paid orders expose no prepayment negotiation',()=>{
    const {container}=render(<ShippingNegotiation order={{...order(),status:'paid'}} locked onUpdated={jest.fn()}/>);
    expect(container).toBeEmptyDOMElement();
});
