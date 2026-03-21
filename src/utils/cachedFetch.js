// API 请求缓存工具
const cache = new Map();
const pending = new Map();

export const cachedFetch = async (url, options = {}, cacheTime = 5000) => {
    const key = url + JSON.stringify(options);
    
    // 检查缓存
    const cached = cache.get(key);
    if (cached && Date.now() - cached.time < cacheTime) {
        return cached.data;
    }
    
    // 检查是否有相同请求正在进行
    if (pending.has(key)) {
        return pending.get(key);
    }
    
    // 发起新请求
    const promise = fetch(url, options).then(res => res.json());
    pending.set(key, promise);
    
    try {
        const data = await promise;
        cache.set(key, { data, time: Date.now() });
        return data;
    } finally {
        pending.delete(key);
    }
};
