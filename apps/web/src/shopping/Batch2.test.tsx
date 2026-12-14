import QuoteRequestForm from './QuoteRequestForm';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {convertParcel} from './ParcelEstimateFields';
import {getPendingCartOrders,saveBuyerAddress,getBuyerAddress,MarketplaceOrder,ownerCheckoutAction} from '../api/commerceApi';
import usePendingOrders from './usePendingOrders';
import {addToCart,useCart} from './cart';
import BuyerAddress from './BuyerAddress';
import {QuoteEditor} from './OrderDetailPage';
jest.mock('../api/commerceApi',()=>({getPendingCartOrders:jest.fn(),getBuyerAddress:jest.fn(),saveBuyerAddress:jest.fn(),commerceError:(e:Error)=>e.message}));
const id='11111111-1111-4111-8111-111111111111',oid='22222222-2222-4222-8222-222222222222';
beforeEach(()=>{localStorage.clear();jest.clearAllMocks();(getBuyerAddress as jest.Mock).mockResolvedValue({address:null});});
test('kg/m input converts to canonical whole grams/cm without changing values when units switch',()=>{
 expect(convertParcel({weightGrams:'1.25',lengthCm:'0.2',widthCm:'0.15',heightCm:'0.1'},{weight:'kg',dimension:'m'})).toEqual({weightGrams:1250,lengthCm:20,widthCm:15,heightCm:10});
 expect(()=>convertParcel({weightGrams:'NaN',lengthCm:'20',widthCm:'10',heightCm:'5'},{weight:'g',dimension:'cm'})).toThrow();
 expect(()=>convertParcel({weightGrams:'31',lengthCm:'0.2',widthCm:'0.1',heightCm:'0.1'},{weight:'kg',dimension:'m'})).toThrow();
});
function CartSync(){const {checking}=usePendingOrders('buyer');const ids=useCart();return <p>{checking?'Checking':ids.join(',')||'Empty cart'}</p>;}
test('existing pending order removes its IDs and another tab storage signal refreshes this cart',async()=>{
 addToCart(id);(getPendingCartOrders as jest.Mock).mockResolvedValue({orders:[]});render(<CartSync/>);expect(await screen.findByText(id)).toBeInTheDocument();
 (getPendingCartOrders as jest.Mock).mockResolvedValue({orders:[{id:oid,itemIds:[id]}]});fireEvent(window,new StorageEvent('storage',{key:'garajoy.cart.orders.v1'}));
 expect(await screen.findByText('Empty cart')).toBeInTheDocument();expect(localStorage.getItem('garajoy.cart.v1')).toBe('[]');
});
const order={itemSubtotalCents:1000,items:[{postId:'one',canQuote:true}],id:oid,viewerRole:'buying',deliveryMethod:'shipping',destination:{country:'CA',province:'BC',postalCode:'V6B 1A1'},quoteRevision:0,quoteNote:'',shippingCents:null} as MarketplaceOrder;
test('saving a buyer address sends only its own order with the expected revision',async()=>{
 (saveBuyerAddress as jest.Mock).mockResolvedValue({...order,addressSaved:true});const updated=jest.fn();render(<MemoryRouter><BuyerAddress order={order} locked={false} onUpdated={updated}/></MemoryRouter>);
 for(const [label,value] of [['Recipient name','Synthetic Buyer'],['Street address','123 Test Street'],['City','Vancouver'],['Receipt email','synthetic@example.invalid']])fireEvent.change(screen.getByLabelText(label),{target:{value}});
 fireEvent.click(screen.getByRole('button',{name:'Save shipping address'}));await waitFor(()=>expect(saveBuyerAddress).toHaveBeenCalledWith(oid,expect.objectContaining({expectedRevision:0,address:expect.objectContaining({line1:'123 Test Street',province:'BC',postalCode:'V6B 1A1'})})));expect(updated).toHaveBeenCalled();
});
test('shipping proposal stays disabled for blank or malformed money and permits deliberate zero',()=>{
 render(<MemoryRouter><QuoteEditor order={{...order,viewerRole:'selling'}} onSaved={jest.fn()}/></MemoryRouter>);
 const button=screen.getByRole('button',{name:'Propose shipping quote'});expect(button).toBeDisabled();
 fireEvent.change(screen.getByLabelText('Combined shipping price (CAD)'),{target:{value:'twelve'}});expect(button).toBeDisabled();
 fireEvent.change(screen.getByLabelText('Combined shipping price (CAD)'),{target:{value:'0.00'}});expect(button).toBeEnabled();
});

test('cancelled requests do not ask for or fetch a shipping address',()=>{
 render(<MemoryRouter><BuyerAddress order={{...order,status:'cancelled'}} locked onUpdated={jest.fn()}/></MemoryRouter>);
 expect(screen.queryByRole('heading',{name:'Your shipping address'})).not.toBeInTheDocument();expect(getBuyerAddress).not.toHaveBeenCalled();
});

test('an already-requested disabled bundle does not suggest splitting delivery methods',()=>{
 render(<MemoryRouter><QuoteRequestForm itemIds={[]} shippingSupported={false} pickupSupported={false} disabled/></MemoryRouter>);
 expect(screen.getByRole('button',{name:'Request a quote'})).toBeDisabled();expect(screen.queryByText(/Split them into separate requests/)).not.toBeInTheDocument();
});
