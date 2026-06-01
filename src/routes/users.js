const express = require('express');
const router = express.Router();
const { User } = require('../models');
const { cacheMiddleware, saveToCache, invalidateCache } = require('../middleware/cache');

// POST
router.post('/', async (req, res) => {
  try {
    const { first_name, last_name, age } = req.body;
    
    if (!first_name || !last_name) {
      return res.status(400).json({ error: 'first_name и last_name обязательны' });
    }
    
    const now = Date.now();
    const user = await User.create({
      first_name,
      last_name,
      age: age || null,
      created_at: now,
      updated_at: now
    });
    
    await invalidateCache('users:*');
    
    res.status(201).json({ message: 'Пользователь создан', user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET all (с кэшем 60 сек)
router.get('/', 
  cacheMiddleware('users', 60),
  async (req, res) => {
    try {
      const users = await User.findAll({ order: [['created_at', 'DESC']] });
      
      if (req.cacheKey) {
        await saveToCache(req.cacheKey, users, req.cacheTTL);
      }
      
      res.json({ source: 'database', count: users.length, users });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
});

// GET one (с кэшем 60 сек)
router.get('/:id',
  cacheMiddleware('users', 60),
  async (req, res) => {
    try {
      const user = await User.findByPk(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'Пользователь не найден' });
      }
      
      if (req.cacheKey) {
        await saveToCache(req.cacheKey, user, req.cacheTTL);
      }
      
      res.json({ source: 'database', user });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
});

// PATCH
router.patch('/:id', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    
    const { first_name, last_name, age } = req.body;
    if (first_name !== undefined) user.first_name = first_name;
    if (last_name !== undefined) user.last_name = last_name;
    if (age !== undefined) user.age = age;
    user.updated_at = Date.now();
    
    await user.save();
    await invalidateCache('users:*');
    
    res.json({ message: 'Пользователь обновлён', user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    
    await user.destroy();
    await invalidateCache('users:*');
    
    res.json({ message: 'Пользователь удалён', deletedId: req.params.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
