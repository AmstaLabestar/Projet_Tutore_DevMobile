
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  meal: { type: mongoose.Schema.Types.ObjectId, ref: 'Meal', required: true },
  cooker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, trim: true, maxlength: 1000 },
  createdAt: { type: Date, default: Date.now }
});

reviewSchema.index({ meal: 1 });
reviewSchema.index({ cooker: 1 });


// ==========  recalcul automatique de la note ==========
reviewSchema.post("save", async function() {
  await mongoose.model("Meal").updateMealRating(this.meal);
});

// Quand une review est supprimée / modifiée
reviewSchema.post("findOneAndDelete", async function(doc) {
  if (doc) {
    await mongoose.model("Meal").updateMealRating(doc.meal);
  }
});

reviewSchema.post("findOneAndUpdate", async function(doc) {
  if (doc) {
    await mongoose.model("Meal").updateMealRating(doc.meal);
  }
});

module.exports = mongoose.model('Review', reviewSchema);
