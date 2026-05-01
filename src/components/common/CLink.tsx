import "./CLink.scss";

type CLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement>;

const CLink = (props: CLinkProps) => {
    const {
        children,
        className,
    } = props
    return <a {...props} className={`c-link ${className || ''}`.trim()}>
        {children}
    </a>
}

export default CLink;
