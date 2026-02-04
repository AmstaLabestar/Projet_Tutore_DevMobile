//review.routes.js
const router = require('express').Router();
const { protect, restrictTo } = require('../middlewares/auth.middleware');
const reviewController = require('../controllers/review.controller');

router.use(protect);
router.post('/', restrictTo('client'), reviewController.createReview); // only client can post reviews
router.get('/meal/:mealId', reviewController.getMealReviews);
router.get('/cooker/:cookerId', reviewController.getReviewsForCooker);

module.exports = router;
