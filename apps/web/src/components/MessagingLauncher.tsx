import {conversationPath} from '../shopping/conversationPath';
import './MessagingLauncher.scss';
import {useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {useDispatch,useSelector} from 'react-redux';
import {FiPlusCircle,FiMessageCircle,FiEdit3} from 'react-icons/fi';
import defaultAvatar from '../assets/images/default-avatar.jpg';
import CImage from './common/CImage';
import useClickOutside from '../hooks/useClickOutSide';
import useMessageInbox from '../hooks/useMessageInbox';
import {RootState} from '../store/store';
import {showLoginModal} from '../store/auth/authSlice';
export default function MessagingLauncher(){
 const navigate=useNavigate(),location=useLocation(),dispatch=useDispatch();
 const {isAuthenticated}=useSelector((s:RootState)=>s.auth);const {currentUser}=useSelector((s:RootState)=>s.user);
 const [isOpen,setIsOpen]=useState(false);const ref=useClickOutside<HTMLDivElement>(()=>setIsOpen(false));
 const {items,totalUnreadCount,loading}=useMessageInbox({enabled:isAuthenticated&&(!currentUser?.messageNotificationsMuted||isOpen)});
 function go(path:string){setIsOpen(false);if(!isAuthenticated)dispatch(showLoginModal(path));else navigate(path);}
 return <aside className="messaging-launcher quick-action-rail" aria-label="Quick actions" ref={ref}>
  <button className="rail-action" onClick={()=>go('/marketplace/create')}><FiPlusCircle aria-hidden/><span>Sell</span></button>
  <button className="rail-action" aria-expanded={isOpen} onClick={()=>{if(!isAuthenticated)go('/messages');else if(location.pathname==='/messages')setIsOpen(false);else setIsOpen(v=>!v);}}><span className="rail-icon"><FiMessageCircle aria-hidden/>{totalUnreadCount>0&&!currentUser?.messageNotificationsMuted&&<b className="messaging-launcher-badge" aria-label={`${totalUnreadCount} unread messages`}>{totalUnreadCount>99?'99+':totalUnreadCount}</b>}</span><span>Messages</span></button>
  <button className="rail-action" onClick={()=>navigate('/feedback',{state:{from:location.pathname}})}><FiEdit3 aria-hidden/><span>Feedback</span></button>
  {isOpen&&<section className="messaging-launcher-panel" aria-label="Recent messages"><header className="messaging-launcher-header"><h3>Messages</h3><button className="shop-button secondary" onClick={()=>go('/messages')}>Open inbox</button></header><div className="messaging-launcher-list">{loading?<p className="messaging-launcher-empty">Loading conversations…</p>:items.length?items.slice(0,6).map(item=><button className="messaging-launcher-item" key={item.conversationId} onClick={()=>go(conversationPath(item))}><span className="messaging-launcher-avatar"><CImage src={item.partner?.profileImageUrl||''} defaultImage={defaultAvatar} alt="" objectFit="cover"/></span><span className="messaging-launcher-copy"><strong>{item.partner?.username||'Collector'}</strong><span>{item.showroomContext?.title||item.lastMessagePreview||'No messages yet.'}</span></span></button>):<p className="messaging-launcher-empty">No conversations yet.</p>}</div></section>}
 </aside>;
}
