import "./Showroom.scss";
import "../../../styles/ListingGrid.scss";

import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";

import { listShowroomFeed, listShowroomPosts, listTrendingShowroomTags } from "../../../api/showroomApi";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CInfoBlock from "../../../components/common/CInfoBlock";
import defaultAvatar from "../../../assets/images/default-avatar.jpg";
import defaultItemImage from "../../../assets/images/default_item_image.jpg";
import { RootState } from "../../../store/store";
import { ShowroomFeedMode, ShowroomPost, ShowroomTrendingTag } from "../../../types/Showroom";
import { getCarCfnUrlByS3Url } from "../../../utils/carsUtil";
import { useAuthAction } from "../../../hooks/useAuthAction";

export default function ShowroomFeed() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
    const [posts, setPosts] = useState<ShowroomPost[]>([]);
    const [trendingTags, setTrendingTags] = useState<ShowroomTrendingTag[]>([]);
    const [feedMode, setFeedMode] = useState<ShowroomFeedMode>("recent");
    const [postFilter, setPostFilter] = useState<"all" | "display_only" | "selling">("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const activateProtectedFeed = useAuthAction((mode: ShowroomFeedMode) => {
        setFeedMode(mode);
    });
    const tagKey = (searchParams.get("tag") || "").trim();
    const carId = (searchParams.get("carId") || "").trim();
    const carLabel = (searchParams.get("carLabel") || "").trim();

    useEffect(() => {
        listTrendingShowroomTags({ limit: 10 })
            .then((response) => {
                setTrendingTags(response.items || []);
            })
            .catch(() => {
                setTrendingTags([]);
            });
    }, []);

    useEffect(() => {
        setLoading(true);
        setError(null);

        const request = isAuthenticated
            ? listShowroomFeed(feedMode, {
                limit: 20,
                offset: 0,
                postType: postFilter === "all" ? undefined : postFilter,
                tagKey: tagKey || undefined,
                carId: carId || undefined,
            })
            : listShowroomPosts({
                limit: 20,
                offset: 0,
                postType: postFilter === "all" ? undefined : postFilter,
                feedMode: (feedMode === "hot_topics" || feedMode === "popular") ? feedMode : "recent",
                tagKey: tagKey || undefined,
                carId: carId || undefined,
            });

        request
            .then((response) => {
                setPosts(response.items || []);
            })
            .catch((loadError: any) => {
                setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load showroom posts.");
            })
            .finally(() => setLoading(false));
    }, [carId, feedMode, isAuthenticated, postFilter, tagKey]);

    const handleFeedTabClick = (mode: ShowroomFeedMode) => {
        if (mode === "following" || mode === "friends") {
            activateProtectedFeed(mode);
            return;
        }
        setFeedMode(mode);
    };

    const handleTagClick = (nextTag: string) => {
        const next = new URLSearchParams(searchParams);
        next.set("tag", nextTag.replace(/^#/, ""));
        next.delete("carId");
        next.delete("carLabel");
        setSearchParams(next);
    };

    const handleCarClick = (nextCarId: string, nextCarLabel?: string | null) => {
        const next = new URLSearchParams(searchParams);
        next.set("carId", nextCarId);
        if (nextCarLabel) {
            next.set("carLabel", nextCarLabel);
        } else {
            next.delete("carLabel");
        }
        next.delete("tag");
        setSearchParams(next);
    };

    const clearDiscoveryFilter = () => {
        const next = new URLSearchParams(searchParams);
        next.delete("tag");
        next.delete("carId");
        next.delete("carLabel");
        setSearchParams(next);
    };

    return (
        <CContainer className="showroom-page listing-page-shell">
            <div className="showroom-header">
                <CButton onClick={() => navigate("/showroom/create")}>
                    Create Post
                </CButton>
            </div>

            <CInfoBlock type="error" show={!!error}>
                {error}
            </CInfoBlock>

            <div className="showroom-feed-tabs">
                <button type="button" className={feedMode === "recent" ? "active" : ""} onClick={() => handleFeedTabClick("recent")}>Recent</button>
                <button type="button" className={feedMode === "following" ? "active" : ""} onClick={() => handleFeedTabClick("following")}>Following</button>
                <button type="button" className={feedMode === "friends" ? "active" : ""} onClick={() => handleFeedTabClick("friends")}>Friends</button>
                <button type="button" className={feedMode === "hot_topics" ? "active" : ""} onClick={() => handleFeedTabClick("hot_topics")}>Hot Topics</button>
                <button type="button" className={feedMode === "popular" ? "active" : ""} onClick={() => handleFeedTabClick("popular")}>Popular</button>
            </div>

            <div className="showroom-subtabs">
                <button type="button" className={postFilter === "all" ? "active" : ""} onClick={() => setPostFilter("all")}>All Posts</button>
                <button type="button" className={postFilter === "display_only" ? "active" : ""} onClick={() => setPostFilter("display_only")}>Display</button>
                <button type="button" className={postFilter === "selling" ? "active" : ""} onClick={() => setPostFilter("selling")}>Selling</button>
            </div>

            {(tagKey || carId) && (
                <div className="showroom-discovery-banner">
                    <div>
                        <strong>{tagKey ? `Topic: #${tagKey}` : `Car: ${carLabel || "Linked model"}`}</strong>
                        <span>{tagKey ? "Showing posts for this topic." : "Showing posts related to this linked car."}</span>
                    </div>
                    <CButton theme="outline-primary" size="small" onClick={clearDiscoveryFilter}>
                        Clear Filter
                    </CButton>
                </div>
            )}

            {!!trendingTags.length && !tagKey && !carId && (
                <div className="showroom-trending-panel">
                    <div className="showroom-trending-header">
                        <h2>Trending Topics</h2>
                        <span>Fast ways to jump into current collector conversations.</span>
                    </div>
                    <div className="showroom-chip-list">
                        {trendingTags.map((tag) => (
                            <button key={tag.tagKey} type="button" onClick={() => handleTagClick(tag.tagKey)}>
                                {tag.displayName} <small>({tag.postCount})</small>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {!isAuthenticated && (feedMode === "following" || feedMode === "friends") && (
                <CInfoBlock type="error" show>
                    Sign in to open your personalized {feedMode === "following" ? "following" : "friends"} showroom feed.
                </CInfoBlock>
            )}

            {loading ? (
                <div className="showroom-empty">Loading posts...</div>
            ) : posts.length ? (
                <div className="showroom-feed-list listing-grid">
                    {posts.map((post) => (
                        <Link key={post.id} to={`/showroom/${post.id}`} className="showroom-card listing-card">
                            <div className="showroom-card-top">
                                <div className="showroom-card-author">
                                    <img
                                        src={post.author?.profile_image_url || defaultAvatar}
                                        alt={post.author?.username ? `${post.author.username} profile` : "Collector profile"}
                                    />
                                    <div>
                                        <strong>{post.author?.username || "Collector"}</strong>
                                        <span>{new Date(post.published_at || post.created_at || "").toLocaleString()}</span>
                                    </div>
                                </div>
                                <span className={`showroom-type-badge ${post.post_type}`}>
                                    {post.post_type === "selling" ? "Selling" : "Display"}
                                </span>
                            </div>

                            <div className="showroom-card-image-frame">
                                <CImage
                                    src={post.images?.[0]?.imageUrl || getCarCfnUrlByS3Url(post.cars?.[0]?.images?.[0]?.s3_url, 700) || ""}
                                    defaultImage={defaultItemImage}
                                    alt={post.title}
                                    objectFit="cover"
                                />
                            </div>

                            <div className="showroom-card-copy">
                                <h2>{post.title}</h2>
                                <p>{post.description}</p>
                            </div>

                            {!!post.tags?.length && (
                                <div className="showroom-tag-row">
                                    {post.tags.slice(0, 5).map((tag) => (
                                        <button key={tag} type="button" className="showroom-chip" onClick={(event) => {
                                            event.preventDefault();
                                            handleTagClick(tag);
                                        }}>
                                            {tag}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {!!post.cars?.length && (
                                <div className="showroom-linked-cars">
                                    {post.cars.slice(0, 3).map((car) => (
                                        <button
                                            key={car.id}
                                            type="button"
                                            className="showroom-chip"
                                            onClick={(event) => {
                                                event.preventDefault();
                                                handleCarClick(car.id, car.title || car.originalId || car.brand || "Linked car");
                                            }}
                                        >
                                            {car.title || car.originalId || "Linked car"}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {post.post_type === "selling" && post.selling_details?.price !== undefined && (
                                <div className="showroom-selling-price">
                                    {post.selling_details.currency || "USD"} {post.selling_details.price}
                                </div>
                            )}

                            {post.post_type === "selling" && (
                                <div className="showroom-selling-footnote">
                                    Chat with the seller to discuss availability and condition.
                                </div>
                            )}
                        </Link>
                    ))}
                </div>
            ) : (
                <div className="showroom-empty">
                    No posts in this feed yet.
                </div>
            )}
        </CContainer>
    );
}
