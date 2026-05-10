import "./MessagingLauncher.scss";

import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import defaultAvatar from "../assets/images/default-avatar.jpg";
import CButton from "./common/CButton";
import CImage from "./common/CImage";
import useClickOutside from "../hooks/useClickOutSide";
import useMessageInbox from "../hooks/useMessageInbox";
import { RootState } from "../store/store";

const MessagingLauncher = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { isAuthenticated } = useSelector((state: RootState) => state.auth);
    const { currentUser } = useSelector((state: RootState) => state.user);
    const [isOpen, setIsOpen] = useState(false);
    const launcherRef = useClickOutside<HTMLDivElement>(() => {
        setIsOpen(false);
    });
    const { items: conversations, totalUnreadCount, loading } = useMessageInbox({
        enabled: isAuthenticated && (!currentUser?.messageNotificationsMuted || isOpen),
    });

    if (!isAuthenticated || location.pathname === "/messages") return null;

    return (
        <div className="messaging-launcher" ref={launcherRef}>
            {isOpen && (
                <div className="messaging-launcher-panel">
                    <div className="messaging-launcher-header">
                        <div>
                            <h3>Messages</h3>
                            <p>Quick access to recent conversations</p>
                        </div>
                        <CButton theme="outline-primary" size="small" onClick={() => navigate("/messages")}>
                            Open Inbox
                        </CButton>
                    </div>

                    <div className="messaging-launcher-list">
                        {loading ? (
                            <div className="messaging-launcher-empty">Loading conversations...</div>
                        ) : conversations.length ? (
                            conversations.slice(0, 6).map((item) => (
                                <button
                                    key={item.conversationId}
                                    type="button"
                                    className="messaging-launcher-item"
                                    onClick={() => navigate(
                                        item.showroomContext?.postId
                                            ? `/messages?userId=${item.partnerUserId}&conversationId=${item.conversationId}&showroomPostId=${item.showroomContext.postId}`
                                            : `/messages?userId=${item.partnerUserId}&conversationId=${item.conversationId}`
                                    )}
                                >
                                    <div className="messaging-launcher-avatar">
                                        <CImage
                                            src={item.partner?.profileImageUrl || ""}
                                            defaultImage={defaultAvatar}
                                            alt={item.partner?.username ? `${item.partner.username} profile` : "Collector profile"}
                                            objectFit="cover"
                                        />
                                    </div>
                                    <div className="messaging-launcher-copy">
                                        <strong>{item.partner?.username || "Collector"}</strong>
                                        <span>{item.showroomContext?.title || item.lastMessagePreview || "No messages yet."}</span>
                                    </div>
                                </button>
                            ))
                        ) : (
                            <div className="messaging-launcher-empty">
                                No conversations yet.
                            </div>
                        )}
                    </div>
                </div>
            )}

            <button
                type="button"
                className="messaging-launcher-toggle"
                onClick={() => setIsOpen((prev) => !prev)}
            >
                Messages
                {!!totalUnreadCount && !currentUser?.messageNotificationsMuted && (
                    <span className="messaging-launcher-badge">{totalUnreadCount}</span>
                )}
            </button>
        </div>
    );
};

export default MessagingLauncher;
