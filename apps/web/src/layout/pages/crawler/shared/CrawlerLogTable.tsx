import { useEffect, useRef } from "react";
import dayjs from "dayjs";

import { CrawlLog } from "./crawlerTypes";

type CrawlerLogTableProps = {
    logs: CrawlLog[];
};

const CrawlerLogTable = ({ logs }: CrawlerLogTableProps) => {
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!containerRef.current) {
            return;
        }

        containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }, [logs]);

    return (
        <div className="crawler-log-table" ref={containerRef}>
            <table>
                <thead>
                    <tr>
                        <th>Time</th>
                        <th>Message</th>
                    </tr>
                </thead>
                <tbody>
                    {logs.map((log) => (
                        <tr key={`${log.ts === undefined ? Date.now() : log.ts}-${log.message.slice(0, 10)}`}>
                            <td className='time-cell'>
                                {log.ts ? dayjs(log.ts).format("YYYY-MM-DD HH:mm:ss") : "-"}
                            </td>
                            <td>{log.message}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default CrawlerLogTable;
