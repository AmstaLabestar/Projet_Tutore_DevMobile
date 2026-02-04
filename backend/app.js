// === IMPORT DES PACKAGE =================================
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const morgan = require('morgan');
const ResponseHandler = require('./src/utils/responseHandler');
const ErrorHandlerMiddleware = require('./src/middlewares/errorHandler.middleware');

// === Routes ========================================
const authRoutes = require('./src/routes/auth.routes');
const mealRoutes = require('./src/routes/meal.routes');
const userRoutes = require('./src/routes/user.routes');
const orderRoutes = require('./src/routes/order.routes');
const reviewRoutes = require('./src/routes/review.routes')
const uploadRoutes = require("./src/routes/uploadRoutes.js");


// === INITIALISATION DE L'APP =======================
const app = express();

// === MIDDLEWARES DE SÉCURITÉ =====================================
app.use(helmet());           // Helmet : sécurise les headers HTTP
app.use(cors());             // CORS
app.use(hpp());              // HTTP parameter pollution
app.use(express.json());     // Parse JSON
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded

// === LOGGING ============
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

 // Rate limiting : limite le nombre de requêtes par IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,                  // max 100 requêtes par IP
  message: 'Trop de requêtes, veuillez réessayer plus tard'
});
app.use(limiter);

// === SANITIZATION MANUELLE (remplace xss-clean & express-mongo-sanitize) ===
const sanitizeInput = (obj) => {
  if (!obj || typeof obj !== 'object') return;
  for (const key in obj) {
    // Supprime les clés avec $ ou .
    if (key.includes('$') || key.includes('.')) delete obj[key];
    else if (typeof obj[key] === 'object') sanitizeInput(obj[key]);
    // Supprime les scripts dans les strings (XSS basique)
    else if (typeof obj[key] === 'string') {
      obj[key] = obj[key].replace(/<script.*?>.*?<\/script>/gi, '');
    }
  }
};

app.use((req, res, next) => {
  sanitizeInput(req.body);
  sanitizeInput(req.query);
  sanitizeInput(req.params);
  next();
});
// === SERVIR LES FICHIERS STATIQUES =====================
// app.use('/uploads', express.static('uploads'))
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// === ROUTES ========================
// app.use('/api/auth', authRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/meals', mealRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/order',orderRoutes);
app.use('/api/v1/review',reviewRoutes);
app.use("/api/v1/upload", uploadRoutes);

// === ROUTE TEST =====================
app.get('/', (req, res) => {
  ResponseHandler.success(res, null, 'API en ligne');
});

// === GESTION DES ERREURS ==============
app.use(ErrorHandlerMiddleware.handle);

module.exports = app;
