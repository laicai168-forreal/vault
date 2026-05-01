import "./AdminHotWheelsStagingDetail.scss";

import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CircularProgress } from "@mui/material";

import {
    batchReviewAdminHotWheelsImageCandidates,
    enrichAdminHotWheelsStagingImages,
    HotWheelsImageCandidate,
    HotWheelsStagingItem,
    fetchAdminHotWheelsStaging,
    fetchAdminHotWheelsStagingItem,
    reviewAdminHotWheelsImageCandidate,
    reviewAdminHotWheelsStagingItem,
} from "../../../api/carApi";
import CButton from "../../../components/common/CButton";
import CInput from "../../../components/common/CInput";
import { RootState } from "../../../store/store";

const cleanColorHint = (value: unknown) => {
    if (value == null) return null;
    const cleaned = String(value).trim();
    if (!cleaned) return null;
    if (["n/a", "na", "none", "unknown", "?", "-", "--"].includes(cleaned.toLowerCase())) {
        return null;
    }
    return cleaned;
};

const buildHotWheelsImageQueryPreview = (
    item: HotWheelsStagingItem | null,
    options: { includeYear: boolean; includeColor: boolean; includeSeries: boolean }
) => {
    if (!item) return "";

    const rawRow = (item.raw_row || {}) as Record<string, unknown>;
    const parts: string[] = [];

    if (options.includeYear && item.release_year) {
        parts.push(String(item.release_year));
    }

    parts.push("hot wheels");

    const castingName = item.title || item.page_title || "";
    if (castingName) {
        parts.push(castingName);
    }

    if (item.sku && !String(item.sku).startsWith("TEMP-")) {
        parts.push(String(item.sku));
    }

    if (options.includeSeries && item.series_name) {
        parts.push(String(item.series_name));
    } else if (options.includeSeries && Array.isArray(rawRow.series_names) && rawRow.series_names.length > 0) {
        parts.push(String(rawRow.series_names[0]));
    }

    if (options.includeColor) {
        const directColor = cleanColorHint(rawRow.color);
        let color = directColor;
        if (!color && Array.isArray(rawRow.variations)) {
            for (const variation of rawRow.variations) {
                if (!variation || typeof variation !== "object") continue;
                const variationColor = cleanColorHint((variation as Record<string, unknown>).color);
                if (variationColor) {
                    color = variationColor;
                    break;
                }
            }
        }
        if (color) {
            parts.push(color);
        }
    }

    return parts.filter(Boolean).join(" ");
};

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
    const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
    const [activeAction, setActiveAction] = useState<string | null>(null);
    const [includeYear, setIncludeYear] = useState(true);
    const [includeColor, setIncludeColor] = useState(true);
    const [includeSeries, setIncludeSeries] = useState(true);
    const [queryInput, setQueryInput] = useState("");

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
    const imageCandidates = useMemo(
        () => ((item?.raw_row as any)?.image_candidates || []) as HotWheelsImageCandidate[],
        [item]
    );
    const imageCandidateCounts = useMemo(() => {
        return imageCandidates.reduce(
            (acc, candidate) => {
                const status = candidate.status || "pending";
                if (status === "approved") acc.approved += 1;
                else if (status === "rejected") acc.rejected += 1;
                else acc.pending += 1;
                return acc;
            },
            { approved: 0, pending: 0, rejected: 0 }
        );
    }, [imageCandidates]);
    const allCandidateIds = useMemo(
        () => imageCandidates.map((candidate) => candidate.candidate_id),
        [imageCandidates]
    );
    const allCandidatesSelected = allCandidateIds.length > 0 && allCandidateIds.every((id) => selectedCandidateIds.includes(id));
    const autoQuery = useMemo(
        () => buildHotWheelsImageQueryPreview(item, { includeYear, includeColor, includeSeries }),
        [item, includeYear, includeColor, includeSeries]
    );

    useEffect(() => {
        setSelectedCandidateIds((prev) => prev.filter((id) => allCandidateIds.includes(id)));
    }, [allCandidateIds]);

    useEffect(() => {
        setQueryInput(autoQuery);
    }, [autoQuery]);

    const navigateWithinJob = (nextItemId: string) => {
        const nextParams = new URLSearchParams(searchParams);
        navigate(`/admin/hot-wheels-staging/${nextItemId}?${nextParams.toString()}`);
    };

    const handleReview = async (reviewStatus: "pending" | "approved" | "rejected" | "flagged") => {
        if (!itemId) return;

        setSaving(true);
        setActiveAction(`review-${reviewStatus}`);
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
            setActiveAction(null);
        }
    };

    const handleImageCandidateAction = async (
        candidateId: string,
        action: "approve" | "reject" | "delete" | "pending"
    ) => {
        if (!itemId) return;

        setSaving(true);
        setActiveAction(`candidate-${action}-${candidateId}`);
        setError(null);

        try {
            const updated = await reviewAdminHotWheelsImageCandidate(itemId, {
                candidateId,
                action,
            });
            setItem(updated);
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : "Failed to update image candidate.";
            setError(message);
        } finally {
            setSaving(false);
            setActiveAction(null);
        }
    };

    const toggleCandidateSelected = (candidateId: string) => {
        setSelectedCandidateIds((prev) =>
            prev.includes(candidateId)
                ? prev.filter((id) => id !== candidateId)
                : [...prev, candidateId]
        );
    };

    const toggleSelectAllCandidates = () => {
        setSelectedCandidateIds(allCandidatesSelected ? [] : allCandidateIds);
    };

    const handleBatchImageCandidateAction = async (action: "approve" | "reject" | "delete" | "pending", candidateIds?: string[]) => {
        if (!itemId) return;

        const targetIds = candidateIds || selectedCandidateIds;
        if (!targetIds.length) return;

        setSaving(true);
        setActiveAction(`candidate-batch-${action}`);
        setError(null);

        try {
            const updated = await batchReviewAdminHotWheelsImageCandidates(itemId, {
                candidateIds: targetIds,
                action,
            });
            setItem(updated);
            setSelectedCandidateIds([]);
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : "Failed to update image candidates.";
            setError(message);
        } finally {
            setSaving(false);
            setActiveAction(null);
        }
    };

    const handleEnrichImages = async () => {
        if (!itemId) return;

        setSaving(true);
        setActiveAction("images-enrich");
        setError(null);

        try {
            const updatedItems = await enrichAdminHotWheelsStagingImages({
                itemIds: [itemId],
                limitPerItem: 5,
                query: queryInput,
            });
            if (updatedItems?.[0]) {
                setItem(updatedItems[0]);
            }
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : "Failed to enrich images.";
            setError(message);
        } finally {
            setSaving(false);
            setActiveAction(null);
        }
    };

    const handleClearImageResults = async () => {
        if (!itemId || !allCandidateIds.length) return;

        const confirmed = window.confirm(
            "Delete all current image candidates for this row? This will also remove the staged review images from S3."
        );
        if (!confirmed) return;

        await handleBatchImageCandidateAction("delete", allCandidateIds);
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
                                <div>
                                    <strong>Linked Car</strong>
                                    <span>
                                        {item.imported_car_id ? (
                                            <Link to={`/car_detail?cid=${item.imported_car_id}`} target="_blank" rel="noreferrer">
                                                {item.imported_car_id}
                                            </Link>
                                        ) : (
                                            "Not imported yet"
                                        )}
                                    </span>
                                </div>
                                <div>
                                    <strong>Car Images</strong>
                                    <span>
                                        {item.imported_car_id
                                            ? item.imported_car_has_images
                                                ? `${item.imported_car_image_count || 0} images in cars table`
                                                : "Linked car has no images yet"
                                            : "No linked car yet"}
                                    </span>
                                </div>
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
                                <h2>Image Candidates</h2>
                                <div className="admin-hot-wheels-query-options">
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={includeYear}
                                            onChange={(event) => setIncludeYear(event.target.checked)}
                                        />
                                        <span>year</span>
                                    </label>
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={includeColor}
                                            onChange={(event) => setIncludeColor(event.target.checked)}
                                        />
                                        <span>color</span>
                                    </label>
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={includeSeries}
                                            onChange={(event) => setIncludeSeries(event.target.checked)}
                                        />
                                        <span>series</span>
                                    </label>
                                </div>
                                <div className="admin-hot-wheels-query-preview">
                                    <strong>Query</strong>
                                    <CInput
                                        label=""
                                        value={queryInput}
                                        onChange={(value) => setQueryInput(typeof value === "string" ? value : "")}
                                        placeholder="Type the exact Brave image query"
                                    />
                                </div>
                                <div className="admin-hot-wheels-detail-actions admin-hot-wheels-detail-actions-tight">
                                    <CButton
                                        theme="mono"
                                        loading={activeAction === "images-enrich" && saving}
                                        disabled={saving}
                                        onClick={handleEnrichImages}
                                    >
                                        Enrich Images
                                    </CButton>
                                    <CButton
                                        theme="warn"
                                        loading={activeAction === "candidate-batch-delete" && saving}
                                        disabled={saving || !imageCandidates.length}
                                        onClick={handleClearImageResults}
                                    >
                                        Clear Current Results
                                    </CButton>
                                </div>
                                {!!imageCandidates.length && (
                                    <div className="admin-hot-wheels-image-summary">
                                        <span><strong>Total</strong>{imageCandidates.length}</span>
                                        <span><strong>Approved</strong>{imageCandidateCounts.approved}</span>
                                        <span><strong>Pending</strong>{imageCandidateCounts.pending}</span>
                                        <span><strong>Rejected</strong>{imageCandidateCounts.rejected}</span>
                                    </div>
                                )}
                                {!imageCandidates.length && (
                                    <p>No staged image candidates yet. Run image enrichment here, from the list, or from the job page.</p>
                                )}
                                {!!imageCandidates.length && (
                                    <>
                                        <div className="admin-hot-wheels-image-batch-actions">
                                            <label className="admin-hot-wheels-image-select-all">
                                                <input
                                                    type="checkbox"
                                                    checked={allCandidatesSelected}
                                                    onChange={toggleSelectAllCandidates}
                                                />
                                                <span>Select all</span>
                                            </label>
                                            <span>{selectedCandidateIds.length} selected</span>
                                            <div className="admin-hot-wheels-detail-actions admin-hot-wheels-detail-actions-tertiary">
                                                <CButton
                                                    theme="mono"
                                                    loading={activeAction === "candidate-batch-approve" && saving}
                                                    disabled={!selectedCandidateIds.length || saving}
                                                    onClick={() => handleBatchImageCandidateAction("approve")}
                                                >
                                                    Approve Selected
                                                </CButton>
                                                <CButton
                                                    theme="outline-primary"
                                                    loading={activeAction === "candidate-batch-reject" && saving}
                                                    disabled={!selectedCandidateIds.length || saving}
                                                    onClick={() => handleBatchImageCandidateAction("reject")}
                                                >
                                                    Reject Selected
                                                </CButton>
                                                <CButton
                                                    theme="warn"
                                                    loading={activeAction === "candidate-batch-delete" && saving}
                                                    disabled={!selectedCandidateIds.length || saving}
                                                    onClick={() => handleBatchImageCandidateAction("delete")}
                                                >
                                                    Delete Selected
                                                </CButton>
                                                <CButton
                                                    theme="outline-primary"
                                                    loading={activeAction === "candidate-batch-approve" && saving}
                                                    disabled={saving || !imageCandidates.length}
                                                    onClick={() => handleBatchImageCandidateAction("approve", allCandidateIds)}
                                                >
                                                    Approve All
                                                </CButton>
                                            </div>
                                        </div>
                                        <div className="admin-hot-wheels-image-candidates">
                                        {imageCandidates.map((candidate) => (
                                            <div className="admin-hot-wheels-image-card" key={candidate.candidate_id}>
                                                <label className="admin-hot-wheels-image-card-check">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedCandidateIds.includes(candidate.candidate_id)}
                                                        onChange={() => toggleCandidateSelected(candidate.candidate_id)}
                                                    />
                                                    <span>Select</span>
                                                </label>
                                                <div className="admin-hot-wheels-image-frame">
                                                    {candidate.review_file_url ? (
                                                        <img src={candidate.review_file_url} alt={candidate.title || item.title} />
                                                    ) : (
                                                        <div className="admin-hot-wheels-image-placeholder">No preview</div>
                                                    )}
                                                </div>
                                                <div className="admin-hot-wheels-image-meta">
                                                    <div>
                                                        <strong>Status</strong>
                                                        <span className={`status-pill ${candidate.status}`}>{candidate.status}</span>
                                                    </div>
                                                    <div>
                                                        <strong>Query</strong>
                                                        <span>{candidate.search_query || "-"}</span>
                                                    </div>
                                                    <div>
                                                        <strong>Rank</strong>
                                                        <span>{candidate.rank || "-"}</span>
                                                    </div>
                                                    {candidate.source_page_url && (
                                                        <div>
                                                            <strong>Source Page</strong>
                                                            <Link to={candidate.source_page_url} target="_blank" rel="noreferrer">
                                                                Open source page
                                                            </Link>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="admin-hot-wheels-detail-actions">
                                                    <CButton
                                                        theme="mono"
                                                        loading={activeAction === `candidate-approve-${candidate.candidate_id}` && saving}
                                                        disabled={saving}
                                                        onClick={() => handleImageCandidateAction(candidate.candidate_id, "approve")}
                                                    >
                                                        Approve Image
                                                    </CButton>
                                                    <CButton
                                                        theme="outline-primary"
                                                        loading={activeAction === `candidate-pending-${candidate.candidate_id}` && saving}
                                                        disabled={saving}
                                                        onClick={() => handleImageCandidateAction(candidate.candidate_id, "pending")}
                                                    >
                                                        Keep Pending
                                                    </CButton>
                                                    <CButton
                                                        theme="outline-primary"
                                                        loading={activeAction === `candidate-reject-${candidate.candidate_id}` && saving}
                                                        disabled={saving}
                                                        onClick={() => handleImageCandidateAction(candidate.candidate_id, "reject")}
                                                    >
                                                        Reject Image
                                                    </CButton>
                                                    <CButton
                                                        theme="warn"
                                                        loading={activeAction === `candidate-delete-${candidate.candidate_id}` && saving}
                                                        disabled={saving}
                                                        onClick={() => handleImageCandidateAction(candidate.candidate_id, "delete")}
                                                    >
                                                        Delete Image
                                                    </CButton>
                                                </div>
                                            </div>
                                        ))}
                                        </div>
                                    </>
                                )}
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
                                    <CButton
                                        theme="mono"
                                        loading={activeAction === "review-approved" && saving}
                                        disabled={saving}
                                        onClick={() => handleReview("approved")}
                                    >
                                        Mark Approved
                                    </CButton>
                                    <CButton
                                        theme="outline-primary"
                                        loading={activeAction === "review-pending" && saving}
                                        disabled={saving}
                                        onClick={() => handleReview("pending")}
                                    >
                                        Keep Pending
                                    </CButton>
                                    <CButton
                                        theme="outline-primary"
                                        loading={activeAction === "review-flagged" && saving}
                                        disabled={saving}
                                        onClick={() => handleReview("flagged")}
                                    >
                                        Mark Flagged
                                    </CButton>
                                    <CButton
                                        theme="warn"
                                        loading={activeAction === "review-rejected" && saving}
                                        disabled={saving}
                                        onClick={() => handleReview("rejected")}
                                    >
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
