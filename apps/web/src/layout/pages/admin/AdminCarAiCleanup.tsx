import "./AdminCarAiCleanup.scss";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import CButton from "../../../components/common/CButton";
import CInput from "../../../components/common/CInput";
import {
    AdminCarAiCleanupResponse,
    BrandSummary,
    fetchAdminBrands,
    runAdminCarAiCleanup,
} from "../../../api/carApi";
import { RootState } from "../../../store/store";

const parseCarIds = (raw: string) =>
    raw
        .split(/[\s,]+/)
        .map((value) => value.trim())
        .filter(Boolean);

const formatDisplayValue = (value?: string | null) => {
    const normalized = typeof value === "string" ? value.trim() : "";
    return normalized || "-";
};

const formatReleaseProposal = (before?: string | null, proposal?: string | null) => {
    const normalizedProposal = typeof proposal === "string" ? proposal.trim() : "";
    if (normalizedProposal) {
        return normalizedProposal;
    }

    const normalizedBefore = typeof before === "string" ? before.trim() : "";
    if (normalizedBefore) {
        return `${normalizedBefore} (unchanged)`;
    }

    return "-";
};

const formatProposal = (response: AdminCarAiCleanupResponse | null) => {
    if (!response) return null;
    return response.results.filter((item) => item.proposal && Object.values(item.proposal).some(Boolean));
};

