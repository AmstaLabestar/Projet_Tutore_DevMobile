const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/refreshToken.model');
const crypto = require('crypto');
const User = require('../models/user.model');


class AuthService {
  generateAccessToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });
  }

  generateRefreshToken() {
    return jwt.sign({ type: 'refresh' }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
    });
  }

  async generateTokenPair(userId) {
    const accessToken = this.generateAccessToken(userId);
    const refreshToken = this.generateRefreshToken();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await RefreshToken.create({
      token: refreshToken,
      userId,
      expiresAt
    });

    return { accessToken, refreshToken };
  }

  verifyAccessToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET);
  }

  verifyRefreshToken(token) {
    return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  }

  async revokeRefreshToken(token) {
    return await RefreshToken.deleteOne({ token });

  }


  async generatePasswordResetToken(emailOrPhone) {
    const user = await User.findOne({
      $or: [{ email: emailOrPhone }, { telephone: emailOrPhone }]
    });
    if (!user) return null;

    const token = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 1000 * 60 * 60; // 1h
    await user.save();
    return { user, token };
  }


  async resetPassword(token, nouveauMotDePasse) {
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });
    if (!user) return null;

    user.motDePasse = nouveauMotDePasse;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    return user;
  }
}




module.exports = AuthService;