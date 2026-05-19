import { ClipLoader } from 'react-spinners';
import './CButton.scss'

type CButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
    theme?: 'mono' | 'outline-primary' | 'text-only' | 'icon-only' | 'warn';
    loading?: boolean;
    size?: 'small' | 'medium' | 'large';
};

const CButton = ({
    className,
    type,
    title,
    children,
    theme,
    loading,
    size = 'medium',
    disabled,
    onClick
}: CButtonProps) => {
    return (
        <button
            className={
                `default-button 
                ${className || ''}
                ${theme === 'mono' ? 'mono' : ''}
                ${theme === 'outline-primary' ? 'outline-primary' : ''}
                ${theme === 'text-only' ? 'text-only' : ''}
                ${theme === 'icon-only' ? 'icon-only' : ''}
                ${theme === 'warn' ? 'warn' : ''}
                ${size === 'small' ? 'size-small' : ''}
                ${size === 'large' ? 'size-large' : ''}`
            }
            title={title}
            onClick={onClick}
            type={type}
            disabled={disabled}
        >
            <div className={`c-button-content ${loading ? 'c-button-loading' : ''}`}>{children}</div>
            {
                loading &&
                <div className='c-button-spinner'>
                    <ClipLoader
                        loading={loading}
                        color="#000"
                        size='0.5rem'
                        aria-label="Loading Spinner"
                        data-testid="loader"
                    />
                </div>
            }

        </button>
    )
}

export default CButton;
