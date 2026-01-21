import { Route, Routes, Navigate, useLocation } from "react-router-dom";
import React, { useContext, useEffect, useState } from 'react';
import Tpl_main from "../templates/tpl_main";
import Main from "../pages/main/Main";
import Settings from "../pages/settings/Settings";
import Queue from "../pages/queue/Queue";
import Watcher from "../pages/watcher/Watcher";
import Presets from "../pages/presets/Presets";
import Auth from "../pages/auth/Auth";
import { StorageContext } from '../contex';
import PageHeader from "./nav/PageHeader";
import { checkAuth } from '../services/auth';
import Tpl_login from './../templates/tpl_login';

const ProtectedRoute = ({ children }) => {
  const { user } = useContext(StorageContext);
  return user?.isAuth ? children : <Navigate to="/auth" replace />;
};

const AppRouter = () => {
  const { user, setUser } = useContext(StorageContext);
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  
  const isAuthPage = location.pathname === '/auth';
  
  useEffect(() => {
    const validateAuth = async () => {
      setIsLoading(true);
      try {
        const userData = await checkAuth();
        if (userData) {
          setUser({
            ...userData,
            isAuth: true,
            login: userData.email,
          });
        } else {
          setUser({
            ...userData,
            isAuth: false,
               login: userData.email||null,
          });
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        setUser(prev => ({ ...prev, isAuth: false }));
      } finally {
        setIsLoading(false);
      }
    };

    validateAuth();
  }, [setUser]);

  const routes = [
    { path: '/', element: <ProtectedRoute><Tpl_main page={<Main />} /></ProtectedRoute> },
    { path: '/main', element: <ProtectedRoute><Tpl_main page={<Main />} /></ProtectedRoute> },
    { path: '/settings', element: <ProtectedRoute><Tpl_main page={<Settings />} /></ProtectedRoute> },
    { path: '/queue', element: <ProtectedRoute><Tpl_main page={<Queue />} /></ProtectedRoute> },
    { path: '/watch', element: <ProtectedRoute><Tpl_main page={<Watcher />} /></ProtectedRoute> },
    { path: '/preset', element: <ProtectedRoute><Tpl_main page={<Presets />} /></ProtectedRoute> },
    { path: '/auth', element: <Tpl_login page={<Auth />} /> },
    { path: '*', element: <Navigate to="/" replace /> }
  ];

  return (
           
        <Routes>
          {routes.map((route) => (
            <Route key={route.path} path={route.path} element={route.element}/>
          ))}
        </Routes>
     
  );
};

export default AppRouter;