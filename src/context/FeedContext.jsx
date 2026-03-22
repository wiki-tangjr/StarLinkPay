import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
// import PlatformIcon from '../components/PlatformIcon'; // No longer needed here
import { useConfig } from './ConfigContext';

const FeedContext = createContext();

export const useFeed = () => {
  return useContext(FeedContext);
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
    if (!nicknames || nicknames.length === 0) return 'User_888';
    const name = nicknames[Math.floor(Math.random() * nicknames.length)] || 'User_666';
    if (name.length > 4) {
        const start = name.substring(0, 2);
        const end = name.substring(name.length - 2);
        return `${start}***${end}`;
    } else {
        return `${name.substring(0, 1)}**`;
    }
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

  const seededRandom = (seed) => {
    let x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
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

  // 初始化数据
  useEffect(() => {
    // Only initialize if transactions are empty (first load or expired cache)
    if (transactions.length > 0) return;

    setTotalAmount(calculateInitialTotalAmount());

    // Use current time with high precision for seed, ensuring different data on every reload
    const now = new Date();
    const baseSeed = now.getTime(); // Use milliseconds directly for max entropy

    const initialData = Array.from({ length: 6 }).map((_, i) => {
      const itemSeed = baseSeed + i;
      
      const randomUserIndex = Math.floor(seededRandom(itemSeed) * nicknames.length);
      const randomUser = nicknames[randomUserIndex] || 'User_666';
      let maskedUser = randomUser;
      if (randomUser.length > 4) {
          const start = randomUser.substring(0, 2);
          const end = randomUser.substring(randomUser.length - 2);
          maskedUser = `${start}***${end}`;
      } else {
          maskedUser = `${randomUser.substring(0, 1)}**`;
      }

      const randomProductIndex = Math.floor(seededRandom(itemSeed + 100) * activeProducts.length);
      const randomProduct = activeProducts[randomProductIndex] || { name: '抖币充值', icon: '💎' };

      // 使用种子随机生成加权金额
      const r = seededRandom(itemSeed + 200);
      const weights = Array.isArray(feedConfig?.weights) && feedConfig.weights.length > 0
        ? feedConfig.weights
        : [0.3, 0.6, 0.85];
      let randomAmount = transactionAmounts[0];
      if (r < weights[0]) randomAmount = transactionAmounts[0];
      else if (r < weights[1]) randomAmount = transactionAmounts[1];
      else if (r < weights[2]) randomAmount = transactionAmounts[2];
      else randomAmount = transactionAmounts[3] || transactionAmounts[transactionAmounts.length - 1];

      // VIP Logic for Initial Data
      const vipRand = seededRandom(itemSeed + 500);
      let vipLevel = 'normal';
      let discount = 1;
      if (vipRand > 0.9) {
          vipLevel = 'svip';
          discount = 0.8;
      } else if (vipRand > 0.6) {
          vipLevel = 'vip';
          discount = 0.9;
      }
      const finalAmountValue = Math.floor(parseInt(randomAmount) * discount);
      const originalAmountStr = `${randomAmount} USDT`;

      const randomAvatarSeed = seededRandom(itemSeed + 300).toString(36).substring(7);
      const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${randomAvatarSeed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;

      // Random time between 10 seconds and 10 minutes for initial data too
      const randomSeconds = Math.floor(seededRandom(itemSeed + 400) * (600 - 10 + 1)) + 10;
      let timeDisplay = '';
      if (randomSeconds < 60) {
          timeDisplay = `${randomSeconds}秒前`;
      } else {
          timeDisplay = `${Math.floor(randomSeconds / 60)}分钟前`;
      }
      
      const itemTimestamp = Date.now() - (randomSeconds * 1000);

      return {
        id: itemTimestamp, 
        user: maskedUser,
        product: randomProduct.name || '抖币充值',
        productIcon: randomProduct.icon || '💎',
        amount: `${finalAmountValue} USDT`,
        amountValue: finalAmountValue,
        originalAmount: originalAmountStr,
        // iconColor: randomProduct.color,
        avatar: avatarUrl,     
        time: timeDisplay,
        timestamp: itemTimestamp,
        vipLevel
      };
    });
    
    // Sort transactions properly - convert time string to number for comparison
    initialData.sort((a, b) => b.timestamp - a.timestamp);
    
    setTransactions(initialData);
  }, [nicknames, activeProducts]);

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
