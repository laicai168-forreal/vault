import React, { useCallback, useEffect, useReducer, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router';
import CButton from '../../components/common/CButton';
import CInfoBlock from '../../components/common/CInfoBlock';
import CInput from '../../components/common/CInput';
import useAppDispatch from '../../hooks/useAppDispatch';
import { usePersistentCountdown } from '../../hooks/usePersistentCountdown';
import { RootState } from '../../store/store';
import '../../styles/CreateAccount.scss';
import { clearAuthError, sendForgetPasswordEmail, verifyCodeAndSetPassword } from '../../store/auth/authSlice';
import { clearUserError } from '../../store/user/userSlice';


const ForgetPassword = () => {
    const defaultConfirmationData = {
        code: '',
        userId: '',
        newPassword: '',
    }

    const [forgetPasswordData, updateForgetPasswordData] = useReducer((prev, next) => {
        return { ...prev, ...next }
    }, defaultConfirmationData);

    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { error } = useSelector((state: RootState) => state.auth);
    const [resetSucceeded, setResetSucceeded] = useState(false);
    const [redirectSeconds, setRedirectSeconds] = useState(3);
    const sendCountdown = usePersistentCountdown(
        "wip:auth:forget_password:resend_code",
        {
            duration: 60,
        }
    );

    useEffect(() => {
        dispatch(clearAuthError());
        dispatch(clearUserError());
    }, [dispatch]);

    useEffect(() => {
        const confirmEmaiFromParams = searchParams.get('id');
        if (confirmEmaiFromParams) {
            updateForgetPasswordData({ userId: confirmEmaiFromParams });
        }
    }, [searchParams]);

    useEffect(() => {
        if (!resetSucceeded) {
            return;
        }

        if (redirectSeconds <= 0) {
            navigate('/login');
            return;
        }

        const timeoutId = window.setTimeout(() => {
            setRedirectSeconds((prev) => prev - 1);
        }, 1000);

        return () => window.clearTimeout(timeoutId);
    }, [navigate, redirectSeconds, resetSucceeded]);

    const handleSubmit = useCallback((e: React.FormEvent) => {
        e.preventDefault();
        const { code, userId, newPassword } = forgetPasswordData;
        dispatch(verifyCodeAndSetPassword({
            code,
            newPassword,
            email: userId,
        }))
            .unwrap()
            .then(() => {
                sendCountdown.clear();
                setResetSucceeded(true);
                setRedirectSeconds(3);
            })
            .catch((err) => {
                console.log(err);
            });

    }, [dispatch, forgetPasswordData, sendCountdown]);

    const handleResend = () => {
        const { userId } = forgetPasswordData;
        if (sendCountdown.canStart) {
            dispatch(sendForgetPasswordEmail(userId))
                .unwrap()
                .then(() => {
                    sendCountdown.start();
                    setSearchParams(prev => {
                        prev.set("id", userId);
                        return prev;
                    });
                })
                .catch((err) => {
                    console.log(err)
                })
        }
    }

    return (
        <div className='container'>
            <h2>Reset Password</h2>
            <CInfoBlock type='success' show={resetSucceeded}>
                Password changed successfully. Redirecting to login in {redirectSeconds}s.
            </CInfoBlock>
            <CInfoBlock type='error' show={!!error}>
                {error}
            </CInfoBlock>
            <form onSubmit={handleSubmit} noValidate>
                <CInput
                    value={forgetPasswordData.userId}
                    label='Email'
                    type='text'
                    name='email'
                    fieldKey='userId'
                    onChange={updateForgetPasswordData}
                    disabled={resetSucceeded}
                />
                <div className='auth-action-row'>
                    <CButton
                        type='button'
                        onClick={handleResend}
                        disabled={sendCountdown.isActive || resetSucceeded}
                        size='medium'
                        className='auth-form-button'
                    >
                        Send Code{sendCountdown.isActive && ` (${sendCountdown.secondsLeft}s)`}
                    </CButton>
                </div>
                {
                    searchParams.get('id') && 
                    <div className='auth-section-divider'>
                        <CInput
                            value={forgetPasswordData.code}
                            label='Confirmation Code'
                            type='text'
                            name='confirmationCode'
                            fieldKey='code'
                            onChange={updateForgetPasswordData}
                            disabled={resetSucceeded}
                        />
                        <CInput
                            value={forgetPasswordData.newPassword}
                            label='New Password'
                            type='password'
                            name='newPassword'
                            fieldKey='newPassword'
                            onChange={updateForgetPasswordData}
                            disabled={resetSucceeded}
                        />
                        <div className='auth-action-row'>
                            <CButton type="submit" size='medium' className='auth-form-button' disabled={resetSucceeded}>Reset Password</CButton>
                        </div>
                    </div>
                }
            </form>
        </div>
    )
}

export default ForgetPassword;
