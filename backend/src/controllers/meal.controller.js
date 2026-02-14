const MealService = require('../services/meal.service');
const Meal = require('../models/meal.model');
const ResponseHandler = require('../utils/responseHandler');
const asyncHandler = require('../utils/asyncHandler');
const { SUCCESS_MESSAGES } = require('../utils/constants');
const { toAbsoluteUrl } = require('../utils/url.utils');

const mealService = new MealService(Meal);

const normalizeMealImageUrl = (meal, req) => {
  if (!meal) return meal;
  const normalizedMeal = typeof meal.toObject === 'function' ? meal.toObject() : meal;
  normalizedMeal.imageUrl = toAbsoluteUrl(req, normalizedMeal.imageUrl);
  return normalizedMeal;
};

const normalizeMealsImageUrls = (meals, req) => meals.map((meal) => normalizeMealImageUrl(meal, req));

// === CRÉER UN REPAS (Cuisinier uniquement) ===
exports.createMeal = asyncHandler(async (req, res) => {
  const { name, description, ingredients, price, imageUrl, preparationTime, category, isAvailable } = req.body;

  const meal = await mealService.createMeal(req.user._id, {
    name,
    description,
    ingredients,
    price,
    imageUrl,
    preparationTime,
    category,
    isAvailable
  });

  return ResponseHandler.success(
    res,
    { meal: normalizeMealImageUrl(meal, req) },
    SUCCESS_MESSAGES.CREATED('Repas'),
    201
  );
});

// === RÉCUPÉRER TOUS LES REPAS ===
exports.getAllMeals = asyncHandler(async (req, res) => {
  const { category, search, minPrice, maxPrice, cookerId, available, page = 1, limit = 12, sort = '-createdAt' } = req.query;

  const pageNumber = parseInt(page) || 1;
  const limitNumber = parseInt(limit) || 12;
  const skip = (pageNumber - 1) * limitNumber;

  // Construire le filtre
  const filter = {};
  if (category) filter.category = category;
  if (cookerId) filter.cooker = cookerId;
  if (available !== undefined) filter.isAvailable = available === 'true';
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
  }
  if (search) filter.$text = { $search: search };

  const meals = await Meal.find(filter)
    .populate('cooker', 'nom prenom telephone adresse')
    .limit(limitNumber)
    .skip(skip)
    .sort(sort);

  const total = await Meal.countDocuments(filter);
  const normalizedMeals = normalizeMealsImageUrls(meals, req);

  res.status(200).json({
    status: 'success',
    results: meals.length,
    total,
    page: pageNumber,
    totalPages: Math.ceil(total / limitNumber),
    data: { meals: normalizedMeals }
  });
});

// === RÉCUPÉRER UN REPAS PAR ID ===
exports.getMealById = asyncHandler(async (req, res) => {
  const meal = await Meal.findById(req.params.id)
    .populate('cooker', 'nom prenom telephone adresse');

  if (!meal) {
    return res.status(404).json({ status: 'error', message: 'Repas non trouvé' });
  }

  res.status(200).json({ status: 'success', data: { meal: normalizeMealImageUrl(meal, req) } });
});

// === RÉCUPÉRER MES REPAS (Cuisinier) ===
exports.getMyMeals = asyncHandler(async (req, res) => {
  const { page = 1, limit = 12, includeDeleted = false } = req.query;
  const pageNumber = parseInt(page) || 1;
  const limitNumber = parseInt(limit) || 12;
  const skip = (pageNumber - 1) * limitNumber;

  const filter = { cooker: req.user._id };
  const query = includeDeleted === 'true' ? Meal.findDeleted(filter) : Meal.find(filter);

  const meals = await query.limit(limitNumber).skip(skip).sort('-createdAt');
  const total = await Meal.countDocuments(filter);
  const normalizedMeals = normalizeMealsImageUrls(meals, req);

  res.status(200).json({
    status: 'success',
    results: meals.length,
    total,
    page: pageNumber,
    totalPages: Math.ceil(total / limitNumber),
    data: { meals: normalizedMeals }
  });
});

