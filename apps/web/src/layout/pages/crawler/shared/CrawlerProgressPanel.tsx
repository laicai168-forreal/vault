import { LinearProgress } from "@mui/material";
import { FaExternalLinkAlt } from "react-icons/fa";

import { DisplayUrl } from "./crawlerTypes";

type CrawlerProgressPanelProps = {
    items: DisplayUrl[];
    showProgress: boolean;
    onToggle: () => void;
};

const CrawlerProgressPanel = ({
    items,
    showProgress,
    onToggle,
}: CrawlerProgressPanelProps) => {
    const total = items.length || 1;
    const completed = items.filter((item) => item.finished || item.hasError || item.notFound || item.skipped).length;
    const progress = Math.round((completed * 100) / total);

    return (
        <div className='progress'>
            <div className="progress-toggle" onClick={onToggle}>
                {showProgress ? "Close " : "Show "}Progress
            </div>
            <div>
                <LinearProgress variant="determinate" value={progress} />
            </div>
            {showProgress && (
                <>
                    {items.map((item) => (
                        <div
                            key={item.url}
                            className={[
                                item.finished ? "finished" : "",
                                item.hasError ? "crawler-url-error" : "",
                                item.skipped ? "skipped" : "",
                                item.notFound ? "notfound" : "",
                            ].join(" ").trim()}
                        >
                            {item.url}
                            <a href={item.url} target="_blank" rel="noopener noreferrer">
                                <FaExternalLinkAlt />
                            </a>
                        </div>
                    ))}
                </>
            )}
        </div>
    );
};

export default CrawlerProgressPanel;
