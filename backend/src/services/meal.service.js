const Meal = require('../models/meal.model');

class MealService {
  async createMeal(cookerId, mealData) {
    return await Meal.create({ ...mealData, cooker: cookerId });
  }

  async getMealById(id) {
    return await Meal.findById(id).populate('cooker', 'nom prenom telephone adresse');
  }

  async getMeals(filter, options = {}) {
    const { page = 1, limit = 12, sort = '-createdAt' } = options;
    const skip = (page - 1) * limit;

    const meals = await Meal.find(filter)
      .populate('cooker', 'nom prenom telephone adresse')
      .limit(parseInt(limit))
      .skip(skip)
      .sort(sort);

    const total = await Meal.countDocuments(filter);

    return {
      meals,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    };
  }

  async updateMeal(id, updates) {
    return await Meal.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    });
  }

  async deleteMeal(id) {
    const meal = await Meal.findById(id);
    if (!meal) return null;
    await meal.softDelete();
    return meal;
  }

  async restoreMeal(id) {
    const meal = await Meal.findOne({ _id: id, deletedAt: { $ne: null } });
    if (!meal) return null;
    await meal.restore();
    return meal;
  }

  async toggleAvailability(id) {
    const meal = await Meal.findById(id);
    if (!meal) return null;
    meal.isAvailable = !meal.isAvailable;
    await meal.save();
    return meal;
  }

  async searchMeals(query, options = {}) {
    const { page = 1, limit = 12 } = options;
    const skip = (page - 1) * limit;

    const meals = await Meal.find(
      { $text: { $search: query }, isAvailable: true },
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' } })
      .populate('cooker', 'nom prenom telephone')
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Meal.countDocuments({ 
      $text: { $search: query }, 
      isAvailable: true 
    });

    return {
      meals,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    };
  }
}

module.exports = MealService;