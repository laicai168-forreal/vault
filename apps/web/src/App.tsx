
import { RouterProvider } from 'react-router';
import router from './routes/routes';
import { Provider } from 'react-redux';
import { store } from './store/store';
import { useEffect, useState } from 'react';
import useAppDispatch from './hooks/useAppDispatch';
import { refreshToken } from './store/auth/authSlice';
import { bootstrapCurrentUser, clearUserState } from './store/user/userSlice';
import {createTheme,ThemeProvider} from '@mui/material/styles';
import {clearCart} from './shopping/cart';
const theme=createTheme({palette:{primary:{main:'#5b3d2b'},secondary:{main:'#f7b844'},background:{default:'#fbf7f0',paper:'#ffffff'}},shape:{borderRadius:12},typography:{fontFamily:'inherit'}});

const AppContent = () => {
  const dispatch = useAppDispatch();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    dispatch(refreshToken()).then(async (action: any) => {
      if (refreshToken.fulfilled.match(action)) {
        await dispatch(bootstrapCurrentUser(action.payload.idToken));
      } else {
        clearCart();
        dispatch(clearUserState());
      }
      setIsInitialized(true);
    });

    const interval = setInterval(() => {
      dispatch(refreshToken()).then((action: any) => {
        if (refreshToken.fulfilled.match(action)) {
          dispatch(bootstrapCurrentUser(action.payload.idToken));
        } else {
          clearCart();
          dispatch(clearUserState());
        }
      });
    }, 45 * 60 * 1000);

    return () => clearInterval(interval);
  }, [dispatch]);

  if (!isInitialized) {
    return <div>Loading</div>
  }
  return <RouterProvider router={router} />;
};

const App = () => {
  return (
    <Provider store={store}><ThemeProvider theme={theme}>
      <AppContent />
    </ThemeProvider></Provider>
  );
}

export default App;
