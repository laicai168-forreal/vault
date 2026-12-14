import {trackEvent} from '../observability/events';
import {listingLocation} from './listingLocation';
import {getShowroomPost,updateShowroomSellingStatus} from '../api/showroomApi';
import QuantitySelector,{availableUnits} from "./QuantitySelector";
import { ReactNode, useEffect, useState } from "react";
import { FaShoppingCart, FaRegCommentDots } from "react-icons/fa";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { RootState } from "../store/store";
import { ShowroomPost } from "../types/Showroom";
import { addToCart, useCart, useCartQuantities, setCartQuantity } from "./cart";
import { money, priceInCents, unavailableReason } from "./listings";
import "./Shopping.scss";
import {useDispatch} from 'react-redux';
import {showLoginModal} from '../store/auth/authSlice';

export default function PurchasePanel({ post:initialPost,hideChat=false,saveActions }: { post: ShowroomPost;hideChat?:boolean;saveActions?:ReactNode }) {
    const [post,setPost]=useState(initialPost),[changing,setChanging]=useState(false);
    useEffect(()=>setPost(initialPost),[initialPost]);
    const navigate = useNavigate();
    const dispatch=useDispatch();
    const user = useSelector((state: RootState) => state.user.currentUser);
    const signedIn = useSelector((state: RootState) => state.auth.isAuthenticated);
    const ids = useCart();
    const quantities=useCartQuantities(), quantity=quantities[post.id]||1;
    const [quantityChecking,setQuantityChecking]=useState(false);
    const [error, setError] = useState("");
    const [added, setAdded] = useState(false);
    const [checking,setChecking]=useState(false);
    async function selectListing(buy:boolean){
        if(checking||quantityChecking)return;
        if(buy&&!signedIn){dispatch(showLoginModal(`/checkout?items=${post.id}`));return;}
        if(!buy)trackEvent('cart_click');
        setChecking(true);setError('');
        try{
            const fresh=await getShowroomPost(post.id);setPost(fresh);
            const blocked=unavailableReason(fresh,user?.id);
            if(blocked){setError(blocked);return;}
            if(quantity>availableUnits(fresh)){const max=availableUnits(fresh);if(max>0)setCartQuantity(post.id,max);setError(`Only ${max} units remain. Review your quantity before continuing.`);return;}
            setCartQuantity(post.id,quantity);
            if(buy)navigate(`/checkout?items=${fresh.id}`);
            else{addToCart(fresh.id,quantity);setAdded(true);}
        }catch(e){setError('Unable to verify current item status. Please refresh and try again.');}
        finally{setChecking(false);}
    }
    const reason = unavailableReason(post, user?.id);
    const shipping = post.selling_details?.shippingSupported ?? post.selling_details?.shipping_supported;
    const pickup=post.selling_details?.pickupSupported??post.selling_details?.pickup_supported??true;
    const chatPath = `/messages?${new URLSearchParams({ userId: post.author.id, showroomPostId: post.id })}`;
    function go(path: string) {
        if (signedIn) navigate(path);
        else dispatch(showLoginModal(path));
    }
    return <section className="purchase-panel" aria-label="Buy this listing">
        <div className="purchase-price">{money(priceInCents(post) || 0, post.selling_details?.currency || "USD")}{shipping && <span className="listing-shipping-extra">+ shipping</span>}</div>
        <div className="purchase-facts"><span>{post.selling_details?.quantity??1} in stock · {availableUnits(post)} available</span><span>{post.selling_details?.condition || "Ask about condition"}</span><span>{listingLocation(post.selling_details)}</span></div>
        {user?.id === post.author.id ? <div><p className="shopping-muted">This is your listing. Buyers will see purchase and chat options here.</p><label>Availability<select className="garajoy-select" aria-label="Listing availability" disabled={changing||(post.selling_details?.sellingStatus||post.selling_details?.selling_status)==='sold'} value={post.selling_details?.sellingStatus||post.selling_details?.selling_status||'available'} onChange={async e=>{setChanging(true);setError('');try{setPost(await updateShowroomSellingStatus(post.id,{sellingStatus:e.target.value as 'available'|'pending'|'unavailable'}));}catch(ex){setError((ex as any)?.response?.data?.detail||'Availability could not be saved. A reserved or paid item cannot be changed.');}finally{setChanging(false);}}}><option value="available">Available</option><option value="pending">Pending</option><option value="unavailable">Unavailable</option>{['sold'].includes(post.selling_details?.sellingStatus||post.selling_details?.selling_status||'')&&<option value={post.selling_details?.sellingStatus||post.selling_details?.selling_status||'pending'}>{post.selling_details?.sellingStatus||post.selling_details?.selling_status}</option>}</select></label>{error&&<p role="alert">{error}</p>}</div> : <>
            {reason && <p role="status" className="shopping-warning">{reason}</p>}
            <QuantitySelector post={post} value={quantity} onChange={count=>setCartQuantity(post.id,count)} onFresh={setPost} onChecking={setQuantityChecking}/>
            <div className="purchase-actions">
                <button className="shop-button primary" disabled={!!reason||checking||quantityChecking} onClick={() => selectListing(true)}>Buy now</button>
                <button className="shop-button secondary" disabled={!!reason||checking||quantityChecking} onClick={() => selectListing(false)}><FaShoppingCart aria-hidden="true"/>{ids.includes(post.id) ? "Added to cart" : "Add to cart"}</button>
                {!hideChat&&<button className="shop-button quiet" onClick={() => go(chatPath)}><FaRegCommentDots aria-hidden="true"/>Chat with seller</button>}
            </div>
            {added && <p role="status">Saved to your cart. <Link to="/cart">View cart</Link></p>}
            {error && <p role="alert" className="shopping-warning">{error}</p>}
        </>}
        <small className="purchase-delivery-note">{shipping&&pickup?'Shipping or local meetup available. Add more from this seller for combined shipping.':shipping?'Shipping only. Add more from this seller for combined shipping.':pickup?'Local meetup only; agree pickup with the seller.':'Currently unavailable for delivery.'}</small>
        {user?.id !== post.author.id && <small>Adding to cart doesn’t reserve an item. Agree one delivery quote with the seller, then pay securely from your order.</small>}
        <div className="listing-save-actions">
            <Link className="seller-more" to={`/marketplace?${new URLSearchParams({ sellerId: post.author.id })}`}>More from {post.author.username || "this seller"}</Link>
            {saveActions && <div className="listing-save-buttons">{saveActions}</div>}
        </div>
    </section>;
}
