import "./AdminHotWheelsStagingDetail.scss";

import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CircularProgress } from "@mui/material";

import {
    HotWheelsStagingItem,
    fetchAdminHotWheelsStaging,
    fetchAdminHotWheelsStagingItem,
    reviewAdminHotWheelsStagingItem,
} from "../../../api/carApi";
import CButton from "../../../components/common/CButton";
import CInput from "../../../components/common/CInput";
import { RootState } from "../../../store/store";

const AdminHotWheelsStagingDetail = () => {
    const navigate = useNavigate();
    const { itemId } = useParams();
    const [searchParams] = useSearchParams();
    const { currentUser, loading: userLoading } = useSelector((state: RootState) => state.user);

    const [item, setItem] = useState<HotWheelsStagingItem | null>(null);
    const [jobItems, setJobItems] = useState<HotWheelsStagingItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [jobLoading, setJobLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [reviewNotes, setReviewNotes] = useState("");

    const isAdmin = currentUser?.role === "admin";
    const jobId = searchParams.get("jobId");

    useEffect(() => {
        if (!isAdmin || !itemId) return;

        setLoading(true);
        setError(null);

        fetchAdminHotWheelsStagingItem(itemId)
            .then((response) => {
                setItem(response);
                setReviewNotes(response.review_notes || "");
            })
            .catch((loadError: Error) => {
                setError(loadError.message || "Failed to load staged row.");
            })
            .finally(() => setLoading(false));
    }, [isAdmin, itemId]);

    useEffect(() => {
        if (!isAdmin || !jobId) {
            setJobItems([]);
            return;
        }

        setJobLoading(true);
        fetchAdminHotWheelsStaging({
            jobId,
            limit: 500,
            offset: 0,
        })
            .then((response) => setJobItems(response.items || []))
            .catch(() => setJobItems([]))
            .finally(() => setJobLoading(false));
    }, [isAdmin, jobId, itemId]);

    const currentJobIndex = useMemo(
        () => jobItems.findIndex((jobItem) => jobItem.id === itemId),
        [jobItems, itemId]
    );

    const previousItem = currentJobIndex > 0 ? jobItems[currentJobIndex - 1] : null;
    const nextItem = currentJobIndex >= 0 && currentJobIndex < jobItems.length - 1 ? jobItems[currentJobIndex + 1] : null;

    const navigateWithinJob = (nextItemId: string) => {
        const nextParams = new URLSearchParams(searchParams);
        navigate(`/admin/hot-wheels-staging/${nextItemId}?${nextParams.toString()}`);
    };

    const handleReview = async (reviewStatus: "pending" | "approved" | "rejected" | "flagged") => {
        if (!itemId) return;

        setSaving(true);
        setError(null);

        try {
            const updated = await reviewAdminHotWheelsStagingItem(itemId, {
                reviewStatus,
                reviewNotes,
            });
            setItem(updated);
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : "Failed to update review status.";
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
                            <h1>Hot Wheels Staging Row</h1>
                            <p>Review the parsed row before we build the final import flow.</p>
                        </div>
                        <div className="admin-hot-wheels-detail-header-actions">
                            {jobId && (
                                <CButton theme="outline-primary" onClick={() => navigate(`/admin/hot-wheels-staging/job/${jobId}`)}>
                                    Back to Job
                                </CButton>
                            )}
                            <CButton theme="outline-primary" onClick={() => navigate("/admin/hot-wheels-staging")}>
                                Back to Staging
                            </CButton>
                        </div>
                    </div>

                    {loading && (
                        <div className="admin-hot-wheels-detail-loading">
                            <CircularProgress size={22} />
                            <span>Loading staged row...</span>
                        </div>
                    )}

                    {error && <div className="admin-hot-wheels-detail-alert error">{error}</div>}

                    {!loading && !error && item && (
                        <>
                            {jobId && (
                                <div className="admin-hot-wheels-detail-panel">
                                    <h2>Job Navigation</h2>
                                    <div className="admin-hot-wheels-detail-job-nav">
                                        <span>
                                            {jobLoading
                                                ? "Loading job rows..."
                                                : currentJobIndex >= 0
                                                    ? `Row ${currentJobIndex + 1} of ${jobItems.length} in job ${jobId}`
                                                    : `Browsing job ${jobId}`}
                                        </span>
                                        <div className="admin-hot-wheels-detail-actions">
                                            <CButton
                                                theme="outline-primary"
                                                disabled={!previousItem || saving}
                                                onClick={() => previousItem && navigateWithinJob(previousItem.id)}
                                            >
                                                Previous
                                            </CButton>
                                            <CButton
                                                theme="mono"
                                                disabled={!nextItem || saving}
                                                onClick={() => nextItem && navigateWithinJob(nextItem.id)}
                                            >
                                                Next
                                            </CButton>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="admin-hot-wheels-detail-summary">
                                <div><strong>SKU</strong><span>{item.sku}</span></div>
                                <div><strong>Title</strong><span>{item.title}</span></div>
                                <div><strong>Page Type</strong><span>{item.page_type}</span></div>
                                <div><strong>Review Status</strong><span className={`status-pill ${item.review_status}`}>{item.review_status}</span></div>
                                <div><strong>Release Year</strong><span>{item.release_year || "-"}</span></div>
                                <div><strong>Series</strong><span>{item.series_name || "-"}</span></div>
                                <div><strong>Section</strong><span>{item.section_name || "-"}</span></div>
                                <div><strong>Source</strong><Link to={item.source_url} target="_blank" rel="noreferrer">{item.page_title}</Link></div>
                                <div><strong>Variations</strong><span>{Array.isArray(item.raw_row?.variations) ? item.raw_row.variations.length : "-"}</span></div>
                                <div>
                                    <strong>Discovered From</strong>
                                    <span>
                                        {typeof item.raw_row?.discovered_from === "string"
                                            ? item.raw_row.discovered_from
                                            : "-"}
                                    </span>
                                </div>
                            </div>

                            <div className="admin-hot-wheels-detail-panel">
                                <h2>Notes</h2>
                                <p>{item.notes || "No notes parsed from this row."}</p>
                            </div>

                            <div className="admin-hot-wheels-detail-panel">
                                <h2>Review Notes</h2>
                                <CInput
                                    label="Internal review notes"
                                    value={reviewNotes}
                                    multiline
                                    onChange={(value) => setReviewNotes(typeof value === "string" ? value : "")}
                                />
                                <div className="admin-hot-wheels-detail-actions">
                                    <CButton theme="mono" disabled={saving} onClick={() => handleReview("approved")}>
                                        Mark Approved
                                    </CButton>
                                    <CButton theme="outline-primary" disabled={saving} onClick={() => handleReview("pending")}>
                                        Keep Pending
                                    </CButton>
                                    <CButton theme="outline-primary" disabled={saving} onClick={() => handleReview("flagged")}>
                                        Mark Flagged
                                    </CButton>
                                    <CButton theme="warn" disabled={saving} onClick={() => handleReview("rejected")}>
                                        Mark Rejected
                                    </CButton>
                                </div>
                            </div>

                            <div className="admin-hot-wheels-detail-panel">
                                <h2>Parsed Raw Row</h2>
                                <pre>{JSON.stringify(item.raw_row, null, 2)}</pre>
                            </div>

                            {jobId && (
                                <div className="admin-hot-wheels-detail-panel">
                                    <h2>Continue Review</h2>
                                    <div className="admin-hot-wheels-detail-actions admin-hot-wheels-detail-actions-secondary">
                                        <CButton
                                            theme="outline-primary"
                                            disabled={!previousItem || saving}
                                            onClick={() => previousItem && navigateWithinJob(previousItem.id)}
                                        >
                                            Previous
                                        </CButton>
                                        <CButton
                                            theme="mono"
                                            disabled={!nextItem || saving}
                                            onClick={() => nextItem && navigateWithinJob(nextItem.id)}
                                        >
                                            Next
                                        </CButton>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </>
            )}
        </div>
    );
};

export default AdminHotWheelsStagingDetail;
