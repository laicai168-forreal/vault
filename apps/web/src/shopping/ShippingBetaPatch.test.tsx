import {fireEvent,render,screen,within} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {useState} from 'react';
import ParcelEstimateFields,{convertParcel,Values} from './ParcelEstimateFields';
import QuoteRequestForm from './QuoteRequestForm';
import {OwnerDelivery} from './OwnerCheckout';
import TestFulfillment from './TestFulfillment';
import OrderTotals from './OrderTotals';
import {listingLocation} from './listingLocation';
import {MarketplaceOrder} from '../api/commerceApi';
jest.mock('../api/commerceApi',()=>({getShipmentTracking:async()=>({shipment:null}),commerceError:()=> 'Unable to save',createMarketplaceOrder:jest.fn(),updateOwnerDelivery:jest.fn()}));
function Measurements(){const [v,set]=useState<Values>({weightGrams:'',lengthCm:'',widthCm:'',heightCm:''});return <ParcelEstimateFields values={v} onChange={set} units={{weight:'g',dimension:'cm'}} onUnits={()=>{}} disabled={false}/>;}
function shipped(role='buying'):MarketplaceOrder{return {id:'order',viewerRole:role,items:[{postId:'item',title:'Item'}],deliveryMethod:'shipping',itemSubtotalCents:100,shippingCents:200,ownerCheckout:{enabled:true,paymentId:'payment',state:'paid',mode:'live',fulfillment:{state:'shipped',label:'Shipment recorded',revision:2,carrier:'canada_post',trackingNumber:'SYNTHETIC-123',bookingProvider:'direct',parcel:{weightGrams:100,lengthCm:10,widthCm:20,heightCm:30},shippedAt:'2026-12-03T18:00:00Z',deliveryAddress:{name:'Synthetic Buyer',line1:'123 Example Street',city:'Example',province:'BC',postalCode:'V6B 1A1',country:'CA'}}}} as MarketplaceOrder;}
test('negative pasted parcel values cannot remain and zero measurements are not submittable',()=>{
 render(<Measurements/>);const input=screen.getByLabelText(/Estimated parcel length/);fireEvent.change(input,{target:{value:'-10'}});expect(input).toHaveValue(0);
 expect(()=>convertParcel({weightGrams:'100',lengthCm:'0',widthCm:'10',heightCm:'10'},{weight:'g',dimension:'cm'})).toThrow();
 fireEvent.change(input,{target:{value:''}});expect(input).toHaveValue(null);
});
test.each(['buying','selling'])('shipment details are visible above the address for %s',role=>{
 render(<OwnerDelivery order={shipped(role)} onUpdated={()=>{}}/>);const info=screen.getByLabelText('Shipment details');expect(within(info).getByText('SYNTHETIC-123')).toBeInTheDocument();expect(within(info).getByText(/100 g/)).toBeInTheDocument();expect(info.compareDocumentPosition(screen.getByRole('region',{name:'Checkout delivery address'}))&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
test('financial review keeps recorded shipment visible but blocks confirmation',()=>{
 const order=shipped();order.ownerCheckout!.errorCode='review';render(<OwnerDelivery order={order} onUpdated={()=>{}}/>);expect(screen.getByText('SYNTHETIC-123')).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Confirm receipt'})).not.toBeInTheDocument();
});
test('packed parcel entry also clamps negative dimensions',()=>{
 const order=shipped('selling');order.stripeTest={attemptId:'payment',fulfillment:{...order.ownerCheckout!.fulfillment,state:'awaiting_dispatch'}} as any;render(<TestFulfillment order={order} onUpdated={()=>{}}/>);const input=screen.getByLabelText('Parcel width (cm)');fireEvent.change(input,{target:{value:'-2'}});expect(input).toHaveValue(0);expect(input).toBeInvalid();
});
test('shipping checkout has no delivery-method selector, including when meetup is supported',()=>{
 render(<MemoryRouter><QuoteRequestForm itemIds={['item']} shippingSupported pickupSupported compact/></MemoryRouter>);fireEvent.click(screen.getByText('Request a shipping quote'));expect(screen.queryByLabelText('Delivery preference')).not.toBeInTheDocument();expect(screen.queryByRole('option',{name:/Local pickup/})).not.toBeInTheDocument();expect(screen.getByRole('button',{name:'Request a quote'})).toBeEnabled();
});
test('meetup-only item cannot create an online request',()=>{
 render(<MemoryRouter><QuoteRequestForm itemIds={['item']} shippingSupported={false} pickupSupported/></MemoryRouter>);expect(screen.getByRole('button',{name:'Request a quote'})).toBeDisabled();expect(screen.getByText(/For local meetup, chat/)).toBeInTheDocument();
});
test('single-item totals use Shipping while multiple items use Combined shipping',()=>{
 const order=shipped();const {rerender}=render(<OrderTotals order={order}/>);expect(screen.getByText('Shipping')).toBeInTheDocument();expect(screen.queryByText('Combined shipping')).not.toBeInTheDocument();rerender(<OrderTotals order={{...order,items:[...order.items,...order.items]}}/>);expect(screen.getByText('Combined shipping')).toBeInTheDocument();
});
test('postal labels show approximate area without exposing the complete postal code',()=>{
 const text=listingLocation({price:1,currency:'CAD',province:'BC',postal_code:'V3E 2R5'});expect(text).toMatch(/Coquitlam/);expect(text).toContain('V3E');expect(text).not.toContain('2R5');expect(listingLocation({price:1,currency:'CAD',location:'V3E'})).toMatch(/Port Coquitlam.*BC.*V3E/);expect(listingLocation({price:1,currency:'CAD',location:'V3E 2R5'})).not.toContain('2R5');expect(listingLocation({price:1,currency:'CAD',province:'ON',postal_prefix:'V3E'})).toBe('ON · V3E');expect(listingLocation({price:1,currency:'CAD',province:'BC',postal_prefix:'V9Z'})).toContain('BC');
});
