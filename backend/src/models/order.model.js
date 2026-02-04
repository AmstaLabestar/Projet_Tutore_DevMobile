
const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  meal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Meal',
    required: [true, 'Le repas est obligatoire.']
  },
  name: {
    type: String,
    required: [true, 'Le nom du repas est obligatoire.'],
    trim: true
  },
  priceAtOrder: {
    type: Number,
    required: [true, 'Le prix du repas est obligatoire.'],
    min: [0, 'Le prix doit être positif.']
  },
  quantity: {
    type: Number,
    default: 1,
    min: [1, 'La quantité minimale est 1.']
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, "Le client est obligatoire."],
    index: true
  },
  cooker: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, "Le cuisinier est obligatoire."],
    index: true
  },
  deliveryPerson: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  orderItems: {
    type: [orderItemSchema],
    validate: {
      validator: v => v.length > 0,
      message: 'Une commande doit contenir au moins un article.'
    }
  },
  deliveryAddress: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        // Si le mode de réception est 'livraison', l'adresse est requise (non vide)
        if (this.deliveryOption === 'livraison') {
          return v && v.length > 0;
        }
        // Si c'est 'retrait', l'adresse est optionnelle (peut être vide ou absente)
        return true;
      },
      message: "L'adresse de livraison est obligatoire pour le mode 'livraison'."
    }
  },
  
  deliveryOption: {
    type: String,
    enum: ['livraison', 'retrait'],
    required: [true, "Le mode de réception est obligatoire."]
  },
  paymentMethod: {
    type: String,
    enum: ['mobile_money', 'cash'],
    required: [true, 'La méthode de paiement est obligatoire.']
  },
  paymentRef: { type: String, trim: true },
  totalAmount: {
    type: Number,
    min: [0, 'Le montant ne peut pas être négatif.']
  },
  status: {
    type: String,
    enum: ['reçu', 'acceptée', 'refusée', 'préparée', 'en_livraison', 'livrée'],
    default: 'reçu',
    index: true
  }
}, { timestamps: true });

orderSchema.index({ client: 1, createdAt: -1 });
orderSchema.index({ cooker: 1, status: 1 });
orderSchema.index({ deliveryPerson: 1, status: 1 });

orderSchema.methods.calculateTotal = function() {
  return this.orderItems.reduce((sum, item) => 
    sum + (item.priceAtOrder * item.quantity), 0
  );
};

orderSchema.pre('save', function(next) {
  if (this.isNew && this.totalAmount === undefined) { 
    // S'assurer qu'il est calculé si non fourni par le contrôleur
    this.totalAmount = this.calculateTotal(); 
  }
  next();
});

orderSchema.pre('save', async function(next) {
  if (!this.isNew) return next();
  
  try {
    const Meal = mongoose.model('Meal');
    
    for (const item of this.orderItems) {
      const meal = await Meal.findById(item.meal);
      
      if (!meal) {
        return next(new Error(`Le repas ${item.meal} n'existe pas.`));
      }
      
      if (!meal.cooker.equals(this.cooker)) {
        return next(new Error(`Le repas "${meal.name}" n'appartient pas au cuisinier sélectionné.`));
      }
      
      if (!meal.isAvailable) {
        return next(new Error(`Le repas "${meal.name}" n'est plus disponible.`));
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

orderSchema.pre(/^find/, function(next) {
  this.populate('client', 'nom prenom email telephone')
      .populate('cooker', 'nom prenom telephone')
      .populate('deliveryPerson', 'nom prenom telephone');
  next();
});

orderSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

orderSchema.methods.canTransitionTo = function(newStatus) {
  const transitions = {
    'reçu': ['acceptée', 'refusée'],
    'acceptée': ['préparée'],
    'préparée': ['en_livraison', 'livrée'],
    'en_livraison': ['livrée']
  };
  
  return transitions[this.status]?.includes(newStatus) || false;
};

orderSchema.methods.updateStatus = function(newStatus) {
  if (!this.canTransitionTo(newStatus)) {
    throw new Error(`Transition impossible de "${this.status}" vers "${newStatus}".`);
  }
  this.status = newStatus;
  return this.save();
};

module.exports = mongoose.model('Order', orderSchema);