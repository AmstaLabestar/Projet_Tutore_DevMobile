const express = require('express');
const { body, param } = require('express-validator');
const orderController = require('../controllers/order.controller');
const { protect, restrictTo, checkOrderAccess } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validation.middleware');

const router = express.Router();

// === VALIDATION SCHEMAS ===

const createOrderValidation = [
  body('cookerId').isMongoId().withMessage('ID cuisinier invalide'),
  body('orderItems').isArray({ min: 1 }).withMessage('La commande doit contenir au moins un article'),
  body('orderItems.*.meal').isMongoId().withMessage('ID du repas invalide'),
  body('orderItems.*.quantity').optional().isInt({ min: 1 }).withMessage('La quantité doit être au moins 1'),
  // body('deliveryAddress').trim().notEmpty().withMessage('Adresse de livraison requise'),
  body('deliveryAddress')
    .if(body('deliveryOption').equals('livraison')) 
    .trim()
    .notEmpty().withMessage('Adresse de livraison requise pour la livraison.'),
  body('deliveryOption').isIn(['livraison', 'retrait']).withMessage('Option de livraison invalide'),
  body('paymentMethod').isIn(['mobile_money', 'cash']).withMessage('Méthode de paiement invalide'),
  body('paymentRef').optional().trim(),
  validate
];

const updateStatusValidation = [
  param('id').isMongoId().withMessage('ID commande invalide'),
  body('status').isIn(['reçu', 'acceptée', 'refusée', 'préparée', 'en_livraison', 'livrée']).withMessage('Statut invalide'),
  validate
];

const assignDeliveryValidation = [
  param('id').isMongoId().withMessage('ID commande invalide'),
  body('deliveryPersonId').isMongoId().withMessage('ID livreur invalide'),
  validate
];

const mongoIdValidation = [
  param('id').isMongoId().withMessage('ID invalide'),
  validate
];

// === ROUTES ===

// Toutes les routes nécessitent une authentification
router.use(protect);

// Créer une commande (Client uniquement)
router.post('/', restrictTo('client', 'cuisinier'), createOrderValidation, orderController.createOrder);

// Récupérer toutes les commandes (Admin uniquement)
router.get('/', restrictTo('admin'), orderController.getAllOrders);

// Statistiques des commandes (Admin et Cuisinier)
router.get('/stats', restrictTo('admin', 'cuisinier'), orderController.getOrderStats);

// Récupérer mes commandes (Client)
router.get('/my-orders', restrictTo('client'), orderController.getMyOrders);

// Récupérer les commandes reçues (Cuisinier)
router.get('/cooker-orders', restrictTo('cuisinier'), orderController.getCookerOrders);

// Récupérer les livraisons (Livreur)
router.get('/delivery-orders', restrictTo('livreur'), orderController.getDeliveryOrders);

// Récupérer une commande par ID (avec vérification d'accès)
router.get('/:id', mongoIdValidation, checkOrderAccess, orderController.getOrderById);

// Mettre à jour le statut d'une commande
router.patch('/:id/status', checkOrderAccess, updateStatusValidation, orderController.updateOrderStatus);

// Assigner un livreur (Cuisinier ou Admin)
router.patch('/:id/assign-delivery', restrictTo('cuisinier', 'admin'), checkOrderAccess, assignDeliveryValidation, orderController.assignDeliveryPerson);

// Annuler une commande (Client uniquement)
router.patch('/:id/cancel', restrictTo('client'), mongoIdValidation, checkOrderAccess, orderController.cancelOrder);

module.exports = router;
