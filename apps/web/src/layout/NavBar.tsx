import './NavBar.scss';

import { useState } from 'react';
import { FaChevronDown } from 'react-icons/fa';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useMatch, createSearchParams, useSearchParams } from 'react-router-dom';

import logo from '../assets/images/logo.png';
import defaultAvatar from '../assets/images/default-avatar.jpg';
import CImage from '../components/common/CImage';
import CSearchInput from '../components/CSearchInput';
import useClickOutside from '../hooks/useClickOutSide';
import useMessageInbox from '../hooks/useMessageInbox';
import { updateFilter } from '../store/filter/filterSlice';
import { AppDispatch, RootState } from '../store/store';
import { signOut } from '../store/auth/authSlice';
import { clearUserState } from '../store/user/userSlice';

export default function NavBar() {
	const navigate = useNavigate();
	const isCars = useMatch("/cars");
	const dispatch = useDispatch<AppDispatch>();

	const { isAuthenticated, authData } = useSelector((state: RootState) => state.auth);
	const { currentUser } = useSelector((state: RootState) => state.user);
	const { totalUnreadCount } = useMessageInbox({
		enabled: isAuthenticated && !currentUser?.messageNotificationsMuted,
	});
	const { filterData: { keyword } } = useSelector((state: RootState) => state.filter);
	const [searchParams, setSearchParams] = useSearchParams();
	const [isDropDownOpened, setIsDropDownOpened] = useState(false);
	const [isCarsDropDownOpened, setIsCarsDropDownOpened] = useState(false);
	const isAdmin = currentUser?.role === 'admin';
	const dropDownPanelRef = useClickOutside<HTMLDivElement>(() => {
		setIsDropDownOpened(false);
	});
	const carsDropDownRef = useClickOutside<HTMLDivElement>(() => {
		setIsCarsDropDownOpened(false);
	});

	const handleSearchTextChange = (keyword: string) => {
		if (keyword) {
			if (!isCars) {
				navigate({
					pathname: "/cars",
					search: createSearchParams({
						key_word: keyword,
					}).toString(),
				});
			}
			const newParams = new URLSearchParams(searchParams);
			newParams.set('key_word', keyword);
			setSearchParams(newParams);
		}
	}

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
			<div>
				<Link to="/home" className="nav-option nav-logo-option" >
					<CImage src={logo} alt="logo" />
				</Link>
			</div>
			<div className="nav-page-options">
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
				<Link to="/showroom" className="nav-option">Showroom</Link>
				<Link to="/marketplace" className="nav-option">Marketplace</Link>

				{/* <Link to="/login" className="hover:text-blue-400">Login</Link> */}
			</div>
			<div className="nav-search">
				<CSearchInput initialValue={keyword} onClick={(keyword) => handleSearchTextChange(keyword)} placeholder='Search Cars...' />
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
									<li>
										{
											isAuthenticated &&
											<button
												className="drop-down-button"
												onClick={() => handleDropDownButtonClick(() => navigate('/orders'))}>
												Order History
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
