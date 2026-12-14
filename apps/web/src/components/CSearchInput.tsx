import { ChangeEvent, useCallback, useEffect, useState } from "react";
import "./CSearchInput.scss";
import { FaSearch } from "react-icons/fa";

type CSearchInputProps = {
    initialValue?: string;
    placeholder?: string;
    onClick?: (searchText: string) => void;
}

const CSearchInput = ({
    initialValue,
    onClick,
    placeholder = '',
}: CSearchInputProps) => {
    const [searchText, setSearchText] = useState<string>('');
    const handleSearchTextChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
        setSearchText(e.target.value);
    }, [])

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        onClick && onClick(searchText);
    }

    useEffect(() => {
        if (initialValue !== undefined) {
            setSearchText(initialValue);
        }
    }, [initialValue]);

    return (
        <div className="search-input-container">
            <form role="search" onSubmit={(e) => handleSubmit(e)}>
                <input 
                    type="search"
                    aria-label={placeholder || "Search"}
                    name="search-input-input" 
                    className="search-input-input" 
                    value={searchText} 
                    placeholder={placeholder}
                    onChange={handleSearchTextChange} 
                />
                <button className="search-input-button" type="submit" aria-label="Search">
                    <FaSearch />
                </button>
            </form>
        </div>
    )
}

export default CSearchInput;