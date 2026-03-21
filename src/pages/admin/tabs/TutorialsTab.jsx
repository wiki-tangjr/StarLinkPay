import React, { useState } from 'react';
import { useConfig } from '../../../context/ConfigContext';
import { Plus, Edit, Trash2, Video, FileText, Image, Save, X, ExternalLink, Star, Eye, Calendar } from 'lucide-react';

const TutorialsTab = () => {
    const { tutorials, addTutorial, updateTutorial, deleteTutorial } = useConfig();
    const [isEditing, setIsEditing] = useState(false);
    const [currentItem, setCurrentItem] = useState(null);
    const [formData, setFormData] = useState({});

    const handleAddTutorial = () => {
        setCurrentItem(null);
        setFormData({
            title: '',
            type: 'article', // article, video
            content: '', // text content or video url
            thumbnail: '',
            description: '',
            isFeatured: false,
            date: new Date().toISOString().split('T')[0] // Default to today
        });
        setIsEditing(true);
    };

    const handleEditTutorial = (tutorial) => {
        setCurrentItem(tutorial);
        setFormData({ 
            ...tutorial,
            date: tutorial.date || new Date().toISOString().split('T')[0] // Fallback if missing
        });
        setIsEditing(true);
    };

    const toggleFeatured = (tutorial) => {
        // If turning on, check if we already have 3 featured
        if (!tutorial.isFeatured) {
            const featuredCount = tutorials.filter(t => t.isFeatured).length;
            if (featuredCount >= 3) {
                alert('首页最多只能展示 3 个精选教程，请先取消其他精选。');
                return;
            }
        }
        updateTutorial(tutorial.id, { isFeatured: !tutorial.isFeatured });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (currentItem) {
            updateTutorial(currentItem.id, formData);
        } else {
            addTutorial(formData);
        }
        setIsEditing(false);
    };

    const getEmbedUrl = (url) => {
        if (!url) return '';
        if (url.includes('youtube.com') || url.includes('youtu.be')) {
            const videoId = url.split('v=')[1]?.split('&')[0] || url.split('/').pop();
            return `https://www.youtube.com/embed/${videoId}`;
        }
        return url;
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-[var(--glass-text-primary)]">教程管理</h2>
                    <p className="text-[var(--glass-text-secondary)] mt-1">管理前端展示的帮助教程，可设置 3 个首页精选展示</p>
                </div>
                <button 
                    onClick={handleAddTutorial}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors font-bold shadow-lg shadow-blue-600/20"
                >
                    <Plus size={18} /> 新增教程
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {tutorials.map(tutorial => (
                    <div key={tutorial.id} className={`glass-panel p-0 rounded-2xl border transition-all duration-300 group hover:-translate-y-1 hover:shadow-xl overflow-hidden ${tutorial.isFeatured ? 'border-yellow-500/50 shadow-yellow-500/10' : 'border-[var(--glass-border-outer)]'}`}>
                        {/* Thumbnail */}
                        <div className="relative h-40 bg-[var(--glass-bg-color)]/10 overflow-hidden">
                            {tutorial.thumbnail ? (
                                <img src={tutorial.thumbnail} alt={tutorial.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-[var(--glass-text-tertiary)]">
                                    {tutorial.type === 'video' ? <Video size={48} /> : <FileText size={48} />}
                                </div>
                            )}
                            <div className="absolute top-2 right-2 flex gap-2">
                                {tutorial.isFeatured && (
                                    <div className="px-2 py-1 rounded bg-yellow-500 text-white text-xs font-bold flex items-center gap-1 shadow-lg">
                                        <Star size={12} fill="currentColor" /> 精选
                                    </div>
                                )}
                                <div className="px-2 py-1 rounded bg-black/60 text-white text-xs font-bold flex items-center gap-1 backdrop-blur-sm">
                                    {tutorial.type === 'video' ? <Video size={12} /> : <FileText size={12} />}
                                    {tutorial.type === 'video' ? '视频' : '图文'}
                                </div>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-5">
                            <h3 className="font-bold text-[var(--glass-text-primary)] text-lg mb-2 line-clamp-1">{tutorial.title}</h3>
                            <div className="flex items-center gap-4 text-xs text-[var(--glass-text-tertiary)] mb-2">
                                <span className="flex items-center gap-1"><Eye size={10} /> {tutorial.views || 0} 阅读</span>
                                <span className="flex items-center gap-1"><Calendar size={10} /> {tutorial.date || '未知日期'}</span>
                            </div>
                            <p className="text-[var(--glass-text-secondary)] text-sm mb-4 line-clamp-2 h-10">{tutorial.description}</p>
                            
                            <div className="flex justify-between items-center pt-2 border-t border-[var(--glass-border-outer)]">
                                <button 
                                    onClick={() => toggleFeatured(tutorial)}
                                    className={`flex items-center gap-1 text-xs px-2 py-1 rounded-lg border transition-colors ${tutorial.isFeatured ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' : 'text-[var(--glass-text-tertiary)] border-transparent hover:bg-[var(--glass-bg-color)]/10'}`}
                                >
                                    <Star size={12} fill={tutorial.isFeatured ? "currentColor" : "none"} />
                                    {tutorial.isFeatured ? '已设为首页推荐' : '设为首页推荐'}
                                </button>
                                <div className="flex gap-2">
                                    <button onClick={() => handleEditTutorial(tutorial)} className="p-2 rounded-lg hover:bg-[var(--glass-border-outer)] text-blue-500 transition-colors" title="编辑">
                                        <Edit size={16} />
                                    </button>
                                    <button onClick={() => { if(window.confirm('确认删除?')) deleteTutorial(tutorial.id) }} className="p-2 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors" title="删除">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Editor Modal */}
            {isEditing && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in" onClick={() => setIsEditing(false)}>
                    <div className="glass-panel w-full max-w-2xl rounded-2xl border border-[var(--glass-border-outer)] p-8 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-[var(--glass-text-primary)]">
                                {currentItem ? '编辑教程' : '新增教程'}
                            </h3>
                            <button onClick={() => setIsEditing(false)} className="text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]"><X size={24} /></button>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-[var(--glass-text-secondary)] mb-1 text-sm font-medium">标题</label>
                                <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="glass-input w-full" required placeholder="请输入教程标题" />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[var(--glass-text-secondary)] mb-1 text-sm font-medium">类型</label>
                                    <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="glass-input w-full p-2.5 rounded-xl bg-[var(--glass-bg-color)]/5 border border-[var(--glass-border-outer)] text-[var(--glass-text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500/50">
                                        <option value="article">图文文章</option>
                                        <option value="video">视频教程</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[var(--glass-text-secondary)] mb-1 text-sm font-medium">阅读数 (虚构)</label>
                                    <input 
                                        type="number" 
                                        value={formData.views || 0} 
                                        onChange={e => setFormData({...formData, views: parseInt(e.target.value)})} 
                                        className="glass-input w-full p-2.5 rounded-xl bg-[var(--glass-bg-color)]/5 border border-[var(--glass-border-outer)] text-[var(--glass-text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500/50" 
                                        placeholder="例如: 1200" 
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[var(--glass-text-secondary)] mb-1 text-sm font-medium">发布时间</label>
                                    <input 
                                        type="date" 
                                        value={formData.date || ''} 
                                        onChange={e => setFormData({...formData, date: e.target.value})} 
                                        className="glass-input w-full p-2.5 rounded-xl bg-[var(--glass-bg-color)]/5 border border-[var(--glass-border-outer)] text-[var(--glass-text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500/50" 
                                    />
                                </div>
                                <div className="flex items-end">
                                    <label className="flex items-center gap-2 cursor-pointer p-3 rounded-xl border border-[var(--glass-border-outer)] w-full hover:bg-[var(--glass-bg-color)]/10 transition-colors">
                                        <input 
                                            type="checkbox" 
                                            checked={formData.isFeatured || false} 
                                            onChange={e => {
                                                // Check limit if turning on
                                                if (!formData.isFeatured && tutorials.filter(t => t.isFeatured && t.id !== formData.id).length >= 3) {
                                                    alert('首页最多只能展示 3 个精选教程，请先取消其他精选。');
                                                    return;
                                                }
                                                setFormData({...formData, isFeatured: e.target.checked});
                                            }} 
                                            className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                                        />
                                        <span className="text-[var(--glass-text-primary)] font-bold flex items-center gap-1">
                                            <Star size={16} className={formData.isFeatured ? "fill-yellow-500 text-yellow-500" : "text-gray-400"} />
                                            设为首页推荐
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="block text-[var(--glass-text-secondary)] mb-1 text-sm font-medium">缩略图 URL</label>
                                <input type="text" value={formData.thumbnail} onChange={e => setFormData({...formData, thumbnail: e.target.value})} className="glass-input w-full p-2.5 rounded-xl bg-[var(--glass-bg-color)]/5 border border-[var(--glass-border-outer)] text-[var(--glass-text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500/50" placeholder="https://..." />
                            </div>

                            <div>
                                <label className="block text-[var(--glass-text-secondary)] mb-1 text-sm font-medium">简介描述</label>
                                <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="glass-input w-full h-20" placeholder="简短描述教程内容..." />
                            </div>

                            <div>
                                <label className="block text-[var(--glass-text-secondary)] mb-1 text-sm font-medium">
                                    {formData.type === 'video' ? '视频链接 (支持 YouTube/B站/MP4)' : '文章内容'}
                                </label>
                                {formData.type === 'video' ? (
                                    <div className="space-y-2">
                                        <input type="text" value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} className="glass-input w-full" placeholder="例如: https://www.youtube.com/watch?v=..." />
                                        {formData.content && (
                                            <div className="aspect-video w-full rounded-lg overflow-hidden bg-black/20 border border-[var(--glass-border-outer)] mt-2">
                                                <iframe 
                                                    src={getEmbedUrl(formData.content)} 
                                                    className="w-full h-full" 
                                                    frameBorder="0" 
                                                    allowFullScreen
                                                    title="Preview"
                                                ></iframe>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <textarea value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} className="glass-input w-full h-64 font-mono text-sm" placeholder="支持 Markdown 或 HTML 内容..." />
                                )}
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-[var(--glass-border-outer)]">
                                <button type="button" onClick={() => setIsEditing(false)} className="px-6 py-2.5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] transition-colors">取消</button>
                                <button type="submit" className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2">
                                    <Save size={18} /> 保存
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TutorialsTab;
