const redis = require('redis');

let redisClient = null;

const initRedis = async () => {
  try {
    redisClient = redis.createClient({
      url: 'redis://localhost:6379'
    });

    redisClient.on('error', (err) => {
      console.warn('⚠️ Redis error:', err.message);
      redisClient = null;
    });

    await redisClient.connect();
    console.log('✅ Redis connected successfully');
  } catch (error) {
    console.warn('⚠️ Redis connection failed:', error.message);
    redisClient = null;
  }
};

const cacheMiddleware = (keyPrefix, ttlSeconds) => {
  return async (req, res, next) => {
    if (!redisClient) {
      return next();
    }

    try {
      const id = req.params.id || 'all';
      const cacheKey = `${keyPrefix}:${id}`;
      
      const cachedData = await redisClient.get(cacheKey);
      if (cachedData) {
        console.log(`📦 Cache HIT: ${cacheKey}`);
        const data = JSON.parse(cachedData);
        return res.json({
          source: 'cache',
          data,
          cachedAt: new Date().toISOString()
        });
      }
      
      console.log(`💾 Cache MISS: ${cacheKey}`);
      req.cacheKey = cacheKey;
      req.cacheTTL = ttlSeconds;
      next();
    } catch (error) {
      console.error('Cache error:', error.message);
      next();
    }
  };
};

const saveToCache = async (key, data, ttlSeconds) => {
  if (!redisClient) return;
  try {
    await redisClient.setEx(key, ttlSeconds, JSON.stringify(data));
    console.log(`💾 Saved to cache: ${key} (TTL: ${ttlSeconds}s)`);
  } catch (error) {
    console.error('Failed to save to cache:', error.message);
  }
};

const invalidateCache = async (pattern) => {
  if (!redisClient) return;
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
      console.log(`🗑️ Cache invalidated: ${pattern} (${keys.length} keys)`);
    }
  } catch (error) {
    console.error('Cache invalidation error:', error.message);
  }
};

module.exports = {
  initRedis,
  cacheMiddleware,
  saveToCache,
  invalidateCache
};
