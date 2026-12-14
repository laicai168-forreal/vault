import {Link} from 'react-router-dom';
import './Shopping.scss';

export default function HowItWorksPage(){
    return <main className="shopping-page">
        <header className="shopping-heading"><div><span className="shopping-eyebrow">Garajoy guide</span><h1>Buying, shipping and selling</h1>
            <p>Find something you love. Ask questions. Arrange one shipment with its seller.</p></div><Link to="/marketplace">Browse finds</Link></header>
        <section className="checkout-card"><h2>Buy a bundle</h2><ol>
            <li>Open a listing to see its photos and condition, or chat with the seller before deciding.</li>
            <li>Add items to your cart. Items from the same seller stay in one bundle; different sellers have separate orders.</li>
            <li>Request a quote with your Canadian province and postal code. Discuss delivery in chat while the seller packs or estimates the parcel.</li>
            <li>Review the seller’s final shipping charge and total, save your shipping address and receipt email on the order, then continue to Stripe and confirm the same address. No payment is taken while you negotiate.</li>
            <li>After payment is verified, the order shows your receipt and delivery status. Return to <Link to="/purchases">Orders &amp; quotes</Link> at any time.</li>
        </ol><p>Your cart and quote do not reserve stock. A seller can hold a bundle during discussion, and opening checkout temporarily protects it while you pay.</p>
        <p>Shipping to Manitoba and Saskatchewan is unavailable during the beta. Payments are in CAD; Garajoy currently charges zero commission.</p></section>
        <section className="checkout-card"><h2>Ship the whole bundle</h2><ol>
            <li>As the seller, open <Link to="/purchases?role=selling">Selling orders</Link>. Wait for Garajoy’s verified payment receipt and check the saved delivery address before dispatch.</li>
            <li>Pack every item together and measure the outer parcel. Buy a suitable label in your own carrier or shipping-provider account.</li>
            <li>Record the carrier, tracking reference and parcel measurements on the order. UniUni, Dragonfly and labels booked through Stallion can be recorded here.</li>
            <li>The buyer follows the tracking and confirms receipt after the complete bundle arrives.</li>
        </ol><p>Garajoy records your shipment; it does not buy labels or promise a carrier’s price or service coverage. Agree the final shipping charge before payment.</p></section>
        <section className="checkout-card"><h2>If something goes wrong</h2>
            <p>Use the order’s chat for product or shipping questions, and “Report an order concern” if you need administrator review. Never send card details, passwords or verification codes in chat.</p>
            <p>If payment looks stuck, use “Check payment status” on the existing order. A return from Stripe alone does not mean payment succeeded; wait for the verified receipt before shipping.</p>
            <p>A seller can issue a full refund from the order. A refund does not bring shipped items back: discuss any return in chat and record it after the whole bundle reaches the seller.</p>
            <p>Changed delivery details need review before shipping. A chat message does not replace the address saved with the paid order.</p></section>
        <section className="checkout-card"><h2>Open a storefront</h2><p>Paid selling starts with our first storefront. More sellers can join in a later release.</p>
            <Link className="shop-button secondary" to="/seller-setup">Seller setup</Link></section>
    </main>;
}
