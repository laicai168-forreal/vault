import RouteObservations from "../observability/RouteObservations";
import { Outlet, Link, useNavigate } from "react-router-dom";
import NavBar from "./NavBar";
import MessagingLauncher from "../components/MessagingLauncher";
import MessagingSocketBridge from "../components/MessagingSocketBridge";
import { useSelector } from "react-redux";
import { RootState } from "../store/store";
import { useEffect } from "react";
import "./ProtectedLayout.scss";
import {Dialog,DialogTitle,DialogContent,DialogActions,Button} from '@mui/material';
import {useDispatch} from 'react-redux';
import {hideLoginModal} from '../store/auth/authSlice';
import Login from './auth/Login';


export default function ProtectedLayout() {
	const { showLoginModal,loginReturnTo } = useSelector((state: RootState) => state.auth);
	const dispatch=useDispatch();
	const navigate = useNavigate();

	function finishLogin(){const path=loginReturnTo;dispatch(hideLoginModal());if(path && /^\/(?![\/\\])/.test(path))navigate(path);}

	return (
		<div className="layout-wrapper">
			<RouteObservations />
			<NavBar />
            <Dialog open={!!showLoginModal} onClose={()=>dispatch(hideLoginModal())} fullWidth maxWidth="sm" aria-labelledby="floating-login-title">
                <DialogTitle id="floating-login-title">Sign in to continue</DialogTitle>
                <DialogContent><Login embedded onAuthenticated={finishLogin}/></DialogContent>
                <DialogActions><Button onClick={()=>dispatch(hideLoginModal())}>Close</Button></DialogActions>
            </Dialog>
			{process.env.REACT_APP_PRELAUNCH_TEST_PAYMENTS === 'true' && <div className="prelaunch-notice" role="status">Prelaunch rehearsal · Test payments only. No real charge or shipment.</div>}
			<MessagingSocketBridge />
			<main className="content-container p-4">
				<Outlet />
			</main>
			<footer className="app-footer">
				<p>Garajoy · Your storefront for new and preowned finds.</p>
                <p>0% Garajoy platform fee. Payment processing and delivery costs may apply.</p>
				<p><a href="/diecast-canada">Diecast cars in Canada</a></p>
				<p><Link to="/how-it-works">Buying &amp; shipping guide</Link> · <Link to="/purchases">Orders &amp; quotes</Link></p>
			<small>Approximate postal areas: <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></small>
			</footer>
			<MessagingLauncher />
		</div>
	);
}
