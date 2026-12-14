import { useCart } from "../shopping/cart";
import './NavBar.scss';

import { useState } from 'react';
import { FaChevronDown } from 'react-icons/fa';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useMatch, useSearchParams } from 'react-router-dom';

import logo from '../assets/brand/garajoy-dark.svg';
import defaultAvatar from '../assets/images/default-avatar.jpg';
import CImage from '../components/common/CImage';
import CSearchInput from '../components/CSearchInput';
import useClickOutside from '../hooks/useClickOutSide';
import useMessageInbox from '../hooks/useMessageInbox';
import { AppDispatch, RootState } from '../store/store';
import { signOut } from '../store/auth/authSlice';
import { clearUserState } from '../store/user/userSlice';

export default function NavBar() {
	const navigate = useNavigate();
	const cartIds = useCart();
	const isMarketplace = useMatch("/marketplace");
	const dispatch = useDispatch<AppDispatch>();

	const { isAuthenticated, authData } = useSelector((state: RootState) => state.auth);
	const { currentUser } = useSelector((state: RootState) => state.user);
	const { totalUnreadCount } = useMessageInbox({
		enabled: isAuthenticated && !currentUser?.messageNotificationsMuted,
	});
	const [searchParams] = useSearchParams();
	const keyword = isMarketplace ? searchParams.get("keyword") || "" : "";
	const [isDropDownOpened, setIsDropDownOpened] = useState(false);
	const [isCarsDropDownOpened, setIsCarsDropDownOpened] = useState(false);
	const isAdmin = currentUser?.role === 'admin';
	const dropDownPanelRef = useClickOutside<HTMLDivElement>(() => {
		setIsDropDownOpened(false);
	});
	const carsDropDownRef = useClickOutside<HTMLDivElement>(() => {
		setIsCarsDropDownOpened(false);
	});

	const handleSearchTextChange = (value: string) => {
		const next = new URLSearchParams(isMarketplace ? searchParams : undefined);
		const itemKeyword = value.trim();
		if (itemKeyword) next.set("keyword", itemKeyword);
		else next.delete("keyword");
		navigate({ pathname: "/marketplace", search: next.toString() });
	};

	const handleLogout = () => {
		dispatch(signOut({ userId: authData?.userData['cognito:username'] }))
			.then(() => {
				localStorage.removeItem("@malo_auth");
				dispatch(clearUserState());
				navigate({
					pathname: "/login",
				});
			});
	};

	const handleDropDownButtonClick = (cb: () => void) => {
		cb();
		setIsDropDownOpened(false);
	}

	return (
		<nav className="nav">
			<div className="nav-brand">
				<Link to="/marketplace" className="nav-option nav-logo-option" aria-label="Garajoy home">
					<CImage src={logo} alt="Garajoy raccoon logo" objectFit="contain" />
				</Link><span className="nav-beta">Beta</span>
			</div>
			<div className="nav-page-options">
				<Link to="/marketplace" className="nav-option">Marketplace</Link>
				<Link to="/showroom" className="nav-option">Showroom</Link>
				<div className="nav-inline-drop-down" ref={carsDropDownRef}>
					<button className="nav-option nav-button" onClick={() => setIsCarsDropDownOpened(!isCarsDropDownOpened)}>
						Cars
						<FaChevronDown size={10} />
					</button>
					<div className={`drop-down-panel nav-inline-panel${isCarsDropDownOpened ? '' : ' drop-down-panel-closed'}`}>
						{
							isCarsDropDownOpened &&
							<div>
								<ul>
									<li>
										<button
											className="drop-down-button"
											onClick={() => {
												setIsCarsDropDownOpened(false);
												navigate('/cars');
											}}
										>
											All Cars
										</button>
									</li>
									<li>
										<button
											className="drop-down-button"
											onClick={() => {
												setIsCarsDropDownOpened(false);
												navigate('/brands');
											}}
										>
											All Brands
										</button>
									</li>
								</ul>
							</div>
						}
					</div>
				</div>
				<Link to="/cart" className="nav-option nav-cart-link">Cart <span className="nav-cart-count">{cartIds.length}</span></Link>

				{/* <Link to="/login" className="hover:text-blue-400">Login</Link> */}
			</div>
			<div className="nav-search">
				<CSearchInput initialValue={keyword} onClick={(keyword) => handleSearchTextChange(keyword)} placeholder='Search items…' />
			</div>
			<div className="nav-drop-down" ref={dropDownPanelRef}>
				<button className="nav-option nav-button" onClick={() => setIsDropDownOpened(!isDropDownOpened)}>
					<span className="nav-avatar-frame">
						<img
							className="nav-avatar-image"
							src={currentUser?.profileImageUrl || defaultAvatar}
							alt={currentUser?.username ? `${currentUser.username} profile` : 'Profile'}
						/>
					</span>
					<FaChevronDown size={10} />
				</button>
				<div className={`drop-down-panel${isDropDownOpened ? '' : ' drop-down-panel-closed'}`}>
					{
						isDropDownOpened &&
						<div>
							<ul>
								{
									!isAuthenticated &&
									<li>
										<button
											className="drop-down-button"
											onClick={
												() => handleDropDownButtonClick(() => navigate('/login'))
											}
										>
											Log in
										</button>
									</li>
								}

								<li>
									{
										!isAuthenticated &&
										<button
											className="drop-down-button"
											onClick={
												() => handleDropDownButtonClick(() => navigate('/register'))
											}
										>
											Create an account
										</button>
									}

								</li>
								<li>
									{
										isAuthenticated && currentUser?.id &&
										<button
											className="drop-down-button"
											onClick={() => handleDropDownButtonClick(() => navigate(`/users/${currentUser?.id}`))}>
											My Home Page
										</button>
									}
								</li>
								<li>
									{
										isAuthenticated &&
										<button
											className="drop-down-button"
											onClick={() => handleDropDownButtonClick(() => navigate('/collection_list'))}>
											My Collections
										</button>
									}
								</li>
								<li>
									{
										isAuthenticated &&
										<button
											className="drop-down-button nav-drop-down-button-inline"
											onClick={() => handleDropDownButtonClick(() => navigate('/messages'))}>
												Messages
												{!!totalUnreadCount && <span className="nav-message-badge">{totalUnreadCount}</span>}
											</button>
										}
									</li>
									{isAuthenticated && <li><button className="drop-down-button" onClick={() => handleDropDownButtonClick(() => navigate('/saved-items'))}>Saved items</button></li>}
                                {isAuthenticated && <li><button className="drop-down-button" onClick={() => handleDropDownButtonClick(() => navigate('/purchases'))}>Orders &amp; Quotes</button></li>}
									{isAuthenticated && <li><button className="drop-down-button" onClick={() => handleDropDownButtonClick(() => navigate('/seller-setup'))}>Seller Setup</button></li>}
                                {isAuthenticated&&isAdmin&&<li><button className="drop-down-button" onClick={()=>handleDropDownButtonClick(()=>navigate('/admin/dashboard'))}>Production dashboard</button></li>}
                                {isAuthenticated&&isAdmin&&<li><button className="drop-down-button" onClick={()=>handleDropDownButtonClick(()=>navigate('/order-reports'))}>Order concerns</button></li>}
                                {isAuthenticated&&isAdmin&&<li><button className="drop-down-button" onClick={()=>handleDropDownButtonClick(()=>navigate('/feedback/review'))}>Feedback inbox</button></li>}
                                {isAuthenticated && <li><button className="drop-down-button" onClick={() => handleDropDownButtonClick(() => navigate(isAdmin?'/sales?scope=platform':'/sales'))}>{isAdmin?'Business sales':'My sales'}</button></li>}
                                <li>
										{
											isAuthenticated &&
											<button
												className="drop-down-button"
												onClick={() => handleDropDownButtonClick(() => navigate('/orders'))}>
												Transaction Chats
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated &&
											<button
											className="drop-down-button"
											onClick={() => handleDropDownButtonClick(() => navigate('/showroom/create'))}>
												Create Showroom Post
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated &&
											<button
											className="drop-down-button"
											onClick={() => handleDropDownButtonClick(() => navigate('/account'))}>
												My Profile
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated &&
											<button
											className="drop-down-button"
											onClick={() => handleDropDownButtonClick(() => navigate('/settings'))}>
												Settings
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated && isAdmin &&
											<button
												className="drop-down-button"
												onClick={() => handleDropDownButtonClick(() => navigate('/admin/car-requests'))}>
												Review Suggestions
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated && isAdmin &&
											<button
												className="drop-down-button"
												onClick={() => handleDropDownButtonClick(() => navigate('/admin/cars'))}>
												Admin Maintenance
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated && isAdmin &&
											<button
												className="drop-down-button"
												onClick={() => handleDropDownButtonClick(() => navigate('/admin/cars/ai-cleanup'))}>
												AI Cleanup
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated && isAdmin &&
											<button
												className="drop-down-button"
												onClick={() => handleDropDownButtonClick(() => navigate('/admin/hot-wheels-staging'))}>
												Hot Wheels Staging
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated && isAdmin &&
											<button
												className="drop-down-button"
												onClick={() => handleDropDownButtonClick(() => navigate('/crawlers'))}>
												Crawler Tools
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated && isAdmin &&
											<button
												className="drop-down-button"
												onClick={() => handleDropDownButtonClick(() => navigate('/admin/users'))}>
												User Roles
											</button>
										}
									</li>
									<li>
										{
											isAuthenticated &&
											<button
												className="drop-down-button"
												onClick={() => handleDropDownButtonClick(() => handleLogout())}>
											Log out
										</button>
									}
								</li>
							</ul>
						</div>
					}
				</div>
			</div>
		</nav>
	);
}
