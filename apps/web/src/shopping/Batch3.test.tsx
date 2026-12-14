import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {Provider} from 'react-redux';
import {configureStore} from '@reduxjs/toolkit';
import {QuoteEditor,newerOrder} from './OrderDetailPage';
import {MarketplaceOrder,quoteMarketplaceOrder,submitFeedback} from '../api/commerceApi';
import {clampMoney} from './moneyInput';
import FeedbackPage from './FeedbackPage';
import MessagingLauncher from '../components/MessagingLauncher';
jest.mock('../api/commerceApi',()=>({quoteMarketplaceOrder:jest.fn(),submitFeedback:jest.fn(),commerceError:(e:Error)=>e.message}));
jest.mock('../hooks/useMessageInbox',()=>()=>({items:[],totalUnreadCount:2,loading:false}));
const order={itemSubtotalCents:1000,items:[{postId:'one',canQuote:true}],id:'order',status:'quoted',viewerRole:'selling',deliveryMethod:'shipping',quoteRevision:2,quoteNote:'',shippingCents:100,updatedAt:'2026-11-30T12:00:00Z'} as MarketplaceOrder;
function host(element:React.ReactNode,signedIn=true){const store=configureStore({reducer:{auth:()=>({isAuthenticated:signedIn}),user:()=>({currentUser:{}})}});return render(<Provider store={store}><MemoryRouter>{element}</MemoryRouter></Provider>);}
beforeEach(()=>jest.clearAllMocks());
test('negative price and shipping inputs clamp to zero without filling an empty input',()=>{expect(clampMoney('-1.25')).toBe('0');expect(clampMoney('')).toBe('');expect(clampMoney('1.25')).toBe('1.25');host(<QuoteEditor order={order} onSaved={jest.fn()}/>);fireEvent.change(screen.getByLabelText('Combined shipping price (CAD)'),{target:{value:'-3'}});expect(screen.getByLabelText('Combined shipping price (CAD)')).toHaveValue('0');});
test('quote HTTP200 resets the loading button and delivers the saved revision',async()=>{let resolve!:(o:MarketplaceOrder)=>void;(quoteMarketplaceOrder as jest.Mock).mockImplementation(()=>new Promise(r=>resolve=r));const saved=jest.fn();host(<QuoteEditor order={order} onSaved={saved}/>);fireEvent.click(screen.getByRole('button',{name:'Propose shipping quote'}));expect(screen.getByRole('button',{name:'Saving quote…'})).toBeDisabled();resolve({...order,quoteRevision:3});await waitFor(()=>expect(screen.getByRole('button',{name:'Propose shipping quote'})).toBeEnabled());expect(saved).toHaveBeenCalledWith(expect.objectContaining({quoteRevision:3}));});
test('late successful quote reads cannot revive a cancelled request or replace newer quote data',()=>{const cancelled:MarketplaceOrder={...order,status:'cancelled',updatedAt:'2026-11-30T12:01:00Z'};expect(newerOrder(cancelled,{...order,updatedAt:'2026-11-30T12:02:00Z'})).toBe(cancelled);expect(newerOrder({...order,quoteRevision:3},order).quoteRevision).toBe(3);});
test('quick actions expose Sell Messages Feedback and unread count',()=>{host(<MessagingLauncher/>);for(const name of ['Sell','Messages','Feedback'])expect(screen.getByRole('button',{name:new RegExp(name)})).toBeInTheDocument();expect(screen.getByLabelText('2 unread messages')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:/Messages/}));expect(screen.getByRole('region',{name:'Recent messages'})).toBeInTheDocument();});
test('guest feedback draft stays on the page and does not submit until signed in',()=>{host(<FeedbackPage/>,false);fireEvent.change(screen.getByLabelText('Your feedback'),{target:{value:'The quote button needs clearer text.'}});fireEvent.click(screen.getByRole('button',{name:'Send feedback'}));expect(submitFeedback).not.toHaveBeenCalled();expect(screen.getByLabelText('Your feedback')).toHaveValue('The quote button needs clearer text.');});
