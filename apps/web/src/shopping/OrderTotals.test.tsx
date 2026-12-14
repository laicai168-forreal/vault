import {render,screen} from '@testing-library/react';
import {MarketplaceOrder} from '../api/commerceApi';
import OrderTotals from './OrderTotals';

const order={items:[],itemSubtotalCents:200,shippingCents:0,deliveryMethod:'shipping',ownerCheckout:{enabled:true,mode:'live',taxPolicy:'reviewed_no_tax',totalCents:null,taxCents:null}} as unknown as MarketplaceOrder;
test('quoted zero-tax bundle shows the complete payable total before capture',()=>{
    render(<OrderTotals order={order}/>);
    expect(screen.getByText('Tax').nextElementSibling).toHaveTextContent('CAD 0.00');
    expect(screen.getByText('Total').nextElementSibling).toHaveTextContent('CAD 2.00');
    expect(screen.queryByText('Captured total')).not.toBeInTheDocument();
});
test('automatic-tax checkout does not invent an unknown tax amount',()=>{
    render(<OrderTotals order={{...order,ownerCheckout:{...order.ownerCheckout!,taxPolicy:'stripe_tax'}}}/>);
    expect(screen.getByText('Tax').nextElementSibling).toHaveTextContent('Calculated at payment');
    expect(screen.getByText('Before tax')).toBeInTheDocument();
});
test('verified receipt amounts override a changed current configuration',()=>{
    render(<OrderTotals order={{...order,fundedReceipt:{taxCents:26,totalCents:226} as MarketplaceOrder['fundedReceipt']}}/>);
    expect(screen.getByText('Tax').nextElementSibling).toHaveTextContent('CAD 0.26');
    expect(screen.getByText('Captured total').nextElementSibling).toHaveTextContent('CAD 2.26');
});
