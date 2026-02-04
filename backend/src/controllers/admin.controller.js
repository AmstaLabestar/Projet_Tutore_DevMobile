// admin.controller.js
const Order = require('../models/order.model');
const Meal = require('../models/meal.model');
const User = require('../models/user.model');

exports.getStats = asyncHandler(async (req, res) => {
  const totalOrders = await Order.countDocuments();
  const totalMeals = await Meal.countDocuments();
  const totalUsers = await User.countDocuments();

  const salesByCooker = await Order.aggregate([
    { $unwind: "$orderItems" },
    { $group: { _id: "$orderItems.meal", totalQty: { $sum: "$orderItems.quantity" } } },
    { $lookup: { from: "meals", localField: "_id", foreignField: "_id", as: "meal" } },
    { $unwind: "$meal" },
    { $group: { _id: "$meal.cooker", totalSales: { $sum: { $multiply: ["$meal.price", "$totalQty"] }}}}
  ]);

  ResponseHandler.success(res, { totalOrders, totalMeals, totalUsers, salesByCooker });
});
