import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useConfig } from '../context/ConfigContext';
import { useUI } from '../context/UIContext';
import { showContactModal } from '../utils/contact';
import { ArrowLeft, Video, FileText, Calendar, User, Eye, Share2, Printer, ExternalLink } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const TutorialDetailPage = () => {
    const { id } = useParams();
    const { tutorials, contactConfig } = useConfig();
    const { showAlert } = useUI();
    const [tutorial, setTutorial] = useState(null);
    const [related, setRelated] = useState([]);

    useEffect(() => {
        const found = tutorials.find(t => t.id === parseInt(id));
        setTutorial(found);
        
        // Find related (same type or featured)
        if (found) {
            const others = tutorials.filter(t => t.id !== found.id && (t.type === found.type || t.isFeatured)).slice(0, 3);
            setRelated(others);
        }
        
        window.scrollTo(0, 0);
    }, [id, tutorials]);

    if (!tutorial) {
        return (
            <div className="min-h-screen bg-[var(--glass-body-bg)] flex flex-col animate-fade-in">
                <Navbar />
                <div className="flex-grow flex items-center justify-center">
                    <div className="text-center">
                        <h1 className="text-4xl font-bold text-[var(--glass-text-primary)] mb-4">404</h1>
                        <p className="text-[var(--glass-text-secondary)] mb-8">未找到相关教程</p>
                        <Link to="/tutorials" className="px-6 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors">
                            返回教程中心
                        </Link>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    const getEmbedUrl = (url) => {
        if (!url) return '';
        if (url.includes('youtube.com') || url.includes('youtu.be')) {
            const videoId = url.split('v=')[1]?.split('&')[0] || url.split('/').pop();
            return `https://www.youtube.com/embed/${videoId}`;
        }
        return url;
    };

    return (
        <div className="min-h-screen bg-[var(--glass-body-bg)] animate-fade-in flex flex-col">
            <Navbar />

            <main className="flex-grow pt-24 pb-12 px-4">
                <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 md:px-8">
                    {/* Breadcrumb */}
                    <div className="mb-8 flex items-center gap-2 text-sm text-[var(--glass-text-secondary)]">
                        <Link to="/" className="hover:text-blue-400 transition-colors">首页</Link>
                        <span>/</span>
                        <Link to="/tutorials" className="hover:text-blue-400 transition-colors">教程中心</Link>
                        <span>/</span>
                        <span className="text-[var(--glass-text-primary)] truncate max-w-xs">{tutorial.title}</span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Main Content */}
                        <div className="lg:col-span-2 space-y-8">
                            {/* Article Header */}
                            <div className="glass-panel p-8 rounded-2xl border border-[var(--glass-border-outer)] shadow-xl relative overflow-hidden">
                                {/* Decorative background */}
                                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -z-10"></div>
                                
                                <h1 className="text-3xl md:text-4xl font-black text-[var(--glass-text-primary)] mb-6 leading-tight tracking-tight">{tutorial.title}</h1>
                                
                                <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--glass-text-secondary)] pb-6 border-b border-[var(--glass-border-outer)]">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm ${tutorial.type === 'video' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                                        {tutorial.type === 'video' ? <Video size={12} /> : <FileText size={12} />}
                                        {tutorial.type === 'video' ? '视频教程' : '图文指南'}
                                    </span>
                                    <div className="flex items-center gap-1.5"><Calendar size={14} className="text-[var(--glass-text-tertiary)]" /> {tutorial.date || new Date().toLocaleDateString()}</div>
                                    <div className="flex items-center gap-1.5"><User size={14} className="text-[var(--glass-text-tertiary)]" /> 官方发布</div>
                                    <div className="flex items-center gap-1.5"><Eye size={14} className="text-[var(--glass-text-tertiary)]" /> {tutorial.views || 1200} 阅读</div>
                                </div>

                                {/* Video Player */}
                                {tutorial.type === 'video' && tutorial.content && (
                                    <div className="mt-8 mb-8 aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-2xl ring-1 ring-white/10 group relative">
                                        <iframe 
                                            src={getEmbedUrl(tutorial.content)} 
                                            className="w-full h-full" 
                                            frameBorder="0" 
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                            allowFullScreen
                                            title={tutorial.title}
                                        ></iframe>
                                    </div>
                                )}

                                {/* Content Body */}
                                <div className="mt-8 prose prose-invert prose-lg max-w-none">
                                    {tutorial.type === 'video' ? (
                                        <div className="bg-[var(--glass-bg-color)]/5 p-6 rounded-2xl border border-[var(--glass-border-outer)] hover:border-blue-500/20 transition-colors">
                                            <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-3">
                                                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                                                    <Video size={24} />
                                                </div>
                                                视频简介
                                            </h3>
                                            <p className="text-[var(--glass-text-secondary)] leading-relaxed whitespace-pre-line text-base">
                                                {tutorial.description || '暂无详细描述。请观看视频了解更多操作细节。'}
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-6 text-[var(--glass-text-secondary)] leading-loose bg-[var(--glass-bg-color)]/5 p-8 rounded-2xl border border-[var(--glass-border-outer)]">
                                            {/* Simple markdown-like rendering or raw HTML could go here */}
                                            <div dangerouslySetInnerHTML={{ __html: tutorial.content || tutorial.description }} />
                                        </div>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="mt-12 pt-8 border-t border-[var(--glass-border-outer)] flex justify-between items-center">
                                    <Link to="/tutorials" className="flex items-center gap-2 text-[var(--glass-text-secondary)] hover:text-blue-400 transition-colors font-medium">
                                        <ArrowLeft size={18} /> 返回列表
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Sidebar */}
                    <div className="lg:col-span-1 space-y-6">
                        {/* Featured Widget */}
                        <div className="glass-panel p-6 rounded-2xl border border-[var(--glass-border-outer)] shadow-lg">
                            <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-5 border-l-4 border-blue-500 pl-3">相关推荐</h3>
                            
                            {related.length > 0 ? (
                                <div className="space-y-4">
                                    {related.map(item => (
                                        <Link to={`/tutorial/${item.id}`} key={item.id} className="group flex gap-3 items-start p-2 rounded-xl hover:bg-[var(--glass-bg-color)]/5 transition-colors">
                                            <div className="w-24 h-16 rounded-lg bg-[var(--glass-bg-color)]/10 flex-shrink-0 overflow-hidden border border-[var(--glass-border-outer)] relative">
                                                {item.thumbnail ? (
                                                    <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                                ) : (
                                                    <div className={`w-full h-full flex items-center justify-center text-white/80 bg-gradient-to-br ${item.type === 'video' ? 'from-purple-600 to-blue-800' : 'from-emerald-600 to-teal-800'}`}>
                                                        {item.type === 'video' ? <Video size={16} /> : <FileText size={16} />}
                                                    </div>
                                                )}
                                                {item.type === 'video' && (
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10">
                                                        <div className="w-6 h-6 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white border border-white/30">
                                                            <Video size={10} fill="currentColor" />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-sm font-bold text-[var(--glass-text-primary)] group-hover:text-blue-400 transition-colors line-clamp-2 leading-snug mb-1">{item.title}</h4>
                                                <span className={`text-[10px] px-1.5 py-0.5 rounded border inline-block ${item.type === 'video' ? 'border-purple-500/30 text-purple-400 bg-purple-500/5' : 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5'}`}>
                                                    {item.type === 'video' ? '视频' : '文章'}
                                                </span>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-[var(--glass-text-secondary)] text-sm bg-[var(--glass-bg-color)]/5 rounded-xl border border-[var(--glass-border-outer)] border-dashed">
                                    暂无相关推荐
                                </div>
                            )}
                        </div>

                        {/* Help Widget */}
                        <div className="glass-panel p-6 rounded-2xl border border-[var(--glass-border-outer)] shadow-lg relative overflow-hidden group bg-gradient-to-br from-blue-50 to-indigo-50">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-colors"></div>
                            
                            <h3 className="text-lg font-bold mb-3 relative z-10 flex items-center gap-2 !text-black" style={{ opacity: 1 }}>
                                <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse"></span>
                                需要更多帮助？
                            </h3>
                            <p className="text-sm mb-5 leading-relaxed relative z-10 font-bold !text-blue-600" style={{ opacity: 1 }}>
                                如果您在教程中没找到答案，请随时联系我们的 24 小时在线客服团队。
                            </p>
                            <a 
                                href="#" 
                                onClick={(e) => {
                                    e.preventDefault();
                                    showContactModal(showAlert, contactConfig);
                                }}
                                className="block w-full py-3 rounded-xl bg-white text-blue-600 font-bold hover:bg-blue-50 transition-all shadow-lg text-center relative z-10 hover:shadow-blue-500/20 hover:-translate-y-0.5 border border-blue-100"
                            >
                                联系人工客服
                            </a>
                        </div>
                    </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default TutorialDetailPage;
