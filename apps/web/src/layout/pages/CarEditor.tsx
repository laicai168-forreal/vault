import "./CarEditor.scss";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";

import { CircularProgress } from "@mui/material";

import {
    AdminCarFormOptions,
    AdminCarNeighborsResponse,
    CarChangeRequestDetail,
    createAdminCarImageFromUrl,
    createCarChangeRequestImageUpload,
    createAdminCar,
    deleteAdminCar,
    duplicateAdminCar,
    fetchAdminCarFormOptions,
    fetchAdminCarNeighbors,
    fetchCarById,
    fetchCarChangeRequestSummary,
    fetchMyCarChangeRequestDetail,
    submitCarChangeRequest,
    updateAdminCar,
    updateMyCarChangeRequest,
} from "../../api/carApi";
import defaultImage from "../../assets/images/default_item_image.jpg";
import CComboBox from "../../components/common/CComboBox";
import CButton from "../../components/common/CButton";
import CContainer from "../../components/common/CContainer";
import CInput from "../../components/common/CInput";
import { RootState } from "../../store/store";
import { ImageObj } from "../../types/Images";
import { Car } from "../../types/Car";
import { getCarCfnUrlByS3Url } from "../../utils/carsUtil";

type EditorActor = "admin" | "customer";
type EditorIntent = "create" | "edit" | "duplicate" | "suggest";

type CarEditorForm = {
    code: string;
    brand: string;
    brand_id?: string;
    title: string;
    make: string;
    make_id?: string;
    model_ai: string;
    scale: string;
    product_line: string;
    product_line_id?: string;
    original_id: string;
    source_url: string;
    release_date_approximate: string;
    description_ai: string;
    pending_for_public: boolean;
    is_chase: boolean;
    is_limited: boolean;
    limited_pieces: string;
};

const emptyForm: CarEditorForm = {
    code: "",
    brand: "",
    brand_id: undefined,
    title: "",
    make: "",
    make_id: undefined,
    model_ai: "",
    scale: "",
    product_line: "",
    product_line_id: undefined,
    original_id: "",
    source_url: "",
    release_date_approximate: "",
    description_ai: "",
    pending_for_public: false,
    is_chase: false,
    is_limited: false,
    limited_pieces: "",
};

const buildAdminImageSearchQuery = (form: CarEditorForm) =>
    [
        form.release_date_approximate ? form.release_date_approximate.slice(0, 4) : "",
        form.brand,
        form.make,
        form.title,
        form.original_id && !form.original_id.startsWith("TEMP-") ? form.original_id : "",
        form.product_line,
        form.scale,
    ]
        .map((part) => String(part || "").trim())
        .filter(Boolean)
        .join(" ");

function getFirstVariationSummary(car?: Partial<Car> | null) {
    const additionalInfo = car?.additional_info;
    if (!additionalInfo || typeof additionalInfo !== "object" || Array.isArray(additionalInfo)) {
        return null;
    }

    const variations = (additionalInfo as { variations?: unknown }).variations;
    if (!Array.isArray(variations) || !variations.length) {
        return null;
    }

    const firstVariation = variations[0];
    if (!firstVariation || typeof firstVariation !== "object" || Array.isArray(firstVariation)) {
        return null;
    }

    const color = "color" in firstVariation ? String((firstVariation as { color?: unknown }).color || "").trim() : "";
    const tampo = "tampo" in firstVariation ? String((firstVariation as { tampo?: unknown }).tampo || "").trim() : "";

    if (!color && !tampo) {
        return null;
    }

    return {
        color,
        tampo,
    };
}

function normalizeCarToForm(car?: Partial<Car> | null): CarEditorForm {
    if (!car) return emptyForm;

    return {
        code: "",
        brand: car.brand || "",
        brand_id: car.brand_id,
        title: car.title || "",
        make: car.make || car.make_ai || "",
        make_id: car.make_id,
        model_ai: car.model_ai || "",
        scale: car.scale || "",
        product_line: car.product_line || "",
        product_line_id: car.product_line_id,
        original_id: car.original_id || car.originalId || "",
        source_url: car.source_url || car.product_url || "",
        release_date_approximate: car.release_date_approximate || "",
        description_ai: car.description_ai || "",
        pending_for_public: car.is_visible === false,
        is_chase: false,
        is_limited: false,
        limited_pieces: "",
    };
}

