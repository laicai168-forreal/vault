import React, { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import '../../styles/CreateAccount.scss';
import useAppDispatch from '../../hooks/useAppDispatch';
import { createSearchParams, useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import CInput from '../../components/common/CInput';
import CButton from '../../components/common/CButton';

import CInfoBlock from '../../components/common/CInfoBlock';
import CLink from '../../components/common/CLink';
import { clearAuthError, signUp } from '../../store/auth/authSlice';
import { phoneCountryCodes } from '../../constants/phoneCountryCodes';
import { RootState } from '../../store/store';
import { clearUserError } from '../../store/user/userSlice';

type FieldErrors = {
    email?: string;
    phoneLocalNumber?: string;
    password?: string;
    confirmPassword?: string;
    displayedName?: string;
};

const CreateAccount = () => {
    const defaultSignUpData = {
        userId: '',
        displayedName: '',
        password: '',
        confirmPassword: '',
        email: '',
        phoneCountryCode: '+1',
        phoneLocalNumber: '',
    }

    const [signUpData, updateSignUpData] = useReducer((prev, next) => {
        return { ...prev, ...next }
    }, defaultSignUpData);
    const [formErrors, setFormErrors] = useState<string[]>([]);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [hasSubmitted, setHasSubmitted] = useState(false);

    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { error: authError, loading } = useSelector((state: RootState) => state.auth);

    useEffect(() => {
        dispatch(clearAuthError());
        dispatch(clearUserError());
    }, [dispatch]);

    const normalizedPhone = useMemo(() => {
        const digitsOnly = signUpData.phoneLocalNumber.replace(/\D/g, '');

        if (!digitsOnly) {
            return '';
        }

        return `${signUpData.phoneCountryCode}${digitsOnly}`;
    }, [signUpData.phoneCountryCode, signUpData.phoneLocalNumber]);

    const validate = useCallback(() => {
        const {
            email,
            password,
            confirmPassword,
            displayedName,
            phoneLocalNumber,
        } = signUpData;

        const errors: string[] = [];
        const fieldErrors: FieldErrors = {};
        const trimmedEmail = email.trim();
        const trimmedDisplayedName = displayedName.trim();
        const cleanPhoneDigits = phoneLocalNumber.replace(/\D/g, '');

        if (!trimmedEmail) {
            errors.push("Email is required");
            fieldErrors.email = 'Email is required.';
        }
        if (!cleanPhoneDigits) {
            errors.push("Phone number is required");
            fieldErrors.phoneLocalNumber = 'Phone number is required.';
        }
        if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            errors.push("Please enter the correct email format");
            fieldErrors.email = 'Please enter a valid email address.';
        }
        if (cleanPhoneDigits && (cleanPhoneDigits.length < 6 || cleanPhoneDigits.length > 15)) {
            errors.push("Please enter a valid phone number without the country code");
            fieldErrors.phoneLocalNumber = 'Please enter a valid phone number without the country code.';
        }
        if (!password.trim()) {
            errors.push("Password is required");
            fieldErrors.password = 'Password is required.';
        } else if (password.length < 8) {
            errors.push("Password should be more than 8 chars");
            fieldErrors.password = 'Password should be at least 8 characters.';
        }
        if (!confirmPassword.trim()) {
            errors.push("Please enter to confirm your password");
            fieldErrors.confirmPassword = 'Please confirm your password.';
        } else if (password && confirmPassword && password !== confirmPassword) {
            errors.push("Password should match");
            fieldErrors.confirmPassword = 'Passwords do not match.';
        }
        if (!trimmedDisplayedName) {
            errors.push("Displayed name is required");
            fieldErrors.displayedName = 'Displayed name is required.';
        }
        return {
            errors,
            fieldErrors,
        };
    }, [signUpData]);

    const { fieldErrors } = useMemo(() => validate(), [validate]);

    const handleSubmit = useCallback((e: React.FormEvent) => {
        e.preventDefault();
        setHasSubmitted(true);
        const { errors } = validate();
        setFormErrors(errors);
        if (errors.length) return;

        dispatch(signUp({
            email: signUpData.email.trim() || undefined,
            phone: normalizedPhone || undefined,
            password: signUpData.password,
            confirmPassword: signUpData.confirmPassword,
            displayedName: signUpData.displayedName.trim(),
        }))
            .unwrap()
            .then(
                () => {
                    navigate({
                        pathname: "/confirm_registration",
                        search: createSearchParams({
                            username: signUpData.email.trim() || normalizedPhone,
                        }).toString(),
                    });
                }
            )
            .catch(
                (error) => {
                    const errorMessage = error?.message || 'Sign up failed';
                    if (error?.name === 'UsernameExistsException') {
                        setFormErrors(['An account with this email already exists. Try signing in instead.']);
                        return;
                    }
                    setFormErrors([errorMessage]);
                }
            )
    }, [dispatch, navigate, normalizedPhone, signUpData, validate]);

    const handlePhoneNumberChange = useCallback((value: Record<string, string> | string) => {
        const nextValue = typeof value === 'string' ? value : value.phoneLocalNumber ?? '';
        updateSignUpData({
            phoneLocalNumber: nextValue.replace(/[^\d\s\-()]/g, ''),
        });
    }, []);

    const visibleFieldErrors = hasSubmitted ? fieldErrors : {};
    const passwordMismatch = !!signUpData.password && !!signUpData.confirmPassword && signUpData.password !== signUpData.confirmPassword;
    const passwordMatched = !!signUpData.password && !!signUpData.confirmPassword && signUpData.password === signUpData.confirmPassword;

    return (
        <div className='container'>
            <CInfoBlock type='error' show={!!formErrors.length || !!authError}>
                {
                    formErrors.map((error) => (
                        <p key={error}>{error}</p>
                    ))
                }
                {!formErrors.length && authError ? <p>{authError}</p> : null}
            </CInfoBlock>
            <form onSubmit={handleSubmit} noValidate>
                <p className='form-required-note'>Fields marked with * are required. For now, you will use email as your login ID.</p>
                <CInput
                    value={signUpData.email}
                    label='Email'
                    type='email'
                    name='email'
                    fieldKey='email'
                    onChange={updateSignUpData}
                    placeholder='name@example.com'
                    required
                    error={visibleFieldErrors.email}
                />
                <div className='form-row'>
                    <div className='form-label-wrap'>
                        <label className='form-label'>Phone Number <span className='form-label-required'>*</span></label>
                        <p className='form-label-tip'>Choose the country code, then enter the rest of the number without the leading +.</p>
                    </div>
                    <div className='phone-input-row'>
                        <select
                            className='form-input phone-country-select'
                            value={signUpData.phoneCountryCode}
                            onChange={(e) => updateSignUpData({ phoneCountryCode: e.target.value })}
                            aria-label='Country code'
                        >
                            {phoneCountryCodes.map((country) => (
                                <option key={`${country.code}-${country.dialCode}`} value={country.dialCode}>
                                    {country.label}
                                </option>
                            ))}
                        </select>
                        <CInput
                            value={signUpData.phoneLocalNumber}
                            type='tel'
                            name='phoneLocalNumber'
                            fieldKey='phoneLocalNumber'
                            onChange={handlePhoneNumberChange}
                            placeholder='Local phone number'
                            inputMode='numeric'
                            error={visibleFieldErrors.phoneLocalNumber}
                        />
                    </div>
                </div>
                <CInput
                    value={signUpData.password}
                    label='Password'
                    type={showPassword ? 'text' : 'password'}
                    name='password'
                    fieldKey='password'
                    onChange={updateSignUpData}
                    required
                    error={visibleFieldErrors.password}
                />
                <div className='password-toggle-row'>
                    <button
                        type='button'
                        className='password-toggle-button'
                        onClick={() => setShowPassword((prev) => !prev)}
                    >
                        {showPassword ? 'Hide password' : 'View password'}
                    </button>
                </div>
                <CInput
                    value={signUpData.confirmPassword}
                    label='Confirm Password'
                    type={showConfirmPassword ? 'text' : 'password'}
                    name='confirmPassword'
                    fieldKey='confirmPassword'
                    onChange={updateSignUpData}
                    required
                    error={visibleFieldErrors.confirmPassword}
                />
                <div className='password-toggle-row'>
                    <button
                        type='button'
                        className='password-toggle-button'
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                    >
                        {showConfirmPassword ? 'Hide confirm password' : 'View confirm password'}
                    </button>
                </div>
                {
                    passwordMismatch && !visibleFieldErrors.confirmPassword ? (
                        <p className='form-help-text form-help-text-error'>Passwords do not match yet.</p>
                    ) : null
                }
                {
                    passwordMatched ? (
                        <p className='form-help-text form-help-text-success'>Passwords match.</p>
                    ) : null
                }
                <CInput
                    value={signUpData.displayedName}
                    label='Displayed Name'
                    tip='Displayed name is the nickname visible for other users.'
                    type='text'
                    name='displayedName'
                    fieldKey='displayedName'
                    onChange={updateSignUpData}
                    required
                    error={visibleFieldErrors.displayedName}
                />
                <div className='auth-action-row'>
                    <CButton type='submit' size='medium' className='auth-form-button' loading={loading}>Submit</CButton>
                    <CLink href='/login' className='auth-secondary-link'>Login</CLink>
                </div>
            </form>
        </div>
    )
}

export default CreateAccount;
