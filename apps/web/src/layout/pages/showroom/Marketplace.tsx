import {listingLocation} from '../../../shopping/listingLocation';
import "./Showroom.scss";
import "../../../styles/ListingGrid.scss";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";

import { listSavedSellingPosts, listShowroomFeed, listShowroomPosts } from "../../../api/showroomApi";
import QuickCartButton from "../../../shopping/QuickCartButton";
import SaveItemButton from "../../../shopping/SaveItemButton";
import defaultAvatar from "../../../assets/images/default-avatar.jpg";
import defaultItemImage from "../../../assets/images/default_item_image.jpg";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CInfoBlock from "../../../components/common/CInfoBlock";
import { RootState } from "../../../store/store";
import { ShowroomPost } from "../../../types/Showroom";

export default function Marketplace() {
    const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
    const [searchParams, setSearchParams] = useSearchParams();
    const currentUserId = useSelector((state: RootState) => state.user.currentUser?.id);
    const [savedIds, setSavedIds] = useState<string[]>([]);
    const [savedLoading, setSavedLoading] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [posts, setPosts] = useState<ShowroomPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const shippingOnly = searchParams.get("shippingSupported") === "true";
    const statusParam = searchParams.get("sellingStatus");
    const sellingStatus = statusParam === "available" || statusParam === "pending" ? statusParam : undefined;

    // Retire old filters so saved URLs cannot leave invisible restrictions active.
    useEffect(() => {
        const next = new URLSearchParams(searchParams);
        ["sellerQuery", "minPrice", "maxPrice"].forEach((key) => next.delete(key));
        if (statusParam && statusParam !== "available" && statusParam !== "pending") next.delete("sellingStatus");
        if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
    }, [searchParams, setSearchParams, statusParam]);

    const updateFilter = (key: "shippingSupported" | "sellingStatus", value: string) => {
        const next = new URLSearchParams(searchParams);
        if (value) next.set(key, value);
        else next.delete(key);
        setSearchParams(next);
    };

    const tagKey = (searchParams.get("tag") || "").trim();
    const carId = (searchParams.get("carId") || "").trim();
    const carLabel = (searchParams.get("carLabel") || "").trim();

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError(null);

        const request = isAuthenticated && !searchParams.get("sellerId")
            ? listShowroomFeed("recent", {
                limit: 24,
                offset: 0,
                postType: "selling",
                keyword: searchParams.get("keyword") || undefined,
                shippingSupported: shippingOnly ? true : undefined,
                sellingStatus,
                tagKey: tagKey || undefined,
                carId: carId || undefined,
            })
            : listShowroomPosts({
                userId: searchParams.get("sellerId") || undefined,
                limit: 24,
                offset: 0,
                postType: "selling",
                keyword: searchParams.get("keyword") || undefined,
                shippingSupported: shippingOnly ? true : undefined,
                sellingStatus,
                tagKey: tagKey || undefined,
                carId: carId || undefined,
            });

        request
            .then((response) => {
                if (active) setPosts(response.items || []);
            })
            .catch((loadError: any) => {
                if (active) setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load marketplace posts.");
            })
            .finally(() => { if (active) setLoading(false); });

        return () => { active = false; };
    }, [carId, isAuthenticated, searchParams, sellingStatus, shippingOnly, tagKey]);

    useEffect(() => {
        let active = true;
        setSavedIds([]);
        setSaveError('');
        if (!isAuthenticated || !currentUserId || !posts.length) { setSavedLoading(false); return; }
        setSavedLoading(true);
        listSavedSellingPosts({postIds: posts.map(post => post.id).join(','), limit: 48})
            .then(response => { if (active) setSavedIds(response.items.map(post => post.id)); })
            .catch(() => { if (active) setSaveError('Saved-item status could not be loaded. Refresh to try again.'); })
            .finally(() => { if (active) setSavedLoading(false); });
        return () => { active = false; };
    }, [posts, isAuthenticated, currentUserId]);

    const clearDiscoveryFilter = () => {
        const next = new URLSearchParams(searchParams);
        next.delete("tag");
        next.delete("carId");
        next.delete("carLabel");
        setSearchParams(next);
    };

    const keyword = (searchParams.get("keyword") || "").trim();

    const formatListingAge = (value?: string | null) => {
        if (!value) return "Recently posted";
        const createdAt = new Date(value);
        if (Number.isNaN(createdAt.getTime())) return "Recently posted";

        const diffMs = Date.now() - createdAt.getTime();
        const diffHours = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60)));
        if (diffHours < 24) {
            return `${diffHours} hours ago`;
        }

        const diffDays = Math.floor(diffHours / 24);
        if (diffDays < 7) {
            return `${diffDays} days ago`;
        }

        return createdAt.toLocaleDateString();
    };

    return (
        <CContainer className="showroom-page marketplace-page listing-page-shell">
            <div className="marketplace-filters" aria-label="Marketplace filters">
                <fieldset className="marketplace-filter-group">
                    <legend>Shipping</legend>
                    <div className="marketplace-filter-choices">
                        <button type="button" aria-pressed={!shippingOnly} onClick={() => updateFilter("shippingSupported", "")}>All listings</button>
                        <button type="button" aria-pressed={shippingOnly} onClick={() => updateFilter("shippingSupported", "true")}>Shipping available</button>
                    </div>
                </fieldset>
                <fieldset className="marketplace-filter-group">
                    <legend>Status</legend>
                    <div className="marketplace-filter-choices">
                        <button type="button" aria-pressed={!sellingStatus} onClick={() => updateFilter("sellingStatus", "")}>Available &amp; pending</button>
                        <button type="button" aria-pressed={sellingStatus === "available"} onClick={() => updateFilter("sellingStatus", "available")}>Available</button>
                        <button type="button" aria-pressed={sellingStatus === "pending"} onClick={() => updateFilter("sellingStatus", "pending")}>Pending / held</button>
                    </div>
                </fieldset>
            </div>
            {searchParams.get("sellerId") && <span>Finds from this seller</span>}
            {keyword && <div className="marketplace-search-summary">Results for “{keyword}”</div>}
            <CInfoBlock type="error" show={!!error}>
                {error}
            </CInfoBlock>

            {(tagKey || carId) && (
                <div className="showroom-discovery-banner">
                    <div>
                        <strong>{tagKey ? `Topic: #${tagKey}` : `Car: ${carLabel || "Linked model"}`}</strong>
                        <span>{tagKey ? "Marketplace is narrowed to selling posts for this topic." : "Marketplace is narrowed to selling posts related to this linked car."}</span>
                    </div>
                    <CButton theme="outline-primary" size="small" onClick={clearDiscoveryFilter}>
                        Clear Filter
                    </CButton>
                </div>
            )}

            {saveError && <p role="alert">{saveError}</p>}
            {loading ? (
                <div className="showroom-empty">Loading marketplace listings...</div>
            ) : posts.length ? (
                <div className="showroom-feed-list listing-grid">
                    {posts.map((post) => (
                        <article key={post.id} className="showroom-card marketplace-card listing-card">
                            <div className="marketplace-photo">
                            <Link to={`/marketplace/${post.id}`}>
                            <div className="showroom-card-image-frame marketplace-card-image-frame">
                                <CImage
                                    src={post.images?.[0]?.imageUrl || defaultItemImage}
                                    defaultImage={defaultItemImage}
                                    alt={post.title}
                                    objectFit="cover"
                                />
                            </div>
                            </Link>
                            <QuickCartButton post={post} onError={setSaveError}/>
                            {(post.selling_details?.quantity||1)>1&&<span className="marketplace-stock-count" title="Multiple units available">{post.selling_details?.availableQuantity??post.selling_details?.quantity} available</span>}
                            </div>
                            <Link to={`/marketplace/${post.id}`} className="marketplace-card-link">
                            <div className="marketplace-card-copy">
                                <div className="marketplace-title-row">
                                    <h2>
                                        {(post.selling_details?.shippingSupported ?? post.selling_details?.shipping_supported) && (
                                            <span className="marketplace-shipping-badge">Ships</span>
                                        )}
                                        {post.title}
                                    </h2>
                                </div>

                                <div className="marketplace-time-row">
                                    <span>{formatListingAge(post.published_at || post.created_at)}</span>
                                    <span className="marketplace-status-pill">{post.selling_details?.sellingStatus || post.selling_details?.selling_status || ""}</span>
                                </div>
                            </div>

                            <div className="marketplace-price-block">
                                <strong>
                                    <span className="marketplace-price-currency">{post.selling_details?.currency || "USD"}</span>
                                    <span className="marketplace-price-value">{post.selling_details?.price}</span>
                                </strong>
                                {(post.selling_details?.shippingSupported ?? post.selling_details?.shipping_supported) && <small className="listing-shipping-extra">{(post.selling_details?.quantity||1)>1?"each + shipping":"+ shipping"}</small>}
                            </div>

                            <div className="marketplace-meta-grid">
                                <span>{post.selling_details?.condition || "Condition not specified"}</span>
                                <span>{listingLocation(post.selling_details)}</span>
                                <span>{(post.selling_details?.shippingSupported ?? post.selling_details?.shipping_supported) ? "Shipping supported" : "Local arrangement"}</span>
                            </div>

                            {!!post.tags?.length && (
                                <div className="showroom-tag-row">
                                    {post.tags.slice(0, 4).map((tag) => (
                                        <span key={tag}>{tag}</span>
                                    ))}
                                </div>
                            )}

                            <div className="showroom-card-author marketplace-seller-row">
                                <img
                                    src={post.author?.profile_image_url || defaultAvatar}
                                    alt={post.author?.username ? `${post.author.username} profile` : "Collector profile"}
                                />
                                <div>
                                    <strong>{post.author?.username || "Collector"}</strong>
                                </div>
                            </div>
                            </Link>
                            <SaveItemButton key={`${currentUserId || 'guest'}:${post.id}`} postId={post.id} title={post.title} saved={savedIds.includes(post.id)} loading={savedLoading} onError={setSaveError}/>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="showroom-empty">
                    No marketplace listings match these filters yet.
                </div>
            )}
        </CContainer>
    );
}
