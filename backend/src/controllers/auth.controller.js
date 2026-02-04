// src/controllers/auth.controller.js
const asyncHandler = require('../utils/asyncHandler');
const ResponseHandler = require('../utils/responseHandler');
const { HTTP_STATUS } = require('../utils/constants');
const { ValidationError, UnauthorizedError } = require('../utils/AppError');

class AuthController {
  constructor(userService, authService) {
    this.userService = userService;
    this.authService = authService;
  }

  signup = asyncHandler(async (req, res) => {
    const { nom, prenom, email, telephone, motDePasse, adresse, role } = req.body;

    if (!email && !telephone) {
      throw new ValidationError('Email ou téléphone requis');
    }

    const existingUser = await this.userService.checkUserExists(email, telephone);
    if (existingUser) {
      const field = existingUser.email === email ? 'email' : 'téléphone';
      throw new ValidationError(`Un utilisateur avec cet ${field} existe déjà`);
    }

    const user = await this.userService.createUser({
      nom, prenom, email, telephone, motDePasse, adresse, role
    });

    const tokens = await this.authService.generateTokenPair(user._id);

    ResponseHandler.success(
      res,
      { user, ...tokens },
      'Inscription réussie',
      HTTP_STATUS.CREATED
    );
  });

  login = asyncHandler(async (req, res) => {
    const { identifier, motDePasse } = req.body;

    if (!identifier || !motDePasse) {
      throw new ValidationError('Email/téléphone et mot de passe requis');
    }

    const user = await this.userService.findByEmailOrPhone(identifier);

    if (!user || !(await user.comparerMotDePasse(motDePasse))) {
      throw new UnauthorizedError('Email/téléphone ou mot de passe incorrect');
    }

    const tokens = await this.authService.generateTokenPair(user._id);
    user.motDePasse = undefined;

    ResponseHandler.success(res, { user, ...tokens }, 'Connexion réussie');
  });

  refreshToken = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new ValidationError('Refresh token requis');
    }

    const decoded = this.authService.verifyRefreshToken(refreshToken);

    const RefreshToken = require('../models/refreshToken.model');
    const tokenDoc = await RefreshToken.findOne({ token: refreshToken });

    if (!tokenDoc) {
      throw new UnauthorizedError('Refresh token invalide');
    }

    if (tokenDoc.isExpired()) {
      await tokenDoc.deleteOne();
      throw new UnauthorizedError('Refresh token expiré');
    }

    const newAccessToken = this.authService.generateAccessToken(decoded.id);

    ResponseHandler.success(res, { accessToken: newAccessToken });
  });


  forgotPassword = asyncHandler(async (req, res) => {
    const { identifier } = req.body; // email ou telephone
    const authService = this.authService || require('../services/auth.service'); // ou via dependencies
    const result = await authService.generatePasswordResetToken(identifier);
    if (!result) return ResponseHandler.error(res, 'Utilisateur introuvable', 404);
    
    const { user, token } = result;
    // Pour V1 on log le token (ou envoie email avec nodemailer)
    console.log(`Reset token for ${user.email || user.telephone}: ${token}`);
    
    ResponseHandler.success(res, null, 'Token de réinitialisation généré. Vérifiez la console ou votre email.', 200);
  });
  resetPassword = asyncHandler(async (req, res) => {
    const { token, nouveauMotDePasse } = req.body;
    const authService = this.authService || require('../services/auth.service');
    const user = await authService.resetPassword(token, nouveauMotDePasse);
    if (!user) return ResponseHandler.error(res, 'Token invalide ou expiré', 400);
    ResponseHandler.success(res, null, 'Mot de passe mis à jour', 200);
  });

  logout = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    if (refreshToken) {
      const RefreshToken = require('../models/refreshToken.model');
      await RefreshToken.deleteOne({ token: refreshToken });
    }

    ResponseHandler.success(res, null, 'Déconnexion réussie');
  });

  me = asyncHandler(async (req, res) => {
    const user = await this.userService.findById(req.user._id);
    ResponseHandler.success(res, { user });
  });
}

module.exports = AuthController;
