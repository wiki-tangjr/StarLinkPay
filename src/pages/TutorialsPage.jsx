import React from 'react';
import { useConfig } from '../context/ConfigContext';
import { Link } from 'react-router-dom';
import { Video, FileText, ChevronRight, Play, BookOpen, Calendar } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const TutorialsPage = () => {
    const { tutorials } = useConfig();

    return (
        <div className="min-h-screen bg-[var(--glass-body-bg)] animate-fade-in flex flex-col">
            <Navbar />
            
            <main className="flex-grow pt-24 pb-12 px-4">
                <div className="w-full max-w-6xl mx-auto sm:px-6 md:px-8">
                    {/* Header */}
                    <div className="text-center mb-16">
                        <h1 className="text-4xl md:text-5xl font-black text-[var(--glass-text-primary)] mb-4 tracking-tight">
                            帮助与 <span className="text-blue-500">教程中心</span>
                        </h1>
                        <p className="text-lg text-[var(--glass-text-secondary)] max-w-2xl mx-auto">
                            无论您是新手还是老用户，这里都有您需要的详细操作指南。
                        </p>
                    </div>

                    {/* Featured Section */}
                    {tutorials.some(t => t.isFeatured) && (
                        <div className="mb-16">
                            <div className="flex items-center gap-2 mb-6">
                                <div className="w-1 h-6 bg-blue-500 rounded-full"></div>
                                <h2 className="text-2xl font-bold text-[var(--glass-text-primary)]">精选教程</h2>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                                {tutorials.filter(t => t.isFeatured).slice(0, 3).map(tutorial => (
                                    <Link to={`/tutorial/${tutorial.id}`} key={tutorial.id} className="group relative block h-full">
                                        <div className="glass-panel p-0 rounded-2xl overflow-hidden border border-[var(--glass-border-outer)] h-full hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/10 transition-all duration-300 transform hover:-translate-y-1 flex flex-col">
                                            <div className="relative h-48 bg-[var(--glass-bg-color)]/10 overflow-hidden shrink-0">
                                                {tutorial.thumbnail ? (
                                                    <img src={tutorial.thumbnail} alt={tutorial.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-[var(--glass-text-tertiary)] bg-gradient-to-br from-blue-900/20 to-purple-900/20">
                                                        {tutorial.type === 'video' ? <Video size={48} /> : <FileText size={48} />}
                                                    </div>
                                                )}
                                                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                                                {tutorial.type === 'video' && (
                                                    <div className="absolute inset-0 flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
                                                        <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/30">
                                                            <Play size={24} fill="currentColor" className="ml-1" />
                                                        </div>
                                                    </div>
                                                )}
                                                <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-blue-600/90 text-white text-xs font-bold backdrop-blur-md shadow-lg">
                                                    精选推荐
                                                </div>
                                            </div>
                                            <div className="p-4 md:p-6 flex flex-col flex-grow">
                                                <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-2 group-hover:text-blue-400 transition-colors line-clamp-1">{tutorial.title}</h3>
                                                <p className="text-[var(--glass-text-secondary)] text-sm line-clamp-2 mb-4 h-10">{tutorial.description}</p>
                                                <div className="flex items-center justify-between mt-auto pt-4 border-t border-[var(--glass-border-inner)]">
                                                    <span className="text-[var(--glass-text-tertiary)] flex items-center gap-1 text-xs">
                                                        <Calendar size={12} /> {tutorial.date}
                                                    </span>
                                                    <div className="flex items-center text-blue-500 text-sm font-medium">
                                                        阅读详情 <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* All Tutorials List */}
                    <div>
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-1.5 h-8 bg-gradient-to-b from-blue-400 to-purple-600 rounded-full"></div>
                                <h2 className="text-3xl font-black text-[var(--glass-text-primary)] tracking-tight">探索更多教程</h2>
                            </div>
                            {/* Optional: Filter buttons could go here */}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
                            {tutorials.map(tutorial => (
                                <Link to={`/tutorial/${tutorial.id}`} key={tutorial.id} className="group h-full">
                                    <div className="glass-panel p-0 rounded-2xl border border-[var(--glass-border-outer)] bg-[var(--glass-bg-color)]/30 hover:bg-[var(--glass-bg-color)]/50 transition-all duration-500 flex flex-col h-full hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-2 overflow-hidden">
                                        {/* Cover Image Area */}
                                        <div className="relative aspect-video w-full overflow-hidden bg-gray-900/50">
                                            {tutorial.thumbnail ? (
                                                <img src={tutorial.thumbnail} alt={tutorial.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                                            ) : (
                                                <div className={`w-full h-full flex items-center justify-center text-white/80 bg-gradient-to-br ${tutorial.type === 'video' ? 'from-purple-600 to-blue-800' : 'from-emerald-600 to-teal-800'}`}>
                                                    {tutorial.type === 'video' ? <Video size={40} className="drop-shadow-lg" /> : <FileText size={40} className="drop-shadow-lg" />}
                                                </div>
                                            )}
                                            
                                            {/* Overlay Gradient */}
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
                                            
                                            {/* Type Badge */}
                                            <div className="absolute top-3 right-3 flex gap-2">
                                                {tutorial.isFeatured && (
                                                    <span className="px-2 py-1 rounded-lg bg-yellow-500/90 text-white text-[10px] font-bold shadow-lg backdrop-blur-sm flex items-center gap-1">
                                                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span> 精选
                                                    </span>
                                                )}
                                                <span className={`px-2 py-1 rounded-lg text-white text-[10px] font-bold shadow-lg backdrop-blur-sm flex items-center gap-1 ${tutorial.type === 'video' ? 'bg-purple-600/90' : 'bg-emerald-600/90'}`}>
                                                    {tutorial.type === 'video' ? <Video size={10} /> : <FileText size={10} />}
                                                    {tutorial.type === 'video' ? '视频' : '文章'}
                                                </span>
                                            </div>

                                            {/* Play Button Overlay for Video */}
                                            {tutorial.type === 'video' && (
                                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 transform scale-50 group-hover:scale-100">
                                                    <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/40 shadow-xl">
                                                        <Play size={24} fill="currentColor" className="ml-1" />
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Content Area */}
                                        <div className="p-6 flex flex-col flex-grow relative">
                                            <h3 className="font-bold text-[var(--glass-text-primary)] text-lg mb-3 line-clamp-2 leading-snug group-hover:text-blue-400 transition-colors">
                                                {tutorial.title}
                                            </h3>
                                            <p className="text-sm text-[var(--glass-text-secondary)] line-clamp-2 mb-6 flex-grow leading-relaxed opacity-80">
                                                {tutorial.description}
                                            </p>
                                            
                                            <div className="mt-auto pt-4 border-t border-[var(--glass-border-inner)] flex items-center justify-between text-xs font-medium">
                                                <span className="text-[var(--glass-text-tertiary)] flex items-center gap-1">
                                                    <Calendar size={12} /> {tutorial.date}
                                                </span>
                                                <div className="flex items-center text-blue-500 gap-1 group-hover:translate-x-1 transition-transform">
                                                    阅读详情 <ChevronRight size={14} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default TutorialsPage;
