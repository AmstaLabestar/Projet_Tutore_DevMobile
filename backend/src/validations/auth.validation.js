// src/validations/auth.validation.js

const { body } = require('express-validator');

const signupValidation = [
  body('nom').notEmpty().withMessage('Le nom est requis'),
  body('prenom').notEmpty().withMessage('Le prénom est requis'),
  body('email').isEmail().withMessage('Email invalide').optional({ nullable: true }),
  body('telephone').isMobilePhone().withMessage('Téléphone invalide').optional({ nullable: true }),
  body('motDePasse').isLength({ min: 6 }).withMessage('Mot de passe trop court'),
];

const loginValidation = [
  body('identifier').notEmpty().withMessage('Email ou téléphone requis'),
  body('motDePasse').notEmpty().withMessage('Mot de passe requis'),
];

module.exports = { signupValidation, loginValidation };