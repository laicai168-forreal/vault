import {useEffect, useState} from 'react';
import {FaHeart, FaRegHeart} from 'react-icons/fa';
import {likeShowroomPost, unlikeShowroomPost} from '../api/showroomApi';
import {useAuthAction} from '../hooks/useAuthAction';

export default function SaveItemButton({postId, title, saved, loading, onError}: {
    postId: string; title: string; saved: boolean; loading?: boolean; onError: (message: string) => void;
}) {
    const [isSaved, setSaved] = useState(saved);
    const [saving, setSaving] = useState(false);
    useEffect(() => setSaved(saved), [saved, postId]);
    const toggle = useAuthAction(async () => {
        if (saving || loading) return;
        setSaving(true);
        onError('');
        try {
            const result = isSaved ? await unlikeShowroomPost(postId) : await likeShowroomPost(postId);
            setSaved(result.viewerHasLiked);
        } catch {
            onError('Could not update saved items. Please try again.');
        } finally { setSaving(false); }
    });
    return <button type="button" className="marketplace-save-button" aria-label={`${isSaved ? 'Unsave' : 'Save'} ${title}`} aria-pressed={isSaved} title={isSaved ? 'Remove from saved items' : 'Save for later'} disabled={saving || loading} onClick={toggle}>
        {isSaved ? <FaHeart aria-hidden="true"/> : <FaRegHeart aria-hidden="true"/>}
    </button>;
}
