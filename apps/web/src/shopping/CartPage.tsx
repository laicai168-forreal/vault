import usePendingOrders from './usePendingOrders';
import { useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { RootState } from "../store/store";
import { removeFromCart, useCart, useCartQuantities } from "./cart";
import { checkoutPath, groupListings, money, priceInCents, unavailableReason } from "./listings";
import { useListings } from "./useListings";
import fallback from "../assets/images/default_item_image.jpg";
import "./Shopping.scss";

export default function CartPage() {
    const quantities=useCartQuantities();
    const ids = useCart();
    const { posts, missing, error, loading, refresh } = useListings(ids);
    const user = useSelector((state: RootState) => state.user.currentUser);
    const pending=usePendingOrders(user?.id);
    const [storageError, setStorageError] = useState("");
    const [excluded, setExcluded] = useState<string[]>([]);
    const allAvailable = posts.filter(item => !unavailableReason(item, user?.id));
    const selected = allAvailable.filter(item => !excluded.includes(item.id));
    function selectItems(itemIds: string[], checked: boolean) {
        setExcluded(current => checked ? current.filter(id => !itemIds.includes(id)) : Array.from(new Set([...current, ...itemIds])));
    }
    const navigate = useNavigate();
    function remove(id: string) {
        try { removeFromCart(id); setStorageError(""); } catch { setStorageError("Your browser couldn’t save this change. Please allow site storage and try again."); }
    }
    return <div className="shopping-page">
        <header className="shopping-heading"><div><span className="shopping-eyebrow">Good finds, together</span><h1>Your cart <span>({ids.length})</span></h1><p>Bundle finds from the same seller and arrange one shipment.</p></div><Link to="/marketplace">Keep exploring</Link></header>
        <p className="shopping-storage-note">Saved in this browser. The cart does not reserve items; a seller hold or open checkout can protect a requested bundle.</p>
        {pending.error&&<p role="alert">{pending.error}</p>}{(error || storageError) && <div role="alert" className="shopping-warning">{error || storageError} {error && <button className="shop-button quiet" onClick={refresh}>Try again</button>}</div>}
        {loading || pending.checking ? <p role="status">Refreshing prices and availability…</p> : !ids.length ? <section className="shopping-empty"><h2>Your next treasure is waiting</h2><p>Add a find, then explore more from the same seller.</p><Link className="shop-button primary" to="/marketplace">Browse marketplace</Link></section> : <>
            <div className="cart-selection-bar">
                <label><input type="checkbox" aria-label="Select all available items"
                    disabled={!allAvailable.length} checked={allAvailable.length > 0 && selected.length === allAvailable.length}
                    ref={input => { if (input) input.indeterminate = selected.length > 0 && selected.length < allAvailable.length; }}
                    onChange={event => selectItems(allAvailable.map(item => item.id), event.target.checked)} />Select available items</label>
                <span>{selected.length} selected · {groupListings(selected).length} seller bundles</span>
                <button className="shop-button primary" disabled={!!error || !!pending.error || pending.checking || !selected.length}
                    onClick={() => navigate(`/checkout?${new URLSearchParams({ items: selected.map(item => item.id).join(",") })}`)}>Checkout selected</button>
            </div>
            {missing.map(id => <div className="shopping-unavailable" key={id}><span>This listing is no longer available.</span><button className="shop-button quiet" onClick={() => remove(id)}>Remove unavailable listing</button></div>)}
            {groupListings(posts).map(group => {
                const eligible = group.items.filter(item => !unavailableReason(item, user?.id));
                const available = eligible.filter(item => !excluded.includes(item.id));
                const shipsTogether = available.length > 0 && groupListings(available)[0].shippingSupported;
                const subtotal = available.reduce((sum, item) => sum + (priceInCents(item) || 0)*(quantities[item.id]||1), 0);
                return <section className="seller-cart" key={group.key} aria-label={`Cart seller: ${group.seller.username || "Seller"} (${group.currency})`}>
                    <header><div><label className="seller-bundle-select"><input type="checkbox"
                        aria-label={`Select all from ${group.seller.username || "Seller"} (${group.currency})`}
                        disabled={!eligible.length} checked={eligible.length > 0 && available.length === eligible.length}
                        ref={input => { if (input) input.indeterminate = available.length > 0 && available.length < eligible.length; }}
                        onChange={event => selectItems(eligible.map(item => item.id), event.target.checked)} />Select seller bundle</label><h2><Link to={`/users/${group.seller.id}`}>{group.seller.username || "Seller"}</Link></h2></div><Link to={`/marketplace?sellerId=${group.seller.id}`}>Shop this seller</Link></header>
                    <div className="seller-cart-layout"><div className="cart-items">{group.items.map(post => {
                        const reason = unavailableReason(post, user?.id);
                        return <article className={`cart-item selectable-cart-item${reason ? " unavailable" : ""}`} key={post.id}>
                            <input type="checkbox" aria-label={`Select ${post.title}`} disabled={!!reason}
                                checked={!reason && !excluded.includes(post.id)} onChange={event => selectItems([post.id], event.target.checked)} />
                            <Link to={`/marketplace/${post.id}`}><img src={post.images?.[0]?.imageUrl || fallback} alt={post.title} /></Link>
                            <div><Link to={`/marketplace/${post.id}`}><h3>{post.title}</h3></Link><p>{post.selling_details?.condition || "Condition not specified"} · Quantity {quantities[post.id]||1}</p><p>{reason || "One item · available"}</p><button className="shop-text-button" onClick={() => remove(post.id)}>Remove</button></div>
                            <strong>{money((priceInCents(post) || 0)*(quantities[post.id]||1), group.currency)}</strong>
                        </article>;
                    })}</div><aside className="cart-summary"><h3>Selected item subtotal</h3><strong className="summary-amount">{money(subtotal, group.currency)}</strong><p>{available.length} selected item{available.length === 1 ? "" : "s"}</p><div className="shipping-hint"><strong>{!available.length ? "Select items for delivery" : shipsTogether ? "Combine shipping" : "Arrange delivery"}</strong><p>{!available.length ? "Choose items from this seller to build your bundle." : shipsTogether ? "One seller, one quote for all selected items together. Delivery is not charged separately per item." : "One or more items require a local arrangement. Confirm delivery with the seller."}</p></div><button className="shop-button primary" disabled={!!error || !!pending.error || pending.checking || !available.length} onClick={() => navigate(checkoutPath({ ...group, items: available }))}>Checkout with this seller</button><small>Shipping and any applicable tax are confirmed before payment. Different sellers check out separately.</small></aside></div>
                </section>;
            })}
        </>}
    </div>;
}
