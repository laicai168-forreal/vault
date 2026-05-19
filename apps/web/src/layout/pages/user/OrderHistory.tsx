import "./OrderHistory.scss";

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import defaultAvatar from "../../../assets/images/default-avatar.jpg";
import defaultItemImage from "../../../assets/images/default_item_image.jpg";
import { listOrderHistory } from "../../../api/userApi";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CInfoBlock from "../../../components/common/CInfoBlock";
import { OrderHistoryItem } from "../../../types/User";

const HISTORY_LIMIT = 20;

const OrderHistory = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [items, setItems] = useState<OrderHistoryItem[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const role = (searchParams.get("tab") === "buying" ? "buying" : "selling") as "selling" | "buying";
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const totalPages = Math.max(1, Math.ceil(total / HISTORY_LIMIT));

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);

        listOrderHistory({
            role,
            limit: HISTORY_LIMIT,
            offset: (page - 1) * HISTORY_LIMIT,
        })
            .then((response) => {
                if (cancelled) return;
                setItems(response.items || []);
                setTotal(response.total || 0);
            })
            .catch((loadError: any) => {
                if (cancelled) return;
                setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load order history.");
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [page, role]);

    const handleTabChange = (nextRole: "selling" | "buying") => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("tab", nextRole);
            next.set("page", "1");
            return next;
        });
    };

    const handlePageChange = (nextPage: number) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("tab", role);
            next.set("page", String(nextPage));
            return next;
        });
    };

    return (
        <CContainer className="order-history-page">
            <CInfoBlock type="error" show={!!error}>
                {error}
            </CInfoBlock>

            <div className="order-history-shell">
                <div className="order-history-tabs">
                    <button
                        type="button"
                        className={role === "selling" ? "active" : ""}
                        onClick={() => handleTabChange("selling")}
                    >
                        Selling History
                    </button>
                    <button
                        type="button"
                        className={role === "buying" ? "active" : ""}
                        onClick={() => handleTabChange("buying")}
                    >
                        Buying History
                    </button>
                </div>

                {loading ? (
                    <div className="order-history-empty">Loading order history...</div>
                ) : items.length ? (
                    <>
                        <div className="order-history-summary">
                            {total} {role === "selling" ? "selling" : "buying"} conversation{total === 1 ? "" : "s"}
                        </div>
                        <div className="order-history-list">
                            {items.map((item) => (
                                <div key={item.conversationId} className="order-history-card">
                                    <button
                                        type="button"
                                        className="order-history-product"
                                        onClick={() => navigate(`/showroom/${item.showroomContext.postId}`)}
                                    >
                                        <div className="order-history-product-image">
                                            <CImage
                                                src={item.showroomContext.imageUrl || ""}
                                                defaultImage={defaultItemImage}
                                                alt={item.showroomContext.title || "Marketplace post"}
                                                objectFit="cover"
                                            />
                                        </div>
                                        <div className="order-history-product-copy">
                                            <strong>{item.showroomContext.title || "Marketplace listing"}</strong>
                                            <span className={`order-history-status ${item.showroomContext.transactionStatus || "available"}`}>
                                                {item.showroomContext.transactionStatus || "available"}
                                            </span>
                                            {item.showroomContext.price !== undefined && item.showroomContext.price !== null && (
                                                <span className="order-history-price">
                                                    {item.showroomContext.currency || "USD"} {item.showroomContext.price}
                                                </span>
                                            )}
                                        </div>
                                    </button>

                                    <div className="order-history-meta">
                                        <div className="order-history-partner">
                                            <CImage
                                                src={item.partner?.profileImageUrl || ""}
                                                defaultImage={defaultAvatar}
                                                alt={item.partner?.username ? `${item.partner.username} profile` : "Collector profile"}
                                                objectFit="cover"
                                            />
                                            <div>
                                                <strong>{item.partner?.username || "Collector"}</strong>
                                                <span>{role === "selling" ? "Buyer conversation" : "Seller conversation"}</span>
                                                {!!item.reviewState && (
                                                    <span className="order-history-review-state">
                                                        {item.reviewState.viewerHasReviewed ? "You reviewed" : "Your review pending"}
                                                        {" · "}
                                                        {item.reviewState.partnerHasReviewed ? "Partner reviewed" : "Partner review pending"}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="order-history-actions">
                                            <CButton
                                                theme="outline-primary"
                                                size="small"
                                                onClick={() => navigate(`/messages?userId=${item.partnerUserId}&conversationId=${item.conversationId}&showroomPostId=${item.showroomContext.postId}`)}
                                            >
                                                Open Chat
                                            </CButton>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {totalPages > 1 && (
                            <div className="order-history-pagination">
                                <CButton
                                    theme="outline-primary"
                                    size="small"
                                    disabled={page <= 1}
                                    onClick={() => handlePageChange(page - 1)}
                                >
                                    Previous
                                </CButton>
                                <span>Page {page} of {totalPages}</span>
                                <CButton
                                    theme="outline-primary"
                                    size="small"
                                    disabled={page >= totalPages}
                                    onClick={() => handlePageChange(page + 1)}
                                >
                                    Next
                                </CButton>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="order-history-empty">
                        No {role === "selling" ? "selling" : "buying"} history yet.
                    </div>
                )}
            </div>
        </CContainer>
    );
};

export default OrderHistory;
