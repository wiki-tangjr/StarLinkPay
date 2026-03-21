import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';

const useActivityTracker = () => {
  const location = useLocation();
  const { user } = useAuth();
  const { adminPath } = useConfig();
  const visitorIdRef = useRef(sessionStorage.getItem('site_visitor_id') || `visitor_${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    sessionStorage.setItem('site_visitor_id', visitorIdRef.current);
  }, []);

  const getIpInfo = async () => {
    const cached = sessionStorage.getItem('site_ip_info');
    if (cached) return JSON.parse(cached);
    
    try {
      const res = await fetch('https://ipapi.co/json/');
      if (res.ok) {
        const data = await res.json();
        const info = { ip: data.ip, city: data.city, region: data.region, country_name: data.country_name };
        sessionStorage.setItem('site_ip_info', JSON.stringify(info));
        return info;
      }
    } catch (e) {
      console.error("Failed to fetch IP", e);
    }
    return { ip: 'Unknown', city: 'Unknown' };
  };

  const logActivity = async (type, details) => {
    // Skip logging for admins and agents (self-activity)
    if (user && (user.role === 'admin' || user.role === 'agent')) return;

    // Skip sensitive paths (Admin & Agent portals)
    const currentPath = location.pathname;
    // Ensure adminPath is valid before checking
    if ((adminPath && currentPath.startsWith(`/${adminPath}`)) || currentPath.startsWith('/agent')) return;

    try {
      const timestamp = Date.now();
      const ipInfo = await getIpInfo();
      
      const activity = {
        id: timestamp,
        timestamp: new Date().toISOString(),
        type, // 'visit', 'click', 'login'
        user: user ? { 
          id: user.id, 
          username: user.username, 
          role: user.role,
          referrerId: user.referrerId, // Added for agent tracking
          balance: user.balance,
          vipLevel: user.vipLevel,
          totalRecharge: user.totalRecharge
        } : null,
        details,
        path: location.pathname
      };

      // 1. Update Latest Activity (for notifications)
      localStorage.setItem('site_latest_activity', JSON.stringify(activity));

      // 2. Report to Server (Real-time Fish Activity)
      const visitorId = visitorIdRef.current;
      
      // Use fetch to send beacon (non-blocking)
      fetch('/api/activity/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
              visitorId,
              type,
              details,
              path: location.pathname,
              user: activity.user,
              ipInfo,
              timestamp
          }),
          keepalive: true // Ensure request completes even if page unloads
      }).catch(err => console.error("Activity report failed", err));

      // 3. Update Active User State (Local Fallback / Debug)
      const key = `site_active_user_${visitorId}`;
      
      // Get existing history
      let history = [];
      try {
        const existing = localStorage.getItem(key);
        if (existing) {
          const parsed = JSON.parse(existing);
          if (parsed.history) history = parsed.history;
        }
      } catch (e) {}

      // Add new activity to history (keep last 20)
      history.unshift({
        time: timestamp,
        path: location.pathname,
        action: details,
        type
      });
      if (history.length > 20) history = history.slice(0, 20);

      const userState = {
        visitorId,
        lastActive: timestamp,
        isOnline: true,
        ip: ipInfo.ip,
        location: `${ipInfo.city}, ${ipInfo.region}, ${ipInfo.country_name}`.replace(/undefined/g, '').replace(/^, /, '').replace(/, $/, ''),
        device: navigator.userAgent,
        currentPath: location.pathname,
        currentAction: details,
        user: activity.user,
        history
      };

      localStorage.setItem(key, JSON.stringify(userState));

      // 3. If logged in, sync to usersDb for Admin detailed logging
      if (user) {
          try {
              const usersDb = JSON.parse(localStorage.getItem('site_users_db') || '[]');
              const userIndex = usersDb.findIndex(u => u.id === user.id);
              if (userIndex !== -1) {
                  if (!usersDb[userIndex].activityLogs) usersDb[userIndex].activityLogs = [];
                  usersDb[userIndex].activityLogs.unshift({
                      time: timestamp,
                      path: location.pathname,
                      action: details,
                      type,
                      ip: ipInfo.ip
                  });
                  // Limit to last 50 actions
                  if (usersDb[userIndex].activityLogs.length > 50) {
                      usersDb[userIndex].activityLogs = usersDb[userIndex].activityLogs.slice(0, 50);
                  }
                  localStorage.setItem('site_users_db', JSON.stringify(usersDb));
              }
          } catch (e) {
              console.error("Failed to sync activity to user db", e);
          }
      }

    } catch (e) {
      console.error("Activity log error", e);
    }
  };

  // Track Page Visits
  useEffect(() => {
    // Skip sensitive paths
    if ((adminPath && location.pathname.startsWith(`/${adminPath}`)) || location.pathname.startsWith('/agent')) return;

    const pageName = location.pathname === '/' ? '首页' : location.pathname;
    logActivity('visit', `访问了页面: ${pageName}`);
  }, [location.pathname, adminPath]);

  // Track Clicks
  useEffect(() => {
    const handleClick = (e) => {
      // Skip sensitive paths
      if ((adminPath && location.pathname.startsWith(`/${adminPath}`)) || location.pathname.startsWith('/agent')) return;

      const target = e.target.closest('button, a, input, .clickable');
      if (target) {
        const text = target.innerText || target.placeholder || target.getAttribute('aria-label') || target.tagName;
        const shortText = text.substring(0, 20) + (text.length > 20 ? '...' : '');
        logActivity('click', `点击了: ${shortText}`);
      }
    };

    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, [location.pathname, user, adminPath]);
};

export default useActivityTracker;