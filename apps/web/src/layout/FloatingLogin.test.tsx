import {fireEvent,render,screen} from '@testing-library/react';
import {Provider} from 'react-redux';
import {configureStore} from '@reduxjs/toolkit';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import auth from '../store/auth/authSlice';
import user from '../store/user/userSlice';
import ProtectedLayout from './ProtectedLayout';
import {useAuthAction} from '../hooks/useAuthAction';
import {useState} from 'react';
jest.mock('./NavBar',()=>()=>null);
jest.mock('../components/MessagingLauncher',()=>()=>null);
jest.mock('../components/MessagingSocketBridge',()=>()=>null);
jest.mock('../store/auth/cognitoServices',()=>({signInService:jest.fn()}));
jest.mock('../api/userApi',()=>({createCurrentUser:jest.fn(),getCurrentUserProfile:jest.fn(),updateCurrentUserProfile:jest.fn()}));
jest.mock('../hooks/useAppDispatch',()=>({__esModule:true,default:()=>require('react-redux').useDispatch()}));
function Page(){const [draft,setDraft]=useState('My unsent comment');const like=useAuthAction(()=>{});return <><input aria-label="Comment draft" value={draft} onChange={e=>setDraft(e.target.value)}/><button onClick={like}>Like this post</button></>;}
test('floating login leaves the page/draft mounted and registration opens separately',()=>{
 const store=configureStore({reducer:{auth,user}});
 render(<Provider store={store}><MemoryRouter initialEntries={['/showroom/item']}><Routes><Route element={<ProtectedLayout/>}><Route path="/showroom/:id" element={<Page/>}/></Route></Routes></MemoryRouter></Provider>);
 fireEvent.change(screen.getByLabelText('Comment draft'),{target:{value:'Keep this text while I sign in'}});
 fireEvent.click(screen.getByRole('button',{name:'Like this post'}));
 expect(screen.getByRole('dialog')).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Register now'})).toHaveAttribute('target','_blank');
 fireEvent.click(screen.getByRole('button',{name:'Close'}));
 expect(screen.getByDisplayValue('Keep this text while I sign in')).toBeInTheDocument();
});
