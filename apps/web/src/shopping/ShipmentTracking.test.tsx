import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import ShipmentTracking from './ShipmentTracking';
import {getShipmentTracking,refreshShipmentTracking,correctShipmentTracking} from '../api/commerceApi';
jest.mock('../api/commerceApi',()=>({getShipmentTracking:jest.fn(),refreshShipmentTracking:jest.fn(),correctShipmentTracking:jest.fn(),commerceError:()=> 'Could not update tracking'}));
const load=getShipmentTracking as jest.Mock,refresh=refreshShipmentTracking as jest.Mock;
afterEach(()=>jest.clearAllMocks());
test('shows provisional delivery without claiming a verified clock',async()=>{
 load.mockResolvedValue({enabled:true,tracking:{state:'active',status:'Delivered',deliveryVerified:false,deliveredAt:null,events:[],trackingUrl:'https://t.17track.net/en#nums=ABC'}});
 render(<ShipmentTracking orderId="order"/>);
 expect(await screen.findByText(/still needs to verify/)).toBeInTheDocument();
 expect(screen.queryByText(/Verified delivery:/)).not.toBeInTheDocument();
});
test('shows events, safe external link and queues explicit update',async()=>{
 const data={enabled:true,tracking:{state:'active',status:'InTransit',deliveryVerified:false,events:[{at:'2026-12-01T12:00:00Z',description:'Parcel collected',location:'Vancouver'}],trackingUrl:'https://t.17track.net/en#nums=ABC'}};
 load.mockResolvedValue(data);refresh.mockResolvedValue(data);render(<ShipmentTracking orderId="order"/>);
 expect(await screen.findByText('Parcel collected')).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Track on 17TRACK'})).toHaveAttribute('rel','noopener noreferrer');
 fireEvent.click(screen.getByRole('button',{name:'Request tracking update'}));
 await waitFor(()=>expect(refresh).toHaveBeenCalledTimes(1));
 expect(await screen.findByText(/Update requested/)).toBeInTheDocument();
});
test('never automatically enrolls an older shipment or calls refresh on mount',async()=>{
 load.mockResolvedValue({enabled:true,tracking:null});render(<ShipmentTracking orderId="old-order"/>);
 expect(await screen.findByRole('button',{name:'Start tracking this shipment'})).toBeInTheDocument();
 expect(refresh).not.toHaveBeenCalled();
});

test('existing order preview is read-only and never claims verified delivery',async()=>{
 load.mockResolvedValue({enabled:true,previewAvailable:true,canEdit:false,tracking:null});
 render(<ShipmentTracking orderId="existing-order"/>);
 const select=await screen.findByRole('combobox',{name:'Tracking display preview'});
 fireEvent.change(select,{target:{value:'delivered'}});
 expect(screen.getByText('Preview only.')).toBeInTheDocument();
 expect(screen.getByText('Preview: parcel delivered')).toBeInTheDocument();
 expect(screen.queryByRole('button',{name:'Start tracking this shipment'})).not.toBeInTheDocument();
 expect(screen.queryByText(/Verified delivery:/)).not.toBeInTheDocument();
 expect(refresh).not.toHaveBeenCalled();expect(correctShipmentTracking).not.toHaveBeenCalled();
});
test('seller reviews and confirms a tracking correction with its revision',async()=>{
 const data={enabled:true,canEdit:true,deliveryRevision:2,carrier:'canada_post',trackingNumber:'1234567890',tracking:null};
 load.mockResolvedValue(data);(correctShipmentTracking as jest.Mock).mockResolvedValue({id:'existing-order'});
 Object.defineProperty(global,'crypto',{configurable:true,value:{randomUUID:()=> '123e4567-e89b-42d3-a456-426614174000'}});
 render(<ShipmentTracking orderId="existing-order"/>);
 fireEvent.click(await screen.findByRole('button',{name:'Edit tracking details'}));
 fireEvent.change(screen.getByRole('textbox',{name:'Corrected tracking number'}),{target:{value:'CORRECT87654321'}});
 fireEvent.click(screen.getByRole('button',{name:'Review correction'}));expect(correctShipmentTracking).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Confirm tracking correction'}));
 await waitFor(()=>expect(correctShipmentTracking).toHaveBeenCalledWith('existing-order',expect.objectContaining({expectedRevision:2,trackingNumber:'CORRECT87654321',carrier:'canada_post'})));
 expect(await screen.findByText(/Tracking details updated/)).toBeInTheDocument();
});
test('buyer has no correction control',async()=>{
 load.mockResolvedValue({enabled:true,canEdit:false,tracking:null});render(<ShipmentTracking orderId="existing-order"/>);
 await screen.findByRole('button',{name:'Start tracking this shipment'});
 expect(screen.queryByRole('button',{name:'Edit tracking details'})).not.toBeInTheDocument();
});
