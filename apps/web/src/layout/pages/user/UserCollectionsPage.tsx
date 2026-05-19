import "./UserHome.scss";

import { Pagination } from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { getPublicUserProfile } from "../../../api/userApi";
import CButton from "../../../components/common/CButton";
import CContainer from "../../../components/common/CContainer";
import CImage from "../../../components/common/CImage";
import CSkeleton from "../../../components/common/CSkeleton";
import defaultItemImage from "../../../assets/images/default_item_image.jpg";
import { BRAND_NAME } from "../../../constants/brand";
import { PublicUserCollectionSummary, PublicUserProfileResponse } from "../../../types/User";
import { getCarCfnUrlByS3Url } from "../../../utils/carsUtil";

const PAGE_SIZE = 12;

export default function UserCollectionsPage() {
    const { userId } = useParams();
    const navigate = useNavigate();
    const [page, setPage] = useState(1);
    const [profile, setProfile] = useState<PublicUserProfileResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) return;
        let mounted = true;
        setLoading(true);
        setError(null);

        getPublicUserProfile(userId, {
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
        })
            .then((response) => {
                if (mounted) setProfile(response);
            })
            .catch((loadError: any) => {
                if (mounted) setError(loadError?.response?.data?.detail || loadError?.message || "Failed to load collections.");
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, [page, userId]);

    const totalPages = Math.max(1, Math.ceil((profile?.collections.total || 0) / PAGE_SIZE));

    const renderCollectionCard = (item: PublicUserCollectionSummary) => (
        <button
            type="button"
            key={item.carId}
            className="user-home-collection-card"
            onClick={() => navigate(`/car_detail?cid=${item.carId}`)}
        >
            <div className="user-home-collection-image-frame">
                <CImage
                    className="user-home-collection-image"
                    src={getCarCfnUrlByS3Url(item.images?.[0]?.s3_url, 300) || ""}
                    defaultImage={defaultItemImage}
                    alt={item.title || "Collection item"}
                    objectFit="cover"
                />
            </div>
            <div className="user-home-collection-copy">
                <span className="user-home-collection-brand">{BRAND_NAME[item.brand || ""] || item.brand || "Unknown brand"}</span>
                <strong>{item.title || "Untitled car"}</strong>
                <span>{item.originalId || "No code"}</span>
            </div>
            <div className="user-home-collection-meta">
                <span>{item.totalCount || 0} owned</span>
                <span>{item.batchCount || 0} entries</span>
            </div>
        </button>
    );

    return (
        <CContainer className="user-home-page">
            <section className="user-home-collections-panel">
                <div className="user-home-section-header">
                    <div>
                        <h2>All Collections</h2>
                    </div>
                    <CButton theme="outline-primary" size="small" onClick={() => navigate(`/users/${userId}`)}>
                        Back to Profile
                    </CButton>
                </div>

                {error && <div className="user-home-alert error">{error}</div>}

                {loading ? (
                    <div className="user-home-collection-grid">
                        {Array.from({ length: 12 }).map((_, index) => (
                            <div key={`user-collections-skeleton-${index}`} className="user-home-collection-card user-home-collection-card-skeleton">
                                <CSkeleton className="user-home-collection-skeleton-image" />
                                <CSkeleton variant="text" className="user-home-collection-skeleton-line" />
                                <CSkeleton variant="text" className="user-home-collection-skeleton-line short" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <>
                        <div className="user-home-collection-grid">
                            {(profile?.collections.items || []).map(renderCollectionCard)}
                        </div>
                        {!profile?.collections.items?.length && (
                            <div className="user-home-empty">No collection entries are visible for this collector yet.</div>
                        )}
                        {totalPages > 1 && (
                            <div className="user-home-pagination">
                                <Pagination
                                    count={totalPages}
                                    page={page}
                                    onChange={(_, nextPage) => setPage(nextPage)}
                                    variant="outlined"
                                    shape="rounded"
                                />
                            </div>
                        )}
                    </>
                )}
            </section>
        </CContainer>
    );
}
