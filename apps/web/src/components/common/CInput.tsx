import './Cinput.scss';

type CInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'onKeyDown'> & {
    value?: string;
    label?: string;
    tip?: string;
    error?: string;
    name?: string;
    type?: React.HTMLInputTypeAttribute | undefined;
    fieldKey?: string | undefined;
    onChange?: (inValue: Record<string, string> | string) => void;
    multiline?: boolean;
    rows?: number;
    onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
    inputRef?: React.Ref<HTMLInputElement | HTMLTextAreaElement>;
}

const CInput = ({
    value,
    label,
    tip,
    error,
    type,
    name,
    fieldKey,
    placeholder,
    onChange = () => { },
    multiline = false,
    rows = 4,
    disabled,
    required,
    onKeyDown,
    inputRef,
    maxLength,
    ...rest
}: CInputProps) => {
    return (
        <div className="form-row">
            {label ? (
                <div className="form-label-wrap">
                    <label className="form-label">
                        {label}
                        {required ? <span className="form-label-required"> *</span> : null}
                    </label>
                    {tip ? <p className="form-label-tip">{tip}</p> : null}
                </div>
            ) : null}
            {
                multiline ? (
                <textarea
                    ref={inputRef as React.Ref<HTMLTextAreaElement> | undefined}
                    className={`form-input form-textarea ${error ? 'form-input-error' : ''}`}
                    name={name}
                    value={value}
                    rows={rows}
                    placeholder={placeholder}
                    disabled={disabled}
                    required={required}
                    maxLength={maxLength}
                    onKeyDown={onKeyDown as React.KeyboardEventHandler<HTMLTextAreaElement> | undefined}
                    onChange={e => onChange(fieldKey ? { [fieldKey]: e.target.value } : e.target.value)}
                    />
                ) : (
                    <input
                        ref={inputRef as React.Ref<HTMLInputElement> | undefined}
                        className={`form-input ${error ? 'form-input-error' : ''}`}
                        type={type}
                        name={name}
                        value={value}
                        placeholder={placeholder}
                        disabled={disabled}
                        required={required}
                        onKeyDown={onKeyDown as React.KeyboardEventHandler<HTMLInputElement> | undefined}
                        onChange={e => onChange(fieldKey ? { [fieldKey]: e.target.value } : e.target.value)}
                        {...rest}
                    />
                )
            }
            {error ? <p className="form-field-error">{error}</p> : null}
        </div>
    )
}

export default CInput;
