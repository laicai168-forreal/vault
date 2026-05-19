import { useCallback, useRef, useState } from 'react';
import { v4 as uuid } from "uuid";

import { CrawlerParams, runHotWheelsTask } from '../../../api/carDataCrawlerApi';
import { pollCrawlerLog } from '../../../api/logApi';
import "./MGTCrawlHelper.scss";
import CrawlerLogTable from './shared/CrawlerLogTable';
import CrawlerProgressPanel from './shared/CrawlerProgressPanel';
import { CrawlLog, DisplayUrl } from './shared/crawlerTypes';

const HotWheelsCrawlHelper = () => {
    const [pageUrlsInput, setPageUrlsInput] = useState("");
    const [overrideExisting, setOverrideExisting] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [logs, setLogs] = useState<CrawlLog[]>([]);
    const [urlDisplay, setUrlDisplay] = useState<DisplayUrl[]>([]);
    const [showProgress, setShowProgress] = useState(false);
    const logLastKey = useRef(0);

    const validate = () => {
        if (!pageUrlsInput.trim()) return "At least one fandom page URL is required";
        return null;
    };

    const parseUrls = () => {
        if (pageUrlsInput.trim().startsWith("[")) {
            return JSON.parse(pageUrlsInput);
        }

        return pageUrlsInput
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean);
    };

    const checkFinished = useCallback((incomingLogs: CrawlLog[]) => {
        const isPendingUrl = (item: DisplayUrl) => !(item.finished || item.hasError);

        incomingLogs.forEach((log) => {
            if (log.message.includes("Parsed ") && log.message.includes(" from ")) {
                setUrlDisplay((prev) =>
                    prev.map((item) =>
                        isPendingUrl(item) && log.message.includes(item.url)
                            ? { ...item, finished: true }
                            : item
                    )
                );
            } else if (log.message.includes("Failed crawling ")) {
                setUrlDisplay((prev) =>
                    prev.map((item) =>
                        isPendingUrl(item) && log.message.includes(item.url)
                            ? { ...item, hasError: true }
                            : item
                    )
                );
            }
        });
    }, []);

    const pollLogs = (jobId: string) => {
        return new Promise((resolve) => {
            const pollInterval = setInterval(async () => {
                const res = await pollCrawlerLog({
                    jobId,
                    lastTs: logLastKey.current,
                });

                setLogs((prev) => [...prev, ...(res.logs ?? [])]);
                const incomingLogs: CrawlLog[] = res.logs;
                checkFinished(incomingLogs);

                if (incomingLogs && incomingLogs.length > 0) {
                    if (incomingLogs.at(-1)?.ts === undefined) {
                        clearInterval(pollInterval);
                        setLogs((prev) => [...prev, { message: 'No last key detected. Ending the polling ' }]);
                    } else {
                        logLastKey.current = incomingLogs.at(-1)?.ts ?? Infinity;
                    }

                    if (incomingLogs.some((log) => (log.message === 'DONE' || log.message.includes("Failed to crawl")) && log.jobId === jobId)) {
                        clearInterval(pollInterval);
                        resolve(`Task ${jobId} finished`);
                    }
                }
            }, 3000);
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }

        setLoading(true);
        setLogs([]);
        logLastKey.current = 0;

        try {
            const pageUrls = parseUrls();
            setUrlDisplay(pageUrls.map((url: string) => ({ url, finished: false })));

            const jobId = `crawl-${uuid()}`;
            const body: CrawlerParams = {
                job_id: jobId,
                page_urls: pageUrls,
                override: overrideExisting,
            };

            runHotWheelsTask(body).catch((err) => console.log(err));
            await pollLogs(jobId);
        } catch (submitError) {
            const message = submitError instanceof Error ? submitError.message : String(submitError);
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className='crawler-container'>
            <form onSubmit={handleSubmit}>
                <h2>Crawl Hot Wheels Fandom Pages</h2>
                <label>
                    <div>Fandom Page URLs</div>
                    <textarea
                        className='url-text-area'
                        name="urls"
                        value={pageUrlsInput}
                        onChange={(e) => setPageUrlsInput(e.target.value)}
                        placeholder="comma-separated URLs or JSON array"
                    />
                    <div>
                        For example
                        <ul>
                            <li>https://hotwheels.fandom.com/wiki/Category:1968_Hot_Wheels</li>
                            <li>https://hotwheels.fandom.com/wiki/Beatnik_Bandit</li>
                            <li>Older list pages still work as fallback if needed</li>
                            <li>Split by &quot;,&quot; or paste a JSON array</li>
                        </ul>
                    </div>
                </label>

                <div>
                    <button type="submit" disabled={loading}>
                        {loading ? "Submitting..." : "Stage Crawl"}
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setPageUrlsInput("");
                            setError(null);
                            setLogs([]);
                            setUrlDisplay([]);
                        }}
                    >
                        Reset
                    </button>
                </div>

                <label className="crawler-checkbox-row">
                    <input
                        type="checkbox"
                        checked={overrideExisting}
                        onChange={(e) => setOverrideExisting(e.target.checked)}
                    />
                    <span>Override existing staged casting pages and crawl them again</span>
                </label>

                {error && (
                    <div>{error}</div>
                )}

                <CrawlerProgressPanel
                    items={urlDisplay}
                    showProgress={showProgress}
                    onToggle={() => setShowProgress((prev) => !prev)}
                />

                <CrawlerLogTable logs={logs} />
            </form>
        </div>
    );
};

export default HotWheelsCrawlHelper;
