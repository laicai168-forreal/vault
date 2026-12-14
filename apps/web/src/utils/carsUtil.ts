export const getCarCfnUrlByS3Url = (s3Url: string | undefined, _width?: number) => {
    if (!s3Url) return undefined;

    try {
        const parsed = new URL(s3Url);
        // Preserve private delivery capabilities and provider signatures exactly.
        return parsed.protocol === "https:" || parsed.protocol === "http:" ? s3Url : undefined;
    } catch {
        return undefined;
    }
};
