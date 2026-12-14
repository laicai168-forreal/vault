import {useState} from 'react';
import {useSelector} from 'react-redux';
import {FaShoppingCart, FaCheck} from 'react-icons/fa';
import {getShowroomPost} from '../api/showroomApi';
import {RootState} from '../store/store';
import {ShowroomPost} from '../types/Showroom';
import {addToCart, useCart} from './cart';
import {unavailableReason} from './listings';
import {trackEvent} from '../observability/events';
export default function QuickCartButton({post,onError}:{post:ShowroomPost;onError:(error:string)=>void}) {
    const userId = useSelector((state:RootState)=>state.user.currentUser?.id);
    const cart = useCart(), [busy,setBusy] = useState(false);
    const added=cart.includes(post.id), reason=unavailableReason(post,userId);
    async function add() {
        if(busy || added || reason) return;
        trackEvent('cart_click'); setBusy(true); onError('');
        try {
            const fresh = await getShowroomPost(post.id), blocked = unavailableReason(fresh,userId);
            if(blocked) {onError(blocked);return;}
            addToCart(fresh.id,1);
        } catch(error) {onError(error instanceof Error && !('isAxiosError' in error) ? error.message : 'Unable to check this item. Please try again.');}
        finally {setBusy(false);}
    }
    return <button type="button" className="marketplace-cart-button" aria-label={`${added?'Added to cart':'Add to cart'}: ${post.title}`} title={reason || (added?'Already in your cart':'Add to cart')} disabled={busy || added || !!reason} onClick={add}>{added?<FaCheck aria-hidden="true"/>:<FaShoppingCart aria-hidden="true"/>}</button>;
}
