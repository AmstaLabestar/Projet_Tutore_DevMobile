// src/config/dependencies.js

// === Models ===
const User = require('../models/user.model');
const Meal = require('../models/meal.model');
const Order = require('../models/order.model');

// === Services ===
const UserService = require('../services/user.service');
const MealService = require('../services/meal.service');
const OrderService = require('../services/order.service');
const AuthService = require('../services/auth.service');

// === Controllers ===
const AuthController = require('../controllers/auth.controller');

// === Instanciation des services ===
const userService = new UserService(User);
const mealService = new MealService(Meal);
const orderService = new OrderService(Order, Meal);
const authService = new AuthService(); // si AuthService a besoin d'arguments, adapte ici

// === Instanciation des controllers ===
const authController = new AuthController(userService, authService);

// === Export pour utilisation dans routes ou ailleurs ===
module.exports = {
  userService,
  mealService,
  orderService,
  authService,
  authController
};
