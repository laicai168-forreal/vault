import "./UserHome.scss";

import { Pagination } from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { listShowroomPosts } from "../../../api/showroomApi";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CSkeleton from "../../../components/common/CSkeleton";
import defaultItemImage from "../../../assets/images/default_item_image.jpg";
import { ShowroomPost } from "../../../types/Showroom";

const PAGE_SIZE = 12;

export default function UserShowroomPostsPage() {
    const { userId } = useParams();
    const navigate = useNavigate();
    const [page, setPage] = useState(1);
    const [posts, setPosts] = useState<ShowroomPost[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) return;
        let mounted = true;
        setLoading(true);
        setError(null);

        listShowroomPosts({
            userId,
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
        })
            .then((response) => {
                if (!mounted) return;
                setPosts(response.items || []);
                setTotal(response.total || 0);
            })
            .catch((loadError: any) => {
                if (!mounted) return;
                setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load showroom posts.");
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, [page, userId]);

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    const renderPostCard = (post: ShowroomPost) => (
        <button
            type="button"
            key={post.id}
            className="user-home-post-card"
            onClick={() => navigate(`/showroom/${post.id}`)}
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

    return (
        <CContainer className="user-home-page">
            <section className="user-home-posts-panel">
                <div className="user-home-section-header">
                    <div>
                        <h2>All Posts</h2>
                    </div>
                    <CButton theme="outline-primary" size="small" onClick={() => navigate(`/users/${userId}`)}>
                        Back to Profile
                    </CButton>
                </div>

                {error && <div className="user-home-alert error">{error}</div>}

                {loading ? (
                    <div className="user-home-post-grid">
                        {Array.from({ length: 12 }).map((_, index) => (
                            <div key={`user-posts-skeleton-${index}`} className="user-home-post-card user-home-collection-card-skeleton">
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
                            <div className="user-home-empty">No showroom posts are visible for this collector yet.</div>
                        )}
                        {totalPages > 1 && (
                            <div className="user-home-pagination">
                                <Pagination
                                    count={totalPages}
                                    page={page}
                                    onChange={(_, nextPage) => setPage(nextPage)}
                                    variant="outlined"
                                    shape="rounded"
                                />
                            </div>
                        )}
                    </>
                )}
            </section>
        </CContainer>
    );
}
