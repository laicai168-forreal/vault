import { createBrowserRouter } from "react-router-dom";
import Home from "../layout/pages/Home";
import Settings from "../layout/pages/Settings";
import Account from "../layout/pages/Account";
import Login from "../layout/auth/Login";
import ProtectedLayout from "../layout/ProtectedLayout";
import CreateAccount from "../layout/auth/CreateAccount";
import ConfirmRegitstration from "../layout/auth/ConfirmRegitstration";
import Brands from "../layout/pages/Brands";
import Cars from "../layout/pages/Cars";
import CarDetail from "../layout/pages/CarDetail";
import CarEditor from "../layout/pages/CarEditor";
import AdditionalDataHelper from "../layout/pages/AdditionalDataHelper";
import ForgetPassword from "../layout/auth/ForgetPassword";
import CollectionsList from "../layout/pages/user/CollectionsList";
import MGTCrawlHelper from "../layout/pages/crawler/MGTCrawlHelper";
import Crawlers from "../layout/pages/crawler/Crawlers";
import TWCrawlHelper from "../layout/pages/crawler/TWCrawlHelper";
import InnoCrawlHelper from "../layout/pages/crawler/InnoCrawlHelper";
import PopraceCrawlHelper from "../layout/pages/crawler/PopraceCrawlHelper";
import HotWheelsCrawlHelper from "../layout/pages/crawler/HotWheelsCrawlHelper";
import CollectionDetail from "../layout/pages/user/CollectionDetail";
import UserHome from "../layout/pages/user/UserHome";
import UserConnections from "../layout/pages/user/UserConnections";
import UserCollectionsPage from "../layout/pages/user/UserCollectionsPage";
import UserShowroomPostsPage from "../layout/pages/user/UserShowroomPostsPage";
import UserReviewsPage from "../layout/pages/user/UserReviewsPage";
import OrderHistory from "../layout/pages/user/OrderHistory";
import MessageCenter from "../layout/pages/user/MessageCenter";
import ShowroomFeed from "../layout/pages/showroom/ShowroomFeed";
import ShowroomCreate from "../layout/pages/showroom/ShowroomCreate";
import ShowroomDetail from "../layout/pages/showroom/ShowroomDetail";
import Marketplace from "../layout/pages/showroom/Marketplace";
import AdminCars from "../layout/pages/admin/AdminCars";
import AdminCarRequests from "../layout/pages/admin/AdminCarRequests";
import AdminCarRequestReview from "../layout/pages/admin/AdminCarRequestReview";
import AdminUserRoles from "../layout/pages/admin/AdminUserRoles";
import AdminHotWheelsStaging from "../layout/pages/admin/AdminHotWheelsStaging";
import AdminHotWheelsStagingDetail from "../layout/pages/admin/AdminHotWheelsStagingDetail";
import AdminHotWheelsStagingJob from "../layout/pages/admin/AdminHotWheelsStagingJob";
import CarChangeRequests from "../layout/pages/user/CarChangeRequests";
import GeneralError from "../layout/pages/GeneralError";

const router = createBrowserRouter([
  {
    path: "/",
    element: <ProtectedLayout />,
    errorElement: <GeneralError />,
    children: [
      { index: true, element: <Home /> },
      { path: "login", element: <Login /> },
      { path: "register", element: <CreateAccount /> },
      { path: "confirm_registration", element: <ConfirmRegitstration /> },
      { path: "forget_password", element: <ForgetPassword /> },
      { path: "home", element: <Home /> },
      { path: "cars", element: <Cars /> },
      { path: "cars/edit", element: <CarEditor /> },
      { path: "cars/requests", element: <CarChangeRequests /> },
      { path: "admin/cars", element: <AdminCars /> },
      { path: "admin/users", element: <AdminUserRoles /> },
      { path: "admin/car-requests", element: <AdminCarRequests /> },
      { path: "admin/car-requests/review", element: <AdminCarRequestReview /> },
      { path: "admin/hot-wheels-staging", element: <AdminHotWheelsStaging /> },
      { path: "admin/hot-wheels-staging/job/:jobId", element: <AdminHotWheelsStagingJob /> },
      { path: "admin/hot-wheels-staging/:itemId", element: <AdminHotWheelsStagingDetail /> },
      { path: "car_detail", element: <CarDetail /> },
      { path: "brands", element: <Brands /> },
      { path: "settings", element: <Settings /> },
      { path: "account", element: <Account /> },
      { path: "collection_list", element: <CollectionsList /> },
      { path: "collection_detail", element: <CollectionDetail /> },
      { path: "users/:userId", element: <UserHome /> },
      { path: "users/:userId/collections", element: <UserCollectionsPage /> },
      { path: "users/:userId/posts", element: <UserShowroomPostsPage /> },
      { path: "users/:userId/reviews", element: <UserReviewsPage /> },
      { path: "users/:userId/network", element: <UserConnections /> },
      { path: "orders", element: <OrderHistory /> },
      { path: "messages", element: <MessageCenter /> },
      { path: "showroom", element: <ShowroomFeed /> },
      { path: "marketplace", element: <Marketplace /> },
      { path: "showroom/create", element: <ShowroomCreate /> },
      { path: "showroom/:postId/edit", element: <ShowroomCreate /> },
      { path: "showroom/:postId", element: <ShowroomDetail /> },
      { path: "crawlers", element: <Crawlers /> },
      { path: "crawlers/mini_gt", element: <MGTCrawlHelper /> },
      { path: "crawlers/tarmac", element: <TWCrawlHelper /> },
      { path: "crawlers/inno", element: <InnoCrawlHelper /> },
      { path: "crawlers/pop_race", element: <PopraceCrawlHelper /> },
      { path: "crawlers/hot_wheels", element: <HotWheelsCrawlHelper /> },
      { path: "additional_data", element: <AdditionalDataHelper /> },
    ],
  },
]);

export default router;
