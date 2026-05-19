export interface DisplayUrl {
    url: string;
    finished?: boolean;
    skipped?: boolean;
    notFound?: boolean;
    hasError?: boolean;
}

export interface CrawlLog {
    jobId?: string;
    ts?: number;
    message: string;
}
