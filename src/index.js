require('dotenv').config();
const express = require('express');
const { initDatabase } = require('./models');
const { initRedis } = require('./middleware/cache');
const userRoutes = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`📝 ${req.method} ${req.url}`);
  next();
});

app.get('/', (req, res) => {
  res.json({
    message: 'API работает с Redis кэшированием!',
    endpoints: {
      create: 'POST /api/users',
      getAll: 'GET /api/users',
      getOne: 'GET /api/users/:id',
      update: 'PATCH /api/users/:id',
      delete: 'DELETE /api/users/:id'
    }
  });
});

app.use('/api/users', userRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `Маршрут ${req.originalUrl} не найден` });
});

app.use((err, req, res, next) => {
  console.error('❌ Ошибка:', err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

const startServer = async () => {
  await initDatabase();
  await initRedis();
  
  app.listen(PORT, () => {
    console.log(`
    🚀 Сервер запущен!
    📡 Адрес: http://localhost:${PORT}
    📖 API пользователей: http://localhost:${PORT}/api/users
    🗄️  Кэширование: Redis (TTL: 60 секунд)
    `);
  });
};

startServer();
