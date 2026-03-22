import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
// import PlatformIcon from '../components/PlatformIcon'; // No longer needed here
import { useConfig } from './ConfigContext';
import { getAvatarUrl } from '../utils/adminUtils';

const FeedContext = createContext();

export const useFeed = () => {
  return useContext(FeedContext);
};

// 打码函数 - 隐藏用户名中间部分
const maskUsername = (username) => {
  if (!username || username.length === 0) return '***';
  if (username.length === 1) return '*';
  if (username.length === 2) return username[0] + '*';

  // 对于长度 >= 3 的用户名，显示首尾，中间用 * 代替
  const start = username.substring(0, 1);
  const end = username.substring(username.length - 1);
  const middleLength = username.length - 2;
  const middle = '*'.repeat(Math.min(middleLength, 2)); // 最多显示2个*

  return start + middle + end;
};

export const FeedProvider = ({ children }) => {
  const { feedConfig, categories } = useConfig();
  // Restore localStorage persistence for transactions
  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem('feed_transactions');
      if (!saved) return [];
      
      let parsed = JSON.parse(saved);
      // Filter out transactions older than 1 hour to keep it somewhat fresh but persistent
      const oneHourAgo = Date.now() - 3600000;
      parsed = parsed.filter(t => t.timestamp > oneHourAgo);
      
      return parsed;
    } catch (e) {
      return [];
    }
  });

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('feed_transactions', JSON.stringify(transactions));
  }, [transactions]);

  const [totalAmount, setTotalAmount] = useState(() => {
    try {
      const saved = localStorage.getItem('feed_total_amount');
      return saved ? parseFloat(saved) : 0;
    } catch (e) {
      return 0;
    }
  });

  useEffect(() => {
    localStorage.setItem('feed_total_amount', totalAmount.toString());
  }, [totalAmount]);

  const isHovered = useRef(false);

  // 网名库 - 从数据库获取
  const [nicknames, setNicknames] = useState([]);

  // 加载昵称列表
  useEffect(() => {
    const loadNicknames = async () => {
      try {
        const res = await fetch('/api/feed/nicknames');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setNicknames(data);
          } else {
            // 使用默认昵称
            setNicknames(['User_888', 'User_666', 'Alice', 'Bob', 'Chen', 'David']);
          }
        }
      } catch (e) {
        console.error('Failed to load nicknames:', e);
        setNicknames(['User_888', 'User_666', 'Alice', 'Bob', 'Chen', 'David']);
      }
    };
    loadNicknames();
  }, []);

  // 充值档位 - 对应网站的 USDT 档位 (from config or default)
  const transactionAmounts = Array.isArray(feedConfig?.amounts) && feedConfig.amounts.length > 0
    ? feedConfig.amounts
    : ['115', '230', '411', '550'];

  // 获取加权随机金额
  const getWeightedAmount = (randomFunc = Math.random) => {
    const r = randomFunc();
    const weights = Array.isArray(feedConfig?.weights) && feedConfig.weights.length > 0
      ? feedConfig.weights
      : [0.3, 0.6, 0.85];
    
    for (let i = 0; i < weights.length; i++) {
      if (r < weights[i]) return transactionAmounts[i];
    }
    return transactionAmounts[weights.length] || transactionAmounts[transactionAmounts.length - 1];
  };

  // Filter enabled products if config exists
  const activeProducts = React.useMemo(() => {
      // 1. Get enabled names from feedConfig
      const enabledNames = Array.isArray(feedConfig?.enabledProducts) ? feedConfig.enabledProducts : [];
      
      // 2. Filter categories that match enabled names
      // If enabledProducts is empty or undefined, use all categories
      let availableCats = Array.isArray(categories) ? categories : [];
      if (enabledNames.length > 0) {
          availableCats = categories.filter(c => enabledNames.includes(c.name));
      }
      
      // If filtering resulted in empty (e.g. name mismatch), fallback to all
      if (availableCats.length === 0) availableCats = Array.isArray(categories) ? categories : [];
      if (availableCats.length === 0) {
          availableCats = [{ name: '抖币充值', icon: '💎' }];
      }

      return availableCats;
  }, [categories, feedConfig.enabledProducts]);

  // 生成随机昵称
  const generateRandomName = () => {
    if (!nicknames || nicknames.length === 0) return 'U**8';
    const name = nicknames[Math.floor(Math.random() * nicknames.length)] || 'U**6';
    return maskUsername(name);
  };

  const generateTransaction = () => {
    const randomUser = generateRandomName();
    const randomProduct = activeProducts[Math.floor(Math.random() * activeProducts.length)] || { name: '抖币充值', icon: '💎' };
    const baseAmount = getWeightedAmount();
    const originalAmountStr = `${baseAmount} USDT`;
    
    // VIP Logic (30% VIP, 10% SVIP)
    const rand = Math.random();
    let vipLevel = 'normal';
    let discount = 1;
    
    if (rand > 0.9) { // 10% SVIP
        vipLevel = 'svip';
        discount = 0.8;
    } else if (rand > 0.6) { // 30% VIP
        vipLevel = 'vip';
        discount = 0.9;
    }

    const finalAmountValue = Math.floor(parseInt(baseAmount) * discount);
    
    const randomSeed = Math.random().toString(36).substring(7);
    const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${randomSeed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
    
    // For live feed, new transactions are always "Just now" or "1 second ago"
    // Since we are adding it real-time, the time should be "Just now"
    const timeDisplay = '刚刚';

    return {
      id: Date.now() + Math.random(),
      user: randomUser,
      product: randomProduct.name || '抖币充值',
      productIcon: randomProduct.icon || '💎',
      amount: `${finalAmountValue} USDT`,
      amountValue: finalAmountValue,
      originalAmount: originalAmountStr,
      // iconColor: randomProduct.color, // Deprecated
      avatar: avatarUrl,     
      time: timeDisplay,
      timestamp: Date.now(), // Add timestamp for dynamic calculation
      vipLevel
    };
  };

  // 根据当前时间计算今日初始总额
  const calculateInitialTotalAmount = () => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const diffMs = now - startOfDay;
    const diffMinutes = Math.floor(diffMs / 60000); 
    
    const estimatedTransactions = Math.floor(diffMinutes / 3); 
    const estimatedTotal = estimatedTransactions * 300; 
    
    const dateSeed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    const pseudoRandom = (seed) => {
      let x = Math.sin(seed) * 10000;
      return x - Math.floor(x);
    };
    
    const fluctuation = Math.floor(pseudoRandom(dateSeed) * 500);
    
    return Math.max(0, estimatedTotal + fluctuation);
  };

  // 添加真实用户交易
  const addRealTransaction = (newTx) => {
    setTransactions(prev => {
        // 将新交易放在最前面
        const updated = [newTx, ...prev.slice(0, 6)];
        return updated;
    });
    setTotalAmount(prev => prev + (newTx.amountValue || 0));
  };

  // 初始化数据 - 从数据库加载真实订单
  useEffect(() => {
    // Only initialize if transactions are empty (first load or expired cache)
    if (transactions.length > 0) return;

    // 确保昵称和商品数据已加载
    if (!nicknames || nicknames.length === 0 || !activeProducts || activeProducts.length === 0) {
      return;
    }

    const loadRealTransactions = async () => {
      try {
        // 从数据库加载最近的成功订单
        const res = await fetch('/api/feed/recent-orders?limit=3');
        if (res.ok) {
          const orders = await res.json();

          if (Array.isArray(orders) && orders.length > 0) {
            // 转换真实订单为 Feed 格式
            const realData = orders.slice(0, 3).map(order => {
              const user = order.user || {};
              const product = order.product || {};

              // 获取用户昵称（从昵称库中随机选择，然后打码）
              let displayName = nicknames[Math.floor(Math.random() * nicknames.length)];
              displayName = maskUsername(displayName);

              // 获取产品信息
              const productName = product.name || '充值';
              const productIcon = product.icon || '💎';

              // 获取金额
              const amount = parseInt(order.amount) || 0;
              const originalAmount = parseInt(order.originalPrice) || amount;

              // 获取 VIP 等级
              const vipLevel = user.vipLevel || 'normal';

              // 获取头像
              const avatar = getAvatarUrl(user.avatar, user.username);

              // 计算时间差
              const createdAt = new Date(order.createdAt).getTime();
              const now = Date.now();
              const diffSeconds = Math.floor((now - createdAt) / 1000);
              let timeDisplay = '刚刚';
              if (diffSeconds < 60) {
                timeDisplay = `${diffSeconds}秒前`;
              } else if (diffSeconds < 3600) {
                timeDisplay = `${Math.floor(diffSeconds / 60)}分钟前`;
              } else {
                timeDisplay = `${Math.floor(diffSeconds / 3600)}小时前`;
              }

              return {
                id: order.id,
                user: displayName,
                product: productName,
                productIcon: productIcon,
                amount: `${amount} USDT`,
                amountValue: amount,
                originalAmount: `${originalAmount} USDT`,
                avatar: avatar,
                time: timeDisplay,
                timestamp: createdAt,
                vipLevel
              };
            });

            // 按时间倒序排列
            realData.sort((a, b) => b.timestamp - a.timestamp);
            setTransactions(realData);

            // 计算总金额
            const total = realData.reduce((sum, tx) => sum + tx.amountValue, 0);
            setTotalAmount(total);
            return;
          }
        }
      } catch (e) {
        console.error('Failed to load real transactions:', e);
      }

      // 如果加载真实数据失败或没有订单，使用虚假数据作为后备
      setTotalAmount(calculateInitialTotalAmount());

      // 生成虚假数据作为后备 - 使用真实的昵称库和商品库
      const fallbackData = Array.from({ length: 3 }).map((_, i) => {
        // 从昵称库中随机选择，然后打码
        let randomUser = nicknames[Math.floor(Math.random() * nicknames.length)];
        randomUser = maskUsername(randomUser);

        // 从商品库中随机选择
        const randomProduct = activeProducts[Math.floor(Math.random() * activeProducts.length)];

        // 随机金额 - 使用配置中的金额
        const randomAmount = transactionAmounts[Math.floor(Math.random() * transactionAmounts.length)];

        // VIP 概率
        const rand = Math.random();
        let vipLevel = 'normal';
        let discount = 1;
        if (rand > 0.9) {
          vipLevel = 'svip';
          discount = 0.8;
        } else if (rand > 0.6) {
          vipLevel = 'vip';
          discount = 0.9;
        }

        const finalAmount = Math.floor(parseInt(randomAmount) * discount);

        // 随机时间
        const randomSeconds = Math.floor(Math.random() * 600) + 10;
        const timestamp = Date.now() - (randomSeconds * 1000);

        let timeDisplay = '刚刚';
        if (randomSeconds < 60) {
          timeDisplay = `${randomSeconds}秒前`;
        } else {
          timeDisplay = `${Math.floor(randomSeconds / 60)}分钟前`;
        }

        const randomSeed = Math.random().toString(36).substring(7);
        const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${randomSeed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;

        return {
          id: `fallback-${i}-${Date.now()}`,
          user: randomUser,
          product: randomProduct.name || '充值',
          productIcon: randomProduct.icon || '💎',
          amount: `${finalAmount} USDT`,
          amountValue: finalAmount,
          originalAmount: `${randomAmount} USDT`,
          avatar: avatar,
          time: timeDisplay,
          timestamp: timestamp,
          vipLevel
        };
      });

      fallbackData.sort((a, b) => b.timestamp - a.timestamp);
      setTransactions(fallbackData);
    };

    loadRealTransactions();
  }, [nicknames, activeProducts, transactionAmounts]);

  // 定时生成新数据
  useEffect(() => {
    let timeoutId;

    const scheduleNextUpdate = () => {
      if (!feedConfig.enabled) return;

      // 随机延迟 (使用配置)
      const minDelay = 10000; // 10 seconds
      const maxDelay = 600000; // 10 minutes
      const delay = Math.floor(Math.random() * (maxDelay - minDelay)) + minDelay;
      
      timeoutId = setTimeout(() => {
        try {
            if (!isHovered.current) {
                const newItem = generateTransaction();
                
                setTotalAmount(prevAmount => prevAmount + newItem.amountValue);

                setTransactions(prev => {
                  const newTransactions = [newItem, ...prev.slice(0, 6)];
                  return newTransactions;
                });
            }
        } catch (error) {
            console.error("Feed generation error:", error);
        } finally {
            scheduleNextUpdate(); // Always schedule next update
        }
      }, delay);
    };

    if (feedConfig.enabled) {
      scheduleNextUpdate();
    }

    return () => clearTimeout(timeoutId);
  }, [feedConfig]); // 依赖 feedConfig，当配置改变时重新调度

  const value = {
    transactions,
    totalAmount,
    isHovered,
    addRealTransaction
  };

  return (
    <FeedContext.Provider value={value}>
      {children}
    </FeedContext.Provider>
  );
};
