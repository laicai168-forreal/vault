import "../../styles/Settings.scss";

import { useEffect, useRef, useState } from "react";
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
                <div>
                    <TreeExplorer />
                </div>
                <div>
                    <ScrollList />
                </div>
                <div>
                    <AutoCompleteSearchBox />
                </div>
            </div>
        </CContainer>
    );
}


function AutoCompleteSearchBox() {
    const [searchTerm, setSearchTerm] = useState("");
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const handleSearchChange = (text: string) => {
        setSearchTerm(text);
        if (text !== '') {
            setLoading(true);
            searchUsers(text).then(results => {
                setSearchResults(results);
            });
        }
    }

    async function searchUsers(query: string) {
        return new Promise<Array<{ id: number, name: string }>>((resolve, reject) => {
            setTimeout(() => {
                const mockResults = [
                    { id: 1, name: "Alice" },
                    { id: 2, name: "Bob" },
                    { id: 3, name: "Charlie" },
                ].filter(user => user.name.toLowerCase().includes(query.toLowerCase()));
                setLoading(false);
                resolve(mockResults);
            }, 1000)
        })
    }

    return (
        <div>
            <input
                type="text"
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search..."
            />
            {
                loading && <span>Loading...</span>
            }
            <ul>
                {
                    searchResults.map(user => (
                        <li key={user.id}>{user.name}</li>
                    ))
                }
            </ul>
        </div>
    )
}

type Item = {
    id: string;
    name: string;
    price: number;
}

function ScrollList() {
    const [items, setItems] = useState<Item[]>([])
    const [loading, setLoading] = useState<boolean>(false);
    const page = useRef(0);
    const hasMore = useRef<boolean>(false);
    useEffect(() => {
        requestList();
    }, []);

    const requestList = () => {
        if (!loading) {
            setLoading(true);
            fetchProducts(page.current)
                .then(result => {
                    hasMore.current = result.hasMore;
                    page.current = page.current + 1;
                    setItems(prev => [...prev, ...result.items]);
                })
                .catch(err => {
                    console.log(err);
                    //logger.log(err);
                })
                .finally(() => {
                    setLoading(false);
                })
        }
    }

    const handleScroll = (t: EventTarget & HTMLDivElement) => {
        const { scrollTop, scrollHeight, clientHeight } = t;
        console.log(scrollTop, scrollHeight, clientHeight, hasMore)

        if (scrollHeight - scrollTop === clientHeight && hasMore.current && !loading) {
            requestList();
        }
    }

    return (
        <div style={{
            height: 1000,
            overflowY: 'scroll'
        }}
            onScroll={(e) => handleScroll(e.currentTarget)}
        >
            {
                items.map(i => (
                    <div
                        key={i.id}
                        style={{
                            border: "1px solid #000"
                        }}
                    >
                        <div style={{
                            height: 300
                        }}>image</div>
                        <div>{i.name}</div>
                        <div>$ {i.price}</div>
                    </div>
                ))
            }
            {
                loading && <div>Loading...</div>
            }
        </div>
    )
}

async function fetchProducts(page: number): Promise<{
    items: Item[];
    hasMore: boolean;
}> {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve(
                {
                    items: [
                        {
                            id: `${page}-1`,
                            name: `page: ${page} something 123`,
                            price: (Math.random() * 10),
                        },
                        {
                            id: `${page}-2`,
                            name: `page: ${page} something 234`,
                            price: (Math.random() * 10),
                        },
                        {
                            id: `${page}-3`,
                            name: `page: ${page} something 342`,
                            price: (Math.random() * 10),
                        },
                        {
                            id: `${page}-4`,
                            name: `page: ${page} something 5453`,
                            price: (Math.random() * 10),
                        },
                        {
                            id: `${page}-5`,
                            name: `page: ${page} something 666`,
                            price: (Math.random() * 10),
                        },
                        {
                            id: `${page}-6`,
                            name: `page: ${page} something 6765`,
                            price: (Math.random() * 10),
                        },
                        {
                            id: `${page}-7`,
                            name: `page: ${page} something 768`,
                            price: (Math.random() * 10),
                        },
                        {
                            id: `${page}-8`,
                            name: `page: ${page} something 2423`,
                            price: (Math.random() * 10),
                        },
                        {
                            id: `${page}-9`,
                            name: `page: ${page} something 754`,
                            price: (Math.random() * 10),
                        },
                        {
                            id: `${page}-10`,
                            name: `page: ${page} something 9790`,
                            price: (Math.random() * 10),
                        },
                    ],
                    hasMore: page < 3
                }
            )
        }, 1000)
    })
}

