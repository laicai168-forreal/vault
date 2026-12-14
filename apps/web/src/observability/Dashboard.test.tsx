import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {configureStore} from '@reduxjs/toolkit';
import {Provider} from 'react-redux';
import axios from 'axios';
import AdminDashboard,{chartPoints} from './AdminDashboard';
jest.mock('axios',()=>{const get=jest.fn();return {create:()=>({get}),testGet:get};});
jest.mock('../api/applyAuthInterceptors',()=>({applyAuthInterceptors:jest.fn()}));
test('non-admins cannot request or see observations',()=>{const store=configureStore({reducer:{user:()=>({currentUser:{role:'user'}})}});render(<Provider store={store}><AdminDashboard/></Provider>);expect(screen.getByText('Admin access is required.')).toBeInTheDocument();expect((axios as any).testGet).not.toHaveBeenCalled();});
test('graphs fill missing hours and aggregate Vancouver days',()=>{const data={from_time:'2026-12-12T23:00:00Z',until_time:'2026-12-13T02:30:00Z',hourly:[{bucket:'2026-12-13T01:00:00+00:00',kind:'chat_open',count:2}],registrations:[{bucket:'2026-12-12T00:00:00',count:3}]} as any;expect(chartPoints(data,'chat_open').map(row=>row.value)).toEqual([0,0,2,0]);expect(chartPoints(data,'chat_open',true)).toEqual([{label:'2026-12-12',value:2}]);expect(chartPoints(data,'registrations',true)).toEqual([{label:'2026-12-12',value:3}]);});

test('admin sees real response totals, graphs and expandable diagnostics',async()=>{
    const get=(axios as any).testGet;
    get.mockResolvedValue({data:{days:1,timezone:'America/Vancouver',from_time:'2026-12-13T00:00:00Z',until_time:'2026-12-13T02:30:00Z',tracking_started_at:null,totals:{list_view:5,cart_click:2},total_users:4,hourly:[],registrations:[],errors:[{id:'event',created_at:'2026-12-13T01:00:00Z',source:'api',session_id:'session-1',user_id:'user-1',request_id:'request-1',path:'/showroom/missing',status:404,message:'Post not found',stack:'handler.py:42 in get_post'}],error_count:1,offset:0,limit:50,retention_days:90}});
    const store=configureStore({reducer:{user:()=>({currentUser:{role:'admin'}})}});
    render(<Provider store={store}><AdminDashboard/></Provider>);
    expect(await screen.findByText('Registered users · total')).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(6);
    fireEvent.click(screen.getByText('Post not found'));
    expect(screen.getByText('session-1')).toBeInTheDocument();
    expect(screen.getByText('handler.py:42 in get_post')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox'),{target:{value:'1'}});
    await waitFor(()=>expect(get).toHaveBeenLastCalledWith('/admin/observability',expect.objectContaining({params:{days:1,offset:0}})));
});
