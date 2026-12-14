import axios from 'axios';
import { applyAuthInterceptors } from './applyAuthInterceptors';
import { apiConfig } from './config';

const api = axios.create({
    baseURL: apiConfig.logApiBaseUrl,
    headers: {
        'Content-Type': 'application/json',
    },
});
applyAuthInterceptors(api);

interface PollingLogParams {
    jobId: string;
    lastTs: number;
}

export const pollCrawlerLog = async ({ jobId, lastTs }: PollingLogParams) => {
    const params: PollingLogParams = {
        jobId,
        lastTs,
    }
    const response = await api.get('/poll-crawler-logs', { params });
    return response.data;
};
