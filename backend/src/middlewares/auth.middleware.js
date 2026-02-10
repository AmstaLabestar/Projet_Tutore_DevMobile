const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

// === MIDDLEWARE : Vérifier si l'utilisateur est authentifié ===
exports.protect = async (req, res, next) => {
  try {
    let token;

    // 1. Récupérer le token depuis l'header Authorization
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // 2. Vérifier si le token existe
    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'Vous devez être connecté pour accéder à cette ressource'
      });
    }

    // 3. Vérifier et décoder le token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Vérifier si l'utilisateur existe toujours
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'L\'utilisateur associé à ce token n\'existe plus'
      });
    }

    // 5. Attacher l'utilisateur à la requête
    req.user = user;
    next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        status: 'error',
        message: 'Token invalide'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'error',
        message: 'Token expiré, veuillez vous reconnecter'
      });
    }
    return res.status(500).json({
      status: 'error',
      message: 'Erreur d\'authentification'
    });
  }
};

// === MIDDLEWARE : Restreindre l'accès à certains rôles ===
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    // roles = ['admin', 'cuisinier']
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'Vous n\'avez pas la permission d\'effectuer cette action'
      });
    }
    next();
  };
};

// === MIDDLEWARE : Vérifier que l'utilisateur accède à ses propres données ===
exports.checkOwnership = (req, res, next) => {
  const resourceUserId = req.params.userId || req.params.id;
  
  // Admin peut tout voir
  if (req.user.role === 'admin') {
    return next();
  }
  
  // L'utilisateur ne peut accéder qu'à ses propres données
  if (req.user._id.toString() !== resourceUserId) {
    return res.status(403).json({
      status: 'error',
      message: 'Accès non autorisé à cette ressource'
    });
  }
  
  next();
};

// === MIDDLEWARE : Vérifier que le cuisinier possède le repas ===
exports.checkMealOwnership = async (req, res, next) => {
  try {
    const Meal = require('../models/meal.model');
    const meal = await Meal.findById(req.params.id);

    if (!meal) {
      return res.status(404).json({
        status: 'error',
        message: 'Repas non trouvé'
      });
    }

    // Admin peut tout modifier
    if (req.user.role === 'admin') {
      return next();
    }

    // Le cuisinier ne peut modifier que ses propres repas
    if (meal.cooker.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Vous ne pouvez modifier que vos propres repas'
      });
    }

    req.meal = meal; // Attacher le repas à la requête
    next();

  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Erreur lors de la vérification des permissions'
    });
  }
};

// === MIDDLEWARE : Vérifier que l'utilisateur a accès à la commande ===
exports.checkOrderAccess = async (req, res, next) => {
  try {
    const Order = require('../models/order.model');
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        status: 'error',
        message: 'Commande non trouvée'
      });
    }

    const userId = req.user._id.toString();

    const getId = (value) => {
      if (!value) return null;
      if (typeof value === 'string') return value;
      if (value._id) return value._id.toString();
      if (typeof value.toString === 'function') return value.toString();
      return null;
    };

    // Admin peut tout voir
    if (req.user.role === 'admin') {
      req.order = order;
      return next();
    }

    // Vérifier si l'utilisateur est lié à cette commande
    const clientId = getId(order.client);
    const cookerId = getId(order.cooker);
    const deliveryPersonId = getId(order.deliveryPerson);

    const isClient = clientId === userId;
    const isCooker = cookerId === userId;
    const isDeliveryPerson = deliveryPersonId === userId;

    if (!isClient && !isCooker && !isDeliveryPerson) {
      return res.status(403).json({
        status: 'error',
        message: 'Vous n\'avez pas accès à cette commande'
      });
    }

    req.order = order;
    req.userOrderRole = isClient ? 'client' : isCooker ? 'cooker' : 'deliveryPerson';
    next();

  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Erreur lors de la vérification des permissions'
    });
  }
};
