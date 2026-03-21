import React, { createContext, useContext, useState, useEffect } from 'react';

const AdminAuthContext = createContext();

export const useAdminAuth = () => {
  return useContext(AdminAuthContext);
};

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  // Helper: Get cookie
  const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
  };

  // Helper: Set cookie
  const setCookie = (name, value, days = 7) => {
    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`;
  };

  // Helper: Remove cookie
  const removeCookie = (name) => {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
  };

  useEffect(() => {
    // Check for Remember Me Cookie for Admin
    const checkAuth = async () => {
        try {
            const token = getCookie('site_admin_token');
            
            if (token) {
                // Restore from server using Token
                const response = await fetch('/api/auth/me', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    if (data.success && data.user && data.user.role === 'admin') {
                        setAdmin(data.user);
                    } else {
                         // Token invalid or not admin
                         removeCookie('site_admin_token');
                    }
                } else {
                    removeCookie('site_admin_token');
                }
            }
        } catch (e) {
            console.error("Failed to restore admin session", e);
        } finally {
            setLoading(false);
        }
    };

    checkAuth();
  }, []);

  const adminLogin = async (username, password, rememberMe = false) => {
      try {
          console.log("[AdminAuth] Sending login request...");
          // Use admin specific login if needed, or generic. 
          // Server has /api/admin/login which returns token now.
          const response = await fetch('/api/admin/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ username, password })
          });
          
          const data = await response.json();

          if (response.ok && data.success && data.user) {
               const sessionUser = data.user;
               if (sessionUser.role !== 'admin') {
                   throw new Error('无权访问后台系统');
               }
               
               setAdmin(sessionUser);
               
               // Save Token
               if (data.token) {
                   setCookie('site_admin_token', data.token, rememberMe ? 30 : 1);
               }
               return sessionUser;
          } else {
              throw new Error(data.error || '登录失败');
          }
      } catch (e) {
          throw e;
      }
  };

  const adminLogout = () => {
    setAdmin(null);
    removeCookie('site_admin_token');
    // Force redirect to admin login if we are on an admin page
    const adminPath = window.location.pathname.split('/')[1];
    window.location.href = `/${adminPath}/login`;
  };

  const value = {
    admin,
    adminLogin,
    adminLogout,
    loading
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {!loading && children}
    </AdminAuthContext.Provider>
  );
};