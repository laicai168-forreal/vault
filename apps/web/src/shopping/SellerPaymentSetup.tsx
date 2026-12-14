import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { commerceError, getSellerPaymentSetup, refreshSellerPaymentSetup, SellerPaymentSetup as Setup, startSellerPaymentSetup } from "../api/commerceApi";

const messages: Record<Setup["state"], string> = {
    disabled: "Seller payment setup is not available yet.",
    not_started: "Connect a Stripe sandbox account for your own storefront.",
    creating: "Your setup has been saved. Resume it to recover the same account.",
    pending: "Stripe still needs information or verification before this seller account is ready.",
    ready: "Stripe has verified this sandbox seller account. Marketplace checkout is not enabled yet.",
    restricted: "This sandbox account needs attention in Stripe before it can accept marketplace payments.",
    review: "This setup needs owner review. A replacement account will not be created.",
    disconnected: "This payment account is disconnected. Contact Garajoy before reconnecting."
};

export default function SellerPaymentSetup() {
    const [params] = useSearchParams();
    const callback = params.get("stripe");
    const [setup, setSetup] = useState<Setup | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [liveConfirmed,setLiveConfirmed]=useState(false);
    useEffect(() => {
        let active = true;
        async function load() {
            try {
                let value = await getSellerPaymentSetup();
                if (!active) return;
                // A public callback URL contains no credentials or account ID.
                // Normal app authentication and a provider read decide readiness.
                if (value.enabled && value.canOnboard && value.accountLinked && callback === "returned") value = await refreshSellerPaymentSetup();
                if (active) setSetup(value);
            } catch (failure) { if (active) setError(commerceError(failure)); }
        }
        load();
        return () => { active = false; };
    }, [callback]);
    async function refresh() {
        setBusy(true); setError("");
        try { setSetup(await refreshSellerPaymentSetup()); }
        catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }
    async function connect() {
        setBusy(true); setError("");
        try {
            const link = await (setup?.mode==="live"?startSellerPaymentSetup("live"):startSellerPaymentSetup());
            const target = new URL(link.url);
            if (link.mode !== setup?.mode || target.protocol !== "https:" || target.hostname !== "connect.stripe.com" || target.username || target.password || (target.port && target.port !== "443")) throw new Error("Unexpected Stripe onboarding destination");
            window.location.assign(target.toString());
        } catch (failure) { setError(commerceError(failure)); setBusy(false); }
    }
    if (!setup || !setup.enabled || !setup.canOnboard) return error ? <p role="alert">Seller payment settings could not be loaded. {error}</p> : null;
    const testing=setup.mode!=="live";
    const liveMessages:Record<Setup["state"],string>={...messages,not_started:"Connect a real Stripe seller account for this storefront.",ready:"Stripe has verified this seller account. New checkout is not enabled yet.",restricted:"This account needs attention in Stripe before it can accept marketplace payments."};
    return <section className="checkout-card" aria-label="Seller payment setup">
        <h2>Your seller payments <span>{testing?"· Sandbox":"· Live"}</span></h2>
        <p>{testing?"Stripe collects your verification and payout details on its own website. This setup is for simulated payments only.":"Stripe collects your real identity verification and payout details on its own website. This connects your seller account; it does not by itself enable buyer payments."}</p>
        {testing && <details>
            <summary>Which bank details should I use for this sandbox?</summary>
            <p>On Stripe’s payout-details page, choose “Use test account”. You don’t need to link your real bank for this rehearsal.</p>
            <p>If you enter the Canadian test account manually, use transit <code>11000</code>, institution <code>000</code>, and account <code>000123456789</code>. Enter the same test account number in the confirmation field.</p>
            <p>These values are for Stripe’s test account only. Live seller onboarding will require your own bank details separately.</p>
            <a href="https://docs.stripe.com/connect/testing?accounts-namespace=v2" target="_blank" rel="noopener noreferrer">Stripe’s official test-data guide</a>
        </details>}
        {callback === "returned" && <p>You returned from Stripe. Returning alone does not confirm account verification.</p>}
        {callback === "refresh" && <p>Your single-use Stripe link expired or was already used. Continue below to request a new link for the same account.</p>}
        <p role="status">{setup.state === "ready" && setup.paymentsEnabled ? (testing?"Stripe has verified this sandbox seller account. Buyers can use simulated checkout for your storefront.":"Stripe has verified this seller account. Buyers can use secure checkout for your storefront.") : (testing?messages:liveMessages)[setup.state]}</p>
        <p>Garajoy commission: 0%. Each seller manages their own payment account. {testing?"Real payments remain off.":setup.paymentsEnabled?"Live checkout is enabled.":"New buyer payments remain off until checkout is enabled."}</p>
        {!testing && !setup.accountLinked && <label><input type="checkbox" checked={liveConfirmed} onChange={e=>setLiveConfirmed(e.target.checked)}/>I want to connect a real seller account with Stripe for verification and payouts.</label>}
        {error && <p role="alert">{error}</p>}
        {!["review", "disconnected", "ready"].includes(setup.state) && <button className="shop-button primary" disabled={busy || (!testing && !setup.accountLinked && !liveConfirmed)} onClick={connect}>{busy ? "Working…" : setup.accountLinked || setup.state === "creating" ? (testing?"Continue Stripe sandbox setup":"Continue live Stripe setup") : (testing?"Connect Stripe sandbox":"Connect live Stripe account")}</button>}
        {setup.accountLinked && <button className="shop-button secondary" disabled={busy} onClick={refresh}>Check Stripe status</button>}
    </section>;
}
