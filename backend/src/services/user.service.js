const User = require('../models/user.model');

class UserService {
  async createUser(userData) {
    return await User.create(userData);
  }

  async findById(id) {
    return await User.findById(id);
  }

  async findByEmailOrPhone(identifier) {
    return await User.findOne({
      $or: [{ email: identifier }, { telephone: identifier }]
    }).select('+motDePasse');
  }

  async checkUserExists(email, telephone) {
    return await User.findOne({
      $or: [
        ...(email ? [{ email }] : []),
        ...(telephone ? [{ telephone }] : [])
      ]
    });
  }

  async updateUser(id, updates) {
    return await User.findByIdAndUpdate(id, updates, { 
      new: true, 
      runValidators: true 
    });
  }

  async deleteUser(id) {
    return await User.findByIdAndDelete(id);
  }

  async getUsers(filter, options = {}) {
    const { page = 1, limit = 10, sort = '-dateInscription' } = options;
    const skip = (page - 1) * limit;

    const users = await User.find(filter)
      .limit(parseInt(limit))
      .skip(skip)
      .sort(sort);

    const total = await User.countDocuments(filter);

    return {
      users,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    };
  }
}

module.exports = UserService;