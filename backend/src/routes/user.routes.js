const express = require('express');
const { body, param } = require('express-validator');
const userController = require('../controllers/user.controller');
const { protect, restrictTo, checkOwnership } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validation.middleware');

const router = express.Router();

// === VALIDATION SCHEMAS ===

const updateUserValidation = [
  param('id').isMongoId().withMessage('ID utilisateur invalide'),
  body('nom').optional().trim().isLength({ min: 2 }).withMessage('Le nom doit contenir au moins 2 caractères'),
  body('prenom').optional().trim().isLength({ min: 2 }).withMessage('Le prénom doit contenir au moins 2 caractères'),
  body('email').optional().trim().isEmail().withMessage('Email invalide').normalizeEmail(),
  body('telephone').optional().trim().matches(/^\d{8}$/).withMessage('Téléphone invalide (8 chiffres)'),
  body('adresse').optional().trim(),
  validate
];

const changePasswordValidation = [
  param('id').isMongoId().withMessage('ID utilisateur invalide'),
  body('ancienMotDePasse').trim().notEmpty().withMessage('Ancien mot de passe requis'),
  body('nouveauMotDePasse').trim().isLength({ min: 6 }).withMessage('Le nouveau mot de passe doit contenir au moins 6 caractères'),
  validate
];

const updateRoleValidation = [
  param('id').isMongoId().withMessage('ID utilisateur invalide'),
  body('role').isIn(['client', 'cuisinier', 'livreur', 'admin']).withMessage('Rôle invalide'),
  validate
];

// === ROUTES ===

// Toutes les routes nécessitent une authentification
router.use(protect);

// Récupérer tous les utilisateurs (Admin uniquement)
router.get('/', restrictTo('admin'), userController.getAllUsers);

// Récupérer les cuisiniers (Public pour les clients)
router.get('/cookers', userController.getCookers);

// Récupérer les livreurs (Admin et cuisiniers)
router.get('/delivery-persons', restrictTo('admin', 'cuisinier'), userController.getDeliveryPersons);

// Récupérer un utilisateur par ID
router.get('/:id', checkOwnership, userController.getUserById);

// Mettre à jour un utilisateur
router.patch('/:id', checkOwnership, updateUserValidation, userController.updateUser);

// Changer le mot de passe
router.patch('/:id/change-password', checkOwnership, changePasswordValidation, userController.changePassword);

// Supprimer un utilisateur (Admin uniquement)
router.delete('/:id', restrictTo('admin'), userController.deleteUser);

// Changer le rôle d'un utilisateur (Admin uniquement)
router.patch('/:id/role', restrictTo('admin'), updateRoleValidation, userController.updateUserRole);

module.exports = router;