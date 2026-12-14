import {fireEvent, render, screen} from '@testing-library/react';
import {MemoryRouter, useLocation} from 'react-router-dom';
import NavBar from './NavBar';

jest.mock('react-redux',()=>({useDispatch:()=>jest.fn(),useSelector:(selector:any)=>selector({auth:{isAuthenticated:false},user:{currentUser:null},filter:{filterData:{keyword:'old car search'}}})}));
jest.mock('../shopping/cart',()=>({useCart:()=>[]}));
jest.mock('../hooks/useMessageInbox',()=>({__esModule:true,default:()=>({totalUnreadCount:0})}));
jest.mock('../store/auth/authSlice',()=>({signOut:jest.fn()}));
jest.mock('../store/user/userSlice',()=>({clearUserState:jest.fn()}));
function Location(){const location=useLocation();return <output data-testid="location">{location.pathname}{location.search}</output>;}
function showAt(url:string){render(<MemoryRouter initialEntries={[url]}><NavBar/><Location/></MemoryRouter>);}
function search(value:string){fireEvent.change(screen.getByRole('searchbox'),{target:{value}});fireEvent.click(screen.getByRole('button',{name:'Search'}));}

test('header searches marketplace items from a catalog page without carrying car filters',()=>{
 showAt('/cars?key_word=old&brandId=car-brand');
 expect(screen.getByRole('searchbox')).toHaveValue('');
 search('  mini gt  ');
 expect(screen.getByTestId('location')).toHaveTextContent('/marketplace?keyword=mini+gt');
 expect(screen.getByTestId('location')).not.toHaveTextContent('key_word');
});
test('marketplace searches preserve filters and clearing removes the keyword',()=>{
 showAt('/marketplace?sellerId=shop&shippingSupported=true&keyword=old');
 expect(screen.getByRole('searchbox')).toHaveValue('old');
 search('parcel');
 expect(screen.getByTestId('location')).toHaveTextContent('sellerId=shop&shippingSupported=true&keyword=parcel');
 search('');
 expect(screen.getByTestId('location')).toHaveTextContent('/marketplace?sellerId=shop&shippingSupported=true');
 expect(screen.getByTestId('location')).not.toHaveTextContent('keyword=');
});
