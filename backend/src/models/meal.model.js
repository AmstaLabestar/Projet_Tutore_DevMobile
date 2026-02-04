const mongoose = require('mongoose');

const mealSchema = new mongoose.Schema({
  cooker: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, "Le cuisinier est obligatoire."],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Le nom du repas est obligatoire.'],
    trim: true,
    maxlength: [100, 'Le nom ne peut pas dépasser 100 caractères.']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'La description ne peut pas dépasser 500 caractères.'],
    default: ''
  },
  ingredients: { type: [String], default: [] },
  price: {
    type: Number,
    required: [true, 'Le prix du repas est obligatoire.'],
    min: [0, 'Le prix ne peut pas être négatif.']
  },
  imageUrl: {
    type: String,
    default: 'https://via.placeholder.com/300x200?text=Repas'
  },
  preparationTime: {
    type: Number,
    required: [true, 'Le temps de préparation est obligatoire.'],
    min: [5, 'Le temps minimum est de 5 minutes.']
  },
  isAvailable: { type: Boolean, default: true },
  category: {
    type: String,
    enum: ['plat_principal', 'accompagnement', 'dessert', 'boisson', 'autre'],
    required: [true, 'La catégorie du repas est obligatoire.'],
    default: 'plat_principal'
  },

  //  rating
  ratingAverage: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
    set: (v) => Math.round(v * 10) / 10 // arrondi 4.666 → 4.7
  },

  ratingCount: {
    type: Number,
    default: 0
  },

  deletedAt: { type: Date, default: null }
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

// ======================= INDEX ===========================
mealSchema.index({ name: 'text', description: 'text', ingredients: 'text' });
mealSchema.index({ cooker: 1, isAvailable: 1, deletedAt: 1 });
mealSchema.index({ ratingAverage: -1 }); // tri 
mealSchema.index({ price: 1 });
mealSchema.index({ createdAt: -1 });


// ======================= VIRTUAL : REVIEWS ======================
mealSchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'meal'
});

mealSchema.virtual('orderCount', {
  ref: 'Order',
  localField: '_id',
  foreignField: 'orderItems.meal',
  count: true
});

// ======================= HOOK SOFT DELETE ======================
mealSchema.statics.findDeleted = function(filter) {
  return this.find({ ...filter, deletedAt: { $ne: null } });
};

mealSchema.pre(/^find/, function(next) {
  this.where({ deletedAt: null });
  next();
});

mealSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  this.isAvailable = false;
  return this.save();
};

mealSchema.methods.restore = function() {
  this.deletedAt = null;
  return this.save();
};


// ======================= METTRE À JOUR LA NOTE  ======================
mealSchema.statics.updateMealRating = async function(mealId) {
  const Review = mongoose.model("Review");

  const stats = await Review.aggregate([
    { $match: { meal: mealId } },
    {
      $group: {
        _id: '$meal',
        ratingAverage: { $avg: "$rating" },
        ratingCount: { $sum: 1 }
      }
    }
  ]);

  await this.findByIdAndUpdate(mealId, {
    ratingAverage: stats.length ? stats[0].ratingAverage : 0,
    ratingCount: stats.length ? stats[0].ratingCount : 0
  });
};


mealSchema.methods.toJSON = function() {
  const obj = this.toObject({ virtuals: true });
  delete obj.__v;
  delete obj.id;
  return obj;
};

module.exports = mongoose.model('Meal', mealSchema);
