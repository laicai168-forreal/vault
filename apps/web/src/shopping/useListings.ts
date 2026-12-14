import { useCallback, useEffect, useState } from "react";
import { getShowroomPost } from "../api/showroomApi";
import { ShowroomPost } from "../types/Showroom";

export function useListings(ids: string[]) {
    const key = ids.join(",");
    const [revision, setRevision] = useState(0);
    const [state, setState] = useState<{ key: string; posts: ShowroomPost[]; missing: string[]; error: string; loading: boolean }>({ key: "", posts: [], missing: [], error: "", loading: true });
    useEffect(() => {
        let active = true;
        setState({ key, posts: [], missing: [], error: "", loading: true });
        const itemIds = key ? key.split(",") : [];
        Promise.allSettled(itemIds.map(id => getShowroomPost(id))).then(results => {
            if (!active) return;
            const posts: ShowroomPost[] = [];
            const missing: string[] = [];
            let error = "";
            results.forEach((result, i) => {
                if (result.status === "fulfilled") posts.push(result.value);
                else if ([404, 410].includes(result.reason?.response?.status)) missing.push(itemIds[i]);
                else error = "We couldn’t refresh all listings. Check your connection and try again.";
            });
            setState({ key, posts, missing, error, loading: false });
        });
        return () => { active = false; };
    }, [key, revision]);
    const updatePost=useCallback((post:ShowroomPost)=>setState(current=>({...current,posts:current.posts.map(item=>item.id===post.id?post:item)})),[]);
    return { updatePost, ...state, loading: state.loading || state.key !== key, refresh: () => setRevision(value => value + 1) };
}
