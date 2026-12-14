import {useState} from 'react';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import QuantitySelector from './QuantitySelector';
import {getShowroomPost} from '../api/showroomApi';
import {ShowroomPost} from '../types/Showroom';
import {addToCart,clearCart,parkCartOrder,quantityFor,reconcileOrderCart,setCartQuantity} from './cart';
jest.mock('../api/showroomApi',()=>({getShowroomPost:jest.fn()}));
const id='11111111-1111-4111-8111-111111111111';
const post={id,title:'Porsche',selling_details:{price:10,currency:'CAD',quantity:5,availableQuantity:5}} as ShowroomPost;
function Harness(){const [value,setValue]=useState(1),[item,setItem]=useState(post);return <QuantitySelector post={item} value={value} onChange={setValue} onFresh={setItem}/>;}
beforeEach(()=>{jest.clearAllMocks();clearCart();});
test('quantity changes recheck inventory, clamp to current maximum and disable endpoints',async()=>{
 (getShowroomPost as jest.Mock).mockResolvedValue({...post,selling_details:{...post.selling_details!,availableQuantity:2}});
 render(<Harness/>);
 expect(screen.getByRole('button',{name:'Decrease quantity for Porsche'})).toBeDisabled();
 fireEvent.change(screen.getByRole('textbox'),{target:{value:'99'}});fireEvent.blur(screen.getByRole('textbox'));
 await waitFor(()=>expect(screen.getByRole('textbox')).toHaveValue('2'));
 expect(getShowroomPost).toHaveBeenCalledWith(id);
 expect(screen.getByRole('button',{name:'Increase quantity for Porsche'})).toBeDisabled();
 expect(screen.getByText('Only 2 available. Quantity adjusted.')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Decrease quantity for Porsche'}));
 await waitFor(()=>expect(screen.getByRole('textbox')).toHaveValue('1'));
});
test('fractional and negative quantities are rejected before making a request',()=>{
 render(<Harness/>);
 for(const value of ['1.5','-2']){fireEvent.change(screen.getByRole('textbox'),{target:{value}});fireEvent.blur(screen.getByRole('textbox'));expect(screen.getByRole('textbox')).toHaveValue('1');}
 expect(getShowroomPost).not.toHaveBeenCalled();
});
test('cancelled requests restore the original unit count rather than a later selection',()=>{
 const order='22222222-2222-4222-8222-222222222222';addToCart(id,3);parkCartOrder(order,'buyer',[id],{[id]:3});setCartQuantity(id,1);
 reconcileOrderCart(order,'buyer',true,'cancelled',false);expect(quantityFor(id)).toBe(3);
});
