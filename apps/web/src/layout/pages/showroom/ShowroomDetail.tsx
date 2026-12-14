import "./Showroom.scss";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import PurchasePanel from "../../../shopping/PurchasePanel";
import { listingBrandNote, listingSearchTitle, listingStructuredData } from "../../../shopping/listingSeo";

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

import {
    createShowroomComment,
    deleteShowroomComment,
    deleteShowroomPost,
    getShowroomPost,
    getShowroomViewerState,
    likeShowroomPost,
    listShowroomComments,
    reportShowroomComment,
    reportShowroomPost,
    unlikeShowroomPost,
} from "../../../api/showroomApi";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CInfoBlock from "../../../components/common/CInfoBlock";
import CInput from "../../../components/common/CInput";
import defaultAvatar from "../../../assets/images/default-avatar.jpg";
import defaultItemImage from "../../../assets/images/default_item_image.jpg";
import { useAuthAction } from "../../../hooks/useAuthAction";
import { RootState } from "../../../store/store";
import { ShowroomComment, ShowroomPost } from "../../../types/Showroom";
import { getCarCfnUrlByS3Url } from "../../../utils/carsUtil";

export default function ShowroomDetail() {
    const navigate = useNavigate();
    const location=useLocation();
    const { postId } = useParams();
    const { currentUser } = useSelector((state: RootState) => state.user);
    const [post, setPost] = useState<ShowroomPost | null>(null);
    useEffect(()=>{if(post?.post_type==='selling'&&location.pathname.startsWith('/showroom/'))navigate(`/marketplace/${post.id}${location.search}${location.hash}`,{replace:true});else if(post&&post.post_type!=='selling'&&location.pathname.startsWith('/marketplace/'))navigate(`/showroom/${post.id}${location.search}${location.hash}`,{replace:true});},[post,location.pathname,location.search,location.hash,navigate]);
    const [comments, setComments] = useState<ShowroomComment[]>([]);
    const [loading, setLoading] = useState(true);
    const [commentLoading, setCommentLoading] = useState(false);
    const [viewerHasLiked, setViewerHasLiked] = useState(false);
    const [liking, setLiking] = useState(false);
    const [commentText, setCommentText] = useState("");
    const [postingComment, setPostingComment] = useState(false);
    const [deletingPost, setDeletingPost] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);

    useEffect(() => {
        if (!post || post.id !== postId) return;
        const baseTitle = 'Garajoy | Buy & sell with 0% platform fee';
        const canonicalUrl = `https://garajoy.com/${post.post_type === 'selling' ? 'marketplace' : 'showroom'}/${post.id}`;
        document.title = `${listingSearchTitle(post.title)} | Garajoy · 0% platform fee`;
        const previous: Array<{element: HTMLElement; content: string | null; created: boolean}> = [];
        const setMeta = (attribute: string, key: string, content: string) => {
            let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
            const created = !element;
            if (!element) { element = document.createElement('meta'); element.setAttribute(attribute, key); document.head.appendChild(element); }
            previous.push({element, content: element.getAttribute('content'), created});
            element.content = content;
        };
        const description = [listingSearchTitle(post.title), '0% Garajoy platform fee. Payment processing and delivery costs may apply', listingBrandNote(post.title), post.description].filter(Boolean).join('. ').slice(0, 300);
        setMeta('name', 'description', description);
        setMeta('property', 'og:title', document.title);
        setMeta('property', 'og:description', description);
        setMeta('property', 'og:url', canonicalUrl);
        setMeta('property', 'og:image', post.images[0]?.imageUrl || 'https://garajoy.com/brand/garajoy-icon-512.png');
        if (post.post_type === 'selling') {
            let data = document.getElementById('garajoy-product-data');
            if (!data) { data = document.createElement('script'); data.id = 'garajoy-product-data'; data.setAttribute('type', 'application/ld+json'); document.head.appendChild(data); }
            data.textContent = JSON.stringify(listingStructuredData(post));
        }
        let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
        if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
        canonical.href = canonicalUrl;
        // Generated product data is correct for the initial URL only; don't leave
        // the previous listing's offer in the document after client navigation.
        return () => {
            document.title = baseTitle;
            canonical?.remove();
            document.getElementById('garajoy-product-data')?.remove();
            previous.forEach(({element, content, created}) => {
                if (created) element.remove();
                else {
                    const key = element.getAttribute('property') || element.getAttribute('name');
                    const defaults: Record<string, string> = {'description': 'Buy and sell new and preowned finds with 0% Garajoy platform fee. Payment processing and delivery costs may apply.', 'og:description': 'Buy and sell new and preowned finds with 0% Garajoy platform fee. Payment processing and delivery costs may apply.', 'og:title': baseTitle, 'og:url': 'https://garajoy.com/', 'og:image': 'https://garajoy.com/brand/garajoy-icon-512.png'};
                    element.setAttribute('content', defaults[key || ''] || content || '');
                }
            });
        };
    }, [post, postId]);

    useEffect(() => {
        if (!postId) return;

        setLoading(true);
        Promise.all([
            getShowroomPost(postId),
            listShowroomComments(postId, { limit: 100, offset: 0 }),
            currentUser?.id ? getShowroomViewerState(postId).catch(() => ({ viewerHasLiked: false })) : Promise.resolve({ viewerHasLiked: false }),
        ])
            .then(([postResponse, commentsResponse, viewerState]) => {
                setPost(postResponse);
                setComments(commentsResponse.items || []);
                setViewerHasLiked(!!viewerState.viewerHasLiked);
                setSelectedImageIndex(0);
                setError(null);
                setNotice(null);
            })
            .catch((loadError: any) => {
                setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load showroom post.");
            })
            .finally(() => setLoading(false));
    }, [currentUser?.id, postId]);

    const handleCommentChange = (next: Record<string, string> | string) => {
        if (typeof next === "string") {
            setCommentText(next);
            return;
        }
        setCommentText(next.commentText || "");
    };

    const handleToggleLike = useAuthAction(async () => {
        if (!postId || !post) return;

        setLiking(true);
        setError(null);
        setNotice(null);
        try {
            const response = viewerHasLiked
                ? await unlikeShowroomPost(postId)
                : await likeShowroomPost(postId);

            setViewerHasLiked(response.viewerHasLiked);
            setPost(response.post);
        } catch (likeError: any) {
            setError(likeError?.response?.data?.detail || likeError?.message || "Failed to update like.");
        } finally {
            setLiking(false);
        }
    });

    const handleCreateComment = useAuthAction(async () => {
        if (!postId) return;
        const trimmed = commentText.trim();
        if (!trimmed) {
            setError("Comment text is required.");
            return;
        }

        setPostingComment(true);
        setError(null);
        setNotice(null);
        try {
            const comment = await createShowroomComment(postId, { content: trimmed });
            setComments((current) => [...current, comment]);
            setCommentText("");
            setPost((current) => current ? {
                ...current,
                comment_count: (current.comment_count || 0) + 1,
            } : current);
        } catch (commentError: any) {
            setError(commentError?.response?.data?.detail || commentError?.message || "Failed to post comment.");
        } finally {
            setPostingComment(false);
        }
    });

    const handleDeleteComment = useAuthAction(async (commentId: string) => {
        if (!postId) return;

        setCommentLoading(true);
        setError(null);
        setNotice(null);
        try {
            await deleteShowroomComment(commentId);
            setComments((current) => current.filter((comment) => comment.id !== commentId));
            setPost((current) => current ? {
                ...current,
                comment_count: Math.max((current.comment_count || 1) - 1, 0),
            } : current);
        } catch (commentError: any) {
            setError(commentError?.response?.data?.detail || commentError?.message || "Failed to delete comment.");
        } finally {
            setCommentLoading(false);
        }
    });

    const handleDeletePost = useAuthAction(async () => {
        if (!postId) return;

        setDeletingPost(true);
        setError(null);
        setNotice(null);
        try {
            await deleteShowroomPost(postId);
            navigate("/showroom");
        } catch (deleteError: any) {
            setError(deleteError?.response?.data?.detail || deleteError?.message || "Failed to delete showroom post.");
        } finally {
            setDeletingPost(false);
        }
    });

    const handleReportPost = useAuthAction(async () => {
        if (!postId) return;
        const reason = window.prompt("Briefly describe why you are reporting this post.");
        if (!reason || !reason.trim()) {
            return;
        }

        setError(null);
        setNotice(null);
        try {
            await reportShowroomPost(postId, { reason: reason.trim() });
            setNotice("Post report submitted. Thank you for flagging it.");
        } catch (reportError: any) {
            setError(reportError?.response?.data?.detail || reportError?.message || "Failed to report showroom post.");
        }
    });

    const handleReportComment = useAuthAction(async (commentId: string) => {
        const reason = window.prompt("Briefly describe why you are reporting this comment.");
        if (!reason || !reason.trim()) {
            return;
        }

        setError(null);
        setNotice(null);
        try {
            await reportShowroomComment(commentId, { reason: reason.trim() });
            setNotice("Comment report submitted. Thank you for flagging it.");
        } catch (reportError: any) {
            setError(reportError?.response?.data?.detail || reportError?.message || "Failed to report comment.");
        }
    });

    return (
        <CContainer className="showroom-page showroom-detail-page">
            <div className="showroom-header">

            </div>

            <CInfoBlock type="error" show={!!error}>
                {error}
            </CInfoBlock>
            <CInfoBlock type="success" show={!!notice}>
                {notice}
            </CInfoBlock>

            {loading ? (
                <article className="showroom-detail-skeleton" role="status" aria-label="Loading post"><span className="skeleton-author"/><div className="skeleton-columns"><div className="skeleton-image"/><div><div className="skeleton-line wide"/><div className="skeleton-line"/><div className="skeleton-line"/><div className="skeleton-actions"/></div></div><span className="sr-only">Loading post…</span></article>
            ) : post ? (
                <article className={`showroom-detail-card${post.post_type === "selling" ? " shopping-detail" : ""}`}>
                    <div className="showroom-card-top">
                        <div className="showroom-card-author">
                            <Link className="showroom-author-avatar" to={`/users/${post.author.id}`} aria-label={`View ${post.author.username || "seller"} profile`}><img
                                src={post.author?.profile_image_url || defaultAvatar}
                                alt={post.author?.username ? `${post.author.username} profile` : "Collector profile"}
                            /></Link>
                            <div>
                                <Link to={`/users/${post.author.id}`}>{post.author?.username || "Collector"}</Link>
                                <span>{new Date(post.published_at || post.created_at || "").toLocaleString()}</span>
                            </div>
                        </div>
                        <span className={`showroom-type-badge ${post.post_type}`}>
                            {post.post_type === "selling" ? "Selling" : "Display"}
                        </span>
                    </div>

                    <div className="showroom-gallery-shell">
                    {!!post.images?.length && (
                        <>
                            <div className="showroom-gallery-hero">
                                <CImage
                                    src={post.images[selectedImageIndex]?.imageUrl || post.images[0]?.imageUrl}
                                    defaultImage={defaultItemImage}
                                    alt={`${post.title} ${selectedImageIndex + 1}`}
                                    objectFit="contain"
                                />
                            </div>
                            {post.images.length > 1 && (
                                <div className="showroom-gallery-thumbnails">
                                    {post.images.map((image, index) => (
                                        <button
                                            type="button"
                                            key={`${image.imageUrl}-${index}`}
                                            className={`showroom-gallery-thumb${selectedImageIndex === index ? " active" : ""}`}
                                            onClick={() => setSelectedImageIndex(index)}
                                        >
                                            <img src={image.imageUrl} alt={`${post.title} thumbnail ${index + 1}`} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </>
                    )}

                    {post.post_type === "selling" && <div className="showroom-image-description"><h3>Description</h3><p>{post.description}</p></div>}
                    </div>

                    <div className="shopping-item-info">
                    <div className="showroom-detail-copy">
                        <h2>{post.title}</h2>
                        {post.post_type !== "selling" && <p>{post.description}</p>}
                        {listingBrandNote(post.title) && <p className="listing-brand-note">{listingBrandNote(post.title)}</p>}
                    </div>

                    {post.post_type === "selling" && <PurchasePanel post={post} saveActions={<>
                        <button type="button" className="shop-button secondary listing-save-button" aria-pressed={viewerHasLiked} disabled={liking} onClick={handleToggleLike}>
                            {viewerHasLiked ? <FaHeart aria-hidden="true"/> : <FaRegHeart aria-hidden="true"/>}
                            {liking ? 'Updating…' : viewerHasLiked ? 'Saved' : 'Save item'}
                        </button>
                        <Link to="/saved-items">View saved items</Link>
                    </>} />}

                    </div>

                    <div className="showroom-engagement-bar">
                        <div className="showroom-engagement-counts">
                            <span>{post.like_count || 0} likes</span>
                            <span>{post.comment_count || 0} comments</span>
                        </div>
                        <div className="showroom-engagement-actions">
                            {post.post_type !== "selling" && <CButton
                                theme={viewerHasLiked ? "mono" : "outline-primary"}
                                size="small"
                                onClick={handleToggleLike}
                                loading={liking}
                            >
                                {viewerHasLiked ? "Liked" : "Like"}
                            </CButton>}
                            {currentUser?.id === post.author.id && (
                                <CButton
                                    theme="outline-primary"
                                    size="small"
                                    onClick={() => navigate(`/${post.post_type==='selling'?'marketplace':'showroom'}/${post.id}/edit`)}
                                >
                                    Edit
                                </CButton>
                            )}
                            {currentUser?.id === post.author.id && (
                                <CButton
                                    theme="warn"
                                    size="small"
                                    onClick={handleDeletePost}
                                    loading={deletingPost}
                                >
                                    Delete Post
                                </CButton>
                            )}
                            {currentUser?.id && currentUser.id !== post.author.id && (
                                <CButton
                                    theme="text-only"
                                    size="small"
                                    onClick={handleReportPost}
                                >
                                    Report Post
                                </CButton>
                            )}
                        </div>
                    </div>

                    {!!post.tags?.length && (
                        <div className="showroom-tag-row">
                            {post.tags.map((tag) => (
                                <Link key={tag} className="showroom-chip" to={`/showroom?tag=${encodeURIComponent(tag.replace(/^#/, ""))}`}>
                                    {tag}
                                </Link>
                            ))}
                        </div>
                    )}

                    {!!post.cars?.length && (
                        <div className="showroom-linked-cars">
                            {post.cars.map((car) => (
                                <Link
                                    key={car.id}
                                    className="showroom-chip"
                                    to={`/showroom?carId=${encodeURIComponent(car.id)}&carLabel=${encodeURIComponent(car.title || car.originalId || car.brand || "Linked car")}`}
                                >
                                    {car.title || car.originalId || "Linked car"}
                                </Link>
                            ))}
                        </div>
                    )}

                    {!!post.cars?.length && (
                        <section className="showroom-linked-car-grid">
                            <h3>Linked Cars</h3>
                            <div className="showroom-linked-car-list">
                                {post.cars.map((car) => (
                                    <button
                                        type="button"
                                        className="showroom-linked-car-card"
                                        key={car.id}
                                        onClick={() => navigate(`/car_detail?cid=${car.id}`)}
                                    >
                                        <CImage
                                            src={getCarCfnUrlByS3Url(car.images?.[0]?.s3_url, 260) || ""}
                                            defaultImage={defaultItemImage}
                                            alt={car.title || "Linked car"}
                                            objectFit="cover"
                                        />
                                        <strong>{car.title || "Untitled car"}</strong>
                                        <span>{car.brand || "Unknown brand"}</span>
                                        <span>{car.originalId || "No code"}</span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}

                    <section className="showroom-comments-section">
                        <div className="showroom-comments-header">
                            <h3>Comments</h3>
                            <span>{comments.length}</span>
                        </div>

                        <div className="showroom-comment-editor">
                            <CInput
                                label="Add Comment"
                                fieldKey="commentText"
                                name="commentText"
                                value={commentText}
                                onChange={handleCommentChange}
                                multiline
                                rows={4}
                            />
                            <div className="showroom-comment-actions">
                                <CButton onClick={handleCreateComment} loading={postingComment}>
                                    Post Comment
                                </CButton>
                            </div>
                        </div>

                        {comments.length ? (
                            <div className="showroom-comment-list">
                                {comments.map((comment) => (
                                    <div key={comment.id} className="showroom-comment-card">
                                        <div className="showroom-comment-top">
                                            <div className="showroom-comment-author">
                                                <img
                                                    src={comment.author?.profile_image_url || defaultAvatar}
                                                    alt={comment.author?.username ? `${comment.author.username} profile` : "Collector profile"}
                                                />
                                                <div>
                                                    <strong>{comment.author?.username || "Collector"}</strong>
                                                    <span>{new Date(comment.created_at || "").toLocaleString()}</span>
                                                </div>
                                            </div>
                                            {currentUser?.id === comment.author.id && (
                                                <CButton
                                                    theme="text-only"
                                                    size="small"
                                                    onClick={() => handleDeleteComment(comment.id)}
                                                    loading={commentLoading}
                                                >
                                                    Delete
                                                </CButton>
                                            )}
                                            {currentUser?.id && currentUser.id !== comment.author.id && (
                                                <CButton
                                                    theme="text-only"
                                                    size="small"
                                                    onClick={() => handleReportComment(comment.id)}
                                                >
                                                    Report
                                                </CButton>
                                            )}
                                        </div>
                                        <p>{comment.content}</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="showroom-empty">
                                No comments yet. Start the conversation.
                            </div>
                        )}
                    </section>
                </article>
            ) : (
                <div className="showroom-empty">This showroom post could not be found.</div>
            )}
        </CContainer>
    );
}
