import "./UserHome.scss";

import { Pagination } from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import defaultAvatar from "../../../assets/images/default-avatar.jpg";
import { getPublicUserReviews } from "../../../api/userApi";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CSkeleton from "../../../components/common/CSkeleton";
import { PublicUserReviewListResponse } from "../../../types/User";

const PAGE_SIZE = 12;

export default function UserReviewsPage() {
    const { userId } = useParams();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [reviews, setReviews] = useState<PublicUserReviewListResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const page = Math.max(1, Number(searchParams.get("page") || "1"));

    useEffect(() => {
        if (!userId) return;
        let mounted = true;
        setLoading(true);
        setError(null);

        getPublicUserReviews(userId, {
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
        })
            .then((response) => {
                if (mounted) {
                    setReviews(response);
                }
            })
            .catch((loadError: any) => {
                if (mounted) {
                    setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load reviews.");
                }
            })
            .finally(() => {
                if (mounted) {
                    setLoading(false);
                }
            });

        return () => {
            mounted = false;
        };
    }, [page, userId]);

    const totalPages = Math.max(1, Math.ceil((reviews?.total || 0) / PAGE_SIZE));

    return (
        <CContainer className="user-home-page">
            <section className="user-home-posts-panel">
                <div className="user-home-section-header">
                    <div>
                        <h2>All Reviews</h2>
                    </div>
                    <CButton theme="outline-primary" size="small" onClick={() => navigate(`/users/${userId}`)}>
                        Back to Profile
                    </CButton>
                </div>

                {error && <div className="user-home-alert error">{error}</div>}

                {loading ? (
                    <>
                        <div className="user-home-review-summary">
                            {Array.from({ length: 2 }).map((_, index) => (
                                <div key={`user-review-summary-skeleton-${index}`} className="user-home-review-summary-card">
                                    <CSkeleton variant="text" className="user-home-collection-skeleton-line short" />
                                    <CSkeleton variant="text" className="user-home-collection-skeleton-line" />
                                </div>
                            ))}
                        </div>
                        <div className="user-home-review-list">
                            {Array.from({ length: 6 }).map((_, index) => (
                                <div key={`user-review-skeleton-${index}`} className="user-home-review-card user-home-collection-card-skeleton">
                                    <CSkeleton variant="text" className="user-home-collection-skeleton-line" />
                                    <CSkeleton variant="text" className="user-home-collection-skeleton-line short" />
                                    <CSkeleton variant="text" className="user-home-collection-skeleton-line" />
                                </div>
                            ))}
                        </div>
                    </>
                ) : (
                    <>
                        <div className="user-home-review-summary">
                            <div className="user-home-review-summary-card">
                                <span>Average Rating</span>
                                <strong>
                                    {reviews?.summary.averageRating
                                        ? reviews.summary.averageRating.toFixed(1)
                                        : "—"}
                                </strong>
                            </div>
                            <div className="user-home-review-summary-card">
                                <span>Total Reviews</span>
                                <strong>{reviews?.total || 0}</strong>
                            </div>
                        </div>

                        {reviews?.items.length ? (
                            <>
                                <div className="user-home-review-list">
                                    {reviews.items.map((review) => (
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

                                {totalPages > 1 && (
                                    <div className="user-home-pagination">
                                        <Pagination
                                            count={totalPages}
                                            page={page}
                                            onChange={(_, nextPage) =>
                                                setSearchParams((prev) => {
                                                    const next = new URLSearchParams(prev);
                                                    next.set("page", String(nextPage));
                                                    return next;
                                                })
                                            }
                                            variant="outlined"
                                            shape="rounded"
                                        />
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="user-home-empty">No reviews yet.</div>
                        )}
                    </>
                )}
            </section>
        </CContainer>
    );
}
