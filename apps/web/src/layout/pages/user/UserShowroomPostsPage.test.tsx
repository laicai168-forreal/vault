import {fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {Provider} from 'react-redux';
import {configureStore} from '@reduxjs/toolkit';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import UserShowroomPostsPage from './UserShowroomPostsPage';
import {deleteShowroomPost, listShowroomPosts} from '../../../api/showroomApi';
jest.mock('../../../api/showroomApi', () => ({listShowroomPosts: jest.fn(), deleteShowroomPost: jest.fn()}));
const first={id:'first',title:'MINI GT Porsche',post_type:'selling',images:[]};
const second={id:'second',title:'My collection',post_type:'display_only',images:[]};
function mount(viewer: string | null = 'seller') {
 const store=configureStore({reducer:{user:()=>({currentUser:viewer?{id:viewer}:null})}});
 return render(<Provider store={store}><MemoryRouter initialEntries={['/users/seller/posts']}><Routes><Route path="/users/:userId/posts" element={<UserShowroomPostsPage/>}/><Route path="/marketplace/:postId" element={<div>Marketplace detail</div>}/></Routes></MemoryRouter></Provider>);
}
beforeEach(()=>{jest.clearAllMocks();(listShowroomPosts as jest.Mock).mockResolvedValue({items:[first,second],total:2});(deleteShowroomPost as jest.Mock).mockResolvedValue({message:'deleted'});});
test('only owner sees selection controls; selling cards open marketplace detail',async()=>{
 mount('visitor');await screen.findByText('MINI GT Porsche');expect(screen.queryByRole('button',{name:'Select posts'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByText('MINI GT Porsche'));expect(await screen.findByText('Marketplace detail')).toBeInTheDocument();
});
test('reviews both selected posts before deletion, supports cancel, and refreshes results',async()=>{
 mount();await screen.findByText('MINI GT Porsche');fireEvent.click(screen.getByRole('button',{name:'Select posts'}));
 expect(screen.getByRole('button',{name:'Delete selected (0)'})).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'Select this page'}));expect(screen.getByText('2 selected')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Delete selected (2)'}));let dialog=screen.getByRole('dialog');
 expect(within(dialog).getByText('MINI GT Porsche')).toBeInTheDocument();expect(deleteShowroomPost).not.toHaveBeenCalled();
 fireEvent.click(within(dialog).getByRole('button',{name:'Keep posts'}));expect(deleteShowroomPost).not.toHaveBeenCalled();
 (listShowroomPosts as jest.Mock).mockResolvedValue({items:[],total:0});
 fireEvent.click(await screen.findByRole('button',{name:'Delete selected (2)'}));dialog=screen.getByRole('dialog');fireEvent.click(within(dialog).getByRole('button',{name:'Delete 2 posts'}));
 expect(await screen.findByText('Deleted 2 posts.')).toBeInTheDocument();expect(deleteShowroomPost).toHaveBeenCalledWith('first');expect(deleteShowroomPost).toHaveBeenCalledWith('second');
 expect(await screen.findByText('You have no posts yet.')).toBeInTheDocument();
});
test('failed deletion stays selected, while successful posts are removed on refresh',async()=>{
 mount();await screen.findByText('MINI GT Porsche');fireEvent.click(screen.getByRole('button',{name:'Select posts'}));fireEvent.click(screen.getByRole('button',{name:'Select this page'}));
 (deleteShowroomPost as jest.Mock).mockImplementation(id=>id==='first'?Promise.resolve({message:'deleted'}):Promise.reject({response:{data:{detail:'Please try again.'}}}));
 (listShowroomPosts as jest.Mock).mockResolvedValue({items:[second],total:1});
 fireEvent.click(screen.getByRole('button',{name:'Delete selected (2)'}));fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Delete 2 posts'}));
 expect(await screen.findByText('Deleted 1 post.')).toBeInTheDocument();expect(await screen.findByRole('alert')).toHaveTextContent('1 post could not be deleted and remain selected');
 expect(await screen.findByRole('checkbox',{name:'Select My collection'})).toBeChecked();expect(screen.getByText('1 selected')).toBeInTheDocument();
});
test('selection spans pages and deleting the last page returns to an existing page',async()=>{
 (listShowroomPosts as jest.Mock).mockImplementation(({offset})=>Promise.resolve({items:offset?[second]:[first],total:13}));
 mount();await screen.findByText('MINI GT Porsche');fireEvent.click(screen.getByRole('button',{name:'Select posts'}));fireEvent.click(screen.getByRole('checkbox',{name:'Select MINI GT Porsche'}));
 fireEvent.click(screen.getByRole('button',{name:'Go to page 2'}));await screen.findByText('My collection');fireEvent.click(screen.getByRole('checkbox',{name:'Select My collection'}));expect(screen.getByText('2 selected')).toBeInTheDocument();
 (listShowroomPosts as jest.Mock).mockImplementation(({offset})=>Promise.resolve({items:offset?[]:[{...first,id:'remaining',title:'Remaining post'}],total:11}));
 fireEvent.click(screen.getByRole('button',{name:'Delete selected (2)'}));fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Delete 2 posts'}));
 expect(await screen.findByText('Remaining post')).toBeInTheDocument();await waitFor(()=>expect(listShowroomPosts).toHaveBeenLastCalledWith({userId:'seller',limit:12,offset:0}));
});
