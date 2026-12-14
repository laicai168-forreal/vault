import "./UserHome.scss";

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";

import defaultAvatar from "../../../assets/images/default-avatar.jpg";
import defaultItemImage from "../../../assets/images/default_item_image.jpg";
import { blockUser, getFollowStatus, getPublicUserProfile, followUser, unblockUser, unfollowUser } from "../../../api/userApi";
import { listShowroomPosts } from "../../../api/showroomApi";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CSkeleton from "../../../components/common/CSkeleton";
import { BRAND_NAME } from "../../../constants/brand";
import { useAuthAction } from "../../../hooks/useAuthAction";
import { RootState } from "../../../store/store";
import { PublicUserCollectionSummary, PublicUserProfileResponse, FollowStatus } from "../../../types/User";
import { ShowroomPost } from "../../../types/Showroom";
import { money, priceInCents } from "../../../shopping/listings";
import { getCarCfnUrlByS3Url } from "../../../utils/carsUtil";

const COLLECTION_OVERVIEW_LIMIT = 6;
const POST_OVERVIEW_LIMIT = 4;

const UserHome = () => {
    const { userId } = useParams();
    const navigate = useNavigate();
    const { currentUser } = useSelector((state: RootState) => state.user);
    const [profile, setProfile] = useState<PublicUserProfileResponse | null>(null);
    const [sellingPosts, setSellingPosts] = useState<ShowroomPost[]>([]);
    const [sellingLoading, setSellingLoading] = useState(true);
    const [sellingError, setSellingError] = useState(false);
    const [posts, setPosts] = useState<ShowroomPost[]>([]);
    const [followStatus, setFollowStatus] = useState<FollowStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingPosts, setLoadingPosts] = useState(true);
    const [followLoading, setFollowLoading] = useState(false);
    const [blockLoading, setBlockLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isOwnProfile = !!userId && !!currentUser?.id && currentUser.id === userId;

    const loadProfile = useCallback(async () => {
        if (!userId) return;

        setLoading(true);
        setError(null);

        try {
            const nextProfile = await getPublicUserProfile(userId, {
                limit: COLLECTION_OVERVIEW_LIMIT,
                offset: 0,
            });
            setProfile(nextProfile);
        } catch (loadError: any) {
            setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load collector profile.");
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    useEffect(() => {
        if (!userId) return;

        let mounted = true;
        setLoadingPosts(true);

        listShowroomPosts({
            userId,
            limit: POST_OVERVIEW_LIMIT,
            offset: 0,
        })
            .then((response) => {
                if (!mounted) return;
                setPosts(response.items || []);
            })
            .catch((loadError: any) => {
                if (!mounted) return;
                setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load collector posts.");
            })
            .finally(() => {
                if (mounted) {
                    setLoadingPosts(false);
                }
            });

        return () => {
            mounted = false;
        };
    }, [userId]);

    useEffect(() => {
        if (!userId || !currentUser?.id || isOwnProfile) {
            setFollowStatus(null);
            return;
        }

        getFollowStatus(userId)
            .then((status) => setFollowStatus(status))
            .catch(() => setFollowStatus(null));
    }, [currentUser?.id, isOwnProfile, userId]);

    useEffect(() => {
        if (!userId) return;
        let mounted = true;
        setSellingPosts([]);
        setSellingLoading(true);
        setSellingError(false);
        listShowroomPosts({userId, postType: "selling", limit: 12, offset: 0})
            .then(response => { if (mounted) setSellingPosts(response.items || []); })
            .catch(() => { if (mounted) setSellingError(true); })
            .finally(() => { if (mounted) setSellingLoading(false); });
        return () => { mounted = false; };
    }, [userId]);

    const handleFollowToggle = useAuthAction(async () => {
        if (!userId || isOwnProfile) return;

        setFollowLoading(true);
        setError(null);

        try {
            const nextStatus = followStatus?.following
                ? await unfollowUser(userId)
                : await followUser(userId);

            setFollowStatus(nextStatus);
            setProfile((prev) => {
                if (!prev) return prev;

                const previousFollowing = !!followStatus?.following;
                const nextFollowersCount = Math.max(
                    0,
                    (prev.stats.followersCount || 0) + (previousFollowing ? -1 : 1),
                );

                return {
                    ...prev,
                    stats: {
                        ...prev.stats,
                        followersCount: nextFollowersCount,
                    },
                };
            });
        } catch (followError: any) {
            setError(followError?.response?.data?.detail || followError?.message || "Failed to update follow status.");
        } finally {
            setFollowLoading(false);
        }
    });

    const handleBlockToggle = useAuthAction(async () => {
        if (!userId || isOwnProfile) return;

        setBlockLoading(true);
        setError(null);

        try {
            const nextStatus = followStatus?.blocking
                ? await unblockUser(userId)
                : await blockUser(userId);

            const previousStatus = followStatus;

            setFollowStatus(nextStatus);
            setProfile((prev) => {
                if (!prev) return prev;

                const wasFollowing = !!previousStatus?.following;
                const wasFollowedBy = !!previousStatus?.followedBy;

                return {
                    ...prev,
                    stats: {
                        ...prev.stats,
                        followersCount: Math.max(0, prev.stats.followersCount - (wasFollowing && !nextStatus.following ? 1 : 0)),
                        followingCount: Math.max(0, prev.stats.followingCount - (wasFollowedBy && !nextStatus.followedBy ? 1 : 0)),
                    },
                };
            });
        } catch (blockError: any) {
            setError(blockError?.response?.data?.detail || blockError?.message || "Failed to update block status.");
        } finally {
            setBlockLoading(false);
        }
    });

    const handleOpenMessage = useAuthAction(async () => {
        if (!userId || isOwnProfile) return;
        navigate(`/messages?userId=${userId}`);
    });

    const renderCollectionCard = (item: PublicUserCollectionSummary) => (
        <button
            type="button"
            key={item.carId}
            className="user-home-collection-card"
            onClick={() => navigate(`/car_detail?cid=${item.carId}`)}
        >
            <div className="user-home-collection-image-frame">
                    <CImage
                        className="user-home-collection-image"
                        src={getCarCfnUrlByS3Url(item.images?.[0]?.s3_url, 300) || ""}
                        defaultImage={defaultItemImage}
                    alt={item.title || "Collection item"}
                    objectFit="cover"
                />
            </div>
            <div className="user-home-collection-copy">
                <span className="user-home-collection-brand">{BRAND_NAME[item.brand || ""] || item.brand || "Unknown brand"}</span>
                <strong>{item.title || "Untitled car"}</strong>
                <span>{item.originalId || "No code"}</span>
            </div>
            <div className="user-home-collection-meta">
                <span>{item.totalCount || 0} owned</span>
                <span>{item.batchCount || 0} entries</span>
            </div>
        </button>
    );

    const renderPostCard = (post: ShowroomPost) => (
        <button
            type="button"
            key={post.id}
            className="user-home-post-card"
            onClick={() => navigate(`/${post.post_type === "selling" ? "marketplace" : "showroom"}/${post.id}`)}
        >
            <div className="user-home-post-image-frame">
                <CImage
                    className="user-home-post-image"
                    src={post.images?.[0]?.imageUrl || defaultItemImage}
                    defaultImage={defaultItemImage}
                    alt={post.title || "Showroom post"}
                    objectFit="cover"
                />
            </div>
            <div className="user-home-post-copy">
                <span className={`user-home-post-type ${post.post_type}`}>{post.post_type === "selling" ? "Selling" : "Display"}</span>
                <strong>{post.title || "Untitled post"}</strong>
                <span>{post.like_count || 0} likes · {post.comment_count || 0} comments</span>
            </div>
        </button>
    );

    const reviewSummary = profile?.reviews?.summary;
    const reviewItems = profile?.reviews?.items || [];

    return (
        <CContainer className="user-home-page">
            {error && <div className="user-home-alert error">{error}</div>}

            <section className="user-home-hero">
                <div className="user-home-profile">
                    <div className="user-home-avatar-frame">
                        {loading ? (
                            <CSkeleton className="user-home-avatar-skeleton" />
                        ) : (
                            <CImage
                                className="user-home-avatar"
                                src={profile?.user?.profile_image_url || ""}
                                defaultImage={defaultAvatar}
                                alt={profile?.user?.username ? `${profile.user.username} profile` : "Collector profile"}
                                objectFit="cover"
                            />
                        )}
                    </div>

                    <div className="user-home-copy">
                        {loading ? (
                            <>
                                <CSkeleton variant="text" className="user-home-line user-home-line-title" />
                                <CSkeleton variant="text" className="user-home-line user-home-line-subtitle" />
                                <CSkeleton variant="text" className="user-home-line user-home-line-bio" />
                            </>
                        ) : (
                            <>
                                <h1>{profile?.user?.username || "Collector"}</h1>
                                <p className="user-home-meta-line">
                                    {followStatus?.blocking
                                        ? "Blocked"
                                        : followStatus?.blockedBy
                                            ? "Unavailable"
                                            : followStatus?.isFriend
                                                ? "Friends"
                                                : "Collector"}
                                </p>
                                <p className="user-home-bio">
                                    {profile?.user?.bio || "This collector has not added a bio yet."}
                                </p>
                                {!loading && followStatus?.blocking && (
                                    <p className="user-home-relationship-note">
                                        You blocked this collector. They cannot message or follow you while the block is active.
                                    </p>
                                )}
                                {!loading && followStatus?.blockedBy && (
                                    <p className="user-home-relationship-note">
                                        This collector has blocked you. Follow and messaging actions are unavailable.
                                    </p>
                                )}
                            </>
                        )}
                    </div>
                </div>

                <div className="user-home-side">
                    <div className="user-home-stats">
                        <div>
                            <strong>{loading ? "..." : profile?.stats.collectionsCount || 0}</strong>
                            <span>Cars</span>
                        </div>
                        <button
                            type="button"
                            className="user-home-stat-card"
                            onClick={() => navigate(`/users/${userId}/network?tab=followers&page=1`)}
                        >
                            <strong>{loading ? "..." : profile?.stats.followersCount || 0}</strong>
                            <span>Followers</span>
                        </button>
                        <button
                            type="button"
                            className="user-home-stat-card"
                            onClick={() => navigate(`/users/${userId}/network?tab=following&page=1`)}
                        >
                            <strong>{loading ? "..." : profile?.stats.followingCount || 0}</strong>
                            <span>Following</span>
                        </button>
                        <div>
                            <strong>
                                {loading
                                    ? "..."
                                    : reviewSummary?.averageRating
                                        ? reviewSummary.averageRating.toFixed(1)
                                        : "—"}
                            </strong>
                            <span>Rating</span>
                        </div>
                    </div>

                    {!isOwnProfile && (
                        <div className="user-home-actions">
                            <CButton
                                theme="outline-primary"
                                onClick={handleOpenMessage}
                                disabled={followLoading || blockLoading || !!followStatus?.blocking || !!followStatus?.blockedBy}
                            >
                                Message
                            </CButton>
                            <CButton
                                onClick={handleFollowToggle}
                                disabled={followLoading || blockLoading || !!followStatus?.blocking || !!followStatus?.blockedBy}
                            >
                                {followLoading ? "Updating..." : followStatus?.following ? "Unfollow" : "Follow"}
                            </CButton>
                            <CButton
                                theme={followStatus?.blocking ? "outline-primary" : "warn"}
                                onClick={handleBlockToggle}
                                disabled={followLoading || blockLoading || !!followStatus?.blockedBy}
                            >
                                {blockLoading ? "Updating..." : followStatus?.blocking ? "Unblock" : "Block"}
                            </CButton>
                        </div>
                    )}
                </div>
            </section>

            <section className="user-home-posts-panel seller-storefront" aria-label="Seller items">
                <div className="user-home-section-header">
                    <h2>Items for sale</h2>
                    <div className="seller-storefront-actions">
                        {isOwnProfile && <CButton size="small" onClick={() => navigate('/marketplace/create')}>Sell an item</CButton>}
                        <CButton theme="outline-primary" size="small" onClick={() => navigate(`/marketplace?sellerId=${userId}`)}>View all items</CButton>
                    </div>
                </div>
                {sellingLoading ? <div className="user-home-post-grid" aria-label="Loading seller items">{Array.from({length:4}, (_, index) => <CSkeleton key={index} className="user-home-collection-skeleton-image"/>)}</div>
                : sellingError ? <p role="alert">Unable to load this seller’s items. Please refresh to try again.</p>
                : sellingPosts.length ? <div className="user-home-post-grid">{sellingPosts.map(post => <Link key={post.id} className="user-home-post-card seller-item-card" to={`/marketplace/${post.id}`}>
                    <div className="user-home-post-image-frame"><CImage className="user-home-post-image" src={post.images?.[0]?.imageUrl || defaultItemImage} defaultImage={defaultItemImage} alt={post.title} objectFit="cover"/></div>
                    <div className="user-home-post-copy">
                        <strong className="seller-item-title">{post.title}</strong>
                        <span className="seller-item-price">{money(priceInCents(post) || 0, post.selling_details?.currency || "CAD")}</span>
                        <span>{(post.selling_details?.sellingStatus || post.selling_details?.selling_status) === 'pending' ? 'Pending · held for a buyer' : 'Available'}</span>
                    </div>
                </Link>)}</div> : <div className="user-home-empty">No items for sale right now.</div>}
            </section>

            <section className="user-home-collections-panel">
                <div className="user-home-section-header">
                    <div>
                        <h2>Collections</h2>
                    </div>
                    <CButton theme="outline-primary" size="small" onClick={() => navigate(`/users/${userId}/collections`)}>
                        View All Collection
                    </CButton>
                </div>

                {loading ? (
                    <div className="user-home-collection-grid">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <div key={`user-home-skeleton-${index}`} className="user-home-collection-card user-home-collection-card-skeleton">
                                <CSkeleton className="user-home-collection-skeleton-image" />
                                <CSkeleton variant="text" className="user-home-collection-skeleton-line" />
                                <CSkeleton variant="text" className="user-home-collection-skeleton-line short" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <>
                        <div className="user-home-collection-grid">
                            {(profile?.collections.items || []).map(renderCollectionCard)}
                        </div>

                        {!profile?.collections.items?.length && (
                            <div className="user-home-empty">
                                No collection entries are visible for this collector yet.
                            </div>
                        )}
                    </>
                )}
            </section>

            <section className="user-home-posts-panel">
                <div className="user-home-section-header">
                    <div>
                        <h2>Posts</h2>{isOwnProfile&&<div className="purchase-actions"><CButton onClick={()=>navigate('/showroom/create')}>New showroom post</CButton><CButton onClick={()=>navigate('/marketplace/create')}>Sell an item</CButton></div>}
                    </div>
                    <CButton theme="outline-primary" size="small" onClick={() => navigate(`/users/${userId}/posts`)}>
                        View All Posts
                    </CButton>
                </div>

                {loadingPosts ? (
                    <div className="user-home-post-grid">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div key={`user-home-post-skeleton-${index}`} className="user-home-post-card user-home-collection-card-skeleton">
                                <CSkeleton className="user-home-collection-skeleton-image" />
                                <CSkeleton variant="text" className="user-home-collection-skeleton-line" />
                                <CSkeleton variant="text" className="user-home-collection-skeleton-line short" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <>
                        <div className="user-home-post-grid">
                            {posts.map(renderPostCard)}
                        </div>

                        {!posts.length && (
                            <div className="user-home-empty">
                                No showroom posts are visible for this collector yet.
                            </div>
                        )}
                    </>
                )}
            </section>

            <section className="user-home-posts-panel">
                <div className="user-home-section-header">
                    <div>
                        <h2>Reviews</h2>
                    </div>
                    <CButton theme="outline-primary" size="small" onClick={() => navigate(`/users/${userId}/reviews?page=1`)}>
                        View All Reviews
                    </CButton>
                </div>

                {loading ? (
                    <div className="user-home-review-list">
                        {Array.from({ length: 2 }).map((_, index) => (
                            <div key={`user-home-review-skeleton-${index}`} className="user-home-review-card user-home-collection-card-skeleton">
                                <CSkeleton variant="text" className="user-home-collection-skeleton-line" />
                                <CSkeleton variant="text" className="user-home-collection-skeleton-line short" />
                                <CSkeleton variant="text" className="user-home-collection-skeleton-line" />
                            </div>
                        ))}
                    </div>
                ) : reviewItems.length ? (
                    <div className="user-home-review-list">
                        {reviewItems.map((review) => (
                            <div key={review.id} className="user-home-review-card">
                                <div className="user-home-review-header">
                                    <div className="user-home-reviewer">
                                        <CImage
                                            className="user-home-reviewer-avatar"
                                            src={review.reviewer?.profile_image_url || ""}
                                            defaultImage={defaultAvatar}
                                            alt={review.reviewer?.username ? `${review.reviewer.username} profile` : "Reviewer profile"}
                                            objectFit="cover"
                                        />
                                        <div className="user-home-review-copy">
                                            <strong>{review.reviewer?.username || "Collector"}</strong>
                                            <span>{review.rating}/5</span>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        className="user-home-review-post-link"
                                        onClick={() => navigate(`/showroom/${review.showroom_post?.id}`)}
                                    >
                                        {review.showroom_post?.title || "View post"}
                                    </button>
                                </div>
                                <p>{review.comment}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="user-home-empty">
                        No reviews yet.
                    </div>
                )}
            </section>
        </CContainer>
    );
};

export default UserHome;
