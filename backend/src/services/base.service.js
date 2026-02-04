const AppError = require('../utils/errors/appError');
const { HTTP_STATUS, ERROR_MESSAGES } = require('../utils/constants');

class BaseService {
  constructor(Model) {
    this.Model = Model;
  }

  async findById(id, populate = '') {
    const doc = await this.Model.findById(id).populate(populate);
    if (!doc) {
      throw new AppError(
        ERROR_MESSAGES.NOT_FOUND(this.Model.modelName),
        HTTP_STATUS.NOT_FOUND
      );
    }
    return doc;
  }

  async findOne(filter, populate = '') {
    const doc = await this.Model.findOne(filter).populate(populate);
    if (!doc) {
      throw new AppError(
        ERROR_MESSAGES.NOT_FOUND(this.Model.modelName),
        HTTP_STATUS.NOT_FOUND
      );
    }
    return doc;
  }

  async find(filter = {}, options = {}) {
    const {
      populate = '',
      sort = '-createdAt',
      page = 1,
      limit = 10,
      select = ''
    } = options;

    const query = this.Model.find(filter);
    
    if (populate) query.populate(populate);
    if (sort) query.sort(sort);
    if (select) query.select(select);
    
    const skip = (page - 1) * limit;
    query.skip(skip).limit(limit);

    const [docs, total] = await Promise.all([
      query.exec(),
      this.Model.countDocuments(filter)
    ]);

    return {
      docs,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    };
  }

  async create(data) {
    return await this.Model.create(data);
  }

  async update(id, data) {
    const doc = await this.Model.findByIdAndUpdate(
      id,
      data,
      { new: true, runValidators: true }
    );

    if (!doc) {
      throw new AppError(
        ERROR_MESSAGES.NOT_FOUND(this.Model.modelName),
        HTTP_STATUS.NOT_FOUND
      );
    }

    return doc;
  }

  async delete(id) {
    const doc = await this.Model.findByIdAndDelete(id);
    if (!doc) {
      throw new AppError(
        ERROR_MESSAGES.NOT_FOUND(this.Model.modelName),
        HTTP_STATUS.NOT_FOUND
      );
    }
    return doc;
  }
}

module.exports = BaseService;