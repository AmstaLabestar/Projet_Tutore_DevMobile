// === IMPORTS =================================
const express = require("express");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const hpp = require("hpp");
const morgan = require("morgan");
const ResponseHandler = require("./src/utils/responseHandler");
const ErrorHandlerMiddleware = require("./src/middlewares/errorHandler.middleware");

// === ROUTES ==================================
const authRoutes = require("./src/routes/auth.routes");
const mealRoutes = require("./src/routes/meal.routes");
const userRoutes = require("./src/routes/user.routes");
const orderRoutes = require("./src/routes/order.routes");
const reviewRoutes = require("./src/routes/review.routes");
const uploadRoutes = require("./src/routes/uploadRoutes.js");

// === APP =====================================
const app = express();
app.set("trust proxy", 1);

// === SECURITY MIDDLEWARES ====================
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);

const allowedOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (!allowedOrigins.length || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
  })
);

app.use(hpp());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// === LOGGING =================================
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Trop de requetes, veuillez reessayer plus tard"
});
app.use(limiter);

// === INPUT SANITIZATION ======================
const sanitizeInput = (obj) => {
  if (!obj || typeof obj !== "object") return;
  for (const key in obj) {
    if (key.includes("$") || key.includes(".")) {
      delete obj[key];
    } else if (typeof obj[key] === "object") {
      sanitizeInput(obj[key]);
    } else if (typeof obj[key] === "string") {
      obj[key] = obj[key].replace(/<script.*?>.*?<\/script>/gi, "");
    }
  }
};

app.use((req, res, next) => {
  sanitizeInput(req.body);
  sanitizeInput(req.query);
  sanitizeInput(req.params);
  next();
});

// === STATIC FILES ============================
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// === API ROUTES ==============================
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/meals", mealRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/order", orderRoutes);
app.use("/api/v1/review", reviewRoutes);
app.use("/api/v1/upload", uploadRoutes);

// === HEALTH ROUTE ============================
app.get("/", (req, res) => {
  ResponseHandler.success(res, null, "API en ligne");
});

// === ERROR HANDLER ===========================
app.use(ErrorHandlerMiddleware.handle);

module.exports = app;
