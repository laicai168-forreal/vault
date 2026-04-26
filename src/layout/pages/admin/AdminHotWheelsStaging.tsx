import "./AdminHotWheelsStaging.scss";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CircularProgress, Pagination } from "@mui/material";

import {
    HotWheelsStagingJob,
    HotWheelsStagingItem,
    batchReviewAdminHotWheelsStagingItems,
    fetchAdminHotWheelsStagingJobs,
    fetchAdminHotWheelsStaging,
} from "../../../api/carApi";
import CButton from "../../../components/common/CButton";
import CInput from "../../../components/common/CInput";
import { RootState } from "../../../store/store";

const PAGE_LIMIT = 20;

const AdminHotWheelsStaging = () => {
    const navigate = useNavigate();
    const { currentUser, loading: userLoading } = useSelector((state: RootState) => state.user);
    const [searchParams, setSearchParams] = useSearchParams();
    const [items, setItems] = useState<HotWheelsStagingItem[]>([]);
    const [jobs, setJobs] = useState<HotWheelsStagingJob[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    const [batchLoading, setBatchLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [keywordInput, setKeywordInput] = useState(searchParams.get("keyword") || "");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const page = Number(searchParams.get("page") || "1");
    const reviewStatus = searchParams.get("reviewStatus") || "";
    const pageType = searchParams.get("pageType") || "";
    const keyword = searchParams.get("keyword") || "";
    const isAdmin = currentUser?.role === "admin";
    const pages = Math.max(Math.ceil(total / PAGE_LIMIT), 1);

    useEffect(() => {
        setKeywordInput(keyword);
    }, [keyword]);

    useEffect(() => {
        if (!isAdmin) return;

        setLoading(true);
        setError(null);

        fetchAdminHotWheelsStaging({
            reviewStatus: reviewStatus || undefined,
            pageType: pageType || undefined,
            keyword: keyword || undefined,
            limit: PAGE_LIMIT,
            offset: (page - 1) * PAGE_LIMIT,
        })
            .then((response) => {
                setItems(response.items || []);
                setTotal(response.total || 0);
                setSelectedIds([]);
            })
            .catch((loadError: Error) => {
                setError(loadError.message || "Failed to load Hot Wheels staging rows.");
            })
            .finally(() => setLoading(false));
    }, [isAdmin, keyword, page, pageType, reviewStatus]);

    useEffect(() => {
        if (!isAdmin) return;

        fetchAdminHotWheelsStagingJobs({ limit: 10, offset: 0 })
            .then((response) => setJobs(response.items || []))
            .catch(() => undefined);
    }, [isAdmin, loading]);

    const updateParams = (patch: Record<string, string | null>) => {
        const next = new URLSearchParams(searchParams);

        Object.entries(patch).forEach(([key, value]) => {
            if (value) {
                next.set(key, value);
            } else {
                next.delete(key);
            }
        });

        if (!("page" in patch)) {
            next.set("page", "1");
        }

        setSearchParams(next);
    };

    const toggleSelected = (itemId: string) => {
        setSelectedIds((prev) =>
            prev.includes(itemId)
                ? prev.filter((id) => id !== itemId)
                : [...prev, itemId]
        );
    };

    const toggleSelectAllOnPage = () => {
        const pageIds = items.map((item) => item.id);
        const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

        setSelectedIds((prev) => {
            if (allSelected) {
                return prev.filter((id) => !pageIds.includes(id));
            }

            return Array.from(new Set([...prev, ...pageIds]));
        });
    };

    const handleBatchReview = async (nextStatus: "approved" | "rejected" | "flagged") => {
        const targetIds = nextStatus === "approved"
            ? items
                .filter((item) => selectedIds.includes(item.id) && item.review_status === "pending")
                .map((item) => item.id)
            : selectedIds;

        if (!targetIds.length) return;

        setBatchLoading(true);
        setError(null);

        try {
            await batchReviewAdminHotWheelsStagingItems({
                itemIds: targetIds,
                reviewStatus: nextStatus,
            });

            const response = await fetchAdminHotWheelsStaging({
                reviewStatus: reviewStatus || undefined,
                pageType: pageType || undefined,
                keyword: keyword || undefined,
                limit: PAGE_LIMIT,
                offset: (page - 1) * PAGE_LIMIT,
            });
            setItems(response.items || []);
            setTotal(response.total || 0);
            setSelectedIds([]);
        } catch (reviewError) {
            const message = reviewError instanceof Error ? reviewError.message : "Failed to apply batch review.";
            setError(message);
        } finally {
            setBatchLoading(false);
        }
    };

    const allPageItemsSelected = items.length > 0 && items.every((item) => selectedIds.includes(item.id));
    const openReviewTab = (item: HotWheelsStagingItem) => {
        const nextUrl = item.job_id
            ? `/admin/hot-wheels-staging/${item.id}?jobId=${encodeURIComponent(item.job_id)}`
            : `/admin/hot-wheels-staging/${item.id}`;
        window.open(nextUrl, "_blank", "noopener,noreferrer");
    };

    return (
        <div className="admin-hot-wheels-page">
            {!userLoading && !isAdmin && (
                <div className="admin-hot-wheels-alert error">Admin access is required for this page.</div>
            )}

            {isAdmin && (
                <>
                    <div className="admin-hot-wheels-header">
                        <div>
                            <h1>Hot Wheels Staging Review</h1>
                            <p>Review staged Fandom rows before we build the final import into the cars table.</p>
                        </div>
                        <div className="admin-hot-wheels-header-actions">
                            <CButton theme="outline-primary" onClick={() => navigate("/admin/cars")}>
                                Back to Cars
                            </CButton>
                        </div>
                    </div>

                    <div className="admin-hot-wheels-toolbar">
                        <CInput
                            label="Search"
                            value={keywordInput}
                            placeholder="Search by SKU, title, page title, series"
                            onChange={(value) => setKeywordInput(typeof value === "string" ? value : "")}
                        />
                        <div className="admin-hot-wheels-toolbar-actions">
                            <CButton onClick={() => updateParams({ keyword: keywordInput || null })}>
                                Search
                            </CButton>
                            <CButton theme="mono" onClick={() => updateParams({ keyword: null, reviewStatus: null, pageType: null })}>
                                Clear
                            </CButton>
                        </div>
                    </div>

                    <div className="admin-hot-wheels-filters">
                        <div className="admin-hot-wheels-filter-group">
                            {["", "pending", "flagged", "approved", "rejected", "imported"].map((option) => (
                                <button
                                    key={option || "all-status"}
                                    className={reviewStatus === option ? "active" : ""}
                                    onClick={() => updateParams({ reviewStatus: option || null })}
                                >
                                    {option || "All Status"}
                                </button>
                            ))}
                        </div>
                        <div className="admin-hot-wheels-filter-group">
                            {["", "casting_page", "year_list", "series_sections"].map((option) => (
                                <button
                                    key={option || "all-type"}
                                    className={pageType === option ? "active" : ""}
                                    onClick={() => updateParams({ pageType: option || null })}
                                >
                                    {option || "All Types"}
                                </button>
                            ))}
                        </div>
                        <Link to="/cars" className="admin-hot-wheels-link">Back to customer cars page</Link>
                    </div>

                    <div className="admin-hot-wheels-meta">
                        <span>{total} staged rows</span>
                        <div className="admin-hot-wheels-batch-actions">
                            <span>{selectedIds.length} selected</span>
                            <CButton
                                theme="mono"
                                disabled={!selectedIds.length || batchLoading}
                                onClick={() => handleBatchReview("approved")}
                            >
                                Batch Approve
                            </CButton>
                            <CButton
                                theme="outline-primary"
                                disabled={!selectedIds.length || batchLoading}
                                onClick={() => handleBatchReview("flagged")}
                            >
                                Batch Flag
                            </CButton>
                            <CButton
                                theme="outline-primary"
                                disabled={!selectedIds.length || batchLoading}
                                onClick={() => handleBatchReview("rejected")}
                            >
                                Batch Reject
                            </CButton>
                        </div>
                    </div>

                    {jobs.length > 0 && (
                        <div className="admin-hot-wheels-jobs">
                            <h2>Recent Crawl Jobs</h2>
                            <div className="admin-hot-wheels-job-list">
                                {jobs.map((job) => (
                                    <button
                                        key={job.job_id}
                                        className="admin-hot-wheels-job-card"
                                        onClick={() => navigate(`/admin/hot-wheels-staging/job/${job.job_id}`)}
                                    >
                                        <strong>{job.job_id}</strong>
                                        <span>{job.row_count} rows</span>
                                        <span>{job.pending_count} pending</span>
                                        <span>{job.flagged_count || 0} flagged</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {loading && (
                        <div className="admin-hot-wheels-loading">
                            <CircularProgress size={22} />
                            <span>Loading staged rows...</span>
                        </div>
                    )}

                    {error && <div className="admin-hot-wheels-alert error">{error}</div>}

                    {!loading && !error && (
                        <div className="admin-hot-wheels-table">
                            <div className="admin-hot-wheels-row admin-hot-wheels-row-header">
                                <span>
                                    <input
                                        type="checkbox"
                                        checked={allPageItemsSelected}
                                        onChange={toggleSelectAllOnPage}
                                        aria-label="Select all rows on this page"
                                    />
                                </span>
                                <span>SKU</span>
                                <span>Title</span>
                                <span>Page Type</span>
                                <span>Status</span>
                                <span>Actions</span>
                            </div>
                            {items.map((item) => (
                                <div
                                    key={item.id}
                                    className="admin-hot-wheels-row admin-hot-wheels-row-clickable"
                                    onClick={() => openReviewTab(item)}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter" || event.key === " ") {
                                            event.preventDefault();
                                            openReviewTab(item);
                                        }
                                    }}
                                >
                                    <span>
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(item.id)}
                                            onClick={(event) => event.stopPropagation()}
                                            onChange={() => toggleSelected(item.id)}
                                            aria-label={`Select ${item.sku}`}
                                        />
                                    </span>
                                    <span>{item.sku}</span>
                                    <span>{item.title}</span>
                                    <span>{item.page_type}</span>
                                    <span className={`status-pill ${item.review_status}`}>{item.review_status}</span>
                                    <div className="admin-hot-wheels-actions">
                                        {item.job_id && (
                                            <button
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    navigate(`/admin/hot-wheels-staging/job/${item.job_id}`);
                                                }}
                                            >
                                                Job
                                            </button>
                                        )}
                                        <button
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                openReviewTab(item);
                                            }}
                                        >
                                            Review
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {items.length === 0 && (
                                <div className="admin-hot-wheels-empty">
                                    No staged rows matched the current filters.
                                </div>
                            )}
                        </div>
                    )}

                    {total > PAGE_LIMIT && (
                        <Pagination
                            count={pages}
                            page={page}
                            onChange={(_, nextPage) => updateParams({ page: String(nextPage) })}
                            variant="outlined"
                            shape="rounded"
                        />
                    )}
                </>
            )}
        </div>
    );
};

export default AdminHotWheelsStaging;
