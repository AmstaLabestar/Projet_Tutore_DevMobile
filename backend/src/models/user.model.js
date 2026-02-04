// ============================================
// 1. models/user.model.js
// ============================================
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/i;
const phoneRegex = /^\d{8}$/;

const userSchema = new mongoose.Schema({
  nom: { 
    type: String, 
    required: [true, "Le nom est obligatoire."],
    trim: true 
  },
  prenom: { 
    type: String, 
    required: [true, "Le prénom est obligatoire."],
    trim: true 
  },
  email: { 
    type: String, 
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
    match: [emailRegex, "Adresse email invalide."]
  },
  telephone: { 
    type: String, 
    unique: true,
    sparse: true,
    trim: true,
    match: [phoneRegex, "Numéro de téléphone invalide (8 chiffres requis)."]
  },
  motDePasse: { 
    type: String, 
    required: [true, "Le mot de passe est obligatoire."],
    minlength: [6, "Le mot de passe doit contenir au moins 6 caractères."],
    select: false
  },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },

  adresse: { type: String, trim: true },
  role: {
    type: String,
    enum: ['client', 'cuisinier', 'livreur', 'admin'],
    default: 'client'
  },
  dateInscription: { type: Date, default: Date.now }
}, { timestamps: true });

userSchema.index({ email: 1, telephone: 1 });

// Validation croisée
userSchema.pre('save', function(next) {
  if (this.isNew && !this.email && !this.telephone) {
    return next(new Error('Email ou téléphone requis pour la création du compte.'));
  }
  next();
});

// Hachage du mot de passe
userSchema.pre('save', async function(next) {
  if (!this.isModified('motDePasse')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.motDePasse = await bcrypt.hash(this.motDePasse, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Gestion des erreurs de duplication
userSchema.post('save', function(error, doc, next) {
  if (error.code === 11000) {
    if (error.keyPattern.email) {
      next(new Error('Cet email est déjà utilisé.'));
    } else if (error.keyPattern.telephone) {
      next(new Error('Ce numéro de téléphone est déjà utilisé.'));
    } else {
      next(error);
    }
  } else {
    next(error);
  }
});

userSchema.methods.comparerMotDePasse = async function(motDePasseCandidat) {
  return await bcrypt.compare(motDePasseCandidat, this.motDePasse);
};

userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.motDePasse;
  delete userObject.__v;
  return userObject;
};



module.exports = mongoose.model('User', userSchema);