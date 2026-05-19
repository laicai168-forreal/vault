import "./AdminHotWheelsStagingDetail.scss";

import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { CircularProgress, Pagination } from "@mui/material";

import {
    HotWheelsStagingItem,
    batchReviewAdminHotWheelsStagingItems,
    deleteAdminHotWheelsStagingJob,
    enrichAdminHotWheelsStagingImages,
    fetchAdminHotWheelsStaging,
} from "../../../api/carApi";
import CButton from "../../../components/common/CButton";
import { RootState } from "../../../store/store";

const PAGE_FETCH_LIMIT = 200;
const PAGE_DISPLAY_LIMIT = 200;

const AdminHotWheelsStagingJob = () => {
    const navigate = useNavigate();
    const { jobId } = useParams();
    const { currentUser, loading: userLoading } = useSelector((state: RootState) => state.user);
    const isAdmin = currentUser?.role === "admin";

    const [items, setItems] = useState<HotWheelsStagingItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [activeAction, setActiveAction] = useState<string | null>(null);

    useEffect(() => {
        if (!isAdmin || !jobId) return;

        setLoading(true);
        setError(null);
        setSuccessMessage(null);
        setPage(1);

        const loadAllJobItems = async () => {
            let offset = 0;
            let total = 0;
            const allItems: HotWheelsStagingItem[] = [];

            do {
                const response = await fetchAdminHotWheelsStaging({
                    jobId,
                    limit: PAGE_FETCH_LIMIT,
                    offset,
                });
                const nextItems = response.items || [];
                total = response.total || 0;
                allItems.push(...nextItems);
                offset += nextItems.length;

                if (!nextItems.length) break
            } while (offset < total);

            setItems(allItems);
        };

        loadAllJobItems()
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
    const enrichableIds = useMemo(
        () => items.filter((item) => item.review_status !== "imported").map((item) => item.id),
        [items]
    );
    const totalPages = Math.max(Math.ceil(items.length / PAGE_DISPLAY_LIMIT), 1);
    const visibleItems = useMemo(
        () => items.slice((page - 1) * PAGE_DISPLAY_LIMIT, page * PAGE_DISPLAY_LIMIT),
        [items, page]
    );

    const handleBatchReview = async (
        reviewStatus: "approved" | "rejected",
        options?: { force?: boolean }
    ) => {
        const force = Boolean(options?.force);
        const targetIds = force ? allReviewableIds : pendingIds;
        if (!targetIds.length) return;

        setSaving(true);
        setActiveAction(force ? `hard-${reviewStatus}` : reviewStatus);
        setError(null);
        setSuccessMessage(null);

        try {
            const updatedItems = await batchReviewAdminHotWheelsStagingItems({
                itemIds: targetIds,
                reviewStatus,
                force,
            });

            const updatedMap = new Map(updatedItems.map((item) => [item.id, item]));
            setItems((prev) => prev.map((item) => updatedMap.get(item.id) || item));
            setSuccessMessage(`${updatedItems.length} rows updated to ${reviewStatus}.`);
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : "Failed to review this crawl job.";
            setError(message);
        } finally {
            setSaving(false);
            setActiveAction(null);
        }
    };

    const handleImageEnrichment = async () => {
        if (!enrichableIds.length) return;

        setSaving(true);
        setActiveAction("enrich");
        setError(null);
        setSuccessMessage(null);

        try {
            const updatedItems = await enrichAdminHotWheelsStagingImages({
                itemIds: enrichableIds,
                limitPerItem: 5,
            });
            const updatedMap = new Map(updatedItems.map((item) => [item.id, item]));
            setItems((prev) => prev.map((item) => updatedMap.get(item.id) || item));
            setSuccessMessage(`Image enrichment completed for ${updatedItems.length} rows in this job.`);
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : "Failed to enrich this crawl job.";
            setError(message);
        } finally {
            setSaving(false);
            setActiveAction(null);
        }
    };

    const handleDeleteJob = async () => {
        if (!jobId) return;
        const confirmed = window.confirm(
            "Delete all staged rows in this crawl job? This only removes the staging rows for this job."
        );
        if (!confirmed) return;

        setSaving(true);
        setActiveAction("delete-job");
        setError(null);
        setSuccessMessage(null);

        try {
            const result = await deleteAdminHotWheelsStagingJob(jobId);
            navigate("/admin/hot-wheels-staging", {
                replace: true,
                state: {
                    successMessage: `Deleted ${result.deletedCount} staged rows from job ${jobId}.`,
                },
            });
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : "Failed to delete this crawl job.";
            setError(message);
        } finally {
            setSaving(false);
            setActiveAction(null);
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
                            <CButton
                                theme="warn"
                                loading={activeAction === "delete-job" && saving}
                                disabled={!items.length || saving}
                                onClick={handleDeleteJob}
                            >
                                Delete Job Rows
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
                    {successMessage && <div className="admin-hot-wheels-detail-alert success">{successMessage}</div>}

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
                                    <CButton
                                        theme="outline-primary"
                                        loading={activeAction === "enrich" && saving}
                                        disabled={!enrichableIds.length || saving}
                                        onClick={handleImageEnrichment}
                                    >
                                        {saving ? "Working..." : "Enrich Images In Job"}
                                    </CButton>
                                    <CButton
                                        theme="mono"
                                        loading={activeAction === "approved" && saving}
                                        disabled={!pendingIds.length || saving}
                                        onClick={() => handleBatchReview("approved")}
                                    >
                                        Approve Pending In Job
                                    </CButton>
                                    <CButton
                                        theme="warn"
                                        loading={activeAction === "rejected" && saving}
                                        disabled={!pendingIds.length || saving}
                                        onClick={() => handleBatchReview("rejected")}
                                    >
                                        Reject Pending In Job
                                    </CButton>
                                </div>
                                <div className="admin-hot-wheels-detail-actions admin-hot-wheels-detail-actions-secondary">
                                    <CButton
                                        theme="outline-primary"
                                        loading={activeAction === "hard-approved" && saving}
                                        disabled={!allReviewableIds.length || saving}
                                        onClick={() => handleBatchReview("approved", { force: true })}
                                    >
                                        Hard Approve All
                                    </CButton>
                                    <CButton
                                        theme="warn"
                                        loading={activeAction === "hard-rejected" && saving}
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
                                    {visibleItems.map((item) => (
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
                                {items.length > PAGE_DISPLAY_LIMIT && (
                                    <Pagination
                                        count={totalPages}
                                        page={page}
                                        onChange={(_, nextPage) => setPage(nextPage)}
                                        variant="outlined"
                                        shape="rounded"
                                    />
                                )}
                            </div>
                        </>
                    )}
                </>
            )}
        </div>
    );
};

export default AdminHotWheelsStagingJob;
