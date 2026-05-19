import "./Showroom.scss";
import "../../../styles/ListingGrid.scss";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { listShowroomFeed, listShowroomPosts } from "../../../api/showroomApi";
import defaultAvatar from "../../../assets/images/default-avatar.jpg";
import defaultItemImage from "../../../assets/images/default_item_image.jpg";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CInfoBlock from "../../../components/common/CInfoBlock";
import CInput from "../../../components/common/CInput";
import { RootState } from "../../../store/store";
import { ShowroomPost } from "../../../types/Showroom";

type MarketplaceFormState = {
    keyword: string;
    sellerQuery: string;
    minPrice: string;
    maxPrice: string;
    sellingStatus: "" | "available" | "pending" | "sold";
    shippingSupported: boolean;
};

export default function Marketplace() {
    const navigate = useNavigate();
    const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
    const [searchParams, setSearchParams] = useSearchParams();
    const [posts, setPosts] = useState<ShowroomPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formState, setFormState] = useState<MarketplaceFormState>({
        keyword: searchParams.get("keyword") || "",
        sellerQuery: searchParams.get("sellerQuery") || "",
        minPrice: searchParams.get("minPrice") || "",
        maxPrice: searchParams.get("maxPrice") || "",
        sellingStatus: (searchParams.get("sellingStatus") as MarketplaceFormState["sellingStatus"]) || "available",
        shippingSupported: searchParams.get("shippingSupported") === "true",
    });

    const tagKey = (searchParams.get("tag") || "").trim();
    const carId = (searchParams.get("carId") || "").trim();
    const carLabel = (searchParams.get("carLabel") || "").trim();

    useEffect(() => {
        setLoading(true);
        setError(null);

        const request = isAuthenticated
            ? listShowroomFeed("recent", {
                limit: 24,
                offset: 0,
                postType: "selling",
                keyword: searchParams.get("keyword") || undefined,
                sellerQuery: searchParams.get("sellerQuery") || undefined,
                minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
                maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
                shippingSupported: searchParams.get("shippingSupported") === "true" ? true : undefined,
                sellingStatus: (searchParams.get("sellingStatus") as "available" | "pending" | "sold" | null) || "available",
                tagKey: tagKey || undefined,
                carId: carId || undefined,
            })
            : listShowroomPosts({
                limit: 24,
                offset: 0,
                postType: "selling",
                keyword: searchParams.get("keyword") || undefined,
                sellerQuery: searchParams.get("sellerQuery") || undefined,
                minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
                maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
                shippingSupported: searchParams.get("shippingSupported") === "true" ? true : undefined,
                sellingStatus: (searchParams.get("sellingStatus") as "available" | "pending" | "sold" | null) || "available",
                tagKey: tagKey || undefined,
                carId: carId || undefined,
            });

        request
            .then((response) => {
                setPosts(response.items || []);
            })
            .catch((loadError: any) => {
                setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load marketplace posts.");
            })
            .finally(() => setLoading(false));
    }, [carId, isAuthenticated, searchParams, tagKey]);

    const handleFieldChange = (next: Record<string, string> | string) => {
        if (typeof next === "string") {
            return;
        }
        setFormState((current) => ({
            ...current,
            ...next,
        }));
    };

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        const next = new URLSearchParams(searchParams);

        if (formState.keyword.trim()) next.set("keyword", formState.keyword.trim());
        else next.delete("keyword");

        if (formState.sellerQuery.trim()) next.set("sellerQuery", formState.sellerQuery.trim());
        else next.delete("sellerQuery");

        if (formState.minPrice.trim()) next.set("minPrice", formState.minPrice.trim());
        else next.delete("minPrice");

        if (formState.maxPrice.trim()) next.set("maxPrice", formState.maxPrice.trim());
        else next.delete("maxPrice");

        if (formState.sellingStatus) next.set("sellingStatus", formState.sellingStatus);
        else next.delete("sellingStatus");

        if (formState.shippingSupported) next.set("shippingSupported", "true");
        else next.delete("shippingSupported");

        setSearchParams(next);
    };

    const handleReset = () => {
        setFormState({
            keyword: "",
            sellerQuery: "",
            minPrice: "",
            maxPrice: "",
            sellingStatus: "available",
            shippingSupported: false,
        });

        const next = new URLSearchParams(searchParams);
        next.delete("keyword");
        next.delete("sellerQuery");
        next.delete("minPrice");
        next.delete("maxPrice");
        next.delete("shippingSupported");
        next.set("sellingStatus", "available");
        setSearchParams(next);
    };

    const clearDiscoveryFilter = () => {
        const next = new URLSearchParams(searchParams);
        next.delete("tag");
        next.delete("carId");
        next.delete("carLabel");
        setSearchParams(next);
    };

    const activeFilterSummary = useMemo(() => {
        const items: string[] = [];
        if (formState.keyword.trim()) items.push(`keyword: ${formState.keyword.trim()}`);
        if (formState.sellerQuery.trim()) items.push(`seller: ${formState.sellerQuery.trim()}`);
        if (formState.minPrice.trim()) items.push(`min ${formState.minPrice.trim()}`);
        if (formState.maxPrice.trim()) items.push(`max ${formState.maxPrice.trim()}`);
        if (formState.shippingSupported) items.push("shipping only");
        if (formState.sellingStatus) items.push(formState.sellingStatus);
        if (tagKey) items.push(`#${tagKey}`);
        if (carId) items.push(carLabel || "linked car");
        return items;
    }, [carId, carLabel, formState, tagKey]);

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
            <div className="showroom-header">
                <CButton theme="outline-primary" onClick={() => navigate("/showroom")}>
                    Back to Showroom
                </CButton>
            </div>

            <CInfoBlock type="error" show={!!error}>
                {error}
            </CInfoBlock>

            <form className="marketplace-filter-panel" onSubmit={handleSubmit}>
                <div className="showroom-form-grid">
                    <CInput
                        label="Search Listings"
                        fieldKey="keyword"
                        name="keyword"
                        value={formState.keyword}
                        onChange={handleFieldChange}
                    />
                    <CInput
                        label="Seller"
                        fieldKey="sellerQuery"
                        name="sellerQuery"
                        value={formState.sellerQuery}
                        onChange={handleFieldChange}
                    />
                    <CInput
                        label="Min Price"
                        fieldKey="minPrice"
                        name="minPrice"
                        type="number"
                        value={formState.minPrice}
                        onChange={handleFieldChange}
                    />
                    <CInput
                        label="Max Price"
                        fieldKey="maxPrice"
                        name="maxPrice"
                        type="number"
                        value={formState.maxPrice}
                        onChange={handleFieldChange}
                    />
                    <label className="showroom-select-field">
                        <span>Status</span>
                        <select
                            value={formState.sellingStatus}
                            onChange={(event) => setFormState((current) => ({
                                ...current,
                                sellingStatus: event.target.value as MarketplaceFormState["sellingStatus"],
                            }))}
                        >
                            <option value="available">Available</option>
                            <option value="pending">Pending</option>
                            <option value="sold">Sold</option>
                        </select>
                    </label>
                    <label className="showroom-checkbox-field">
                        <span>Shipping</span>
                        <label className="marketplace-checkbox-row">
                            <input
                                type="checkbox"
                                checked={formState.shippingSupported}
                                onChange={(event) => setFormState((current) => ({
                                    ...current,
                                    shippingSupported: event.target.checked,
                                }))}
                            />
                            Only show listings with shipping support
                        </label>
                    </label>
                </div>

                <div className="marketplace-filter-actions">
                    <CButton type="submit">Apply Filters</CButton>
                    <CButton type="button" theme="outline-primary" onClick={handleReset}>
                        Reset
                    </CButton>
                </div>
            </form>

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

            {!!activeFilterSummary.length && (
                <div className="marketplace-summary-row">
                    {activeFilterSummary.map((item) => (
                        <span key={item}>{item}</span>
                    ))}
                </div>
            )}

            {loading ? (
                <div className="showroom-empty">Loading marketplace listings...</div>
            ) : posts.length ? (
                <div className="showroom-feed-list listing-grid">
                    {posts.map((post) => (
                        <Link key={post.id} to={`/showroom/${post.id}`} className="showroom-card marketplace-card listing-card">
                            <div className="showroom-card-image-frame marketplace-card-image-frame">
                                <CImage
                                    src={post.images?.[0]?.imageUrl || defaultItemImage}
                                    defaultImage={defaultItemImage}
                                    alt={post.title}
                                    objectFit="cover"
                                />
                                <span className="showroom-type-badge selling marketplace-image-badge">Selling</span>
                            </div>

                            <div className="marketplace-card-copy">
                                <div className="marketplace-title-row">
                                    {(post.selling_details?.shippingSupported ?? post.selling_details?.shipping_supported) && (
                                        <span className="marketplace-shipping-badge">Ships</span>
                                    )}
                                    <h2>{post.title}</h2>
                                </div>

                                <div className="marketplace-time-row">
                                    <span>{formatListingAge(post.published_at || post.created_at)}</span>
                                    <span className="marketplace-status-pill">{post.selling_details?.sellingStatus || post.selling_details?.selling_status || "available"}</span>
                                </div>
                            </div>

                            <div className="marketplace-price-block">
                                <strong>
                                    <span className="marketplace-price-currency">{post.selling_details?.currency || "USD"}</span>
                                    <span className="marketplace-price-value">{post.selling_details?.price}</span>
                                </strong>
                            </div>

                            <div className="marketplace-meta-grid">
                                <span>{post.selling_details?.condition || "Condition not specified"}</span>
                                <span>{post.selling_details?.location || "Location not specified"}</span>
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
