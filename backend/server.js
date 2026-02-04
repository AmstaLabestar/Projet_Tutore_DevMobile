require('dotenv').config();
const app = require('./app');
const connectDB = require('./src/config/db');

// === CONFIGURATION ===
const PORT = process.env.PORT || 5000;

// === CONNEXION À MONGODB ===
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Serveur démarré sur le port ${PORT}`);
    console.log(`📍 Environnement: ${process.env.NODE_ENV || 'development'}`);
  });
});

// === GESTION DES ERREURS NON GÉRÉES ===
process.on('unhandledRejection', (err) => {
  console.error('❌ UNHANDLED REJECTION! Arrêt du serveur...');
  console.error(err.name, err.message);
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  console.error('❌ UNCAUGHT EXCEPTION! Arrêt du serveur...');
  console.error(err.name, err.message);
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('👋 SIGTERM reçu. Arrêt propre du serveur...');
  process.exit(0);
});
