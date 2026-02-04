const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const router = express.Router();

// === CRÉATION DU DOSSIER UPLOADS SI N'EXISTE PAS ===
const uploadDir = "uploads/";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// === CONFIG STORAGE MULTER ===
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + file.originalname.replace(/\s+/g, "_");
    cb(null, uniqueName);
  }
});

// === FILTRE POUR ACCEPTER SEULEMENT LES IMAGES ===
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error("Seules les images sont autorisées (jpg, png, gif, webp)"));
  }
};

const upload = multer({ 
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});

// ========================================
// === ROUTE QUE TON FRONTEND APPELLE ===
// ========================================
router.post("/image", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        status: "error",
        message: "Aucun fichier reçu"
      });
    }

    // ⭐ TON FRONTEND ATTEND "url" (pas "fileUrl")
    const url = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;

    res.status(200).json({
      status: "success",
      message: "Image uploadée avec succès",
      url  // ← Clé attendue par le frontend
    });

  } catch (error) {
    console.error("Erreur upload:", error);
    res.status(500).json({
      status: "error",
      message: error.message || "Erreur serveur lors de l'upload"
    });
  }
});

// === ROUTE UPLOAD MULTIPLE (BONUS) ===
router.post("/multiple", upload.array("images", 5), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "Aucun fichier reçu"
      });
    }

    const urls = req.files.map(
      (file) => `${req.protocol}://${req.get("host")}/uploads/${file.filename}`
    );

    res.status(200).json({
      status: "success",
      message: "Images uploadées avec succès",
      urls
    });

  } catch (error) {
    console.error("Erreur upload:", error);
    res.status(500).json({
      status: "error",
      message: error.message || "Erreur serveur lors de l'upload"
    });
  }
});

module.exports = router;