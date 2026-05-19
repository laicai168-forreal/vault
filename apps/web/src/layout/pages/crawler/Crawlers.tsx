import "./Crawlers.scss";

import { Link } from "react-router-dom";
import { useSelector } from "react-redux";

import { RootState } from "../../../store/store";

const crawlerCards = [
    {
        title: "Mini GT",
        path: "/crawlers/mini_gt",
        description: "Run Mini GT crawler jobs by product page URL or range.",
    },
    {
        title: "Pop Race",
        path: "/crawlers/pop_race",
        description: "Run Pop Race crawler jobs and track progress in batches.",
    },
    {
        title: "Inno",
        path: "/crawlers/inno",
        description: "Submit Inno product page URLs and watch crawl logs live.",
    },
    {
        title: "Tarmac",
        path: "/crawlers/tarmac",
        description: "Fetch Tarmac fandom product URLs and crawl the selected pages.",
    },
    {
        title: "Hot Wheels",
        path: "/crawlers/hot_wheels",
        description: "Stage Hot Wheels Fandom pages into the review table before import.",
    },
];

const Crawlers = () => {
    const { currentUser, loading } = useSelector((state: RootState) => state.user);
    const isAdmin = currentUser?.role === "admin";

    return (
        <div className="crawler-hub-page">
            {!loading && !isAdmin && (
                <div className="crawler-hub-alert error">Admin access is required for crawler tools.</div>
            )}

            {isAdmin && (
                <>
                    <div className="crawler-hub-header">
                        <div>
                            <h1>Crawler Tools</h1>
                            <p>Choose a crawler helper to stage or refresh source data. These tools are admin-only because they trigger backend crawl jobs.</p>
                        </div>
                    </div>

                    <div className="crawler-hub-grid">
                        {crawlerCards.map((crawler) => (
                            <Link key={crawler.path} to={crawler.path} className="crawler-hub-card">
                                <h2>{crawler.title}</h2>
                                <p>{crawler.description}</p>
                                <span>Open tool</span>
                            </Link>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

export default Crawlers;
