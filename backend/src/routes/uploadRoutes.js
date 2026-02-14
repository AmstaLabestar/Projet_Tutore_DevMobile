const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { getBaseUrl } = require("../utils/url.utils");

const router = express.Router();

// Keep uploads under backend/uploads so static route can serve the same files.
const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) return cb(null, true);
  return cb(new Error("Seules les images sont autorisees (jpg, png, gif, webp)"));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
});

router.post("/image", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        status: "error",
        message: "Aucun fichier recu"
      });
    }

    const url = `${getBaseUrl(req)}/uploads/${req.file.filename}`;

    return res.status(200).json({
      status: "success",
      message: "Image uploadee avec succes",
      url
    });
  } catch (error) {
    console.error("Erreur upload:", error);
    return res.status(500).json({
      status: "error",
      message: error.message || "Erreur serveur lors de l'upload"
    });
  }
});

router.post("/multiple", upload.array("images", 5), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "Aucun fichier recu"
      });
    }

    const urls = req.files.map((file) => `${getBaseUrl(req)}/uploads/${file.filename}`);

    return res.status(200).json({
      status: "success",
      message: "Images uploadees avec succes",
      urls
    });
  } catch (error) {
    console.error("Erreur upload:", error);
    return res.status(500).json({
      status: "error",
      message: error.message || "Erreur serveur lors de l'upload"
    });
  }
});

module.exports = router;
