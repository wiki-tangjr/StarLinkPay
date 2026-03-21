import React from 'react';
import { User, Shield } from 'lucide-react';
import { useUI } from '../../../context/UIContext';
import { formatDate } from '../../../utils/adminUtils';

const AgentApplicationsTab = ({ 
    agentApplications, 
    setAgentApplications, 
    usersDb, 
    setEditingUser 
}) => {
    const { toast } = useUI();

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
            <div>
                <h2 className="text-3xl font-bold text-[var(--glass-text-primary)] flex items-center gap-3">
                    代理申请 
                    {agentApplications.length > 0 && (
                        <span className="text-sm bg-red-500 text-white px-2 py-0.5 rounded-full shadow-lg shadow-red-500/40 animate-pulse">{agentApplications.length}</span>
                    )}
                </h2>
                <p className="text-[var(--glass-text-secondary)] mt-1">审核用户的代理商申请请求</p>
            </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {agentApplications.map(app => (
                    <div key={app.id} className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-6 relative overflow-hidden group hover:border-blue-500/30 transition-all">
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400">
                                    <User size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-[var(--glass-text-primary)] text-lg">{app.username}</div>
                                    <div className="text-xs text-[var(--glass-text-tertiary)]">申请时间: {formatDate(app.timestamp)}</div>
                                </div>
                            </div>
                        </div>
                        
                        <div className="bg-[var(--glass-border-outer)] p-4 rounded-xl border border-[var(--glass-border-outer)] mb-6">
                            <h4 className="text-xs text-[var(--glass-text-secondary)] mb-1 uppercase tracking-wider">申请理由</h4>
                            <p className="text-[var(--glass-text-primary)] text-sm leading-relaxed">"{app.reason}"</p>
                        </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={async () => {
                                    if(window.confirm('确定拒绝该申请吗？')) {
                                        const newApps = agentApplications.filter(a => a.id !== app.id);
                                        setAgentApplications(newApps);
                                        try {
                                            await fetch('/api/config/site_agent_applications', {
                                                method: 'POST',
                                                headers: {'Content-Type': 'application/json'},
                                                body: JSON.stringify(newApps)
                                            });
                                            toast.info('已拒绝申请');
                                        } catch(e) {
                                            toast.error('操作失败');
                                        }
                                    }
                                }}
                                className="flex-1 py-2.5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] transition-colors"
                            >
                                拒绝
                            </button>
                            <button 
                                onClick={async () => {
                                    const targetUser = usersDb.find(u => u.id === app.userId);
                                    if (targetUser) {
                                        setEditingUser({...targetUser, role: 'agent', agentDuration: '1m'}); // Default to 1 month
                                        // Remove from apps list after successful edit
                                        const newApps = agentApplications.filter(a => a.id !== app.id);
                                        setAgentApplications(newApps);
                                        try {
                                            await fetch('/api/config/site_agent_applications', {
                                                method: 'POST',
                                                headers: {'Content-Type': 'application/json'},
                                                body: JSON.stringify(newApps)
                                            });
                                        } catch(e) {
                                            console.error("Failed to update apps list", e);
                                        }
                                    } else {
                                        toast.error('用户不存在');
                                    }
                                }}
                                className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-colors shadow-lg shadow-blue-500/20"
                            >
                                通过并授权
                            </button>
                        </div>
                    </div>
                ))}
                {agentApplications.length === 0 && (
                    <div className="col-span-full py-20 text-center text-[var(--glass-text-tertiary)] border border-dashed border-[var(--glass-border-outer)] rounded-2xl">
                        <Shield size={48} className="mx-auto mb-4 opacity-20" />
                        <p>暂无待处理的代理申请</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AgentApplicationsTab;
