const Order = require('../models/order.model');
const Meal = require('../models/meal.model');


class OrderService {
  async createOrder(clientId, orderData) {
    const { cookerId, orderItems, deliveryAddress, deliveryOption, paymentMethod, paymentRef } = orderData;

    // Préparer les articles avec les prix actuels
    const preparedItems = [];
    for (const item of orderItems) {
      const meal = await Meal.findById(item.meal);
      
      if (!meal) {
        throw new Error(`Repas ${item.meal} non trouvé`);
      }

      if (!meal.isAvailable) {
        throw new Error(`Le repas "${meal.name}" n'est plus disponible`);
      }

      preparedItems.push({
        meal: meal._id,
        name: meal.name,
        priceAtOrder: meal.price,
        quantity: item.quantity || 1
      });
    }

    // Créer la commande
    const order = await Order.create({
      client: clientId,
      cooker: cookerId,
      orderItems: preparedItems,
      deliveryAddress,
      deliveryOption,
      paymentMethod,
      paymentRef
    });

    return await order.populate('client cooker');
  }

  async getOrderById(id) {
    return await Order.findById(id);
  }

  async getOrders(filter, options = {}) {
    const { page = 1, limit = 10, sort = '-createdAt' } = options;
    const skip = (page - 1) * limit;

    const orders = await Order.find(filter)
      .limit(parseInt(limit))
      .skip(skip)
      .sort(sort);

    const total = await Order.countDocuments(filter);

    return {
      orders,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    };
  }

  async updateOrderStatus(orderId, newStatus) {
    const order = await Order.findById(orderId);
    if (!order) throw new Error('Commande non trouvée');
    
    await order.updateStatus(newStatus);
    return order;
  }

  async assignDeliveryPerson(orderId, deliveryPersonId) {
    const order = await Order.findById(orderId);
    if (!order) throw new Error('Commande non trouvée');

    if (order.status !== 'préparée') {
      throw new Error('La commande doit être préparée avant d\'assigner un livreur');
    }

    if (order.deliveryOption !== 'livraison') {
      throw new Error('Pas besoin de livreur pour une commande en retrait');
    }

    order.deliveryPerson = deliveryPersonId;
    await order.save();
    await order.populate('deliveryPerson', 'nom prenom telephone');

    return order;
  }

  async getOrderStats(filter = {}) {
    const stats = await Order.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    const totalOrders = await Order.countDocuments(filter);
    const totalRevenue = await Order.aggregate([
      { $match: { ...filter, status: 'livrée' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    return {
      stats,
      totalOrders,
      totalRevenue: totalRevenue[0]?.total || 0
    };
  }
}

module.exports = OrderService;