const AdminCarAiCleanup = () => {
    const navigate = useNavigate();
    const { currentUser, loading: userLoading } = useSelector((state: RootState) => state.user);
    const isAdmin = currentUser?.role === "admin";

    const [limit, setLimit] = useState("25");
    const [minConfidence, setMinConfidence] = useState("0.8");
    const [carIds, setCarIds] = useState("");
    const [brandFilter, setBrandFilter] = useState("");
    const [brands, setBrands] = useState<BrandSummary[]>([]);
    const [selectedBrandIds, setSelectedBrandIds] = useState<string[]>([]);
    const [dryRun, setDryRun] = useState(true);
    const [suspiciousOnly, setSuspiciousOnly] = useState(true);
    const [mergeCaseInsensitiveMakeDuplicates, setMergeCaseInsensitiveMakeDuplicates] = useState(true);
    const [overrideProcessed, setOverrideProcessed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [brandsLoading, setBrandsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [response, setResponse] = useState<AdminCarAiCleanupResponse | null>(null);

    const proposedRows = useMemo(() => formatProposal(response) || [], [response]);
    const filteredBrands = useMemo(() => {
        const normalized = brandFilter.trim().toLowerCase();
        if (!normalized) return brands;
        return brands.filter((brand) => (brand.name || "").toLowerCase().includes(normalized));
    }, [brandFilter, brands]);

    useEffect(() => {
        if (!isAdmin) return;

        setBrandsLoading(true);
        fetchAdminBrands()
            .then((items) => setBrands(items || []))
            .catch(() => setBrands([]))
            .finally(() => setBrandsLoading(false));
    }, [isAdmin]);

    const validate = () => {
        if (Number.isNaN(Number(limit)) || Number(limit) <= 0) {
            return "Limit must be a positive number.";
        }

        if (Number.isNaN(Number(minConfidence)) || Number(minConfidence) < 0 || Number(minConfidence) > 1) {
            return "Minimum confidence must be between 0 and 1.";
        }

        return null;
    };

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setError(null);
        setSuccess(null);

        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }

        try {
            setLoading(true);
            const result = await runAdminCarAiCleanup({
                limit: Number(limit),
                minConfidence: Number(minConfidence),
                dryRun,
                suspiciousOnly,
                mergeCaseInsensitiveMakeDuplicates,
                overrideProcessed,
                carIds: parseCarIds(carIds),
                brandIds: selectedBrandIds,
            });

            setResponse(result);
            setSuccess(
                dryRun
                    ? `Dry run reviewed ${result.candidatesReviewed} rows and found ${result.updatedCount} rows that would be corrected.`
                    : `Cleanup completed. ${result.updatedCount} rows were corrected and ${result.skippedCount} rows were marked reviewed without changes.`
            );
        } catch (submitError) {
            const nextError =
                submitError instanceof Error
                    ? submitError.message
                    : "Failed to run AI cleanup.";
            setError(nextError);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-car-ai-cleanup-page">
            {!userLoading && !isAdmin && (
                <div className="admin-car-ai-cleanup-alert error">
                    Admin access is required for this page.
                </div>
            )}

            {isAdmin && (
                <>
                    <form className="admin-car-ai-cleanup-card" onSubmit={handleSubmit}>
                        <div className="admin-car-ai-cleanup-header">
                            <div>
                                <h1>AI Car Cleanup</h1>
                                <p>
                                    Review suspicious car rows, normalize duplicate makes like
                                    <code> nissan </code>
                                    and
                                    <code> Nissan </code>,
                                    and let the AI propose corrections before applying them.
                                </p>
                            </div>
                            <CButton theme="outline-primary" type="button" onClick={() => navigate("/admin/cars")}>
                                Back to Admin Cars
                            </CButton>
                        </div>

                        <div className="admin-car-ai-cleanup-form-row">
                            <CInput
                                label="Limit"
                                value={limit}
                                onChange={(value) => setLimit(typeof value === "string" ? value : "")}
                                placeholder="25"
                            />
                            <CInput
                                label="Min Confidence"
                                value={minConfidence}
                                onChange={(value) => setMinConfidence(typeof value === "string" ? value : "")}
                                placeholder="0.8"
                            />
                            <CInput
                                label="Specific Car IDs"
                                value={carIds}
                                onChange={(value) => setCarIds(typeof value === "string" ? value : "")}
                                placeholder="uuid1, uuid2"
                                tip="Optional. Leave blank to scan a batch automatically."
                            />
                        </div>

                        <div className="admin-car-ai-cleanup-brand-picker">
                            <div className="admin-car-ai-cleanup-brand-picker-header">
                                <div>
                                    <strong>Brand Filter</strong>
                                    <div className="admin-car-ai-cleanup-muted">
                                        Optional. Limit the cleanup run to selected normalized brands.
                                    </div>
                                </div>
                                <div className="admin-car-ai-cleanup-brand-picker-actions">
                                    <span className="admin-car-ai-cleanup-muted">
                                        {selectedBrandIds.length} selected
                                    </span>
                                    <CButton
                                        type="button"
                                        size="small"
                                        theme="mono"
                                        onClick={() => setSelectedBrandIds([])}
                                        disabled={!selectedBrandIds.length}
                                    >
                                        Clear Brands
                                    </CButton>
                                </div>
                            </div>
                            <CInput
                                label="Search Brands"
                                value={brandFilter}
                                onChange={(value) => setBrandFilter(typeof value === "string" ? value : "")}
                                placeholder="Filter brands like Nissan, Hot Wheels, Tarmac..."
                            />
                            <div className="admin-car-ai-cleanup-brand-grid">
                                {brandsLoading && (
                                    <div className="admin-car-ai-cleanup-muted">Loading brands...</div>
                                )}
                                {!brandsLoading && filteredBrands.length === 0 && (
                                    <div className="admin-car-ai-cleanup-muted">No brands match the current search.</div>
                                )}
                                {!brandsLoading && filteredBrands.map((brand) => {
                                    const isSelected = selectedBrandIds.includes(brand.id);
                                    return (
                                        <label key={brand.id} className={`admin-car-ai-cleanup-brand-option${isSelected ? " selected" : ""}`}>
                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={(event) => {
                                                    setSelectedBrandIds((current) => {
                                                        if (event.target.checked) {
                                                            return current.includes(brand.id) ? current : [...current, brand.id];
                                                        }
                                                        return current.filter((item) => item !== brand.id);
                                                    });
                                                }}
                                            />
                                            <span>{brand.name}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="admin-car-ai-cleanup-toggle-grid">
                            <label className="admin-car-ai-cleanup-toggle">
                                <input type="checkbox" checked={dryRun} onChange={(event) => setDryRun(event.target.checked)} />
                                <div>
                                    <span>Dry Run</span>
                                    <small>Preview changes without applying them.</small>
                                </div>
                            </label>
                            <label className="admin-car-ai-cleanup-toggle">
                                <input
                                    type="checkbox"
                                    checked={suspiciousOnly}
                                    onChange={(event) => setSuspiciousOnly(event.target.checked)}
                                />
                                <div>
                                    <span>Suspicious Rows Only</span>
                                    <small>Default scan focuses on likely bad makes.</small>
                                </div>
                            </label>
                            <label className="admin-car-ai-cleanup-toggle">
                                <input
                                    type="checkbox"
                                    checked={mergeCaseInsensitiveMakeDuplicates}
                                    onChange={(event) => setMergeCaseInsensitiveMakeDuplicates(event.target.checked)}
                                />
                                <div>
                                    <span>Merge Duplicate Makes</span>
                                    <small>Consolidate case-insensitive duplicates before AI review.</small>
                                </div>
                            </label>
                            <label className="admin-car-ai-cleanup-toggle">
                                <input
                                    type="checkbox"
                                    checked={overrideProcessed}
                                    onChange={(event) => setOverrideProcessed(event.target.checked)}
                                />
                                <div>
                                    <span>Override Processed</span>
                                    <small>Re-review rows that were already marked by the cleanup worker.</small>
                                </div>
                            </label>
                        </div>

                        <div className="admin-car-ai-cleanup-actions">
                            <CButton type="submit" loading={loading} disabled={loading}>
                                {dryRun ? "Run Dry Preview" : "Run Cleanup"}
                            </CButton>
                            <CButton
                                type="button"
                                theme="mono"
                                onClick={() => {
                                    setLimit("25");
                                    setMinConfidence("0.8");
                                    setCarIds("");
                                    setBrandFilter("");
                                    setSelectedBrandIds([]);
                                    setDryRun(true);
                                    setSuspiciousOnly(true);
                                    setMergeCaseInsensitiveMakeDuplicates(true);
                                    setOverrideProcessed(false);
                                    setError(null);
                                    setSuccess(null);
                                    setResponse(null);
                                }}
                            >
                                Reset
                            </CButton>
                            <div className="admin-car-ai-cleanup-muted">
                                Non-dry-run runs mark rows as processed so later runs skip them unless override is enabled.
                            </div>
                        </div>
                    </form>

                    {error && <div className="admin-car-ai-cleanup-alert error">{error}</div>}
                    {success && <div className="admin-car-ai-cleanup-alert success">{success}</div>}

                    {response && (
                        <>
                            <div className="admin-car-ai-cleanup-summary">
                                <h2 className="admin-car-ai-cleanup-section-title">Run Summary</h2>
                                <div className="admin-car-ai-cleanup-summary-grid">
                                    <div className="admin-car-ai-cleanup-summary-item">
                                        <strong>{response.candidatesReviewed}</strong>
                                        <span>Rows Reviewed</span>
                                    </div>
                                    <div className="admin-car-ai-cleanup-summary-item">
                                        <strong>{response.updatedCount}</strong>
                                        <span>{response.dryRun ? "Would Correct" : "Corrected"}</span>
                                    </div>
                                    <div className="admin-car-ai-cleanup-summary-item">
                                        <strong>{response.skippedCount}</strong>
                                        <span>Skipped / No Change</span>
                                    </div>
                                    <div className="admin-car-ai-cleanup-summary-item">
                                        <strong>{response.duplicateMakeCleanup.groupsMerged}</strong>
                                        <span>{response.dryRun ? "Duplicate Groups Found" : "Duplicate Groups Merged"}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="admin-car-ai-cleanup-duplicates">
                                <h2 className="admin-car-ai-cleanup-section-title">Duplicate Make Cleanup</h2>
                                <div className="admin-car-ai-cleanup-duplicate-list">
                                    {response.duplicateMakeCleanup.groups.length === 0 && (
                                        <div className="admin-car-ai-cleanup-muted">No duplicate make groups were found in this run.</div>
                                    )}
                                    {response.duplicateMakeCleanup.groups.map((group) => (
                                        <div className="admin-car-ai-cleanup-duplicate-item" key={group.normalizedName}>
                                            <strong>{group.normalizedName}</strong>
                                            <div>
                                                Canonical:
                                                <code> {group.canonical.name} </code>
                                            </div>
                                            <div className="admin-car-ai-cleanup-muted">
                                                Aliases:
                                                {" "}
                                                {group.mergedAliases.length
                                                    ? group.mergedAliases.map((alias) => alias.name).join(", ")
                                                    : "None"}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="admin-car-ai-cleanup-results">
                                <h2 className="admin-car-ai-cleanup-section-title">
                                    Proposed Row Changes
                                    {proposedRows.length ? ` (${proposedRows.length})` : ""}
                                </h2>
                                <div className="admin-car-ai-cleanup-results-table">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Title</th>
                                                <th>Before</th>
                                                <th>Proposal</th>
                                                <th>AI Decision</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {response.results.map((item) => (
                                                <tr key={item.carId}>
                                                    <td>
                                                        <div><strong>{item.title || "Untitled car"}</strong></div>
                                                        <div className="admin-car-ai-cleanup-muted">{item.carId}</div>
                                                    </td>
                                                    <td>
                                                        <div>Make: <code>{formatDisplayValue(item.before?.make)}</code></div>
                                                        <div>Model: <code>{formatDisplayValue(item.before?.model_ai)}</code></div>
                                                        <div>Release: <code>{formatDisplayValue(item.before?.release_date_approximate)}</code></div>
                                                    </td>
                                                    <td>
                                                        <div>Make: <code>{formatDisplayValue(item.proposal?.make)}</code></div>
                                                        <div>Model: <code>{formatDisplayValue(item.proposal?.model_ai)}</code></div>
                                                        <div>
                                                            Release:{" "}
                                                            <code>{formatReleaseProposal(
                                                                item.before?.release_date_approximate,
                                                                item.proposal?.release_date_approximate,
                                                            )}</code>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div>Canonical Make: <code>{item.aiDecision?.canonical_make || "-"}</code></div>
                                                        <div>Canonical Model: <code>{item.aiDecision?.canonical_model || "-"}</code></div>
                                                        <div>Confidence: <code>{typeof item.aiDecision?.confidence === "number" ? item.aiDecision.confidence.toFixed(2) : "-"}</code></div>
                                                        <div className="admin-car-ai-cleanup-muted">{item.aiDecision?.reason || "-"}</div>
                                                    </td>
                                                    <td>
                                                        <div className={`admin-car-ai-cleanup-pill ${item.applied ? "applied" : "skipped"}`}>
                                                            {item.applied
                                                                ? response.dryRun
                                                                    ? "Would Apply"
                                                                    : "Applied"
                                                                : item.aiCleanupStatus || "No Change"}
                                                        </div>
                                                        <div className="admin-car-ai-cleanup-muted">
                                                            {item.trackedAsProcessed
                                                                ? "Marked as processed"
                                                                : "Preview only"}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </>
            )}
        </div>
    );
};

export default AdminCarAiCleanup;
