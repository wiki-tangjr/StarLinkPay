import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { useConfig } from './ConfigContext';

const QueueContext = createContext();

export const useQueue = () => useContext(QueueContext);

const DEFAULT_CONFIG = {
    active: true,
    ranges: {
        normal: { min: 100, max: 300 },
        vip: { min: 20, max: 50 },
        svip: { min: 1, max: 5 }
    },
    simulation: {
        decrementRange: { min: 1, max: 3 },
        intervalRange: { min: 2, max: 5 }
    },
    maintenance: {
        title: '充值系统维护中',
        message: '为提供更优质、稳定的充值服务，系统正在进行计划内的临时维护升级。在此期间，所有新订单将被暂停接收，已有订单处理可能会稍有延迟。',
        estimatedTime: '待定通知'
    },
    activeMessage: {
        title: '充值系统正常运行',
        subTitle: '通道畅通',
        avgTime: '1-3',
        load: '正常',
        successRate: '99.9'
    }
};

const DEFAULT_STATE = {
    config: DEFAULT_CONFIG,
    users: [], // Now only current user's entries
    lastSimulationTime: 0
};

export const QueueProvider = ({ children }) => {
    const { user, getToken } = useAuth();
    const token = getToken ? getToken() : null;
    const { queueConfig } = useConfig();
    
    const [state, setState] = useState(DEFAULT_STATE);
    const [agentConfigs, setAgentConfigs] = useState({}); 

    // Fetch Agent Configs (for Admin)
    const fetchAgentConfigs = useCallback(async () => {
        if (!user || !token || user.role !== 'admin') return;
        
        try {
            // Find all agents
            const usersRes = await fetch('/api/users', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const allUsers = await usersRes.json();
            const agents = allUsers.filter(u => u.role === 'agent');
            
            const configsMap = {};
            for (const agent of agents) {
                try {
                    const res = await fetch(`/api/agent/${agent.id}/config/queue_config`, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if (res.ok) {
                        const data = await res.json();
                        // Only add if it's actually an agent specific config (not falling back to global)
                        // Actually, backend already falls back. But we only care about agent specific ones here.
                        // Or maybe we want the map to have everything.
                        configsMap[agent.id] = data;
                    }
                } catch(e) {}
            }
            setAgentConfigs(configsMap);
        } catch(e) { console.error("Fetch Agent Configs Error", e); }
    }, [user, token]);

    // Fetch Current Agent Config (for Agent)
    const fetchMyAgentConfig = useCallback(async () => {
        if (!user || !token || user.role !== 'agent') return;
        
        try {
            const res = await fetch(`/api/agent/${user.id}/config/queue_config`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setAgentConfigs({ [user.id]: data });
            }
        } catch(e) { console.error("Fetch My Agent Config Error", e); }
    }, [user, token]);

    // Sync Config from Global Config
    useEffect(() => {
        if (queueConfig && Object.keys(queueConfig).length > 0) {
            try {
                const parsed = typeof queueConfig === 'string' ? JSON.parse(queueConfig) : queueConfig;
                setState(prev => ({ ...prev, config: { ...DEFAULT_CONFIG, ...parsed } }));
            } catch (e) {
                console.error("Queue Config Parse Error", e);
            }
        }
    }, [queueConfig]);

    useEffect(() => {
        if (user?.role === 'admin') fetchAgentConfigs();
        if (user?.role === 'agent') fetchMyAgentConfig();
    }, [user, fetchAgentConfigs, fetchMyAgentConfig]);

    // Fetch Queue from API
    const fetchQueue = useCallback(async () => {
        if (!user || !token) {
            setState(prev => ({ ...prev, users: [] }));
            return;
        }

        try {
            const endpoint = user?.role === 'admin' ? '/api/admin/queue' : '/api/queue';
            const response = await fetch(endpoint, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await response.json();
            
            if (data.success) {
                // Map API entries to Context format
                const mappedUsers = data.entries.map(entry => ({
                    id: `queue_${entry.id}`,
                    orderId: entry.orderId,
                    userId: entry.userId,
                    status: entry.status,
                    displayPosition: entry.displayPosition,
                    passedCount: entry.passedCount,
                    joinTime: new Date(entry.joinTime).getTime(),
                    // Flattened data from Admin API
                    name: entry.name || 'User',
                    vipLevel: entry.vipLevel || 'normal',
                    productName: entry.productName || '', // Ensure productName is mapped
                    accountId: entry.accountId || '', // Ensure accountId is mapped
                    // Compatibility fields
                    pos: entry.displayPosition,
                    pos_display: entry.displayPosition
                }));

                setState(prev => ({ ...prev, users: mappedUsers }));
            }
        } catch (e) {
            console.error("Fetch Queue Error", e);
        }
    }, [user, token]);

    // Poll Loop
    useEffect(() => {
        fetchQueue();
        const interval = setInterval(fetchQueue, 30000); // 30 seconds poll (reduced from 3s)
        return () => clearInterval(interval);
    }, [fetchQueue]);

    // Get Effective Config (Legacy wrapper)
    const getEffectiveConfig = useCallback((userId) => {
        return state.config;
    }, [state.config]);

    // Admin Actions
    const adminActions = {
        updateUser: async (id, updates) => {
            if (!user || (user.role !== 'admin' && user.role !== 'agent')) return;
            try {
                await fetch(`/api/admin/queue/${id}`, {
                    method: 'PUT',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` 
                    },
                    body: JSON.stringify(updates)
                });
                fetchQueue();
            } catch (e) { console.error(e); }
        },
        removeUser: async (id) => {
            if (!user || (user.role !== 'admin' && user.role !== 'agent')) return;
            try {
                await fetch(`/api/admin/queue/${id}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                fetchQueue();
            } catch (e) { console.error(e); }
        },
        updateConfig: async (newConfig) => {
            if (!user || user.role !== 'admin') return;
            try {
                const merged = { ...state.config, ...newConfig };
                await fetch('/api/config/queue_config', {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` 
                    },
                    body: JSON.stringify(merged)
                });
                // Optimistic update
                setState(prev => ({ ...prev, config: merged }));
            } catch (e) { console.error(e); }
        },
        updateAgentConfig: async (agentId, newConfig) => {
            if (!user || (user.role !== 'admin' && String(user.id) !== String(agentId))) return;
            try {
                // If newConfig is null, it's a reset
                const payload = newConfig === null ? null : { ...(agentConfigs[agentId] || state.config), ...newConfig };
                
                await fetch(`/api/agent/${agentId}/config/queue_config`, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` 
                    },
                    body: JSON.stringify(payload)
                });
                
                // Refresh local state
                if (user.role === 'admin') fetchAgentConfigs();
                else fetchMyAgentConfig();
                
            } catch (e) { console.error(e); }
        } 
    };
    
    // Stub methods
    const joinQueue = () => {};
    const leaveQueue = () => {};

    return (
        <QueueContext.Provider value={{
            state,
            adminActions,
            joinQueue,
            leaveQueue,
            getEffectiveConfig,
            agentConfigs
        }}>
            {children}
        </QueueContext.Provider>
    );
};

export default QueueContext;
