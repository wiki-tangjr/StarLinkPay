import React from 'react';
import { useConfig } from '../context/ConfigContext';
import { Link } from 'react-router-dom';
import { Play, ChevronRight, FileText, Video } from 'lucide-react';
import '../styles/glass.css';

const Posts = () => {
  const { tutorials } = useConfig();
  
  // Get featured posts (max 3) or fallback to latest 3
  const featuredPosts = tutorials.filter(t => t.isFeatured).slice(0, 3);
  const displayPosts = featuredPosts.length > 0 ? featuredPosts : tutorials.slice(0, 3);

  if (displayPosts.length === 0) return null;

  return (
    <div className="py-16 md:py-20" id="tutorial">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 md:mb-12">
          <div className="text-center md:text-left w-full md:w-auto">
            <span className="text-blue-400 text-xs md:text-sm font-bold tracking-widest uppercase mb-2 block">Tutorials</span>
            <h2 className="text-2xl md:text-3xl font-black text-[var(--glass-text-primary)]">充值教程 & 资讯</h2>
          </div>
          <Link to="/tutorials" className="hidden md:flex items-center text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors text-sm font-medium mt-4 md:mt-0">
            查看所有文章 <ChevronRight size={16} className="ml-1" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 lg:gap-8">
          {displayPosts.map((post, index) => (
            <Link 
              to={`/tutorial/${post.id}`}
              key={post.id} 
              className="glass group relative cursor-pointer overflow-hidden shadow-lg hover:shadow-blue-500/20 transition-all animate-fade-in-up flex flex-col h-full rounded-2xl border border-[var(--glass-border-outer)]"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="h-48 md:h-56 w-full bg-[var(--glass-bg-color)]/10 flex items-center justify-center relative overflow-hidden">
                {post.thumbnail ? (
                  <img src={post.thumbnail} alt={post.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center ${post.type === 'video' ? 'bg-gradient-to-br from-purple-900/40 to-blue-900/40' : 'bg-gradient-to-br from-green-900/40 to-teal-900/40'}`}>
                    {post.type === 'video' ? <Video size={48} className="text-white/50" /> : <FileText size={48} className="text-white/50" />}
                  </div>
                )}
                
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors"></div>
                
                {post.type === 'video' && (
                  <div className="absolute inset-0 flex items-center justify-center z-10">
                    <div className="bg-white/20 backdrop-blur-md p-3 md:p-4 rounded-full border border-white/30 transform group-hover:scale-110 transition-transform duration-300 shadow-lg">
                      <Play fill="white" className="text-white w-5 h-5 md:w-6 md:h-6 ml-1" />
                    </div>
                  </div>
                )}
                
                <div className="absolute top-3 right-3 px-2 py-1 rounded bg-black/60 text-white text-xs font-bold backdrop-blur-md border border-white/10">
                  {post.type === 'video' ? '视频' : '图文'}
                </div>
              </div>

              <div className="p-5 md:p-6 relative flex-1 flex flex-col">
                 <span className={`text-xs font-bold mb-2 block ${post.type === 'video' ? 'text-purple-400' : 'text-green-400'}`}>
                    {post.type === 'video' ? 'VIDEO GUIDE' : 'ARTICLE'}
                 </span>
                 <h3 className="text-[var(--glass-text-primary)] font-bold text-base md:text-lg group-hover:text-blue-400 transition-colors line-clamp-2 mb-3">{post.title}</h3>
                 <p className="text-[var(--glass-text-secondary)] text-xs line-clamp-2 mb-4 flex-1">{post.description}</p>
                 <div className="mt-auto flex items-center text-blue-400 text-xs md:text-sm font-medium group-hover:translate-x-1 transition-transform">
                   阅读详情 <ChevronRight size={14} className="ml-1" />
                 </div>
              </div>
            </Link>
          ))}
        </div>
        
        <div className="md:hidden mt-8 text-center">
          <Link to="/tutorials" className="inline-flex items-center text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors text-sm font-medium">
            查看所有文章 <ChevronRight size={16} className="ml-1" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Posts;