type TreeNode = {
    id: string;
    name: string;
    type: "file" | "folder";
    children?: TreeNode[];
    show?: boolean;
};

const data: TreeNode[] = [
    {
        id: "1",
        name: "src",
        type: "folder",
        children: [
            {
                id: "2",
                name: "components",
                type: "folder",
                children: [
                    { id: "3", name: "Button.tsx", type: "file" },
                    { id: "4", name: "Modal.tsx", type: "file" },
                ],
            },
            { id: "5", name: "App.tsx", type: "file" },
        ],
    },
];

const TreeExplorer = () => {
    const [list, setList] = useState<TreeNode[]>(data);

    const expand = (id: string) => {
        if (id) {
            const newList = [];
            for (let l of list) {
                const newItem = search(id, l);
                if (newItem)
                    newList.push(newItem);
            }
            setList(newList)
        }
    }

    const search = (id: string, node: TreeNode): TreeNode | undefined => {
        if (node) {
            if (node.id === id) {
                return { ...node, show: true }
            } else {
                const { children } = node;
                const newChildren = [];
                if (children) {
                    for (let c of children) {
                        const newItem = search(id, c);
                        if (newItem) newChildren.push(newItem);
                    }
                }
                return { ...node, children: newChildren };
            }
        }
    }

    const renderList = (list: TreeNode[]) => {
        return (
            <ul>
                {
                    list.map(l => (
                        <li key={l.id} onClick={() => !l.show && expand(l.id)}>
                            {l.type}: {l.name}
                            {
                                l.show && renderList(l.children || [])
                            }
                        </li>
                    ))
                }
            </ul>
        )
    }

    return (
        <div>
            {renderList(list)}
        </div>
    )
}

function debounce(cb: any, delay: number) {
    let timer: any;

    // this here is not a param, it is here to type the "this" term, when called, this position will be ignored
    function debounced(this: any, ...args: any[]) {
        if (timer) clearTimeout(timer);
        const context = this;

        timer = setTimeout(() => {
            // use context to store this from the invocation of the creator function, so after a delay we don't lose the context
            cb.apply(context, args);
        }, delay);
    }

    debounced.cancel = () => {
        clearTimeout(timer);
    }

    return debounced;
}

function throttle(fn: any, delay: number) {
    let blocked = false;

    function throttled(this: any, ...args: any[]) {
        if (blocked) return;
        blocked = true;
        fn.apply(this, args);

        setTimeout(() => {
            blocked = false;
        }, delay);
    }

    return throttled;
}
const input = {
    a: 1,
    b: {
        c: 2,
        d: {
            e: 3
        }
    }
};
/**
{
  "a": 1,
  "b.c": 2,
  "b.d.e": 3
}
 */

function flattenObject(obj: Record<string, any>): Record<string, any> {
    let result: Record<string, any> = {};

    function search(cur: any, path: string[]) {
        // for (let key of Object.keys(obj)) {
        //     if (typeof obj[key] === 'string') {
        //         const newPath = [...path, key];
        //         result[newPath.join('.')] = obj[key];
        //     }
        //     search(obj[key], [...path, key]);
        // }
        for (const key of Object.keys(cur)) {
            const value = cur[key];
            const newPath = [...path, key];

            if (
                value !== null &&
                typeof value === "object" &&
                !Array.isArray(value)
            ) {
                search(value, newPath);
            } else {
                result[newPath.join(".")] = value;
            }
        }
    }

    search(obj, []);

    return result;
}

const users = [
    { name: "John", age: 20 },
    { name: "Jane", age: 20 },
    { name: "Tom", age: 30 }
];
/**{
    "20": [
        { name: "John", age: 20 },
        { name: "Jane", age: 20 }
    ],
    "30": [
        { name: "Tom", age: 30 }
    ]
} */

function groupBy<T>(
    items: T[],
    keySelector: (item: T) => string
): Record<string, T[]> {
    const result: Record<string, T[]> = {};
    for (const u of items) {
        const key = keySelector(u);
        const cur = result[key];

        result[key] = cur ? [...cur, {...u}] : [{...u}];
    }

    return result;
}

function groupByReduceVer<T>(
    items: T[],
    keySelector: (item: T) => string
): Record<string, T[]> {
    return items.reduce((acc, item) => {
        const key = keySelector(item);
        let cur = acc[key];
        cur = cur ? [...cur, { ...item }] : [{ ...item }];
        return {...acc, [key]: cur}
    }, {} as Record<string, T[]>)
}

groupBy(users, user => String(user.age));
