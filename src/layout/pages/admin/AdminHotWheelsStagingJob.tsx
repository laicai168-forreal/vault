import "./AdminHotWheelsStagingDetail.scss";

import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { CircularProgress } from "@mui/material";

import {
    HotWheelsStagingItem,
    batchReviewAdminHotWheelsStagingItems,
    fetchAdminHotWheelsStaging,
} from "../../../api/carApi";
import CButton from "../../../components/common/CButton";
import { RootState } from "../../../store/store";

const PAGE_LIMIT = 200;

const AdminHotWheelsStagingJob = () => {
    const navigate = useNavigate();
    const { jobId } = useParams();
    const { currentUser, loading: userLoading } = useSelector((state: RootState) => state.user);
    const isAdmin = currentUser?.role === "admin";

    const [items, setItems] = useState<HotWheelsStagingItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isAdmin || !jobId) return;

        setLoading(true);
        setError(null);

        fetchAdminHotWheelsStaging({
            jobId,
            limit: PAGE_LIMIT,
            offset: 0,
        })
            .then((response) => {
                setItems(response.items || []);
            })
            .catch((loadError: Error) => {
                setError(loadError.message || "Failed to load crawl job rows.");
            })
            .finally(() => setLoading(false));
    }, [isAdmin, jobId]);

    const pendingIds = useMemo(
        () => items.filter((item) => item.review_status === "pending").map((item) => item.id),
        [items]
    );
    const allReviewableIds = useMemo(
        () => items.filter((item) => item.review_status !== "imported").map((item) => item.id),
        [items]
    );

    const handleBatchReview = async (
        reviewStatus: "approved" | "rejected",
        options?: { force?: boolean }
    ) => {
        const force = Boolean(options?.force);
        const targetIds = force ? allReviewableIds : pendingIds;
        if (!targetIds.length) return;

        setSaving(true);
        setError(null);

        try {
            const updatedItems = await batchReviewAdminHotWheelsStagingItems({
                itemIds: targetIds,
                reviewStatus,
                force,
            });

            const updatedMap = new Map(updatedItems.map((item) => [item.id, item]));
            setItems((prev) => prev.map((item) => updatedMap.get(item.id) || item));
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : "Failed to review this crawl job.";
            setError(message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="admin-hot-wheels-detail-page">
            {!userLoading && !isAdmin && (
                <div className="admin-hot-wheels-detail-alert error">Admin access is required for this page.</div>
            )}

            {isAdmin && (
                <>
                    <div className="admin-hot-wheels-detail-header">
                        <div>
                            <h1>Hot Wheels Crawl Job</h1>
                            <p>Review all staged rows created by one crawl job together.</p>
                        </div>
                        <div className="admin-hot-wheels-detail-header-actions">
                            <CButton theme="outline-primary" onClick={() => navigate("/admin/hot-wheels-staging")}>
                                Back to Staging
                            </CButton>
                        </div>
                    </div>

                    {loading && (
                        <div className="admin-hot-wheels-detail-loading">
                            <CircularProgress size={22} />
                            <span>Loading crawl job...</span>
                        </div>
                    )}

                    {error && <div className="admin-hot-wheels-detail-alert error">{error}</div>}

                    {!loading && !error && (
                        <>
                            <div className="admin-hot-wheels-detail-summary">
                                <div><strong>Job ID</strong><span>{jobId}</span></div>
                                <div><strong>Total Rows</strong><span>{items.length}</span></div>
                                <div><strong>Pending</strong><span>{pendingIds.length}</span></div>
                                <div><strong>Flagged / Rejected</strong><span>{items.filter((item) => item.review_status === "flagged" || item.review_status === "rejected").length}</span></div>
                            </div>

                            <div className="admin-hot-wheels-detail-panel">
                                <h2>Batch Actions</h2>
                                <p>Safe actions only touch rows that are still <strong>pending</strong>. Hard actions also override rows that are already <strong>flagged</strong> or <strong>rejected</strong>.</p>
                                <div className="admin-hot-wheels-detail-actions">
                                    <CButton theme="mono" disabled={!pendingIds.length || saving} onClick={() => handleBatchReview("approved")}>
                                        Approve Pending In Job
                                    </CButton>
                                    <CButton theme="warn" disabled={!pendingIds.length || saving} onClick={() => handleBatchReview("rejected")}>
                                        Reject Pending In Job
                                    </CButton>
                                </div>
                                <div className="admin-hot-wheels-detail-actions admin-hot-wheels-detail-actions-secondary">
                                    <CButton
                                        theme="outline-primary"
                                        disabled={!allReviewableIds.length || saving}
                                        onClick={() => handleBatchReview("approved", { force: true })}
                                    >
                                        Hard Approve All
                                    </CButton>
                                    <CButton
                                        theme="warn"
                                        disabled={!allReviewableIds.length || saving}
                                        onClick={() => handleBatchReview("rejected", { force: true })}
                                    >
                                        Hard Reject All
                                    </CButton>
                                </div>
                            </div>

                            <div className="admin-hot-wheels-detail-panel">
                                <h2>Rows In This Job</h2>
                                <div className="admin-hot-wheels-job-rows">
                                    {items.map((item) => (
                                        <a
                                            key={item.id}
                                            className="admin-hot-wheels-job-row"
                                            href={`/admin/hot-wheels-staging/${item.id}?jobId=${encodeURIComponent(jobId || "")}`}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <span>{item.sku}</span>
                                            <span>{item.title}</span>
                                            <span className={`status-pill ${item.review_status}`}>{item.review_status}</span>
                                        </a>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </>
            )}
        </div>
    );
};

export default AdminHotWheelsStagingJob;
