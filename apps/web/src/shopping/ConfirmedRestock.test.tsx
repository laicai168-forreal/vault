import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import ConfirmedRestockControls from './ConfirmedRestockControls';
import {PaymentFinancialReview,releaseRefundedInventory} from '../api/commerceApi';
jest.mock('../api/commerceApi',()=>({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}),releaseRefundedInventory:jest.fn(),commerceError:(e:Error)=>e.message}));
const value:PaymentFinancialReview={requiresReview:false,revision:7,inventoryRelease:{released:false,allowedActions:['returned'],inventoryHash:'a'.repeat(64),deliveryRevision:3,heldItemCount:2,items:[{postId:'one',title:'First find',condition:'Used'},{postId:'two',title:'Second find',condition:'New'}]}};
beforeEach(()=>{jest.resetAllMocks();Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:jest.fn(()=>'44444444-4444-4444-8444-444444444444')}});});
function view(financial=value,paymentId='payment-one',onUpdated=jest.fn()){return <MemoryRouter><ConfirmedRestockControls paymentId={paymentId} financial={financial} onUpdated={onUpdated}/></MemoryRouter>;}
function prepare(){fireEvent.click(screen.getByRole('button',{name:'Confirm complete return and restock'}));}
function confirmBoth(){for(const box of screen.getAllByRole('checkbox'))fireEvent.click(box);}

test('both physical custody and listing accuracy confirmations are required for the complete bundle',async()=>{
    (releaseRefundedInventory as jest.Mock).mockResolvedValue({releaseId:'release-one',replayed:false});const updated=jest.fn();render(view(value,'payment-one',updated));prepare();
    const submit=screen.getByRole('button',{name:'Confirm complete bundle and restock'});expect(submit).toBeDisabled();
    fireEvent.click(screen.getAllByRole('checkbox')[0]);expect(submit).toBeDisabled();expect(releaseRefundedInventory).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('checkbox')[1]);fireEvent.click(submit);
    await waitFor(()=>expect(updated).toHaveBeenCalledTimes(1));
    expect(releaseRefundedInventory).toHaveBeenCalledWith('payment-one',expect.objectContaining({itemIds:['one','two'],expectedRevision:7,expectedDeliveryRevision:3,expectedInventoryHash:'a'.repeat(64),confirmCompleteCustody:true,confirmListingAccuracy:true}));
    expect(screen.getByRole('status')).toHaveTextContent('Current availability may have changed');
});

test('uncertain retry preserves the exact release identity and whole bundle',async()=>{
    (releaseRefundedInventory as jest.Mock).mockRejectedValueOnce(new Error('Connection interrupted')).mockResolvedValue({releaseId:'release-one',replayed:true});render(view());prepare();confirmBoth();fireEvent.click(screen.getByRole('button',{name:'Confirm complete bundle and restock'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Connection interrupted');
    fireEvent.click(screen.getByRole('button',{name:'Confirm complete bundle and restock'}));
    await waitFor(()=>expect(releaseRefundedInventory).toHaveBeenCalledTimes(2));
    expect((releaseRefundedInventory as jest.Mock).mock.calls[1]).toEqual((releaseRefundedInventory as jest.Mock).mock.calls[0]);
});

test('changed listing details require another inspection before submit',()=>{
    const page=render(view());prepare();confirmBoth();
    page.rerender(view({...value,inventoryRelease:{...value.inventoryRelease!,inventoryHash:'b'.repeat(64)}}));
    expect(screen.getByRole('button',{name:'Confirm complete bundle and restock'})).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('bundle details changed');expect(releaseRefundedInventory).not.toHaveBeenCalled();
});

test('a new order resets the previous custody confirmations',()=>{
    const page=render(view());prepare();confirmBoth();page.rerender(view(value,'payment-two'));prepare();
    expect(screen.getAllByRole('checkbox').every(x=>!(x as HTMLInputElement).checked)).toBe(true);
    expect(screen.getByRole('button',{name:'Confirm complete bundle and restock'})).toBeDisabled();
});

test('financial holds and already released stock do not offer release actions',()=>{
    const page=render(view({...value,requiresReview:true}));expect(screen.queryByRole('button')).not.toBeInTheDocument();
    page.rerender(view({...value,inventoryRelease:{released:true,allowedActions:[],releaseId:'old-release'}}));
    expect(screen.getByRole('status')).toHaveTextContent('inventory release is recorded');expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