const CarEditor = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { currentUser, loading: userLoading } = useSelector((state: RootState) => state.user);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [summaryLoading, setSummaryLoading] = useState(false);
    const [remainingCount, setRemainingCount] = useState<number | null>(null);
    const [formOptions, setFormOptions] = useState<AdminCarFormOptions>({ brands: [], makes: [], productLines: [] });
    const [optionsLoading, setOptionsLoading] = useState(false);
    const [form, setForm] = useState<CarEditorForm>(emptyForm);
    const [sourceCar, setSourceCar] = useState<Car | null>(null);
    const [requestDetail, setRequestDetail] = useState<CarChangeRequestDetail | null>(null);
    const [existingImages, setExistingImages] = useState<ImageObj[]>([]);
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [neighbors, setNeighbors] = useState<AdminCarNeighborsResponse>({ previous_id: null, next_id: null });
    const [neighborsLoading, setNeighborsLoading] = useState(false);
    const [neighborsError, setNeighborsError] = useState<string | null>(null);
    const [adminImageUrl, setAdminImageUrl] = useState("");
    const [adminImageUrlLoading, setAdminImageUrlLoading] = useState(false);
    const [adminImageUrlError, setAdminImageUrlError] = useState<string | null>(null);
    const [copySuccess, setCopySuccess] = useState<string | null>(null);
    const isAdmin = currentUser?.role === "admin";

    const requestedActor = (searchParams.get("actor") === "admin" ? "admin" : "customer") as EditorActor;
    const actor = (requestedActor === "admin" && isAdmin ? "admin" : "customer") as EditorActor;
    const intentParam = searchParams.get("intent");
    const intent = (
        intentParam === "create" ||
            intentParam === "edit" ||
            intentParam === "duplicate" ||
            intentParam === "suggest"
            ? intentParam
            : actor === "admin"
                ? "edit"
                : "suggest"
    ) as EditorIntent;
    const cid = searchParams.get("cid") || "";
    const requestId = searchParams.get("requestId") || "";
    const isAdminDenied = requestedActor === "admin" && !userLoading && !isAdmin;

    useEffect(() => {
        let isMounted = true;

        if (actor === "customer" && requestId) {
            setLoading(true);
            setLoadError(null);

            fetchMyCarChangeRequestDetail(requestId)
                .then((detail) => {
                    if (!isMounted) return;

                    const currentCar = detail.currentCar as Car | null;
                    const requestPayload = detail.request.payload || {};
                    const baseForm = normalizeCarToForm(currentCar);
                    setRequestDetail(detail);
                    setSourceCar(currentCar);
                    setExistingImages((requestPayload.existing_images as ImageObj[]) || currentCar?.images || []);
                    setForm({
                        ...baseForm,
                        code: String(requestPayload.code || baseForm.code || ""),
                        brand: String(requestPayload.brand || baseForm.brand || ""),
                        brand_id: requestPayload.brand_id || baseForm.brand_id,
                        title: String(requestPayload.title || baseForm.title || ""),
                        make: String(requestPayload.make || baseForm.make || ""),
                        make_id: requestPayload.make_id || baseForm.make_id,
                        model_ai: String(requestPayload.model_ai || baseForm.model_ai || ""),
                        scale: String(requestPayload.scale || baseForm.scale || ""),
                        product_line: String(requestPayload.product_line || baseForm.product_line || ""),
                        product_line_id: requestPayload.product_line_id || baseForm.product_line_id,
                        original_id: String(requestPayload.original_id || baseForm.original_id || ""),
                        source_url: baseForm.source_url,
                        release_date_approximate: String(requestPayload.release_date_approximate || baseForm.release_date_approximate || ""),
                        description_ai: String(requestPayload.description_ai || baseForm.description_ai || ""),
                        pending_for_public: typeof requestPayload.is_visible === "boolean" ? !requestPayload.is_visible : baseForm.pending_for_public,
                        is_chase: typeof requestPayload.is_chase === "boolean" ? requestPayload.is_chase : baseForm.is_chase,
                        is_limited: typeof requestPayload.is_limited === "boolean" ? requestPayload.is_limited : baseForm.is_limited,
                        limited_pieces: requestPayload.limited_pieces ? String(requestPayload.limited_pieces) : baseForm.limited_pieces,
                    });
                })
                .catch((error: Error) => {
                    if (!isMounted) return;
                    setLoadError(error.message || "Failed to load request details.");
                })
                .finally(() => {
                    if (isMounted) setLoading(false);
                });

            return () => {
                isMounted = false;
            };
        }

        if (!cid) {
            setSourceCar(null);
            setRequestDetail(null);
            setForm(emptyForm);
            setExistingImages([]);
            setNeighbors({ previous_id: null, next_id: null });
            setNeighborsLoading(false);
            setNeighborsError(null);
            setLoadError(null);
            return;
        }

        setLoading(true);
        setLoadError(null);

        fetchCarById(cid, { includeHidden: actor === "admin" })
            .then((car) => {
                if (!isMounted) return;
                setRequestDetail(null);
                setSourceCar(car);
                setExistingImages(car.images || []);
                setForm(
                    intent === "duplicate"
                        ? { ...normalizeCarToForm(car), code: "", original_id: "" }
                        : normalizeCarToForm(car)
                );
            })
            .catch((error: Error) => {
                if (!isMounted) return;
                setLoadError(error.message || "Failed to load car details.");
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [actor, cid, intent, requestId]);

    useEffect(() => {
        let isMounted = true;

        if (actor !== "admin" || intent !== "edit" || !cid) {
            setNeighbors({ previous_id: null, next_id: null });
            setNeighborsLoading(false);
            setNeighborsError(null);
            return;
        }

        setNeighborsLoading(true);
        setNeighborsError(null);

        fetchAdminCarNeighbors(cid)
            .then((response) => {
                if (!isMounted) return;
                setNeighbors(response);
            })
            .catch(() => {
                if (!isMounted) return;
                setNeighbors({ previous_id: null, next_id: null });
                setNeighborsError("Previous/Next navigation is unavailable until the latest backend change is deployed.");
            })
            .finally(() => {
                if (isMounted) setNeighborsLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [actor, cid, intent]);

    useEffect(() => {
        let isMounted = true;

        if (actor !== "customer") {
            setRemainingCount(null);
            return;
        }

        setSummaryLoading(true);

        fetchCarChangeRequestSummary()
            .then((summary) => {
                if (!isMounted) return;
                setRemainingCount(summary.remainingCount);
            })
            .catch(() => {
                if (!isMounted) return;
                setRemainingCount(null);
            })
            .finally(() => {
                if (isMounted) setSummaryLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [actor]);

    useEffect(() => {
        let isMounted = true;

        if (actor !== "admin") return;

        setOptionsLoading(true);
        fetchAdminCarFormOptions()
            .then((options) => {
                if (!isMounted) return;
                setFormOptions(options);
            })
            .finally(() => {
                if (isMounted) setOptionsLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [actor]);

    const pageTitle = useMemo(() => {
        if (actor === "admin") {
            if (intent === "create") return "Create car entry";
            if (intent === "duplicate") return "Duplicate car entry";
            return "Edit car entry";
        }

        if (intent === "create") return "Suggest a missing car";
        return "Suggest a correction";
    }, [actor, intent]);

    const helperText = actor === "admin"
        ? "Admin submissions save directly to the car record. Duplicate and delete actions are available here for data maintenance."
        : requestId
            ? "You can update a pending suggestion here before it is reviewed by an admin."
            : "Customer submissions create a pending review item for admin approval. Uploaded images are stored and included in the admin review.";

    const primaryButtonLabel = actor === "admin"
        ? (intent === "create" || intent === "duplicate" ? "Create Entry" : "Save Changes")
        : requestId ? "Update Suggestion" : "Submit Suggestion";

    const updateField = (patch: Partial<CarEditorForm>) => {
        setForm((prev) => ({ ...prev, ...patch }));
    };

    const handleTextChange = (field: keyof CarEditorForm) => (value: Record<string, string> | string) => {
        const nextValue = typeof value === "string" ? value : String(value[field] || "");
        updateField({ [field]: nextValue } as Partial<CarEditorForm>);
    };

    const handleCheckboxChange = (field: keyof CarEditorForm) => (event: ChangeEvent<HTMLInputElement>) => {
        updateField({ [field]: event.target.checked } as Partial<CarEditorForm>);
    };

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        setSelectedFiles(Array.from(event.target.files || []));
    };

    const handlePromoteImage = (index: number) => {
        setExistingImages((prev) => {
            const next = [...prev];
            const [selected] = next.splice(index, 1);
            if (!selected) return prev;
            return [selected, ...next];
        });
    };

    const handleRemoveImage = (index: number) => {
        setExistingImages((prev) => prev.filter((_, currentIndex) => currentIndex !== index));
    };

    const handleAddImageByUrl = async () => {
        const normalizedUrl = adminImageUrl.trim();
        if (!normalizedUrl) return;

        setAdminImageUrlLoading(true);
        setAdminImageUrlError(null);

        try {
            const createdImage = await createAdminCarImageFromUrl(normalizedUrl);
            setExistingImages((prev) => {
                const alreadyExists = prev.some(
                    (image) =>
                        image.s3_url === createdImage.s3_url ||
                        image.original_url === createdImage.original_url
                );
                if (alreadyExists) return prev;
                return [...prev, createdImage];
            });
            setAdminImageUrl("");
        } catch (error: any) {
            setAdminImageUrlError(
                error?.response?.data?.detail || error?.message || "Unable to add image from URL."
            );
        } finally {
            setAdminImageUrlLoading(false);
        }
    };

    const handleCopySearchQuery = async () => {
        if (!adminImageSearchQuery) return;

        try {
            await navigator.clipboard.writeText(adminImageSearchQuery);
            setCopySuccess("Search query copied.");
            window.setTimeout(() => setCopySuccess(null), 1800);
        } catch {
            setCopySuccess("Copy failed. Please copy it manually.");
            window.setTimeout(() => setCopySuccess(null), 2400);
        }
    };

    const handleLookupInputChange = (field: "brand" | "make" | "product_line", value: string) => {
        setForm((prev) => {
            const next: CarEditorForm = { ...prev, [field]: value };

            if (field === "brand") {
                next.brand_id = undefined;
                next.product_line_id = undefined;
            }

            if (field === "make") {
                next.make_id = undefined;
            }

            if (field === "product_line") {
                next.product_line_id = undefined;
            }

            return next;
        });
    };

    const resolvedBrandId = useMemo(() => {
        if (form.brand_id) return form.brand_id;

        const normalizedBrand = form.brand.trim().toLowerCase();
        if (!normalizedBrand) return undefined;

        return formOptions.brands.find((option) => option.name.trim().toLowerCase() === normalizedBrand)?.id;
    }, [form.brand, form.brand_id, formOptions.brands]);

    const filteredProductLineOptions = useMemo(() => {
        if (!resolvedBrandId) return [];
        return formOptions.productLines.filter((option) => option.brand_id === resolvedBrandId);
    }, [formOptions.productLines, resolvedBrandId]);

    const buildAdminPayload = () => ({
        code: form.code || undefined,
        brand_id: form.brand_id || undefined,
        brand: form.brand || undefined,
        title: form.title || undefined,
        make_id: form.make_id || undefined,
        make: form.make || undefined,
        model_ai: form.model_ai || undefined,
        scale: form.scale || undefined,
        product_line_id: form.product_line_id || undefined,
        product_line: form.product_line || undefined,
        original_id: form.original_id || undefined,
        source_url: form.source_url || undefined,
        release_date_approximate: form.release_date_approximate || undefined,
        description_ai: form.description_ai || undefined,
        is_visible: !form.pending_for_public,
        is_chase: form.is_chase,
        is_limited: form.is_limited,
        limited_pieces: form.is_limited && form.limited_pieces ? Number(form.limited_pieces) : null,
        // Admin image edits should be able to clear the gallery entirely, so
        // an empty list must still be sent instead of being omitted.
        images: existingImages,
    });

    const buildCustomerPayload = () => {
        const { is_visible: _ignoredVisibility, ...basePayload } = buildAdminPayload();

        return {
        car_id: cid || undefined,
        request_type: intent === "create" ? "create" : "correction",
        payload: {
            ...basePayload,
            existing_images: existingImages,
            primary_image: existingImages[0] || null,
            selected_image_names: selectedFiles.map((file) => file.name),
        },
        uploaded_images: requestDetail?.request.uploaded_images || [],
        };
    };

    const adminImageSearchQuery = useMemo(() => buildAdminImageSearchQuery(form), [form]);
    const firstVariationSummary = useMemo(() => getFirstVariationSummary(sourceCar), [sourceCar]);
    const adminJsonPreview = JSON.stringify(
        {
            loaded_car: sourceCar,
            current_form: form,
            current_images: existingImages,
            draft_payload: buildAdminPayload(),
            additional_info: sourceCar?.additional_info ?? null,
        },
        null,
        2
    );

    const uploadCustomerImages = async () => {
        if (selectedFiles.length === 0) return [];

        return Promise.all(
            selectedFiles.map(async (file) => {
                const upload = await createCarChangeRequestImageUpload({
                    fileName: file.name,
                    contentType: file.type || "application/octet-stream",
                });

                await fetch(upload.uploadUrl, {
                    method: "PUT",
                    headers: {
                        "Content-Type": file.type || "application/octet-stream",
                    },
                    body: file,
                });

                return {
                    file_name: file.name,
                    content_type: file.type,
                    size: file.size,
                    object_key: upload.objectKey,
                    file_url: upload.fileUrl,
                };
            })
        );
    };

    const handleAdminSave = async () => {
        const payload = buildAdminPayload();

        if (intent === "create") {
            const response = await createAdminCar(payload);
            setSubmitSuccess("Car entry created.");
            return response;
        }

        if (intent === "duplicate" && cid) {
            const response = await duplicateAdminCar(cid, payload);
            setSubmitSuccess("Car entry duplicated.");
            return response;
        }

        if (cid) {
            const response = await updateAdminCar(cid, payload);
            setSubmitSuccess("Car entry updated.");
            return response;
        }

        return null;
    };

    const handleSubmit = async () => {
        setSaving(true);
        setSubmitError(null);
        setSubmitSuccess(null);

        try {
            if (actor === "admin") {
                const response = await handleAdminSave();

                if (response?.id) {
                    navigate(`/cars/edit?actor=admin&intent=edit&cid=${response.id}`, { replace: true });
                }
            } else {
                const uploadedImages = await uploadCustomerImages();
                const customerPayload = {
                    ...buildCustomerPayload(),
                    uploaded_images: [
                        ...((requestDetail?.request.uploaded_images as Array<Record<string, unknown>>) || []),
                        ...uploadedImages,
                    ],
                };
                if (requestId) {
                    await updateMyCarChangeRequest(requestId, customerPayload);
                    navigate("/cars/requests");
                    return;
                } else {
                    await submitCarChangeRequest(customerPayload);
                    setSubmitSuccess("Suggestion submitted for admin review.");
                    setRemainingCount((current) => current === null ? current : Math.max(current - 1, 0));
                    navigate("/cars/requests");
                    return;
                }
            }
        } catch (error: any) {
            setSubmitError(error?.response?.data?.detail || error?.message || "Unable to submit.");
        } finally {
            setSaving(false);
        }
    };

    const handleSaveAndNavigate = async (targetCarId: string | null) => {
        if (!targetCarId || actor !== "admin") return;

        setSaving(true);
        setSubmitError(null);
        setSubmitSuccess(null);

        try {
            await handleAdminSave();
            navigate(`/cars/edit?actor=admin&intent=edit&cid=${targetCarId}`, { replace: true });
        } catch (error: any) {
            setSubmitError(error?.response?.data?.detail || error?.message || "Unable to submit.");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!cid || !window.confirm("Delete this car entry? This cannot be undone.")) return;

        setSaving(true);
        setSubmitError(null);
        setSubmitSuccess(null);

        try {
            await deleteAdminCar(cid);
            navigate("/admin/cars");
        } catch (error: any) {
            setSubmitError(error?.response?.data?.detail || error?.message || "Unable to delete.");
        } finally {
            setSaving(false);
        }
    };

    const handleDuplicate = async () => {
        if (!cid) return;

        setSaving(true);
        setSubmitError(null);
        setSubmitSuccess(null);

        try {
            const response = await duplicateAdminCar(cid, buildAdminPayload());
            setSubmitSuccess("Car entry duplicated.");

            if (response?.id) {
                navigate(`/cars/edit?actor=admin&intent=edit&cid=${response.id}`, { replace: true });
            }
        } catch (error: any) {
            setSubmitError(error?.response?.data?.detail || error?.message || "Unable to duplicate.");
        } finally {
            setSaving(false);
        }
    };

    const isSubmitDisabled =
        saving ||
        loading ||
        (actor === "admin" && intent === "create" && (!form.code || !form.brand)) ||
        (actor === "customer" && requestId !== "" && requestDetail?.request.status !== "pending") ||
        (actor === "customer" && requestId === "" && remainingCount !== null && remainingCount <= 0);

    return (
        <CContainer className="car-editor-page">
            <div className="car-editor-header">
                <div>
                    <div className={`car-editor-badge ${actor}`}>{actor === "admin" ? "Admin" : "Customer"}</div>
                    <h1>{pageTitle}</h1>
                    <p>{helperText}</p>
                </div>
                <div className="car-editor-header-actions">
                    {isAdmin && (
                        <Link to="/admin/cars" className="car-editor-link-button">
                            Back to admin list
                        </Link>
                    )}
                    <CButton theme="mono" onClick={() => navigate(-1)}>
                        Back
                    </CButton>
                </div>
            </div>

            {loading && (
                <div className="car-editor-loading">
                    <CircularProgress size={22} />
                    <span>Loading car details...</span>
                </div>
            )}

            {loadError && <div className="car-editor-alert error">{loadError}</div>}
            {submitError && <div className="car-editor-alert error">{submitError}</div>}
            {submitSuccess && <div className="car-editor-alert info">{submitSuccess}</div>}

            {isAdminDenied && (
                <div className="car-editor-alert error">
                    Admin access is required for this view.
                </div>
            )}

            {!loading && !isAdminDenied && (
                <>
                    {sourceCar && (
                        <div className="car-editor-source-card">
                            <div>
                                <strong>Loaded from existing entry</strong>
                                <p>
                                    {sourceCar.title || "Untitled car"}
                                    {firstVariationSummary && (
                                        <span className="car-editor-source-variation">
                                            {firstVariationSummary.color ? ` · ${firstVariationSummary.color}` : ""}
                                            {firstVariationSummary.tampo ? ` · ${firstVariationSummary.tampo}` : ""}
                                        </span>
                                    )}
                                </p>
                            </div>
                            <div className="car-editor-source-meta">
                                <span>{sourceCar.brand || "Unknown brand"}</span>
                                <span>{sourceCar.original_id || sourceCar.originalId || "No original id"}</span>
                            </div>
                        </div>
                    )}

                    {actor === "customer" && (
                        <div className="car-editor-limit-note">
                            {summaryLoading && "Checking your weekly submission limit..."}
                            {!summaryLoading && remainingCount !== null && `You have ${remainingCount} submission chance${remainingCount === 1 ? "" : "s"} remaining this week.`}
                            {!summaryLoading && remainingCount === null && "Weekly submission limits are enforced by the backend. We could not load your remaining count right now."}
                        </div>
                    )}

                    <div className="car-editor-grid">
                        <section className="car-editor-section">
                            <h2>Core Details</h2>
                            {actor === "admin" && (
                                <div className="car-editor-high-level-controls">
                                    <label className="car-editor-check">
                                        <input type="checkbox" checked={form.pending_for_public} onChange={handleCheckboxChange("pending_for_public")} />
                                        <span>Pending for public</span>
                                    </label>
                                    <CButton
                                        size="small"
                                        onClick={handleSubmit}
                                        disabled={isSubmitDisabled}
                                        loading={saving}
                                    >
                                        Save Changes
                                    </CButton>
                                </div>
                            )}
                            {existingImages.length > 0 && (
                                <div className="car-editor-image-manager">
                                    <div className="car-editor-primary-image">
                                        <div className="car-editor-primary-label">Primary image</div>
                                        <img
                                            src={getCarCfnUrlByS3Url(existingImages[0]?.s3_url, 900) || defaultImage}
                                            alt={form.title || "Primary car image"}
                                        />
                                        <p>
                                            The first image is treated as the primary image everywhere in the app.
                                        </p>
                                    </div>

                                    <div className="car-editor-image-list">
                                        {existingImages.map((image, index) => (
                                            <div
                                                key={`${image.s3_url || image.original_url || "image"}-${index}`}
                                                className={`car-editor-image-card ${index === 0 ? "primary" : ""}`}
                                            >
                                                <img
                                                    src={getCarCfnUrlByS3Url(image.s3_url, 260) || image.original_url || defaultImage}
                                                    alt={`${form.title || "Car"} view ${index + 1}`}
                                                />
                                                <div className="car-editor-image-card-copy">
                                                    <strong>{index === 0 ? "Primary" : `Image ${index + 1}`}</strong>
                                                    <span>{image.original_url || image.s3_url || "No image source"}</span>
                                                </div>
                                                <div className="car-editor-image-card-actions">
                                                    <CButton
                                                        theme="mono"
                                                        onClick={() => handlePromoteImage(index)}
                                                        disabled={index === 0}
                                                    >
                                                        {index === 0 ? "Primary" : "Make Primary"}
                                                    </CButton>
                                                    {actor === "admin" && (
                                                        <CButton
                                                            theme="text-only"
                                                            onClick={() => handleRemoveImage(index)}
                                                        >
                                                            Remove
                                                        </CButton>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {actor === "admin" && (
                                <div className="car-editor-query-panel">
                                    <div className="car-editor-query-panel-copy">
                                        <div>
                                            <strong>Image Search Query</strong>
                                            <p>Use this query for manual Google image search when you want to add photos yourself.</p>
                                        </div>
                                        <CButton
                                            theme="mono"
                                            onClick={handleCopySearchQuery}
                                            disabled={!adminImageSearchQuery}
                                        >
                                            Copy Query
                                        </CButton>
                                    </div>
                                    <div className="car-editor-query-value">
                                        {adminImageSearchQuery || "Fill in more car details to generate a search query."}
                                    </div>
                                    {copySuccess && <div className="car-editor-query-feedback">{copySuccess}</div>}
                                </div>
                            )}
                            <div className="car-editor-form-grid">
                                {actor === "admin" && (
                                    <CInput label="Code" value={form.code} onChange={handleTextChange("code")} placeholder="Internal code" />
                                )}
                                <CInput label="Title" value={form.title} onChange={handleTextChange("title")} placeholder="Display title" />
                                {actor === "admin" ? (
                                    <div className="form-row">
                                        <label className="form-label">Brand</label>
                                        <CComboBox
                                            value={form.brand}
                                            options={formOptions.brands}
                                            getLabel={(option) => option.name}
                                            getValue={(option) => option.id}
                                            placeholder={optionsLoading ? "Loading brands..." : "Select or type a brand"}
                                            onChange={(value) => handleLookupInputChange("brand", value)}
                                            onSelect={(option) => setForm((prev) => ({
                                                ...prev,
                                                brand: option.name,
                                                brand_id: option.id,
                                                product_line_id: undefined,
                                            }))}
                                        />
                                    </div>
                                ) : (
                                    <div>
                                        <CInput label="Brand" value={form.brand} onChange={handleTextChange("brand")} placeholder="Brand name" />
                                        <p className="car-editor-field-hint">
                                            The brand is the diecast brand or line, such as `Hot Wheels`, `Mini GT`, or `Tarmac Works`.
                                        </p>
                                    </div>
                                )}
                                {actor === "admin" ? (
                                    <div className="form-row">
                                        <label className="form-label">Make</label>
                                        <CComboBox
                                            value={form.make}
                                            options={formOptions.makes}
                                            getLabel={(option) => option.name}
                                            getValue={(option) => option.id}
                                            placeholder={optionsLoading ? "Loading makes..." : "Select or type a make"}
                                            onChange={(value) => handleLookupInputChange("make", value)}
                                            onSelect={(option) => setForm((prev) => ({
                                                ...prev,
                                                make: option.name,
                                                make_id: option.id,
                                            }))}
                                        />
                                    </div>
                                ) : (
                                    <div>
                                        <CInput label="Make" value={form.make} onChange={handleTextChange("make")} placeholder="Car make" />
                                        <p className="car-editor-field-hint">
                                            The make is the real vehicle manufacturer, such as `Toyota`, `Porsche`, or `Mercedes-Benz`.
                                        </p>
                                    </div>
                                )}
                                <div>
                                    <CInput label="Model" value={form.model_ai} onChange={handleTextChange("model_ai")} placeholder="Model name" />
                                    {actor === "customer" && (
                                        <p className="car-editor-field-hint">
                                            Use the specific car name here, like `911 GT3 RS`, `Civic Type R`, or `Skyline GT-R R34`.
                                        </p>
                                    )}
                                </div>
                                {actor === "admin" ? (
                                    <div className="form-row">
                                        <label className="form-label">Product line</label>
                                        <CComboBox
                                            value={form.product_line}
                                            options={filteredProductLineOptions}
                                            getLabel={(option) => option.name}
                                            getValue={(option) => option.id}
                                            placeholder={optionsLoading ? "Loading product lines..." : "Select or type a product line"}
                                            onChange={(value) => handleLookupInputChange("product_line", value)}
                                            onSelect={(option) => setForm((prev) => ({
                                                ...prev,
                                                product_line: option.name,
                                                product_line_id: option.id,
                                            }))}
                                        />
                                    </div>
                                ) : (
                                    <div>
                                        <CInput label="Product line" value={form.product_line} onChange={handleTextChange("product_line")} placeholder="Product line" />
                                        <p className="car-editor-field-hint">
                                            Product line means the sub-series under the brand, like `Boulevard`, `Premium`, `Kaido House`, or `Pop Race x Enigma`.
                                        </p>
                                    </div>
                                )}
                                <div>
                                    <CInput label="Scale" value={form.scale} onChange={handleTextChange("scale")} placeholder="1:64" />
                                    {actor === "customer" && (
                                        <p className="car-editor-field-hint">
                                            Use the ratio format, usually something like `1:64`, `1:43`, or `1:18`.
                                        </p>
                                    )}
                                </div>
                                {actor === "admin" && (
                                    <CInput label="Original id" value={form.original_id} onChange={handleTextChange("original_id")} placeholder="SKU / original id" />
                                )}
                                <div>
                                    <CInput label="Release date" type="date" value={form.release_date_approximate} onChange={handleTextChange("release_date_approximate")} placeholder="YYYY-MM-DD" />
                                    {actor === "customer" && (
                                        <p className="car-editor-field-hint">
                                            Use your best estimate if you do not know the exact day. Admin can refine it later.
                                        </p>
                                    )}
                                </div>
                                {actor === "admin" && (
                                    <CInput label="Source URL" value={form.source_url} onChange={handleTextChange("source_url")} placeholder="Source page URL" />
                                )}
                                <div className="car-editor-check-group">
                                    <label className="car-editor-check">
                                        <input type="checkbox" checked={form.is_chase} onChange={handleCheckboxChange("is_chase")} />
                                        <span>Chase</span>
                                    </label>
                                    <label className="car-editor-check">
                                        <input type="checkbox" checked={form.is_limited} onChange={handleCheckboxChange("is_limited")} />
                                        <span>Limited Edition</span>
                                    </label>
                                </div>
                                <div>
                                    <CInput
                                        label="Limited pieces"
                                        value={form.limited_pieces}
                                        onChange={handleTextChange("limited_pieces")}
                                        placeholder="Optional piece count"
                                        disabled={!form.is_limited}
                                    />
                                    {actor === "customer" && (
                                        <p className="car-editor-field-hint">
                                            Check limited edition if this car is a limited release, and fill in the piece count if you know it. This helps collectors understand the rarity of the car.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>

                        <section className="car-editor-section">
                            <h2>{actor === "admin" ? "Review Notes" : "Your Suggestion"}</h2>
                            <CInput
                                label="Description"
                                value={form.description_ai}
                                onChange={handleTextChange("description_ai")}
                                placeholder={actor === "admin" ? "Internal notes or improved description" : "Tell us what should be corrected or added"}
                                multiline
                                rows={8}
                            />

                            <div className="car-editor-upload">
                                <label className="form-label">
                                    {actor === "admin" ? "Reference images" : "Upload car images"}
                                </label>
                                <input type="file" multiple accept="image/*" onChange={handleFileChange} />
                                <p>
                                    {selectedFiles.length > 0
                                        ? `${selectedFiles.length} file(s) selected`
                                        : actor === "admin"
                                            ? "Reference image upload is still local-only for now."
                                            : "Customer uploads are stored and sent with the review request."}
                                </p>
                            </div>
                            {actor === "admin" && (
                                <div className="car-editor-url-import">
                                    <label className="form-label">Add reference image by URL</label>
                                    <div className="car-editor-url-import-field">
                                        <CInput
                                            value={adminImageUrl}
                                            onChange={(value) => setAdminImageUrl(typeof value === "string" ? value : "")}
                                            placeholder="https://example.com/image.webp"
                                        />
                                    </div>
                                    <div className="car-editor-url-import-actions">
                                        <CButton
                                            theme="mono"
                                            onClick={handleAddImageByUrl}
                                            loading={adminImageUrlLoading}
                                            disabled={!adminImageUrl.trim() || adminImageUrlLoading}
                                        >
                                            Add URL Image
                                        </CButton>
                                    </div>
                                    <p className="car-editor-url-import-hint">
                                        The backend will download this image into the canonical car-image bucket, then add it to this car draft.
                                    </p>
                                    {adminImageUrlError && <div className="car-editor-inline-error">{adminImageUrlError}</div>}
                                </div>
                            )}
                        </section>
                    </div>

                    <div className="car-editor-footer">
                        <div className="car-editor-footer-copy">
                            {actor === "admin"
                                ? "Admin updates now write directly to the backend."
                                : requestId
                                    ? `Customer request status: ${requestDetail?.request.status || "pending"}.`
                                    : "Customer submissions now create pending change requests for review."}
                            {actor === "admin" && intent === "edit" && neighborsLoading && (
                                <div className="car-editor-footer-note">Loading previous/next navigation...</div>
                            )}
                            {actor === "admin" && intent === "edit" && neighborsError && (
                                <div className="car-editor-footer-note error">{neighborsError}</div>
                            )}
                        </div>
                        <div className="car-editor-footer-actions">
                            {actor === "admin" && cid && intent !== "duplicate" && (
                                <CButton theme="warn" onClick={handleDelete} disabled={saving}>
                                    Delete
                                </CButton>
                            )}
                            {actor === "admin" && cid && intent !== "duplicate" && (
                                <CButton
                                    theme="mono"
                                    onClick={handleDuplicate}
                                    disabled={saving}
                                >
                                    Duplicate
                                </CButton>
                            )}
                            {actor === "admin" && intent === "edit" && (
                                <CButton
                                    theme="mono"
                                    onClick={() => handleSaveAndNavigate(neighbors.previous_id)}
                                    disabled={saving || neighborsLoading || !neighbors.previous_id}
                                >
                                    Previous
                                </CButton>
                            )}
                            {actor === "admin" && intent === "edit" && (
                                <CButton
                                    theme="mono"
                                    onClick={() => handleSaveAndNavigate(neighbors.next_id)}
                                    disabled={saving || neighborsLoading || !neighbors.next_id}
                                >
                                    Next
                                </CButton>
                            )}
                            <CButton onClick={handleSubmit} disabled={isSubmitDisabled} loading={saving}>
                                {primaryButtonLabel}
                            </CButton>
                        </div>
                    </div>

                    {actor === "admin" && (
                        <section className="car-editor-section car-editor-json-section">
                            <div className="car-editor-json-header">
                                <div>
                                    <h2>Car JSON</h2>
                                    <p>Raw editor context, including the loaded car record and its <code>additional_info</code>.</p>
                                </div>
                            </div>
                            <pre className="car-editor-json-preview">{adminJsonPreview}</pre>
                        </section>
                    )}
                </>
            )}
        </CContainer>
    );
};

export default CarEditor;
