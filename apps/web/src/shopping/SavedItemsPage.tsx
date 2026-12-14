import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {listSavedSellingPosts, unlikeShowroomPost} from '../api/showroomApi';
import {ShowroomPost} from '../types/Showroom';
import CImage from '../components/common/CImage';
import defaultItemImage from '../assets/images/default_item_image.jpg';
import {money, priceInCents} from './listings';
import '../layout/pages/showroom/Showroom.scss';
import '../styles/ListingGrid.scss';

const PAGE_SIZE = 12;
export default function SavedItemsPage() {
    const [page, setPage] = useState(1);
    const [posts, setPosts] = useState<ShowroomPost[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [removing, setRemoving] = useState<string | null>(null);
    const [revision, setRevision] = useState(0);
    useEffect(() => {
        let active = true;
        setLoading(true); setError('');
        listSavedSellingPosts({limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE})
            .then(response => {
                if (!active) return;
                if (!response.items.length && page > 1) {setPage(page - 1); return;}
                setPosts(response.items); setTotal(response.total);
            })
            .catch(() => {if (active) setError('Could not load your saved items. Please try again.');})
            .finally(() => {if (active) setLoading(false);});
        return () => {active = false;};
    }, [page, revision]);
    async function remove(id: string) {
        if (removing) return;
        setRemoving(id); setError('');
        try {await unlikeShowroomPost(id); setRevision(value => value + 1);}
        catch {setError('Could not remove this saved item. Please try again.');}
        finally {setRemoving(null);}
    }
    return <section className="showroom-page listing-page-shell" aria-labelledby="saved-items-title">
        <div className="saved-items-toolbar"><div><h1 id="saved-items-title">Saved items</h1><p>Finds you liked and want to revisit. Saving does not reserve an item.</p></div><Link className="shop-button secondary" to="/marketplace">Browse marketplace</Link></div>
        {error && <div role="alert">{error} <button className="shop-button secondary" onClick={() => setRevision(value => value + 1)}>Try again</button></div>}
        {loading ? <p role="status">Loading saved items…</p> : !posts.length ? <p>You haven’t saved any items yet. Tap the heart on a marketplace listing to save it here.</p> : <>
            <p>{total} saved {total === 1 ? 'item' : 'items'}</p>
            <div className="showroom-feed-list listing-grid">{posts.map(post => {
                const status = post.selling_details?.sellingStatus || post.selling_details?.selling_status || 'unavailable';
                const canView = status === 'available' || status === 'pending';
                const content = <>
                    <div className="showroom-card-image-frame marketplace-card-image-frame"><CImage src={post.images[0]?.imageUrl || defaultItemImage} defaultImage={defaultItemImage} alt={post.title} objectFit="cover"/></div>
                    <div className="marketplace-title-row"><h2>{post.title}</h2></div>
                    <div className="marketplace-price-block"><strong>{money(priceInCents(post) || 0, post.selling_details?.currency || 'CAD')}</strong></div>
                    <p className="saved-item-status">{status === 'pending' ? 'Pending / held' : status}</p>
                    <span>{post.author.username || 'Seller'}</span>
                </>;
                return <article key={post.id} className={`showroom-card marketplace-card listing-card${canView ? '' : ' saved-item-unavailable'}`}>
                    {canView ? <Link className="marketplace-card-link" to={`/marketplace/${post.id}`}>{content}</Link> : <div className="marketplace-card-link">{content}<small>This item is no longer available.</small></div>}
                    <button className="shop-button secondary" disabled={!!removing} onClick={() => remove(post.id)} aria-label={`Remove ${post.title} from saved items`}>{removing === post.id ? 'Removing…' : 'Remove from saved'}</button>
                </article>;
            })}</div>
            {total > PAGE_SIZE && <nav className="purchase-actions" aria-label="Saved items pages"><button className="shop-button secondary" disabled={page === 1 || !!removing} onClick={() => setPage(value => value - 1)}>Previous</button><span>Page {page} of {Math.ceil(total / PAGE_SIZE)}</span><button className="shop-button secondary" disabled={page * PAGE_SIZE >= total || !!removing} onClick={() => setPage(value => value + 1)}>Next</button></nav>}
        </>}
    </section>;
}
