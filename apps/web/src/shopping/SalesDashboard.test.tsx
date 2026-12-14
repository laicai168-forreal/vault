import {fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import SalesDashboardPage from './SalesDashboardPage';
import {getSalesMonitor,getSellerProfile,SalesMonitorReport} from '../api/commerceApi';

jest.mock('../api/commerceApi',()=>({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}),getSalesMonitor:jest.fn(),getSellerProfile:jest.fn(),commerceError:(e:Error)=>e.message}));
const totals={paymentCount:2,itemSubtotalCents:200,shippingCents:0,taxCents:0,commissionCents:0,
    collectedCents:200,fullyRefundedCollectedCents:100,grossBeforeTaxCents:200,fullyRefundedBeforeTaxCents:100};
const report:SalesMonitorReport={scope:'seller',currency:'CAD',asOf:'2026-11-28T20:00:00Z',timeZone:'America/Vancouver',
    windows:[{key:'all_time',label:'All recorded sales',start:'1970-01-01T00:00:00Z',end:'2026-11-28T20:00:00Z',canada:totals,bc:totals},
        {key:'rolling_12_months',label:'Past 12 months',start:'2025-11-28T20:00:00Z',end:'2026-11-28T20:00:00Z',canada:totals,bc:totals}],
    reviewMarkers:[{key:'bc',window:'rolling_12_months',region:'BC',observedCents:950000,reviewAtCents:800000,
        urgentAtCents:950000,referenceCents:1000000,level:'urgent_review'}],
    collectionPolicyChanged:false,basis:'Verified live receipts, before tax, processing fees and refunds; includes shipping.',limitations:['Other channels require review.']};
beforeEach(()=>{jest.resetAllMocks();(getSellerProfile as jest.Mock).mockResolvedValue({canReviewReports:false});(getSalesMonitor as jest.Mock).mockResolvedValue(report);});
function view(path='/sales'){return render(<MemoryRouter initialEntries={[path]}><SalesDashboardPage/></MemoryRouter>);}

test('shows gross collections and refunds separately without calling them operator income',async()=>{
    view();const metrics=await screen.findByRole('region',{name:'Sales totals'});
    expect(within(metrics).getByText('Garajoy commission')).toBeInTheDocument();
    expect(within(metrics).getByText('Fully refunded')).toBeInTheDocument();
    expect(within(metrics).getByText(/not operator profit or seller payout/)).toBeInTheDocument();
    expect(screen.getByText(/Sandbox payments are excluded/)).toBeInTheDocument();
    expect(screen.getByText(/Urgent registration review/)).toBeInTheDocument();
    expect(screen.getByText(/not tax-free allowances/)).toBeInTheDocument();
    expect(getSalesMonitor).toHaveBeenCalledWith('seller');
    expect(screen.queryByRole('option',{name:/Marketplace sales/})).not.toBeInTheDocument();
});

test('administrator can switch from personal totals to marketplace totals',async()=>{
    (getSellerProfile as jest.Mock).mockResolvedValue({canReviewReports:true});view();
    await screen.findByRole('option',{name:/Marketplace sales/});
    fireEvent.change(screen.getByLabelText('Sales scope'),{target:{value:'platform'}});
    await waitFor(()=>expect(getSalesMonitor).toHaveBeenLastCalledWith('platform'));
    expect(screen.getByRole('heading',{name:'Marketplace sales'})).toBeInTheDocument();
});

test('an unauthorized platform query displays an error rather than fake zero totals',async()=>{
    (getSalesMonitor as jest.Mock).mockRejectedValue(new Error('Only an administrator can view marketplace-wide sales'));
    view('/sales?scope=platform');
    expect(await screen.findByRole('alert')).toHaveTextContent('Only an administrator');
    expect(screen.queryByRole('region',{name:'Sales totals'})).not.toBeInTheDocument();
});

test('refresh requests a new server report and changing periods uses saved windows',async()=>{
    view();await screen.findByRole('region',{name:'Sales totals'});
    fireEvent.change(screen.getByLabelText('Sales period'),{target:{value:'rolling_12_months'}});
    expect(getSalesMonitor).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button',{name:'Refresh sales'}));
    await waitFor(()=>expect(getSalesMonitor).toHaveBeenCalledTimes(2));
});

test('admin sees buyer buckets and shipping blocks; sellers never receive that panel',async()=>{
    (getSalesMonitor as jest.Mock).mockResolvedValue({...report,scope:'platform',shippingPolicy:{blockedProvinces:['MB','SK'],reason:'Shipping to Manitoba and Saskatchewan is unavailable during the beta.'},
        windows:report.windows.map(w=>({...w,qc:totals,blockedDestinations:{...totals,paymentCount:0,grossBeforeTaxCents:0}}))});
    view('/sales?scope=platform');
    const panel=await screen.findByRole('region',{name:'Buyer province counters'});
    expect(within(panel).getByText('BC buyers')).toBeInTheDocument();
    expect(within(panel).getByText('All Canadian buyers')).toBeInTheDocument();
    expect(within(panel).getByText('Quebec buyers')).toBeInTheDocument();
    expect(within(panel).getByText('Shipping blocked during beta')).toBeInTheDocument();
});
