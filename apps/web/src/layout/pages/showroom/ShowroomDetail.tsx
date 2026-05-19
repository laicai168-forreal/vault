import "./Showroom.scss";

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
    const { postId } = useParams();
    const { currentUser } = useSelector((state: RootState) => state.user);
    const [post, setPost] = useState<ShowroomPost | null>(null);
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
                <CButton theme="outline-primary" onClick={() => navigate("/showroom")}>
                    Back to Showroom
                </CButton>
            </div>

            <CInfoBlock type="error" show={!!error}>
                {error}
            </CInfoBlock>
            <CInfoBlock type="success" show={!!notice}>
                {notice}
            </CInfoBlock>

            {loading ? (
                <div className="showroom-empty">Loading post...</div>
            ) : post ? (
                <article className="showroom-detail-card">
                    <div className="showroom-card-top">
                        <div className="showroom-card-author">
                            <img
                                src={post.author?.profile_image_url || defaultAvatar}
                                alt={post.author?.username ? `${post.author.username} profile` : "Collector profile"}
                            />
                            <div>
                                <Link to={`/users/${post.author.id}`}>{post.author?.username || "Collector"}</Link>
                                <span>{new Date(post.published_at || post.created_at || "").toLocaleString()}</span>
                            </div>
                        </div>
                        <span className={`showroom-type-badge ${post.post_type}`}>
                            {post.post_type === "selling" ? "Selling" : "Display"}
                        </span>
                    </div>

                    {!!post.images?.length && (
                        <div className="showroom-gallery-shell">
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
                        </div>
                    )}

                    <div className="showroom-detail-copy">
                        <h2>{post.title}</h2>
                        <p>{post.description}</p>
                    </div>

                    <div className="showroom-engagement-bar">
                        <div className="showroom-engagement-counts">
                            <span>{post.like_count || 0} likes</span>
                            <span>{post.comment_count || 0} comments</span>
                        </div>
                        <div className="showroom-engagement-actions">
                            <CButton
                                theme={viewerHasLiked ? "mono" : "outline-primary"}
                                size="small"
                                onClick={handleToggleLike}
                                loading={liking}
                            >
                                {viewerHasLiked ? "Liked" : "Like"}
                            </CButton>
                            {currentUser?.id === post.author.id && (
                                <CButton
                                    theme="outline-primary"
                                    size="small"
                                    onClick={() => navigate(`/showroom/${post.id}/edit`)}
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

                    {post.post_type === "selling" && post.selling_details?.price !== undefined && (
                        <>
                            <div className="showroom-selling-panel">
                                <strong>{post.selling_details.currency || "USD"} {post.selling_details.price}</strong>
                                <span>{post.selling_details.condition || "Condition not specified"}</span>
                                <span>{post.selling_details.location || "Location not specified"}</span>
                                <span>{(post.selling_details.shippingSupported ?? post.selling_details.shipping_supported) ? "Shipping supported" : "Meetup or local arrangement"}</span>
                                <span className={`showroom-selling-status ${post.selling_details?.sellingStatus || post.selling_details?.selling_status || "available"}`}>
                                    {(post.selling_details?.sellingStatus || post.selling_details?.selling_status || "available").replace("_", " ")}
                                </span>
                            </div>
                            <div className="showroom-selling-note-card">
                                <p>
                                    This selling post is chat-first for now. Use messaging to talk about availability, condition photos, payment, shipping, and tracking until later marketplace phases are ready.
                                </p>
                                {currentUser?.id === post.author.id && (
                                    <div className="showroom-sale-confirmed-note">
                                        Product-tied transaction chats now manage the buyer-side status flow. Open the relevant marketplace chat to move this listing between available, pending, and sold.
                                    </div>
                                )}
                                <div className="showroom-inline-actions">
                                    <CButton
                                        theme="outline-primary"
                                        onClick={() => navigate(
                                            post.tags?.[0]
                                                ? `/marketplace?tag=${encodeURIComponent(post.tags[0].replace(/^#/, ""))}`
                                                : "/marketplace"
                                        )}
                                    >
                                        Browse Marketplace
                                    </CButton>
                                    {currentUser?.id && currentUser.id !== post.author.id && (
                                        <CButton
                                            onClick={() => navigate(`/messages?userId=${post.author.id}&showroomPostId=${post.id}`)}
                                        >
                                            Message Seller
                                        </CButton>
                                    )}
                                </div>
                            </div>
                        </>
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
