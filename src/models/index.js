const sequelize = require('../config/database');
const User = require('./User');

const initDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Подключение к PostgreSQL установлено успешно!');
    
    await sequelize.sync({ alter: true });
    console.log('✅ Таблицы синхронизированы');
    
  } catch (error) {
    console.error('❌ Ошибка подключения к базе данных:', error.message);
    process.exit(1);
  }
};

module.exports = {
  sequelize,
  User,
  initDatabase
};
