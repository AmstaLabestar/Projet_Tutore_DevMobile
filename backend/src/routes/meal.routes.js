const express = require('express');
const { body, param } = require('express-validator');
const mealController = require('../controllers/meal.controller');
const reviewController = require('../controllers/review.controller');
const authController = require('../controllers/auth.controller');
const { protect, restrictTo, checkMealOwnership } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validation.middleware');

const router = express.Router();

// === VALIDATION SCHEMAS ===

const createMealValidation = [
  body('name').trim().notEmpty().withMessage('Le nom du repas est obligatoire')
    .isLength({ max: 100 }).withMessage('Le nom ne peut pas dépasser 100 caractères'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('La description ne peut pas dépasser 500 caractères'),
  body('ingredients').optional().isArray().withMessage('Les ingrédients doivent être un tableau'),
  body('price').isNumeric().withMessage('Le prix doit être un nombre')
    .custom(value => value >= 0).withMessage('Le prix ne peut pas être négatif'),
  body('imageUrl').optional().trim().isURL().withMessage('URL d\'image invalide'),
  body('preparationTime').isInt({ min: 5 }).withMessage('Le temps de préparation doit être au moins 5 minutes'),
  body('category').isIn(['plat_principal', 'accompagnement', 'dessert', 'boisson', 'autre']).withMessage('Catégorie invalide'),
  body('isAvailable').optional().isBoolean().withMessage('isAvailable doit être un booléen'),
  validate
];

const updateMealValidation = [
  param('id').isMongoId().withMessage('ID du repas invalide'),
  body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Nom invalide'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description trop longue'),
  body('ingredients').optional().isArray().withMessage('Les ingrédients doivent être un tableau'),
  body('price').optional().isNumeric().withMessage('Prix invalide')
    .custom(value => value >= 0).withMessage('Le prix ne peut pas être négatif'),
  body('imageUrl').optional().trim().isURL().withMessage('URL invalide'),
  body('preparationTime').optional().isInt({ min: 5 }).withMessage('Temps de préparation invalide'),
  body('category').optional().isIn(['plat_principal', 'accompagnement', 'dessert', 'boisson', 'autre']).withMessage('Catégorie invalide'),
  body('isAvailable').optional().isBoolean().withMessage('isAvailable doit être un booléen'),
  validate
];

const mongoIdValidation = [
  param('id').isMongoId().withMessage('ID invalide'),
  validate
];

const cookerIdValidation = [
  param('cookerId').isMongoId().withMessage('ID cuisinier invalide'),
  validate
];

// === ROUTES PUBLIQUES ===

// Récupérer tous les repas (avec filtres et pagination)
router.get('/', mealController.getAllMeals);

// Recherche avancée
router.get('/search', mealController.searchMeals);

// Récupérer mes repas (Cuisinier)
router.get('/my-meals', protect, restrictTo('cuisinier', 'admin'), mealController.getMyMeals);

// Récupérer un repas par ID
router.get('/:id', mongoIdValidation, mealController.getMealById);

// Récupérer les repas d'un cuisinier
router.get('/cooker/:cookerId', cookerIdValidation, mealController.getMealsByCooker);
router.post(
  '/:mealId/reviews', 
  protect,           // Il faut être connecté
  // authController.restrictTo('client'), // (Optionnel) Si vous voulez restreindre aux clients
  reviewController.createReview     // La fonction qui crée l'avis
);
// --- 3. ROUTE POUR LIRE LES AVIS D'UN REPAS ---
router.get('/:mealId/reviews', reviewController.getMealReviews);

// === ROUTES PROTÉGÉES ===

// Toutes les routes suivantes nécessitent une authentification
router.use(protect);

// Créer un repas (Cuisinier uniquement)
router.post('/', restrictTo('cuisinier', 'admin'), createMealValidation, mealController.createMeal);

// Mettre à jour un repas (Propriétaire ou Admin)
router.patch('/:id', checkMealOwnership, updateMealValidation, mealController.updateMeal);

// Supprimer un repas - soft delete (Propriétaire ou Admin)
router.delete('/:id', checkMealOwnership, mongoIdValidation, mealController.deleteMeal);

// Restaurer un repas supprimé (Propriétaire ou Admin)
router.post('/:id/restore', checkMealOwnership, mongoIdValidation, mealController.restoreMeal);

// Changer la disponibilité (Propriétaire ou Admin)
router.patch('/:id/toggle-availability', checkMealOwnership, mongoIdValidation, mealController.toggleAvailability);

module.exports = router;
