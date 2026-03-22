import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { nicknames as defaultNicknames } from '../data/nicknames';

const ConfigContext = createContext();

export const useConfig = () => useContext(ConfigContext);

export const ConfigProvider = ({ children }) => {
  // State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [usdtConfig, setUsdtConfig] = useState({});
  const [adminPath, setAdminPath] = useState('admin');
  const [bannerConfig, setBannerConfig] = useState({});
  const [faqConfig, setFaqConfig] = useState([]);
  const [footerConfig, setFooterConfig] = useState({});
  const [feedConfig, setFeedConfig] = useState({});
  const [registerConfig, setRegisterConfig] = useState({});
  const [referralConfig, setReferralConfig] = useState({});
  const [contactConfig, setContactConfig] = useState({});
  const [basicConfig, setBasicConfig] = useState({});
  const [tags, setTags] = useState([]);
  const [tutorials, setTutorials] = useState([]);
  const [queueConfig, setQueueConfig] = useState({});
  const [isAdminPathLoaded, setIsAdminPathLoaded] = useState(false);

  // Batch load all configs on mount
  useEffect(() => {
    const loadAll = async () => {
      try {
        // Parallel requests
        const [productsRes, categoriesRes, configsRes, adminPathRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/categories'),
          fetch('/api/config/batch/site_usdt_config,site_banner_config,site_faq_config,site_footer_config,site_feed_config,site_register_config,site_referral_config,site_contact_config,site_basic_config,site_tags,site_tutorials,queue_config'),
          fetch('/api/config/site_admin_path')
        ]);

        if (productsRes.ok) {
          const prods = await productsRes.json();
          // 处理 images 字段，将 JSON 字符串转换为数组
          const processedProds = Array.isArray(prods) ? prods.map(p => ({
            ...p,
            images: p.images && typeof p.images === 'string' ?
              (() => { try { return JSON.parse(p.images); } catch (e) { return []; } })()
              : (Array.isArray(p.images) ? p.images : [])
          })) : [];
          setProducts(processedProds);
        }
        if (categoriesRes.ok) {
          const cats = await categoriesRes.json();
          // 处理 images 字段，将 JSON 字符串转换为数组
          const processedCats = Array.isArray(cats) ? cats.map(c => ({
            ...c,
            images: c.images && typeof c.images === 'string' ?
              (() => { try { return JSON.parse(c.images); } catch (e) { return []; } })()
              : (Array.isArray(c.images) ? c.images : [])
          })) : [];
          setCategories(processedCats);
        }
        if (adminPathRes.ok) setAdminPath(await adminPathRes.json());
        
        if (configsRes.ok) {
          const configs = await configsRes.json();
          if (configs.site_usdt_config) setUsdtConfig(configs.site_usdt_config);
          if (configs.site_banner_config) setBannerConfig(configs.site_banner_config);
          if (configs.site_faq_config) setFaqConfig(configs.site_faq_config);
          if (configs.site_footer_config) setFooterConfig(configs.site_footer_config);
          if (configs.site_feed_config) setFeedConfig(configs.site_feed_config);
          if (configs.site_register_config) setRegisterConfig(configs.site_register_config);
          if (configs.site_referral_config) setReferralConfig(configs.site_referral_config);
          if (configs.site_contact_config) setContactConfig(configs.site_contact_config);
          if (configs.site_basic_config) setBasicConfig(configs.site_basic_config);
          if (configs.site_tags) setTags(Array.isArray(configs.site_tags) ? configs.site_tags : []);
          if (configs.site_tutorials) setTutorials(Array.isArray(configs.site_tutorials) ? configs.site_tutorials : []);
          if (configs.queue_config) setQueueConfig(configs.queue_config);
        }
      } catch (e) {
        console.error('Config load failed:', e);
      } finally {
        setIsAdminPathLoaded(true);
      }
    };
    loadAll();
  }, []);

  // Save helper
  const saveConfig = useCallback(async (key, value) => {
    try {
      const token = document.cookie.split('site_admin_token=')[1]?.split(';')[0];
      await fetch(`/api/config/${key}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(value)
      });
    } catch (e) {
      console.error(`Save ${key} failed:`, e);
    }
  }, []);

  // Update functions with auto-save
  const updateUsdtConfig = useCallback((newConfig) => {
    setUsdtConfig(prev => {
      const updated = { ...prev, ...newConfig };
      saveConfig('site_usdt_config', updated);
      return updated;
    });
  }, [saveConfig]);

  const updateBannerConfig = useCallback((newConfig) => {
    setBannerConfig(prev => {
      const updated = { ...prev, ...newConfig };
      saveConfig('site_banner_config', updated);
      return updated;
    });
  }, [saveConfig]);

  const updateFaqConfig = useCallback((newConfig) => {
    setFaqConfig(newConfig);
    saveConfig('site_faq_config', newConfig);
  }, [saveConfig]);

  const updateFooterConfig = useCallback((newConfig) => {
    setFooterConfig(prev => {
      const updated = { ...prev, ...newConfig };
      saveConfig('site_footer_config', updated);
      return updated;
    });
  }, [saveConfig]);

  const updateFeedConfig = useCallback((newConfig) => {
    setFeedConfig(prev => {
      const updated = { ...prev, ...newConfig };
      saveConfig('site_feed_config', updated);
      return updated;
    });
  }, [saveConfig]);

  const updateRegisterConfig = useCallback((newConfig) => {
    setRegisterConfig(prev => {
      const updated = { ...prev, ...newConfig };
      saveConfig('site_register_config', updated);
      return updated;
    });
  }, [saveConfig]);

  const updateReferralConfig = useCallback((newConfig) => {
    setReferralConfig(prev => {
      const updated = { ...prev, ...newConfig };
      saveConfig('site_referral_config', updated);
      return updated;
    });
  }, [saveConfig]);

  const updateContactConfig = useCallback((newConfig) => {
    setContactConfig(prev => {
      const updated = { ...prev, ...newConfig };
      saveConfig('site_contact_config', updated);
      return updated;
    });
  }, [saveConfig]);

  const updateBasicConfig = useCallback((newConfig) => {
    setBasicConfig(prev => {
      const updated = { ...prev, ...newConfig };
      saveConfig('site_basic_config', updated);
      return updated;
    });
  }, [saveConfig]);

  const updateAdminPath = useCallback((newPath) => {
    if (newPath && newPath.trim()) {
      setAdminPath(newPath.trim());
      saveConfig('site_admin_path', newPath.trim());
    }
  }, [saveConfig]);

  const refreshAdminPath = useCallback(async () => {
    try {
      const res = await fetch(`/api/config/site_admin_path?t=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'string') setAdminPath(data.trim());
      }
    } catch (e) {
      console.error('Refresh admin path failed:', e);
    }
  }, []);

  // Product/Category actions (simplified)
  const updateProduct = useCallback(async (id, data) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update product');
      }
      let updated = await res.json();

      // 处理 images 字段，将 JSON 字符串转换为数组
      if (updated.images && typeof updated.images === 'string') {
        try {
          updated.images = JSON.parse(updated.images);
        } catch (e) {
          updated.images = [];
        }
      }

      setProducts(prev => prev.map(p => p.id === id ? updated : p));
      return updated;
    } catch (error) {
      console.error('Update product error:', error);
      throw error;
    }
  }, []);

  const addProduct = useCallback(async (product) => {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product)
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to add product');
      }
      const newProduct = await res.json();
      setProducts(prev => [...prev, newProduct]);
      return newProduct;
    } catch (error) {
      console.error('Add product error:', error);
      throw error;
    }
  }, []);

  const deleteProduct = useCallback(async (id) => {
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to delete product');
      }
      setProducts(prev => prev.filter(p => p.id !== id));
    } catch (error) {
      console.error('Delete product error:', error);
      throw error;
    }
  }, []);

  const updateCategory = useCallback(async (id, data) => {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update category');
      }
      let updated = await res.json();

      // 处理 images 字段，将 JSON 字符串转换为数组
      if (updated.images && typeof updated.images === 'string') {
        try {
          updated.images = JSON.parse(updated.images);
        } catch (e) {
          updated.images = [];
        }
      }

      setCategories(prev => prev.map(c => c.id === id ? updated : c));
      return updated;
    } catch (error) {
      console.error('Update category failed:', error);
      throw error;
    }
  }, []);

  const addCategory = useCallback(async (category) => {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(category)
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to add category');
      }
      const newCategory = await res.json();
      setCategories(prev => [...prev, newCategory]);
      return newCategory;
    } catch (error) {
      console.error('Add category error:', error);
      throw error;
    }
  }, []);

  const deleteCategory = useCallback(async (id) => {
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to delete category');
      }
      setCategories(prev => prev.filter(c => c.id !== id));
    } catch (error) {
      console.error('Delete category error:', error);
      throw error;
    }
  }, []);

  const addTag = useCallback((name, color) => {
    setTags(prev => {
      const updated = [...prev, { id: Math.max(...prev.map(t => t.id), 0) + 1, name, color }];
      saveConfig('site_tags', updated);
      return updated;
    });
  }, [saveConfig]);

  const deleteTag = useCallback((id) => {
    setTags(prev => {
      const updated = prev.filter(t => t.id !== id);
      saveConfig('site_tags', updated);
      return updated;
    });
  }, [saveConfig]);

  const addTutorial = useCallback((tutorial) => {
    setTutorials(prev => {
      const updated = [...prev, { ...tutorial, id: Math.max(...prev.map(t => t.id), 0) + 1 }];
      saveConfig('site_tutorials', updated);
      return updated;
    });
  }, [saveConfig]);

  const updateTutorial = useCallback((id, data) => {
    setTutorials(prev => {
      const updated = prev.map(t => t.id === id ? { ...t, ...data } : t);
      saveConfig('site_tutorials', updated);
      return updated;
    });
  }, [saveConfig]);

  const deleteTutorial = useCallback((id) => {
    setTutorials(prev => {
      const updated = prev.filter(t => t.id !== id);
      saveConfig('site_tutorials', updated);
      return updated;
    });
  }, [saveConfig]);

  const resetConfig = useCallback(() => {
    // Reload from server
    window.location.reload();
  }, []);

  const value = {
    products, setProducts, categories, users, setUsers, orders, setOrders,
    usdtConfig, adminPath, bannerConfig, faqConfig, footerConfig, feedConfig,
    registerConfig, referralConfig, contactConfig, basicConfig, tags, tutorials, queueConfig,
    setQueueConfig, isAdminPathLoaded,
    updateProduct, addProduct, deleteProduct,
    updateCategory, addCategory, deleteCategory,
    updateUsdtConfig, updateAdminPath, updateBannerConfig, updateFaqConfig,
    updateFooterConfig, updateFeedConfig, updateRegisterConfig, updateReferralConfig,
    updateContactConfig, updateBasicConfig, refreshAdminPath,
    addTag, deleteTag, addTutorial, updateTutorial, deleteTutorial, resetConfig
  };

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
};

export const useAgentConfig = (agentId, key, defaultValue) => {
  const [state, setState] = useState(defaultValue);
  
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`/api/agent/${agentId}/config/${key}`);
        if (res.ok) setState(await res.json());
      } catch (e) {
        console.error('Agent config load failed:', e);
      }
    };
    load();
  }, [agentId, key]);

  return [state, setState];
};