// === RÉCUPÉRER LES REPAS D'UN CUISINIER ===
exports.getMealsByCooker = asyncHandler(async (req, res) => {
  const { page = 1, limit = 12, includeDeleted = false } = req.query;
  const pageNumber = parseInt(page) || 1;
  const limitNumber = parseInt(limit) || 12;
  const skip = (pageNumber - 1) * limitNumber;

  const cookerId = req.params.cookerId;
  const filter = { cooker: cookerId };

  const query = includeDeleted === 'true' ? Meal.findDeleted(filter) : Meal.find(filter);

  const meals = await query.limit(limitNumber).skip(skip).sort('-createdAt');
  const total = await Meal.countDocuments(filter);
  const normalizedMeals = normalizeMealsImageUrls(meals, req);

  res.status(200).json({
    status: 'success',
    results: meals.length,
    total,
    page: pageNumber,
    totalPages: Math.ceil(total / limitNumber),
    data: { meals: normalizedMeals }
  });
});

// === METTRE À JOUR UN REPAS ===
exports.updateMeal = asyncHandler(async (req, res) => {
  const { name, description, ingredients, price, imageUrl, preparationTime, category, isAvailable } = req.body;

  const updates = { name, description, ingredients, price, imageUrl, preparationTime, category, isAvailable };
  Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);

  const meal = await Meal.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });

  if (!meal) return res.status(404).json({ status: 'error', message: 'Repas non trouvé' });

  res.status(200).json({
    status: 'success',
    message: 'Repas mis à jour avec succès',
    data: { meal: normalizeMealImageUrl(meal, req) }
  });
});

// === SUPPRIMER UN REPAS (Soft Delete) ===
exports.deleteMeal = asyncHandler(async (req, res) => {
  const meal = await Meal.findById(req.params.id);
  if (!meal) return res.status(404).json({ status: 'error', message: 'Repas non trouvé' });

  await meal.softDelete();
  res.status(200).json({ status: 'success', message: 'Repas supprimé avec succès' });
});

// === RESTAURER UN REPAS ===
exports.restoreMeal = asyncHandler(async (req, res) => {
  const meal = await Meal.findOne({ _id: req.params.id, deletedAt: { $ne: null } });
  if (!meal) return res.status(404).json({ status: 'error', message: 'Repas supprimé non trouvé' });

  await meal.restore();
  res.status(200).json({
    status: 'success',
    message: 'Repas restauré avec succès',
    data: { meal: normalizeMealImageUrl(meal, req) }
  });
});

// === CHANGER LA DISPONIBILITÉ D'UN REPAS ===
exports.toggleAvailability = asyncHandler(async (req, res) => {
  const meal = await Meal.findById(req.params.id);
  if (!meal) return res.status(404).json({ status: 'error', message: 'Repas non trouvé' });

  meal.isAvailable = !meal.isAvailable;
  await meal.save();

  res.status(200).json({
    status: 'success',
    message: `Repas ${meal.isAvailable ? 'disponible' : 'indisponible'}`,
    data: { meal: normalizeMealImageUrl(meal, req) }
  });
});



exports.searchMeals = asyncHandler(async (req, res) => {
  const { search, page = 1, limit = 12 } = req.query;
  if (!search) return res.status(400).json({ status: 'error', message: 'Terme de recherche requis' });

  const pageNumber = parseInt(page) || 1;
  const limitNumber = parseInt(limit) || 12;
  const skip = (pageNumber - 1) * limitNumber;

  const meals = await Meal.find({ $text: { $search: search }, isAvailable: true }, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .populate('cooker', 'nom prenom telephone')
    .limit(limitNumber)
    .skip(skip);

  const total = await Meal.countDocuments({ $text: { $search: search }, isAvailable: true });
  const normalizedMeals = normalizeMealsImageUrls(meals, req);

  res.status(200).json({
    status: 'success',
    results: meals.length,
    total,
    page: pageNumber,
    totalPages: Math.ceil(total / limitNumber),
    data: { meals: normalizedMeals }
  });
});
