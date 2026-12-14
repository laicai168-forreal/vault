import {getSellerPaymentSetup, SellerPaymentSetup as PayoutSetup} from "../../../api/commerceApi";
import {clampMoney} from '../../../shopping/moneyInput';
import {getSellerProfile,SellerProfile} from '../../../api/commerceApi';
import CanadaDestinationFields from '../../../shopping/CanadaDestinationFields';
import {postalError,normalizePostal} from '../../../shopping/canadianPostal';
import "./Showroom.scss";

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import { createShowroomImageUpload, createShowroomPost, getShowroomPost, updateShowroomPost, getListingOrigin } from "../../../api/showroomApi";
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
    quantity: string;
    currency: string;
    condition: string;
    location: string;
    shippingSupported: boolean;
    pickupSupported:boolean; postalCode:string; province:string;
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
    const location=useLocation();
    const sellingRoute=location.pathname.startsWith('/marketplace');
    const [payout,setPayout]=useState<PayoutSetup|null>(null);
    const [wasShipping,setWasShipping]=useState(false);
    const [payoutChecking,setPayoutChecking]=useState(false);
    async function checkPayout(){setPayoutChecking(true);try{setPayout(await getSellerPaymentSetup());}catch{setPayout(null);}finally{setPayoutChecking(false);}}
    useEffect(()=>{void checkPayout();},[]);
    const [sellerProfile,setSellerProfile]=useState<SellerProfile|null>(null);
    useEffect(()=>{let active=true;getSellerProfile().then(p=>{if(active)setSellerProfile(p);}).catch(()=>{});return()=>{active=false;};},[]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [formData, updateFormData] = useReducer((prev: FormState, next: Partial<FormState>) => ({
        ...prev,
        ...next,
    }), {
        postType: sellingRoute?"selling":"display_only",
        title: "",
        description: "",
        tags: "",
        price: "", quantity:"1",
        currency: "CAD",
        condition: "",
        location: "",
        shippingSupported: false,
        pickupSupported:true, postalCode:"", province:"",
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

    useEffect(()=>{
        if(postId||!sellerProfile)return;
        if(!formData.postalCode&&!formData.province&&sellerProfile.postalCode&&sellerProfile.province)
            updateFormData({postalCode:sellerProfile.postalCode,province:sellerProfile.province});
        // Fill a new listing once settings arrive; never overwrite an item edit or typed origin.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[sellerProfile,postId]);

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
            .then(async (post) => {
                if (!mounted) return;

                const origin=post.post_type==='selling'?await getListingOrigin(post.id):{postalCode:"",province:""};
                if(!mounted)return;
                setWasShipping(post.post_type==='selling'&&!!(post.selling_details?.shippingSupported??post.selling_details?.shipping_supported));
                updateFormData({
                    postType: post.post_type, postalCode:origin.postalCode, province:origin.province,
                    pickupSupported:post.selling_details?.pickupSupported??post.selling_details?.pickup_supported??true,
                    title: post.title || "",
                    description: post.description || "",
                    tags: (post.tags || []).join(" "),
                    quantity:String(post.selling_details?.quantity??1),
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

                const uploadResponse = await fetch(upload.uploadUrl, {
                    method: "PUT",
                    headers: {
                        "Content-Type": file.type || "application/octet-stream",
                    },
                    body: file,
                });

                if (!uploadResponse.ok) {
                    throw new Error(`Image upload failed (${uploadResponse.status}). Please try again.`);
                }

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
            if(formData.postType==='selling'){
                if(!/^\d+$/.test(formData.quantity)||Number(formData.quantity)<(isEditing?0:1)||Number(formData.quantity)>999999)throw new Error(isEditing?'Enter a whole-number stock quantity of zero or more.':'Enter a positive whole-number quantity.');
                if(formData.shippingSupported&&(!isEditing||!wasShipping)&&!(payout?.accountLinked&&payout.state==='ready'))throw new Error('Complete Stripe verification and payout setup before publishing a shipping listing.');
                if(!/^(0|[1-9]\d*)(\.\d{1,2})?$/.test(formData.price)||Number(formData.price)<=0)throw new Error('Enter a price above $0 with no more than 2 digits after the decimal point.');
                if(!formData.shippingSupported&&!formData.pickupSupported)throw new Error('Select shipping, local meetup, or both.');
                const postal=formData.postalCode||sellerProfile?.postalCode||'';const province=formData.province||sellerProfile?.province||'';
                const problem=postalError(postal,province);if(problem)throw new Error(problem+' Complete basic seller settings if you need a default origin.');
            }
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
                    price: Number(formData.price), quantity:Number(formData.quantity),
                    currency: formData.currency || "CAD",
                    condition: formData.condition || null,
                    location: formData.location || null,
                    shippingSupported: formData.shippingSupported, pickupSupported:formData.pickupSupported,
                    postalCode:normalizePostal(formData.postalCode||sellerProfile?.postalCode||''),province:formData.province||sellerProfile?.province||'',
                } : null,
            };

            const created = isEditing && postId
                ? await updateShowroomPost(postId, payload)
                : await createShowroomPost(payload);

            navigate(`/${created.post_type==='selling'?'marketplace':'showroom'}/${created.id}`);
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
                    <h1>{isEditing?"Edit your post":sellingRoute?"Sell a find":"Create showroom post"}</h1><p>{sellingRoute?"Photos, an honest description and one simple delivery arrangement.":"Show your collection to fellow fans. Selling is a separate flow in the marketplace."}</p>
                </div>
            </div>

            <CInfoBlock type="error" show={!!error}>
                {error}
            </CInfoBlock>

            {loadingPost ? (
                <div className="showroom-empty">Loading post...</div>
            ) : (
            <form className="showroom-form" onSubmit={handleSubmit}>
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
                        <div className="listing-image-grid">
                            {images.map((image, index) => (
                                <div key={image.objectKey} className="showroom-media-card">
                                    <div className="showroom-media-preview">
                                        {image.fileUrl ? (
                                            <img src={image.fileUrl} alt={`Listing photo ${index+1}`} />
                                        ) : (
                                            <div className="showroom-media-fallback">Photo {index+1}</div>
                                        )}
                                        {index === 0 && <span className="showroom-media-cover-badge">Cover</span>}
                                    </div>
                                    <div className="showroom-media-meta">
                                        <strong>Photo {index+1}</strong>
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

                <section className="listing-editor-card"><span className="shopping-eyebrow">{formData.postType==='selling'?'Find it a new home':'Share your collection'}</span>
                    <label>Title<input required maxLength={200} value={formData.title} onChange={e=>updateFormData({title:e.target.value})} placeholder={formData.postType==='selling'?'What are you selling?':'Give your post a title'}/></label>
                    <label>Description<textarea rows={5} value={formData.description} onChange={e=>updateFormData({description:e.target.value})} placeholder="Describe the item, its condition, what is included and any flaws."/></label>
                </section>
                {formData.postType==='selling'&&<section className="listing-editor-card"><h2>Price and condition</h2><div className="listing-editor-row">
                    <label>Stock quantity<input required type="text" inputMode="numeric" pattern="[0-9]+" value={formData.quantity} onChange={e=>updateFormData({quantity:e.target.value})}/><small>Identical units at the same price and condition. {isEditing?'Zero marks the item sold. Stock cannot be lower than units held for buyers.':'Use a positive whole number; default is 1.'}</small></label>
                    <label>Price per unit ({formData.currency})<input required type="text" inputMode="decimal" value={formData.price} onChange={e=>updateFormData({price:clampMoney(e.target.value)})}/>{formData.price&&!/^(0|[1-9]\d*)(\.\d{1,2})?$/.test(formData.price)&&<span role="alert" className="field-required">Invalid number. Use no more than 2 digits after the decimal point.</span>}</label>
                    {formData.currency!=='CAD'&&<label>Change legacy currency<select value={formData.currency} onChange={e=>updateFormData({currency:e.target.value,price:''})}><option>{formData.currency}</option><option>CAD</option></select><small>Enter a new CAD price; no currency conversion is automatic.</small></label>}<label>Condition<select required value={formData.condition} onChange={e=>updateFormData({condition:e.target.value})}><option value="">Choose condition</option>{['NEW','LIKE NEW','ONLY OPENED','USED','FOR PARTS'].map(v=><option key={v}>{v}</option>)}{formData.condition&&!['NEW','LIKE NEW','ONLY OPENED','USED','FOR PARTS'].includes(formData.condition)&&<option value={formData.condition}>{formData.condition}</option>}</select></label>
                </div><h2>Delivery options</h2><div className="listing-delivery-options"><label><input type="checkbox" checked={formData.shippingSupported} onChange={e=>updateFormData({shippingSupported:e.target.checked})}/>Shipping allowed</label><label><input type="checkbox" checked={formData.pickupSupported} onChange={e=>updateFormData({pickupSupported:e.target.checked})}/>Local meetup allowed</label></div>
                    <p>Choose either option or both. Buyers can request one shipping quote for items from the same seller.</p>
                    <label>Listing location (optional)<input value={formData.location} onChange={e=>updateFormData({location:e.target.value})} placeholder="e.g. Vancouver"/></label>
                    <details open={!!formData.postalCode||!sellerProfile?.postalCode}><summary>{sellerProfile?.postalCode&&!formData.postalCode?'Using your saved seller origin · change for this item':'Set this item’s origin'}</summary>
                        <CanadaDestinationFields origin required={!sellerProfile?.postalCode||!!formData.postalCode||!!formData.province} value={{country:'CA',province:formData.province,postalCode:formData.postalCode}} onChange={value=>updateFormData({province:value.province,postalCode:value.postalCode})}/>
                    </details><small>Your exact origin postal code is private. Buyers see the province and postal area.</small>
                    {formData.shippingSupported&&(!isEditing||!wasShipping)&&!(payout?.accountLinked&&payout.state==='ready')&&<div className="shopping-warning"><strong>Finish payout setup before publishing</strong><p>Keep this listing form open while you complete Stripe verification and add your bank payout details.</p><Link className="shop-button secondary" to="/seller-setup" target="_blank" rel="noopener noreferrer">Open seller setup</Link><button type="button" className="shop-button quiet" disabled={payoutChecking} onClick={()=>void checkPayout()}>{payoutChecking?'Checking…':'Check payout setup again'}</button></div>}
                    {!sellerProfile?.postalCode&&<p>Enter the origin above or <Link to="/seller-setup" target="_blank" rel="noopener noreferrer">complete basic seller settings</Link> for a reusable default. Refresh this page after saving settings.</p>}
                </section>}
                <section className="listing-editor-card"><label>Tags (optional)<input value={formData.tags} onChange={e=>updateFormData({tags:e.target.value})} placeholder="Separate tags with spaces or commas"/></label></section>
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
                    <CButton type="submit" loading={saving} disabled={uploadingImages || (formData.postType==='selling'&&formData.shippingSupported&&(!isEditing||!wasShipping)&&!(payout?.accountLinked&&payout.state==='ready'))}>
                        {isEditing?"Save changes":sellingRoute?"Publish listing":"Publish showroom post"}
                    </CButton>
                </div>
            </form>
            )}
        </CContainer>
    );
}
