import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Star, Quote, X } from 'lucide-react';
import { getAvatarUrl } from '../utils/adminUtils';
import '../styles/glass.css';

const Comments = () => {
  const [comments, setComments] = useState([]);
  const [selectedComment, setSelectedComment] = useState(null);

  // 随机生成 2025 年的日期
  const generateRandomDate2025 = () => {
    const start = new Date('2025-01-01');
    const end = new Date('2025-12-31');
    const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
    return date.toISOString().split('T')[0];
  };

  // 生成初始评论数据
  useEffect(() => {
    const rawComments = [
        {
            user: "如初太难",
            location: "杭州",
            rating: 5,
            text: "一开始以为是骗人的，我就充了115USDT进去试看，结果还真到账了，我现在在抖音等级都52级了，通过这个平台我赚到了一辆奔驰E300，非常值得推荐，老客户了，还可以找客服再要更低的优惠！！",
            date: "2024-03-15"
        },
        {
            user: "Emma",
            location: "青岛",
            rating: 4,
            text: "我在中国定居，因为大部分中国人都嫌弃我身上有体味，没有找到合适的工作，通过 StarLink，我现在有了稳定的工作收入，我第一次充值的那天正好遇到平台维护，我等了6个小时充值没有到账，我以为是骗人的，后面联系了客服，客服还是很热心的帮我处理了问题，非常感谢 StarLink的所有工作人员的热心服务",
            date: "2024-08-22"
        },
        {
            user: "Noah",
            location: "天津",
            rating: 5,
            text: "这个应用太棒了！充值超级快，每次都是秒到账。客服反应也很快，回复迅速并能立马解决问题。强烈推荐！",
            date: "2025-01-10"
        },
        {
            user: "Cole",
            location: "苏州",
            rating: 4,
            text: "第一次充值的时候，平台正好在维护。我等了六个小时还没到账，以为是被骗了。但是客服非常有帮助，很快帮我解决了问题。非常感谢 StarLink 的每一个人！",
            date: "2024-11-05"
        },
        {
            user: "一顿小皮锤",
            location: "上海",
            rating: 3,
            text: "充值资金没问题，没遇到过司法冻结，但充值速度一般，偶尔会卡顿，希望后续能优化一下。",
            date: "2025-05-18"
        },
        {
            user: "lebooo",
            location: "深圳",
            rating: 5,
            text: "好，值得推荐的平台，我会分享给朋友使用",
            date: "2024-06-30"
        },
        {
            user: "呱呱",
            location: "成都",
            rating: 5,
            text: "充值方便，客服热情",
            date: "2025-09-12"
        },
        {
            user: "不老",
            location: "北京",
            rating: 5,
            text: "资金安全性高，充值放心，整体体验不错",
            date: "2024-02-14"
        },
        {
            user: "藏匿温柔",
            location: "广州",
            rating: 5,
            text: "整体很好用，操作简单流畅，到账快，体验感挺好",
            date: "2026-01-08"
        },
        {
            user: "挚爱",
            location: "武汉",
            rating: 5,
            text: "平台大更新后更好用了！",
            date: "2025-12-25"
        },
        {
            user: "aaa不吃香菜",
            location: "重庆",
            rating: 3,
            text: "用着还行，但偶尔充值要等好久",
            date: "2024-09-03"
        }
    ];

    const generatedComments = rawComments.map((comment, index) => {
        // 如果是固定评价，但 location 包含 China 字符（兼容性处理），或者为了保险起见，再次强制替换
        // 实际上 rawComments 里的 location 已经是随机城市了，但是为了确保万无一失
        // 我们可以只展示 city，去掉可能的 (China) 后缀
        // 现在的逻辑是：location 已经是城市名了，所以 user 字段拼接时就是 "用户名 (城市名)"
        
        return {
            id: index,
            user: `${comment.user} (${comment.location})`,
            text: comment.text,
            rating: comment.rating,
            date: comment.date,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${index + 300}&backgroundColor=b6e3f4,c0aede,d1d4f9`
        };
    });

    // 复制一份用于无缝衔接
    setComments([...generatedComments, ...generatedComments]);
  }, []);

  const handleCommentClick = (comment) => {
    setSelectedComment(comment);
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
  };

  const handleCloseModal = () => {
    setSelectedComment(null);
    document.body.style.overflow = 'unset';
  };

  return (
    <div className="py-16 md:py-24 relative overflow-hidden" id="comments">
      {/* Decorative Background */}
      <div className="absolute -top-20 -right-20 w-64 h-64 md:w-96 md:h-96 bg-blue-600/10 rounded-full blur-[80px] md:blur-[100px]"></div>
      <div className="absolute -bottom-20 -left-20 w-64 h-64 md:w-96 md:h-96 bg-blue-500/10 rounded-full blur-[80px] md:blur-[100px]"></div>

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 relative z-10">
        <div className="text-center mb-12">
          <span className="text-blue-400 text-xs md:text-sm font-bold tracking-widest uppercase mb-2 block">Testimonials</span>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-[var(--glass-text-primary)] mb-4">用户真实评价</h2>
          <div className="w-16 md:w-20 h-1 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full mx-auto"></div>
        </div>

        {/* 滚动容器 */}
        <div className="relative w-full overflow-hidden mask-gradient-horizontal">
            <style>{`
                @keyframes scroll-left {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
                .animate-scroll {
                    animation: scroll-left 60s linear infinite;
                }
                .mask-gradient-horizontal {
                    mask-image: linear-gradient(to right, transparent, black 5%, black 95%, transparent);
                    -webkit-mask-image: linear-gradient(to right, transparent, black 5%, black 95%, transparent);
                }
                .pause-on-hover:hover {
                    animation-play-state: paused;
                }
            `}</style>
            
            <div className="flex w-max animate-scroll pause-on-hover">
                {comments.map((comment, index) => (
                    <div 
                        key={`${comment.id}-${index}`} 
                        onClick={() => handleCommentClick(comment)}
                        className="glass w-[300px] md:w-[350px] mx-3 md:mx-4 flex-shrink-0 p-6 shadow-lg cursor-pointer group hover:bg-white/20 transition-all"
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center">
                                <img src={getAvatarUrl(comment.avatar, comment.user)} alt={comment.user} className="w-10 h-10 rounded-full border-2 border-blue-500/30 mr-3" />
                                <div>
                                    <div className="text-[var(--glass-text-primary)] font-bold text-sm">{comment.user}</div>
                                    <div className="text-[var(--glass-text-secondary)] text-xs">{comment.date}</div>
                                </div>
                            </div>
                            <Quote size={16} className="text-blue-500/20" />
                        </div>
                        
                        <div className="flex mb-3">
                            {[...Array(5)].map((_, i) => (
                                <Star 
                                    key={i} 
                                    size={14} 
                                    className={`mr-0.5 ${i < comment.rating ? 'text-yellow-400 fill-current' : 'text-gray-400'}`} 
                                />
                            ))}
                        </div>
                        
                        <p className="text-[var(--glass-text-secondary)] text-sm leading-relaxed line-clamp-3">"{comment.text}"</p>
                    </div>
                ))}
            </div>
        </div>
      </div>

      {/* Comment Detail Modal */}
      {selectedComment && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div 
            className="glass w-full max-w-lg p-6 md:p-8 relative shadow-2xl transform transition-all scale-100"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={handleCloseModal}
              className="absolute top-4 right-4 text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors p-1"
            >
              <X size={24} />
            </button>

            <div className="flex items-center mb-6">
              <img
                src={getAvatarUrl(selectedComment.avatar, selectedComment.user)}
                alt={selectedComment.user} 
                className="w-16 h-16 rounded-full border-2 border-blue-500/30 mr-4" 
              />
              <div>
                <h3 className="text-xl font-bold text-[var(--glass-text-primary)]">{selectedComment.user}</h3>
                <div className="text-[var(--glass-text-secondary)] text-sm mt-1">{selectedComment.date}</div>
              </div>
            </div>

            <div className="flex mb-6">
              {[...Array(5)].map((_, i) => (
                <Star 
                  key={i} 
                  size={20} 
                  className={`mr-1 ${i < selectedComment.rating ? 'text-yellow-400 fill-current' : 'text-gray-400'}`} 
                />
              ))}
            </div>

            <div className="relative">
              <Quote size={32} className="absolute -top-4 -left-2 text-blue-500/10" />
              <div className="max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                <p className="text-[var(--glass-text-primary)] text-lg leading-relaxed relative z-10 pl-2">
                  {selectedComment.text}
                </p>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button 
                onClick={handleCloseModal}
                className="glass-btn"
              >
                关闭
              </button>
            </div>
          </div>
          
          {/* Click outside to close */}
          <div className="absolute inset-0 z-[-1]" onClick={handleCloseModal}></div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Comments;