
// routes/auth.routes.js
const express = require('express');
const { signupValidation, loginValidation } = require('../validations/auth.validation');
const ValidationMiddleware = require('../middlewares/validation.middleware'); 
const { authController } = require('../config/dependencies');
const router = express.Router();

router.post('/signup', signupValidation, ValidationMiddleware.validate, authController.signup);
router.post('/login', loginValidation, ValidationMiddleware.validate, authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/forgot-password', ValidationMiddleware.validate, authController.forgotPassword);
router.post('/reset-password', ValidationMiddleware.validate, authController.resetPassword);
router.post('/logout', authController.logout);

module.exports = router;
