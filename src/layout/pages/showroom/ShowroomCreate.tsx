import "./Showroom.scss";

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { createShowroomImageUpload, createShowroomPost, getShowroomPost, updateShowroomPost } from "../../../api/showroomApi";
import { fetchCars } from "../../../api/carApi";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CInfoBlock from "../../../components/common/CInfoBlock";
import CInput from "../../../components/common/CInput";
import { CreateShowroomPostPayload, ShowroomPendingImage } from "../../../types/Showroom";

const MAX_IMAGES = 10;
const MAX_CARS = 10;

type FormState = {
    postType: "display_only" | "selling";
    title: string;
    description: string;
    tags: string;
    price: string;
    currency: string;
    condition: string;
    location: string;
    shippingSupported: boolean;
};

const getObjectKeyFromUrl = (value?: string) => {
    if (!value) return "";
    try {
        const parsed = new URL(value);
        return parsed.pathname.replace(/^\/+/, "");
    } catch {
        return value;
    }
};

export default function ShowroomCreate() {
    const navigate = useNavigate();
    const { postId } = useParams();
    const isEditing = !!postId;
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [formData, updateFormData] = useReducer((prev: FormState, next: Partial<FormState>) => ({
        ...prev,
        ...next,
    }), {
        postType: "display_only",
        title: "",
        description: "",
        tags: "",
        price: "",
        currency: "USD",
        condition: "",
        location: "",
        shippingSupported: false,
    });
    const [images, setImages] = useState<ShowroomPendingImage[]>([]);
    const [linkedCars, setLinkedCars] = useState<Array<{ id: string; title?: string; original_id?: string; brand?: string }>>([]);
    const [carKeyword, setCarKeyword] = useState("");
    const [carResults, setCarResults] = useState<Array<{ id: string; title?: string; original_id?: string; brand?: string }>>([]);
    const [loadingCars, setLoadingCars] = useState(false);
    const [uploadingImages, setUploadingImages] = useState(false);
    const [saving, setSaving] = useState(false);
    const [loadingPost, setLoadingPost] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const normalizedTags = useMemo(() => {
        return formData.tags
            .split(/[\s,]+/)
            .map((tag) => tag.trim())
            .filter(Boolean);
    }, [formData.tags]);

    useEffect(() => {
        if (!postId) {
            return;
        }

        let mounted = true;
        setLoadingPost(true);
        setError(null);

        getShowroomPost(postId)
            .then((post) => {
                if (!mounted) return;

                updateFormData({
                    postType: post.post_type,
                    title: post.title || "",
                    description: post.description || "",
                    tags: (post.tags || []).join(" "),
                    price: post.selling_details?.price != null ? String(post.selling_details.price) : "",
                    currency: post.selling_details?.currency || "USD",
                    condition: post.selling_details?.condition || "",
                    location: post.selling_details?.location || "",
                    shippingSupported: !!(post.selling_details?.shippingSupported ?? post.selling_details?.shipping_supported),
                });
                setImages((post.images || []).map((image, index) => ({
                    objectKey: getObjectKeyFromUrl(image.imageUrl),
                    fileName: `Image ${index + 1}`,
                    sortOrder: image.sortOrder ?? index,
                    fileUrl: image.imageUrl,
                })));
                setLinkedCars((post.cars || []).map((car) => ({
                    id: car.id,
                    title: car.title || undefined,
                    original_id: car.originalId || undefined,
                    brand: car.brand || undefined,
                })));
            })
            .catch((loadError: any) => {
                if (!mounted) return;
                setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load showroom post.");
            })
            .finally(() => {
                if (mounted) {
                    setLoadingPost(false);
                }
            });

        return () => {
            mounted = false;
        };
    }, [postId]);

    const handleFieldChange = (next: Record<string, string> | string) => {
        if (typeof next === "string") {
            return;
        }
        updateFormData(next);
    };

    const handleCarKeywordChange = (next: Record<string, string> | string) => {
        if (typeof next === "string") {
            setCarKeyword(next);
            return;
        }
        setCarKeyword(next.carKeyword || "");
    };

    const handleSearchCars = async () => {
        if (!carKeyword.trim()) {
            setCarResults([]);
            return;
        }

        setLoadingCars(true);
        try {
            const response = await fetchCars({ keyword: carKeyword.trim(), limit: 8, offset: 0 });
            setCarResults(response.items || []);
        } catch (loadError: any) {
            setError(loadError?.response?.data?.detail || loadError?.message || "Failed to search cars.");
        } finally {
            setLoadingCars(false);
        }
    };

    const handleChooseImages = () => {
        fileInputRef.current?.click();
    };

    const handleImageSelection = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files || []);
        if (!files.length) return;

        const allowed = files.slice(0, Math.max(0, MAX_IMAGES - images.length));
        setUploadingImages(true);
        setError(null);

        try {
            const uploadedImages: ShowroomPendingImage[] = [];

            for (const file of allowed) {
                const upload = await createShowroomImageUpload({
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

                uploadedImages.push({
                    objectKey: upload.objectKey,
                    fileName: file.name,
                    sortOrder: images.length + uploadedImages.length,
                    fileUrl: upload.fileUrl,
                });
            }

            setImages((current) => [...current, ...uploadedImages]);
        } catch (uploadError: any) {
            setError(uploadError?.response?.data?.detail || uploadError?.message || "Failed to upload showroom images.");
        } finally {
            setUploadingImages(false);
            event.target.value = "";
        }
    };

    const handleAddCar = (car: { id: string; title?: string; original_id?: string; brand?: string }) => {
        if (linkedCars.find((item) => item.id === car.id) || linkedCars.length >= MAX_CARS) {
            return;
        }
        setLinkedCars((current) => [...current, car]);
    };

    const handleRemoveCar = (carId: string) => {
        setLinkedCars((current) => current.filter((car) => car.id !== carId));
    };

    const handleRemoveImage = (objectKey: string) => {
        setImages((current) => current.filter((image) => image.objectKey !== objectKey).map((image, index) => ({
            ...image,
            sortOrder: index,
        })));
    };

    const handleMoveImage = (objectKey: string, direction: "left" | "right") => {
        setImages((current) => {
            const index = current.findIndex((image) => image.objectKey === objectKey);
            if (index < 0) return current;

            const targetIndex = direction === "left" ? index - 1 : index + 1;
            if (targetIndex < 0 || targetIndex >= current.length) {
                return current;
            }

            const next = [...current];
            const [moved] = next.splice(index, 1);
            next.splice(targetIndex, 0, moved);

            return next.map((image, nextIndex) => ({
                ...image,
                sortOrder: nextIndex,
            }));
        });
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setError(null);

        try {
            const payload: CreateShowroomPostPayload = {
                postType: formData.postType,
                title: formData.title.trim(),
                description: formData.description.trim(),
                visibility: "public",
                tags: normalizedTags,
                carIds: linkedCars.map((car) => car.id),
                images: images.map((image, index) => ({
                    objectKey: image.objectKey,
                    fileName: image.fileName,
                    sortOrder: index,
                })),
                sellingDetails: formData.postType === "selling" ? {
                    price: Number(formData.price),
                    currency: formData.currency || "USD",
                    condition: formData.condition || null,
                    location: formData.location || null,
                    shippingSupported: formData.shippingSupported,
                } : null,
            };

            const created = isEditing && postId
                ? await updateShowroomPost(postId, payload)
                : await createShowroomPost(payload);

            navigate(`/showroom/${created.id}`);
        } catch (saveError: any) {
            setError(saveError?.response?.data?.detail || saveError?.message || `Failed to ${isEditing ? "update" : "create"} showroom post.`);
        } finally {
            setSaving(false);
        }
    };

    return (
        <CContainer className="showroom-page showroom-create-page">
            <div className="showroom-header">
                <div>
                    <h1>{isEditing ? "Edit Post" : "Create Showroom Post"}</h1>
                </div>
            </div>

            <CInfoBlock type="error" show={!!error}>
                {error}
            </CInfoBlock>

            {loadingPost ? (
                <div className="showroom-empty">Loading post...</div>
            ) : (
            <form className="showroom-form" onSubmit={handleSubmit}>
                <div className="showroom-form-grid">
                    <label className="showroom-select-field">
                        <span>Post Type</span>
                        <select
                            value={formData.postType}
                            onChange={(event) => updateFormData({ postType: event.target.value as FormState["postType"] })}
                        >
                            <option value="display_only">Display Only</option>
                            <option value="selling">Selling</option>
                        </select>
                    </label>
                    <CInput
                        label="Title"
                        fieldKey="title"
                        name="title"
                        value={formData.title}
                        onChange={handleFieldChange}
                        required
                    />
                </div>

                <CInput
                    label="Description"
                    fieldKey="description"
                    name="description"
                    value={formData.description}
                    onChange={handleFieldChange}
                    multiline
                    rows={8}
                />

                <CInput
                    label="Tags"
                    fieldKey="tags"
                    name="tags"
                    value={formData.tags}
                    onChange={handleFieldChange}
                    tip="Use spaces or commas, for example: #porsche #rwb #tarmacworks"
                />

                {formData.postType === "selling" && (
                    <div className="showroom-selling-editor">
                        <p className="showroom-selling-note">
                            Selling posts stay lightweight for now. Use messaging to discuss availability, condition, payment, shipping, and tracking until the later marketplace phases are ready.
                        </p>
                        <div className="showroom-form-grid">
                            <CInput
                                label="Price"
                                fieldKey="price"
                                name="price"
                                type="number"
                                value={formData.price}
                                onChange={handleFieldChange}
                                required
                            />
                            <CInput
                                label="Currency"
                                fieldKey="currency"
                                name="currency"
                                value={formData.currency}
                                onChange={handleFieldChange}
                            />
                            <CInput
                                label="Condition"
                                fieldKey="condition"
                                name="condition"
                                value={formData.condition}
                                onChange={handleFieldChange}
                                tip="Example: sealed card, loose mint, opened box, shelf wear."
                            />
                            <CInput
                                label="Location"
                                fieldKey="location"
                                name="location"
                                value={formData.location}
                                onChange={handleFieldChange}
                                tip="Useful for local meetup or rough shipping expectations."
                            />
                            <label className="showroom-checkbox-field">
                                <input
                                    type="checkbox"
                                    checked={formData.shippingSupported}
                                    onChange={(event) => updateFormData({ shippingSupported: event.target.checked })}
                                />
                                <span>Shipping supported</span>
                            </label>
                        </div>
                    </div>
                )}

                <div className="showroom-section">
                    <div className="showroom-section-header">
                        <h2>Images</h2>
                        <CButton type="button" onClick={handleChooseImages} loading={uploadingImages} disabled={images.length >= MAX_IMAGES}>
                            Add Images
                        </CButton>
                    </div>
                    <p className="showroom-hint">Up to {MAX_IMAGES} images. The first image becomes the cover. Reorder them before publishing. Video will come in a later phase.</p>
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={handleImageSelection}
                    />
                    {!!images.length && (
                        <div className="showroom-media-grid">
                            {images.map((image, index) => (
                                <div key={image.objectKey} className="showroom-media-card">
                                    <div className="showroom-media-preview">
                                        {image.fileUrl ? (
                                            <img src={image.fileUrl} alt={image.fileName} />
                                        ) : (
                                            <div className="showroom-media-fallback">{image.fileName}</div>
                                        )}
                                        {index === 0 && <span className="showroom-media-cover-badge">Cover</span>}
                                    </div>
                                    <div className="showroom-media-meta">
                                        <strong>{image.fileName}</strong>
                                        <span>Position {index + 1}</span>
                                    </div>
                                    <div className="showroom-media-actions">
                                        <CButton
                                            type="button"
                                            size="small"
                                            theme="outline-primary"
                                            onClick={() => handleMoveImage(image.objectKey, "left")}
                                            disabled={index === 0}
                                        >
                                            Move Left
                                        </CButton>
                                        <CButton
                                            type="button"
                                            size="small"
                                            theme="outline-primary"
                                            onClick={() => handleMoveImage(image.objectKey, "right")}
                                            disabled={index === images.length - 1}
                                        >
                                            Move Right
                                        </CButton>
                                        <CButton
                                            type="button"
                                            size="small"
                                            theme="warn"
                                            onClick={() => handleRemoveImage(image.objectKey)}
                                        >
                                            Remove
                                        </CButton>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="showroom-section">
                    <div className="showroom-section-header">
                        <h2>Linked Cars</h2>
                        <span>{linkedCars.length}/{MAX_CARS}</span>
                    </div>
                    <div className="showroom-car-search">
                        <CInput
                            label="Search Cars"
                            fieldKey="carKeyword"
                            name="carKeyword"
                            value={carKeyword}
                            onChange={handleCarKeywordChange}
                        />
                        <CButton type="button" onClick={handleSearchCars} loading={loadingCars}>
                            Search
                        </CButton>
                    </div>

                    <div className="showroom-chip-list">
                        {linkedCars.map((car) => (
                            <button key={car.id} type="button" className="showroom-chip" onClick={() => handleRemoveCar(car.id)}>
                                {car.title || car.original_id || "Car"} ×
                            </button>
                        ))}
                    </div>

                    {!!carResults.length && (
                        <div className="showroom-search-results">
                            {carResults.map((car) => (
                                <button
                                    key={car.id}
                                    type="button"
                                    className="showroom-search-result"
                                    onClick={() => handleAddCar(car)}
                                    disabled={!!linkedCars.find((item) => item.id === car.id)}
                                >
                                    <strong>{car.title || "Untitled car"}</strong>
                                    <span>{car.brand || "Unknown brand"} · {car.original_id || "No code"}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="showroom-actions">
                    <CButton type="submit" loading={saving} disabled={uploadingImages}>
                        {isEditing ? "Save Changes" : "Publish Post"}
                    </CButton>
                </div>
            </form>
            )}
        </CContainer>
    );
}
