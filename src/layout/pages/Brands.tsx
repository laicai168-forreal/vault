import '../../styles/Brands.scss';

import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router';

import {
    BrandSummary,
    fetchAdminBrands,
    fetchBrands,
    updateAdminBrandVisibility,
} from '../../api/carApi';
import CButton from '../../components/common/CButton';
import { BRAND_LOGO, BRAND_NAME } from '../../constants/brand';
import { RootState } from '../../store/store';

const Brands = () => {
    const navigate = useNavigate();
    const { currentUser } = useSelector((state: RootState) => state.user);
    const isAdmin = currentUser?.role === 'admin';

    const [brands, setBrands] = useState<BrandSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [savingBrandId, setSavingBrandId] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;

        const load = async () => {
            setLoading(true);
            setError(null);

            try {
                const response = isAdmin ? await fetchAdminBrands() : await fetchBrands();
                if (mounted) {
                    setBrands(response || []);
                }
            } catch (loadError) {
                if (mounted) {
                    setError(loadError instanceof Error ? loadError.message : 'Failed to load brands.');
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        load();

        return () => {
            mounted = false;
        };
    }, [isAdmin]);

    const featuredBrands = useMemo(
        () => brands.filter((brand) => isAdmin || brand.is_visible !== false),
        [brands, isAdmin],
    );

    const handleBrandClick = (brand: BrandSummary) => {
        if (isAdmin && brand.is_visible === false) return;
        navigate(`/cars?brand=${brand.id}`);
    };

    const handleVisibilityToggle = async (brand: BrandSummary) => {
        if (!isAdmin) return;

        setSavingBrandId(brand.id);
        setError(null);

        try {
            const updated = await updateAdminBrandVisibility(brand.id, brand.is_visible === false);
            setBrands((prev) => prev.map((item) => (
                item.id === brand.id
                    ? {
                        ...item,
                        ...updated,
                        car_count: item.car_count,
                    }
                    : item
            )));
        } catch (updateError) {
            setError(updateError instanceof Error ? updateError.message : 'Failed to update brand visibility.');
        } finally {
            setSavingBrandId(null);
        }
    };

    return (
        <div className="brands-page">
            <div className="brands-page-header">
                <div>
                    <h1>Featured Brands</h1>
                    <p>
                        Browse the brands we currently feature in the catalog and see how many cars we have for each one.
                    </p>
                </div>
            </div>

            {error && <div className="brands-page-alert">{error}</div>}

            {loading && <div className="brands-page-loading">Loading brands...</div>}

            {!loading && !error && (
                <div className='brands-grid'>
                    {featuredBrands.map((brand) => {
                        const normalizedName = String(brand.name || '').trim().toLowerCase();
                        const logo = BRAND_LOGO[normalizedName];
                        const displayName = BRAND_NAME[normalizedName] || brand.name;
                        const isHidden = brand.is_visible === false;

                        return (
                            <div key={brand.id} className={`brand-card${isHidden ? ' brand-card-hidden' : ''}`}>
                                <button
                                    className="brand-card-main"
                                    disabled={isHidden}
                                    onClick={() => handleBrandClick(brand)}
                                >
                                    <div className="brand-card-logo">
                                        {logo ? (
                                            <img src={logo} alt={`${displayName} logo`} />
                                        ) : (
                                            <div className="brand-card-logo-fallback">
                                                {displayName}
                                            </div>
                                        )}
                                    </div>
                                    <div className="brand-card-content">
                                        <h2>{displayName}</h2>
                                        <span>{brand.car_count || 0} cars</span>
                                        {isHidden && <span className="brand-card-status">Hidden from public pages</span>}
                                    </div>
                                </button>

                                {isAdmin && (
                                    <div className="brand-card-admin">
                                        <CButton
                                            theme={isHidden ? 'mono' : 'outline-primary'}
                                            loading={savingBrandId === brand.id}
                                            onClick={() => handleVisibilityToggle(brand)}
                                        >
                                            {isHidden ? 'Show Publicly' : 'Hide from Public'}
                                        </CButton>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    )
}

export default Brands;
