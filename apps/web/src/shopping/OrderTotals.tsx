import {MarketplaceOrder} from '../api/commerceApi';
import {money} from './listings';

export default function OrderTotals({order}:{order:MarketplaceOrder}) {
    const saved=order.ownerCheckout;
    const receipt=order.fundedReceipt;
    const zeroTax=saved?.enabled && saved.taxPolicy==='reviewed_no_tax';
    const tax=receipt?.taxCents??saved?.taxCents??(zeroTax?0:null);
    const total=receipt?.totalCents??saved?.totalCents??(order.shippingCents!==null && tax!==null?order.itemSubtotalCents+order.shippingCents+tax:null);
    const captured=receipt!=null || saved?.totalCents!=null;
    return <><h2>Order summary</h2><dl>
        <div><dt>Items</dt><dd>{money(order.itemSubtotalCents,'CAD')}</dd></div>
        <div><dt>{order.deliveryMethod==='pickup'?'Pickup':order.items.length===1?'Shipping':'Combined shipping'}</dt><dd>{order.shippingCents===null?'Awaiting quote':money(order.shippingCents,'CAD')}</dd></div>
        <div><dt>Tax</dt><dd>{tax===null?'Calculated at payment':money(tax,'CAD')}</dd></div>
    </dl>{order.shippingCents!==null && <div className="checkout-total"><span>{captured?'Captured total':total!==null?'Total':'Before tax'}</span>
        <strong>{money(total??order.itemSubtotalCents+order.shippingCents,'CAD')}</strong></div>}</>;
}
