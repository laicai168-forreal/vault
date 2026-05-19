import { useCallback, useRef, useState } from "react";
import { v4 as uuid } from "uuid";

import { CrawlerParams, runTarmacTask } from "../../../api/carDataCrawlerApi";
import { pollCrawlerLog } from "../../../api/logApi";
import CrawlerLogTable from "./shared/CrawlerLogTable";
import CrawlerProgressPanel from "./shared/CrawlerProgressPanel";
import { CrawlLog, DisplayUrl } from "./shared/crawlerTypes";
import "./MGTCrawlHelper.scss";

const TARMAC_FANDOM_HOST = "tarmacworks.fandom.com";
const TARMAC_OFFICIAL_HOST = "www.tarmacworks.com";

type CrawlSource = "fandom" | "official";

const TWCrawlHelper = () => {
    const [catalogUrl, setCatalogUrl] = useState("");
    const [productPageUrl, setProductPageUrl] = useState("");
    const [showProductUrls, setShowProductUrls] = useState(false);
    const [override, setOverride] = useState(false);
    const [crawlFandomPage, setCrawlFandomPage] = useState(true);
    const [crawlOfficialPage, setCrawlOfficialPage] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [productUrlRes, setProductUrlRes] = useState<any>(null);
    const [logs, setLogs] = useState<CrawlLog[]>([]);
    const [showProgress, setShowProgress] = useState(false);
    const [urlDisplay, setUrlDisplay] = useState<DisplayUrl[]>([]);
    const logLastKey = useRef(0);

    const hasSelectedSource = crawlFandomPage || crawlOfficialPage;

    const chunkArray = (arr: string[], n: number) => {
        const chunkedArr: string[][] = [];
        for (let i = 0; i < arr.length; i += n) {
            chunkedArr.push(arr.slice(i, i + n));
        }
        return chunkedArr;
    };

    const normalizeUrl = (value: string) => value.trim();

    const parseUrls = (value: string) => {
        return value
            .split(/[\n,]/)
            .map(normalizeUrl)
            .filter(Boolean);
    };

    const normalizeCrawlerResponse = (value: any) => {
        if (!value) {
            return null;
        }

        if (typeof value.body === "string") {
            try {
                return JSON.parse(value.body);
            } catch {
                return value;
            }
        }

        return value;
    };

    const getUrlSource = (value: string): CrawlSource | null => {
        try {
            const parsed = new URL(value);
            if (parsed.hostname === TARMAC_FANDOM_HOST) {
                return "fandom";
            }
            if (parsed.hostname === TARMAC_OFFICIAL_HOST) {
                return "official";
            }
            return null;
        } catch {
            return null;
        }
    };

    const getEnabledSources = () => {
        const sources: CrawlSource[] = [];
        if (crawlFandomPage) {
            sources.push("fandom");
        }
        if (crawlOfficialPage) {
            sources.push("official");
        }
        return sources;
    };

    const validateCatalogUrl = () => {
        if (!catalogUrl.trim()) {
            return "catalog URL is required";
        }
        if (!hasSelectedSource) {
            return "select at least one crawl source";
        }

        const source = getUrlSource(catalogUrl);
        if (!source) {
            return "catalog URL must be from tarmacworks.fandom.com or www.tarmacworks.com";
        }

        if (source === "fandom" && !crawlFandomPage) {
            return "enable crawl fandom page for fandom catalog URLs";
        }

        if (source === "official" && !crawlOfficialPage) {
            return "enable crawl official page for official catalog URLs";
        }

        return null;
    };

    const validateProductUrls = (urls: string[]) => {
        if (!urls.length) {
            return "product page URL is required";
        }
        if (!hasSelectedSource) {
            return "select at least one crawl source";
        }

        const invalidUrls = urls.filter((url) => !getUrlSource(url));
        if (invalidUrls.length > 0) {
            return `unsupported URLs found: ${invalidUrls.slice(0, 3).join(", ")}`;
        }

        const hasFandomUrls = urls.some((url) => getUrlSource(url) === "fandom");
        const hasOfficialUrls = urls.some((url) => getUrlSource(url) === "official");

        if (hasFandomUrls && !crawlFandomPage) {
            return "enable crawl fandom page to crawl fandom URLs";
        }

        if (hasOfficialUrls && !crawlOfficialPage) {
            return "enable crawl official page to crawl official URLs";
        }

        return null;
    };

    const applyProductUrls = () => {
        const normalizedResponse = normalizeCrawlerResponse(productUrlRes);
        const urls: string[] = normalizedResponse?.product_urls?.map((pu: any) => pu.url) || [];
        setProductPageUrl(urls.join(",\n"));
    };

    const pollLogs = (jobId: string, onLogs?: (entries: CrawlLog[]) => void) => {
        return new Promise<void>((resolve) => {
            const pollInterval = setInterval(async () => {
                const res = await pollCrawlerLog({
                    jobId,
                    lastTs: logLastKey.current,
                });

                const newLogs: CrawlLog[] = res.logs ?? [];
                setLogs((prev) => [...prev, ...newLogs]);
                onLogs?.(newLogs);

                if (newLogs.length > 0) {
                    if (newLogs.at(-1)?.ts === undefined) {
                        clearInterval(pollInterval);
                        setLogs((prev) => [...prev, { message: "No last key detected. Ending the polling " }]);
                        resolve();
                        return;
                    }

                    logLastKey.current = newLogs.at(-1)?.ts ?? Infinity;

                    if (newLogs.some((log) => (log.message === "DONE" || log.message.includes("Failed to crawl")) && log.jobId === jobId)) {
                        clearInterval(pollInterval);
                        resolve();
                    }
                }
            }, 3000);
        });
    };

    const checkFinished = useCallback((entries: CrawlLog[]) => {
        const isNotChanged = (url: DisplayUrl) => {
            return !(url.finished || url.hasError || url.notFound || url.skipped);
        };

        entries.forEach((log) => {
            if (log.message.includes("### Crawled")) {
                setUrlDisplay((prev) =>
                    prev.map((item) =>
                        isNotChanged(item) && log.message.includes(item.url)
                            ? { ...item, finished: true }
                            : item
                    )
                );
            } else if (log.message.includes("### Crawl Error")) {
                setUrlDisplay((prev) =>
                    prev.map((item) =>
                        isNotChanged(item) && log.message.includes(item.url)
                            ? { ...item, hasError: true }
                            : item
                    )
                );
            } else if (log.message.includes("### Page not found")) {
                setUrlDisplay((prev) =>
                    prev.map((item) =>
                        isNotChanged(item) && log.message.includes(item.url)
                            ? { ...item, notFound: true }
                            : item
                    )
                );
            } else if (log.message.includes("### Skip Crawling")) {
                setUrlDisplay((prev) =>
                    prev.map((item) =>
                        isNotChanged(item) && log.message.includes(item.url)
                            ? { ...item, skipped: true }
                            : item
                    )
                );
            }
        });
    }, []);

    const fetchProductUrls = async (taskType: CrawlerParams["task_type"]) => {
        const jobId = `crawl-${uuid()}`;
        const crawlBody: CrawlerParams = {
            job_id: jobId,
            task_type: taskType,
            catalog_url: catalogUrl.trim(),
        };

        const pollPromise = pollLogs(jobId);
        const response = await runTarmacTask(crawlBody);
        await pollPromise;
        return response;
    };

    const handleFetchProductUrlSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setProductUrlRes(null);

        const validationError = validateCatalogUrl();
        if (validationError) {
            setError(validationError);
            return;
        }

        setLoading(true);
        setLogs([]);
        setUrlDisplay([]);
        logLastKey.current = 0;

        try {
            const source = getUrlSource(catalogUrl.trim());
            const taskType = source === "official" ? "get_product_url_official" : "get_product_url";
            const response = await fetchProductUrls(taskType);
            setProductUrlRes(normalizeCrawlerResponse(response));
        } catch (err: any) {
            setError(String(err.message || err));
        } finally {
            setLoading(false);
        }
    };

    const crawlUrlGroup = async (urls: string[], source: CrawlSource) => {
        const taskType = source === "official" ? "crawl_official_pages" : "crawl_fandom_pages";
        const urlChunks = chunkArray(urls, 5);

        for (const chunk of urlChunks) {
            const jobId = `crawl-${uuid()}`;
            const crawlBody: CrawlerParams = {
                task_type: taskType,
                job_id: jobId,
                product_urls: chunk,
                override,
            };

            runTarmacTask(crawlBody).catch((err) => console.log(err));
            await pollLogs(jobId, checkFinished);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const urls = parseUrls(productPageUrl);
        const validationError = validateProductUrls(urls);
        if (validationError) {
            setError(validationError);
            return;
        }

        const enabledSources = new Set(getEnabledSources());
        const fandomUrls = urls.filter((url) => getUrlSource(url) === "fandom" && enabledSources.has("fandom"));
        const officialUrls = urls.filter((url) => getUrlSource(url) === "official" && enabledSources.has("official"));

        setLoading(true);
        setLogs([]);
        setShowProgress(true);
        setUrlDisplay(urls.map((url) => ({ url })));
        logLastKey.current = 0;

        try {
            if (fandomUrls.length > 0) {
                await crawlUrlGroup(fandomUrls, "fandom");
            }
            if (officialUrls.length > 0) {
                await crawlUrlGroup(officialUrls, "official");
            }
        } catch (err: any) {
            setError(String(err.message || err));
        } finally {
            setLoading(false);
        }
    };

    const toggleProgress = () => {
        setShowProgress((prev) => !prev);
    };

    const resetCatalogForm = () => {
        setCatalogUrl("");
        setError(null);
        setProductUrlRes(null);
    };

    const resetCrawlForm = () => {
        setProductPageUrl("");
        setError(null);
        setProductUrlRes(null);
        setUrlDisplay([]);
    };

    return (
        <div className='crawler-container'>
            <form onSubmit={handleFetchProductUrlSubmit}>
                <h2>Fetch product page url</h2>
                <label>
                    <div>Catalog Url</div>
                    <input
                        value={catalogUrl}
                        onChange={(e) => setCatalogUrl(e.target.value)}
                        placeholder="catalog page url"
                    />
                    <div>
                        For example
                        <ul>
                            <li>https://tarmacworks.fandom.com/wiki/2020</li>
                            <li>https://www.tarmacworks.com/en-ca/collections/tarmac-works?page=1</li>
                        </ul>
                    </div>
                    <h3>Crawl Fandom Page</h3>
                    <input type="checkbox" checked={crawlFandomPage} onChange={(e) => setCrawlFandomPage(e.target.checked)} /> {JSON.stringify(crawlFandomPage)}
                    <h3>Crawl Official Page</h3>
                    <input type="checkbox" checked={crawlOfficialPage} onChange={(e) => setCrawlOfficialPage(e.target.checked)} /> {JSON.stringify(crawlOfficialPage)}
                </label>

                <button type="button" onClick={() => setShowProductUrls((prev) => !prev)}>Toggle</button>
                <button type="button" disabled={(normalizeCrawlerResponse(productUrlRes)?.product_urls?.length ?? 0) === 0} onClick={applyProductUrls}>Use Urls</button>
                {showProductUrls && (
                    <div>
                        {JSON.stringify(normalizeCrawlerResponse(productUrlRes)?.product_urls)}
                    </div>
                )}
                <div>
                    <button
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Processing..." : "Start"}
                    </button>

                    <button
                        type="button"
                        onClick={resetCatalogForm}
                    >
                        Reset
                    </button>
                </div>
            </form>

            <form onSubmit={handleSubmit}>
                <h2>Crawl by url</h2>

                <label>
                    <div>Product Page Url</div>
                    <textarea
                        className='url-text-area'
                        value={productPageUrl}
                        onChange={(e) => setProductPageUrl(e.target.value)}
                        placeholder="one or more product page urls"
                    />
                    <div>
                        For example
                        <ul>
                            <li>https://tarmacworks.fandom.com/wiki/T09-CUP</li>
                            <li>https://www.tarmacworks.com/en-ca/collections/tarmac-works/products/1-64-porsche-911-gt3-type-996-red-diecast-supercon-special-edition-tarmac-works-global64</li>
                        </ul>
                    </div>
                    <h3>Crawl Fandom Page</h3>
                    <input type="checkbox" checked={crawlFandomPage} onChange={(e) => setCrawlFandomPage(e.target.checked)} /> {JSON.stringify(crawlFandomPage)}
                    <h3>Crawl Official Page</h3>
                    <input type="checkbox" checked={crawlOfficialPage} onChange={(e) => setCrawlOfficialPage(e.target.checked)} /> {JSON.stringify(crawlOfficialPage)}
                    <h3>Override</h3>
                    <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} /> {JSON.stringify(override)}
                </label>

                <div>
                    <button
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Submitting..." : "Crawl"}
                    </button>
                    <button
                        type="button"
                        onClick={resetCrawlForm}
                    >
                        Reset
                    </button>
                </div>

                {error && (
                    <div>{error}</div>
                )}

                <CrawlerProgressPanel
                    items={urlDisplay}
                    showProgress={showProgress}
                    onToggle={toggleProgress}
                />

                <CrawlerLogTable logs={logs} />
            </form>
        </div>
    );
};

export default TWCrawlHelper;
