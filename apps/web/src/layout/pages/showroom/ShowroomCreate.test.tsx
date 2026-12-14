import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import ShowroomCreate from './ShowroomCreate';
import {getSellerProfile,getSellerPaymentSetup} from '../../../api/commerceApi';
import {createShowroomPost} from '../../../api/showroomApi';
jest.mock('../../../api/commerceApi',()=>({getSellerProfile:jest.fn(),getSellerPaymentSetup:jest.fn()}));
jest.mock('../../../api/showroomApi',()=>({createShowroomPost:jest.fn(),createShowroomImageUpload:jest.fn(),getShowroomPost:jest.fn(),updateShowroomPost:jest.fn(),getListingOrigin:jest.fn()}));
jest.mock('../../../api/carApi',()=>({fetchCars:jest.fn()}));
beforeEach(()=>{jest.resetAllMocks();(getSellerPaymentSetup as jest.Mock).mockResolvedValue({accountLinked:true,state:'ready'});(getSellerProfile as jest.Mock).mockResolvedValue({country:'CA',province:'BC',postalCode:'V6B 1A1',enabled:true,canManage:true});(createShowroomPost as jest.Mock).mockResolvedValue({id:'created'});});
test('selling flow uses dropdown conditions, explicit delivery choices and saved origin fallback',async()=>{
 render(<MemoryRouter initialEntries={['/marketplace/create']}><ShowroomCreate/></MemoryRouter>);
 await screen.findByText(/Using your saved seller origin/);
 expect(screen.queryByText('Post Type')).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Title'),{target:{value:'A spare diecast'}});
 fireEvent.change(screen.getByLabelText('Price per unit (CAD)'),{target:{value:'12.50'}});
 fireEvent.change(screen.getByLabelText('Condition'),{target:{value:'ONLY OPENED'}});
 fireEvent.click(screen.getByLabelText('Shipping allowed'));
 fireEvent.click(screen.getByLabelText('Local meetup allowed'));
 fireEvent.submit(screen.getByRole('button',{name:'Publish listing'}).closest('form')!);
 await waitFor(()=>expect(createShowroomPost).toHaveBeenCalledWith(expect.objectContaining({postType:'selling',sellingDetails:expect.objectContaining({price:12.5,condition:'ONLY OPENED',shippingSupported:true,pickupSupported:false,postalCode:'V6B 1A1',province:'BC'})})));
});
test('showroom creation is independent and has no price or condition form',()=>{
 render(<MemoryRouter initialEntries={['/showroom/create']}><ShowroomCreate/></MemoryRouter>);
 expect(screen.getByRole('button',{name:'Publish showroom post'})).toBeInTheDocument();
 expect(screen.queryByLabelText('Condition')).not.toBeInTheDocument();
 expect(screen.queryByLabelText('Shipping allowed')).not.toBeInTheDocument();
});
test('no delivery method is rejected without publishing',async()=>{
 render(<MemoryRouter initialEntries={['/marketplace/create']}><ShowroomCreate/></MemoryRouter>);
 await screen.findByText(/Using your saved seller origin/);
 fireEvent.change(screen.getByLabelText('Price per unit (CAD)'),{target:{value:'1.00'}});
 fireEvent.click(screen.getByLabelText('Local meetup allowed'));
 fireEvent.submit(screen.getByRole('button',{name:'Publish listing'}).closest('form')!);
 expect(await screen.findByText('Select shipping, local meetup, or both.')).toBeInTheDocument();
 expect(createShowroomPost).not.toHaveBeenCalled();
});
