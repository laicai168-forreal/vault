import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { commerceError, getSellerProfile, saveSellerProfile, SellerProfile } from "../api/commerceApi";
import CanadaDestinationFields from "./CanadaDestinationFields";
import OrderReports from "./OrderReports";
import SellerPaymentSetup from "./SellerPaymentSetup";
import "./Shopping.scss";

export default function SellerSetupPage() {
    const [profile, setProfile] = useState<SellerProfile | null>(null);
    const [busy, setBusy] = useState(true);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);
    const [refresh, setRefresh] = useState(0);
    const [paymentVersion, setPaymentVersion] = useState(0);
    useEffect(() => {
        let active = true;
        setBusy(true); setError("");
        getSellerProfile().then(value => { if (active) setProfile(value); })
            .catch(failure => { if (active) setError(commerceError(failure)); })
            .finally(() => { if (active) setBusy(false); });
        return () => { active = false; };
    }, [refresh]);
    async function save(event: FormEvent) {
        event.preventDefault();
        if (!profile || busy) return;
        setBusy(true); setError(""); setSaved(false);
        try {
            setProfile(await saveSellerProfile({ country: "CA", province: profile.province, postalCode: profile.postalCode, enabled: profile.enabled }));
            setSaved(true);
            setPaymentVersion(value => value + 1);
        } catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }
    return <div className="shopping-page seller-setup-page">
        <header className="shopping-heading"><div><span className="shopping-eyebrow">Your Garajoy store</span><h1>Seller setup</h1><p>Start with CAD listings and delivery within Canada.</p></div><Link to="/purchases?role=selling">Seller orders</Link></header>
        {error && <p role="alert" className="shopping-warning">{error} {!profile && <button className="shop-button quiet" onClick={() => setRefresh(value => value + 1)}>Try again</button>}</p>}
        {!profile ? busy && <p role="status">Loading seller settings…</p> : !profile.canManage ? <section className="shopping-empty"><h2>More seller storefronts are coming</h2><p>Garajoy connects buyers with individual sellers. Seller setup is currently limited to our first seller; more sellers will be able to open their own storefronts later.</p><Link to="/marketplace">Browse marketplace</Link></section> : <form className="checkout-card seller-setup-form" onSubmit={save}>
            <CanadaDestinationFields value={profile} onChange={value => { setProfile({ ...profile, ...value }); setSaved(false); }} origin disabled={busy} />
            <p className="shopping-muted">Your origin postal code stays in your seller settings. Buyers share their destination province and postal code with you when requesting a quote.</p>
            <label className="seller-enable"><input type="checkbox" checked={profile.enabled} disabled={busy} onChange={event => { setProfile({ ...profile, enabled: event.target.checked }); setSaved(false); }} />Accept quote requests for my CAD listings</label>
            <p>Buyers request one delivery quote for their bundle. Once you save the quote and Stripe setup is ready, they can pay from the order page. Submitting a quote request holds its items for 24 hours.</p>
            <button className="shop-button primary" disabled={busy}>{busy ? "Saving…" : "Save seller settings"}</button>
            {saved && <p role="status">Seller settings saved.</p>}
        </form>}
        <SellerPaymentSetup key={paymentVersion} />{profile?.canReviewReports&&<Link className="shop-button secondary" to="/seller-payment-reviews">Seller payment configurations</Link>}
        <Link className="shop-button secondary" to={profile?.canReviewReports?'/sales?scope=platform':'/sales'}>{profile?.canReviewReports?'Business sales dashboard':'My sales dashboard'}</Link>
        {profile?.canReviewConnectedPayments && <Link className="shop-button secondary" to="/connected-payment-recovery">Connected payment review</Link>}
        {profile && profile.canReviewReports && <OrderReports />}
    </div>;
}
