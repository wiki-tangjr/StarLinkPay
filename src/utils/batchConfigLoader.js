// 批量配置加载器
let configCache = null;
let loadingPromise = null;

export const loadAllConfigs = async () => {
  if (configCache) return configCache;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const keys = [
        'site_usdt_config',
        'site_banner_config', 
        'site_faq_config',
        'site_footer_config',
        'site_feed_config',
        'site_register_config',
        'site_referral_config',
        'site_contact_config',
        'site_basic_config',
        'site_tags',
        'site_tutorials',
        'queue_config'
      ];
      
      const res = await fetch(`/api/config/batch/${keys.join(',')}`);
      if (res.ok) {
        configCache = await res.json();
        return configCache;
      }
    } catch (e) {
      console.error('Batch config load failed:', e);
    }
    return {};
  })();

  return loadingPromise;
};

export const getConfig = (key, defaultValue) => {
  return configCache?.[key] || defaultValue;
};

export const clearCache = () => {
  configCache = null;
  loadingPromise = null;
};
