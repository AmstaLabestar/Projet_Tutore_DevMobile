// controllers/review.controller.js
const Review = require('../models/review.model');
const ResponseHandler = require('../utils/responseHandler');
const asyncHandler = require('../utils/asyncHandler');
const Meal = require('../models/meal.model');

exports.createReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const mealId = req.params.mealId;      // ▶️ On récupère le meal à partir de l’URL

  // 1) Vérifier que le repas existe
  const meal = await Meal.findById(mealId);
  if (!meal) {
    return ResponseHandler.fail(res, "Meal not found", 404);
  }

  // 2) Récupérer le cooker depuis le repas
  const cookerId = meal.cooker;

  // 3) Créer l’avis
  const review = await Review.create({
    author: req.user._id,
    meal: mealId,
    cooker: cookerId,
    rating,
    comment
  });

  ResponseHandler.success(res, { review }, "Avis créé", 201);
});

exports.getMealReviews = asyncHandler(async (req, res) => {
  const mealId = req.params.mealId;
  const reviews = await Review.find({ meal: mealId })
    .populate('author', 'nom prenom');

  ResponseHandler.success(res, { reviews });
});

exports.getReviewsForCooker = asyncHandler(async (req, res) => {
  const cookerId = req.params.cookerId;
  const reviews = await Review.find({ cooker: cookerId })
    .populate('author', 'nom prenom');

  ResponseHandler.success(res, { reviews });
});
