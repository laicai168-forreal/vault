import {useSelector} from 'react-redux';
import {RootState} from '../../../store/store';
import './UserHome.scss';
import {Dialog, DialogActions, DialogContent, DialogTitle, Pagination} from '@mui/material';
import {useEffect, useRef, useState} from 'react';
import {useNavigate, useParams} from 'react-router-dom';
import {deleteShowroomPost, listShowroomPosts} from '../../../api/showroomApi';
import CButton from '../../../components/common/CButton';
import CContainer from '../../../components/common/CContainer';
import CImage from '../../../components/common/CImage';
import CSkeleton from '../../../components/common/CSkeleton';
import defaultItemImage from '../../../assets/images/default_item_image.jpg';
import {ShowroomPost} from '../../../types/Showroom';

const PAGE_SIZE = 12;

export default function UserShowroomPostsPage() {
    const {userId} = useParams();
    const navigate = useNavigate();
    const viewerId = useSelector((s: RootState) => s.user.currentUser?.id);
    const own = Boolean(viewerId && viewerId === userId);
    const scope = `${userId}|${viewerId}`;
    const scopeRef = useRef(scope);
    scopeRef.current = scope;
    const [page, setPage] = useState(1);
    const [posts, setPosts] = useState<ShowroomPost[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [selecting, setSelecting] = useState(false);
    const [selected, setSelected] = useState<Record<string, string>>({});
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [progress, setProgress] = useState(0);
    const [refresh, setRefresh] = useState(0);
    const selectedCount = Object.keys(selected).length;

    useEffect(() => {
        setPage(1);
        setSelected({});
        setSelecting(false);
        setConfirmOpen(false);
        setDeleting(false);
        setNotice(null);
        setError(null);
    }, [scope]);

    useEffect(() => {
        if (!userId) return;
        let mounted = true;
        setLoading(true);
        listShowroomPosts({userId, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE})
            .then(response => {
                if (!mounted) return;
                setPosts(response.items || []);
                setTotal(response.total || 0);
                const lastPage = Math.max(1, Math.ceil((response.total || 0) / PAGE_SIZE));
                if (page > lastPage) setPage(lastPage);
            })
            .catch((loadError: any) => {
                if (mounted) setError(loadError?.response?.data?.detail || loadError?.message || 'Failed to load posts.');
            })
            .finally(() => {if (mounted) setLoading(false);});
        return () => {mounted = false;};
    }, [page, userId, refresh]);

    const togglePost = (post: ShowroomPost) => {
        if (!own || deleting) return;
        setSelected(current => {
            const next = {...current};
            if (post.id in next) delete next[post.id];
            else next[post.id] = post.title || 'Untitled post';
            return next;
        });
    };
    const pageSelected = posts.length > 0 && posts.every(post => post.id in selected);
    const togglePage = () => setSelected(current => {
        const next = {...current};
        posts.forEach(post => {
            if (pageSelected) delete next[post.id];
            else next[post.id] = post.title || 'Untitled post';
        });
        return next;
    });

    const deleteSelected = async () => {
        if (!own || deleting || !selectedCount) return;
        const requestScope = scope;
        const entries = Object.entries(selected);
        const failed: Record<string, string> = {};
        const failureDetails: string[] = [];
        let removed = 0;
        setDeleting(true);
        setProgress(0);
        setError(null);
        setNotice(null);
        try {
            // Keep requests bounded and use the same owner/inventory protection as individual deletion.
            for (let offset = 0; offset < entries.length; offset += 3) {
                if (scopeRef.current !== requestScope) return;
                const batch = entries.slice(offset, offset + 3);
                const results = await Promise.allSettled(batch.map(([id]) => deleteShowroomPost(id)));
                if (scopeRef.current !== requestScope) return;
                results.forEach((result, index) => {
                    if (result.status === 'fulfilled') removed++;
                    else {
                        const [id, title] = batch[index];
                        failed[id] = title;
                        const reason = result.reason?.response?.data?.detail || result.reason?.message || 'Please try again.';
                        failureDetails.push(`${title}: ${typeof reason === 'string' ? reason : 'Could not delete this post.'}`);
                    }
                });
                setProgress(Math.min(offset + batch.length, entries.length));
            }
            setSelected(failed);
            if (removed) setNotice(`Deleted ${removed} ${removed === 1 ? 'post' : 'posts'}.`);
            if (failureDetails.length) setError(`${failureDetails.length} ${failureDetails.length === 1 ? 'post could' : 'posts could'} not be deleted and remain selected. ${failureDetails.join(' ')}`);
            setRefresh(value => value + 1);
        } finally {
            if (scopeRef.current === requestScope) {
                setDeleting(false);
                setConfirmOpen(false);
            }
        }
    };

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    return (
        <CContainer className="user-home-page">
            <section className="user-home-posts-panel">
                <div className="user-home-section-header">
                    <div>
                        <h2>All Posts</h2>
                        {own && <div className="purchase-actions user-posts-create-actions">
                            <CButton onClick={() => navigate('/showroom/create')} disabled={deleting}>New showroom post</CButton>
                            <CButton onClick={() => navigate('/marketplace/create')} disabled={deleting}>Sell an item</CButton>
                            <CButton theme="outline-primary" disabled={deleting || (!selecting && (loading || !total))} onClick={() => {
                                setSelecting(!selecting); setSelected({}); setConfirmOpen(false);
                            }}>{selecting ? 'Cancel selection' : 'Select posts'}</CButton>
                        </div>}
                    </div>
                    <CButton theme="outline-primary" size="small" disabled={deleting} onClick={() => navigate(`/users/${userId}`)}>Back to Profile</CButton>
                </div>

                {own && selecting && <div className="user-posts-bulk-toolbar" aria-label="Post selection actions">
                    <span aria-live="polite">{selectedCount} selected</span>
                    <CButton size="small" theme="outline-primary" disabled={deleting || loading || !posts.length} onClick={togglePage}>{pageSelected ? 'Deselect this page' : 'Select this page'}</CButton>
                    <CButton size="small" theme="text-only" disabled={deleting || !selectedCount} onClick={() => setSelected({})}>Clear selection</CButton>
                    <CButton size="small" theme="warn" disabled={deleting || !selectedCount} onClick={() => setConfirmOpen(true)}>Delete selected ({selectedCount})</CButton>
                    <small>Selections stay selected when you change pages.</small>
                </div>}
                {notice && <div className="user-home-alert" role="status">{notice}</div>}
                {error && <div className="user-home-alert error" role="alert">{error}</div>}

                {loading ? <div className="user-home-post-grid">
                    {Array.from({length: PAGE_SIZE}).map((_, index) => <div key={index} className="user-home-post-card user-home-collection-card-skeleton">
                        <CSkeleton className="user-home-collection-skeleton-image" />
                        <CSkeleton variant="text" className="user-home-collection-skeleton-line" />
                        <CSkeleton variant="text" className="user-home-collection-skeleton-line short" />
                    </div>)}
                </div> : <>
                    <div className="user-home-post-grid">
                        {posts.map(post => <div key={post.id} className={`user-posts-selectable ${own && selecting && post.id in selected ? 'is-selected' : ''}`}>
                            <button type="button" className="user-home-post-card" disabled={deleting}
                                onClick={() => own && selecting ? togglePost(post) : navigate(`/${post.post_type === 'selling' ? 'marketplace' : 'showroom'}/${post.id}`)}>
                                <div className="user-home-post-image-frame">
                                    <CImage className="user-home-post-image" src={post.images?.[0]?.imageUrl || defaultItemImage} defaultImage={defaultItemImage} alt={post.title || 'Post'} objectFit="cover" />
                                </div>
                                <div className="user-home-post-copy">
                                    <span className={`user-home-post-type ${post.post_type}`}>{post.post_type === 'selling' ? 'Selling' : 'Display'}</span>
                                    <strong>{post.title || 'Untitled post'}</strong>
                                    <span>{post.like_count || 0} likes · {post.comment_count || 0} comments</span>
                                </div>
                            </button>
                            {own && selecting && <input className="user-posts-selection-checkbox" type="checkbox" aria-label={`Select ${post.title || 'Untitled post'}`} checked={post.id in selected} disabled={deleting} onChange={() => togglePost(post)} />}
                        </div>)}
                    </div>
                    {!posts.length && <div className="user-home-empty">{own ? 'You have no posts yet.' : 'No posts are visible for this user yet.'}</div>}
                    {totalPages > 1 && <div className="user-home-pagination"><Pagination count={totalPages} page={Math.min(page, totalPages)} disabled={deleting} onChange={(_, nextPage) => {setPage(nextPage); setError(null);}} variant="outlined" shape="rounded" /></div>}
                </>}
            </section>
            <Dialog open={own && confirmOpen} onClose={() => {if (!deleting) setConfirmOpen(false);}} aria-labelledby="bulk-delete-title" fullWidth maxWidth="sm">
                <DialogTitle id="bulk-delete-title">Delete {selectedCount} selected {selectedCount === 1 ? 'post' : 'posts'}?</DialogTitle>
                <DialogContent>
                    <p>These posts will be removed from your profile and public listings. Existing order records will remain.</p>
                    <ul className="user-posts-delete-review">{Object.entries(selected).map(([id, title]) => <li key={id}>{title}</li>)}</ul>
                    {deleting && <p role="status">Deleting posts… {progress} of {selectedCount} checked</p>}
                </DialogContent>
                <DialogActions>
                    <CButton theme="outline-primary" disabled={deleting} onClick={() => setConfirmOpen(false)}>Keep posts</CButton>
                    <CButton theme="warn" loading={deleting} disabled={deleting} onClick={() => void deleteSelected()}>{deleting ? 'Deleting…' : `Delete ${selectedCount} ${selectedCount === 1 ? 'post' : 'posts'}`}</CButton>
                </DialogActions>
            </Dialog>
        </CContainer>
    );
}
