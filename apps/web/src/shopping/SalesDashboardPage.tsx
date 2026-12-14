import {useEffect,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {commerceError,getSalesMonitor,getSellerProfile,SalesMonitorReport} from '../api/commerceApi';
import './Shopping.scss';

const money=(cents:number)=>new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'}).format(cents/100);

export default function SalesDashboardPage(){
    const [params,setParams]=useSearchParams();
    const scope=params.get('scope')==='platform'?'platform':'seller';
    const [report,setReport]=useState<SalesMonitorReport|null>(null);
    const [canViewPlatform,setCanViewPlatform]=useState(false);
    const [period,setPeriod]=useState('all_time');
    const [version,setVersion]=useState(0);
    const [error,setError]=useState('');
    const [busy,setBusy]=useState(false);
    useEffect(()=>{let active=true;getSellerProfile().then(p=>{if(active)setCanViewPlatform(!!p.canReviewReports);}).catch(()=>{});return()=>{active=false;};},[]);
    useEffect(()=>{let active=true;setBusy(true);setReport(null);setError('');
        getSalesMonitor(scope).then(value=>{if(active)setReport(value);}).catch(e=>{if(active)setError(commerceError(e));})
            .finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[scope,version]);
    const window=report?.windows.find(w=>w.key===period);
    const totals=window?.canada;
    return <main className="shopping-page sales-dashboard">
        <header className="shopping-heading"><div><span className="shopping-eyebrow">Business overview</span>
            <h1>{scope==='platform'?'Marketplace sales':'My sales'}</h1>
            <p>Verified live Canadian sales in CAD. Sandbox payments are excluded.</p></div><Link to="/seller-setup">Seller setup</Link></header>
        <div className="sales-controls">
            <label>View <select aria-label="Sales scope" value={scope} onChange={e=>setParams(e.target.value==='platform'?{scope:'platform'}:{})}>
                <option value="seller">My sales</option>{(canViewPlatform||scope==='platform')&&<option value="platform">Marketplace sales · administrators</option>}
            </select></label>
            <button className="shop-button secondary" disabled={busy} onClick={()=>setVersion(v=>v+1)}>Refresh sales</button>
        </div>
        {error&&<p role="alert">Sales could not be loaded. {error}</p>}
        {busy&&<p role="status">Loading live sales…</p>}
        {report&&<>
            <label>Period <select aria-label="Sales period" value={period} onChange={e=>setPeriod(e.target.value)}>
                {report.windows.map(w=><option key={w.key} value={w.key}>{w.label}</option>)}
            </select></label>
            {totals&&<section aria-label="Sales totals" className="checkout-card">
                <dl className="sales-metrics">
                    <div><dt>Paid orders</dt><dd>{totals.paymentCount}</dd></div>
                    <div><dt>Item sales</dt><dd>{money(totals.itemSubtotalCents)}</dd></div>
                    <div><dt>Shipping collected</dt><dd>{money(totals.shippingCents)}</dd></div>
                    <div><dt>Tax collected</dt><dd>{money(totals.taxCents)}</dd></div>
                    <div><dt>Total collected</dt><dd>{money(totals.collectedCents)}</dd></div>
                    <div><dt>Fully refunded</dt><dd>{money(totals.fullyRefundedCollectedCents)}</dd></div>
                    <div><dt>Collected less full refunds</dt><dd>{money(totals.collectedCents-totals.fullyRefundedCollectedCents)}</dd></div>
                    <div><dt>Garajoy commission</dt><dd>{money(totals.commissionCents)}</dd></div>
                </dl>
                <p className="shopping-muted">Sales and collected funds are not operator profit or seller payout. Processing fees are not deducted here. Refunds remain visible in gross sales.</p>
            </section>}
            {report.scope==='platform'&&<section className="checkout-card" aria-label="Buyer province counters">
                <h2>Buyer province counters</h2>
                <p>Past 12 months of verified paid bundles, grouped by delivery province. Each payment counts once, including combined shipping and excluding tax.</p>
                <div className="sales-reminders">{[
                    ['BC buyers','bc',1000000],['All Canadian buyers','canada',3000000],['Quebec buyers','qc',3000000],
                ].map(([label,key,reference])=>{const rolling=report.windows.find(w=>w.key==='rolling_12_months');
                    const total=key==='bc'?rolling?.bc:key==='qc'?rolling?.qc:rolling?.canada;
                    return <article key={key}><h3>{label}</h3><p>{total?money(total.grossBeforeTaxCents):'Unavailable'} / {money(Number(reference))} review reference</p>
                        <p>{total?.paymentCount??'—'} paid bundles</p></article>;
                })}
                    <article><h3>Manitoba and Saskatchewan</h3><p>Shipping blocked during beta</p>
                        <p>{report.shippingPolicy?.reason??'Shipping policy unavailable.'}</p>
                        <p>Previously recorded sales: {money(report.windows.find(w=>w.key==='rolling_12_months')?.blockedDestinations?.grossBeforeTaxCents??0)}</p></article>
                </div>
                <p>These are reminders to review registration, not permission to sell tax-free up to each amount. They do not turn tax collection on automatically.</p>
            </section>}
            <section className="checkout-card" aria-label="Registration review reminders"><h2>Registration review reminders</h2>
                <p>Early heads-up at $8,000 BC / $24,000 Canada or Quebec; urgent review at $9,500 BC / $28,500 Canada or Quebec.</p>
                <p>These reminders are not tax-free allowances. Sales on other channels, expected sales and the applicable rules also matter.</p>
                <div className="sales-reminders">{report.reviewMarkers.map(marker=>{
                    const title=`${marker.label??(marker.region==='BC'?'BC sales':marker.region==='QC'?'Quebec buyer sales':'Canada sales')} · ${report.windows.find(w=>w.key===marker.window)?.label}`;
                    return <article key={marker.key}>
                        <h3>{title}</h3><p>{money(marker.observedCents)} gross before tax · {money(marker.referenceCents)} review reference</p>
                        <progress aria-label={title} value={Math.min(marker.observedCents,marker.referenceCents)} max={marker.referenceCents}/>
                        {marker.level!=='below_review'&&<p role="status">{marker.level==='reference_reached'?'Review reference reached.':marker.level==='urgent_review'?'Urgent registration review.':'Registration review is approaching.'} Check the applicable obligations before further sales.</p>}
                    </article>;
                })}</div>
            </section>
            <details><summary>How these numbers are calculated</summary><p>{report.basis}</p><ul>{report.limitations.map(value=><li key={value}>{value}</li>)}</ul>
                <p>Reporting time zone: {report.timeZone}. Updated {new Date(report.asOf).toLocaleString()}.</p></details>
        </>}
    </main>;
}
