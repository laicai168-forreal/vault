import "../../styles/Settings.scss";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

import CButton from "../../components/common/CButton";
import CContainer from "../../components/common/CContainer";
import CInfoBlock from "../../components/common/CInfoBlock";
import useAppDispatch from "../../hooks/useAppDispatch";
import { RootState } from "../../store/store";
import { clearUserMessage, saveCurrentUser } from "../../store/user/userSlice";

export default function Settings() {
    const dispatch = useAppDispatch();
    const { currentUser, saving, error, saveMessage } = useSelector((state: RootState) => state.user);
    const [messageNotificationsMuted, setMessageNotificationsMuted] = useState(false);

    useEffect(() => {
        setMessageNotificationsMuted(!!currentUser?.messageNotificationsMuted);
    }, [currentUser?.messageNotificationsMuted]);

    useEffect(() => {
        return () => {
            dispatch(clearUserMessage());
        };
    }, [dispatch]);

    const handleSave = () => {
        dispatch(saveCurrentUser({
            messageNotificationsMuted,
        }));
    };

    return (
        <CContainer className="settings-page">
            <div className="settings-panel">
                <div className="settings-header">
                    <h1>Settings</h1>
                    <p>Phase 4 message settings. You can mute floating message notifications while still keeping unread counts available inside the inbox.</p>
                </div>

                <CInfoBlock type="error" show={!!error}>
                    {error}
                </CInfoBlock>
                <CInfoBlock type="success" show={!!saveMessage}>
                    {saveMessage}
                </CInfoBlock>

                <div className="settings-section">
                    <div className="settings-row">
                        <div className="settings-copy">
                            <h2>Message Notifications</h2>
                            <p>
                                When muted, the floating launcher and nav unread badge stay quiet. Your inbox still updates when you open the Messages page.
                            </p>
                        </div>

                        <label className="settings-toggle">
                            <input
                                type="checkbox"
                                checked={messageNotificationsMuted}
                                onChange={(event) => setMessageNotificationsMuted(event.target.checked)}
                            />
                            <span>{messageNotificationsMuted ? "Muted" : "Active"}</span>
                        </label>
                    </div>
                </div>

                <div className="settings-actions">
                    <CButton onClick={handleSave} loading={saving}>
                        Save Settings
                    </CButton>
                </div>
            </div>
        </CContainer>
    );
}
