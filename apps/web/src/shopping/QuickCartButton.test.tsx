import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {configureStore} from '@reduxjs/toolkit';
import {Provider} from 'react-redux';
import QuickCartButton from './QuickCartButton';
import {getShowroomPost} from '../api/showroomApi';
import {ShowroomPost} from '../types/Showroom';
import {clearCart,parseCart} from './cart';
jest.mock('../api/showroomApi',()=>({getShowroomPost:jest.fn()}));
const id='11111111-1111-4111-8111-111111111111';
const listing:ShowroomPost={id,author:{id:'seller'},post_type:'selling',status:'published',visibility:'public',title:'Porsche',description:'',images:[],tags:[],cars:[],like_count:0,comment_count:0,image_count:0,selling_details:{price:10,currency:'CAD',selling_status:'available'}};
function view(post=listing){const onError=jest.fn();const store=configureStore({reducer:{user:()=>({currentUser:{id:'buyer'}})}});render(<Provider store={store}><QuickCartButton post={post} onError={onError}/></Provider>);return onError;}
beforeEach(()=>{clearCart();jest.clearAllMocks();});
test('quick add verifies availability, adds once and shows cart state',async()=>{(getShowroomPost as jest.Mock).mockResolvedValue(listing);view();fireEvent.click(screen.getByRole('button',{name:'Add to cart: Porsche'}));expect(await screen.findByRole('button',{name:'Added to cart: Porsche'})).toBeDisabled();expect(parseCart(localStorage.getItem('garajoy.cart.v1')||'')).toEqual([id]);expect(getShowroomPost).toHaveBeenCalledTimes(1);});
test('a stale available listing cannot add a newly held item',async()=>{(getShowroomPost as jest.Mock).mockResolvedValue({...listing,selling_details:{...listing.selling_details!,selling_status:'pending'}});const onError=view();fireEvent.click(screen.getByRole('button',{name:'Add to cart: Porsche'}));await waitFor(()=>expect(onError).toHaveBeenCalledWith(expect.stringContaining('Pending')));expect(parseCart(localStorage.getItem('garajoy.cart.v1')||'')).toEqual([]);});
test('pending cards do not offer an enabled quick add',()=>{view({...listing,selling_details:{...listing.selling_details!,selling_status:'pending'}});expect(screen.getByRole('button',{name:'Add to cart: Porsche'})).toBeDisabled();expect(getShowroomPost).not.toHaveBeenCalled();});
