const User = require('../models/user.model');

// === RÉCUPÉRER TOUS LES UTILISATEURS (Admin) ===
exports.getAllUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 10 } = req.query;

    // Construire le filtre
    const filter = {};
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { nom: { $regex: search, $options: 'i' } },
        { prenom: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { telephone: { $regex: search, $options: 'i' } }
      ];
    }

    // Pagination
    const skip = (page - 1) * limit;
    const users = await User.find(filter)
      .limit(parseInt(limit))
      .skip(skip)
      .sort('-dateInscription');

    const total = await User.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      results: users.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      data: { users }
    });

  } catch (error) {
    console.error('Erreur récupération utilisateurs:', error);
    res.status(500).json({
      status: 'error',
      message: 'Erreur lors de la récupération des utilisateurs'
    });
  }
};

// === RÉCUPÉRER UN UTILISATEUR PAR ID ===
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'Utilisateur non trouvé'
      });
    }

    res.status(200).json({
      status: 'success',
      data: { user }
    });

  } catch (error) {
    console.error('Erreur récupération utilisateur:', error);
    res.status(500).json({
      status: 'error',
      message: 'Erreur lors de la récupération de l\'utilisateur'
    });
  }
};

// === METTRE À JOUR UN UTILISATEUR ===
exports.updateUser = async (req, res) => {
  try {
    const { nom, prenom, email, telephone, adresse } = req.body;

    // Empêcher la modification du mot de passe et du rôle ici
    const updates = { nom, prenom, email, telephone, adresse };
    
    // Retirer les valeurs undefined
    Object.keys(updates).forEach(key => 
      updates[key] === undefined && delete updates[key]
    );

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'Utilisateur non trouvé'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Profil mis à jour avec succès',
      data: { user }
    });

  } catch (error) {
    console.error('Erreur mise à jour utilisateur:', error);
    res.status(400).json({
      status: 'error',
      message: error.message || 'Erreur lors de la mise à jour'
    });
  }
};

// === CHANGER LE MOT DE PASSE ===
exports.changePassword = async (req, res) => {
  try {
    const { ancienMotDePasse, nouveauMotDePasse } = req.body;

    if (!ancienMotDePasse || !nouveauMotDePasse) {
      return res.status(400).json({
        status: 'error',
        message: 'Ancien et nouveau mot de passe requis'
      });
    }

    // Récupérer l'utilisateur avec le mot de passe
    const user = await User.findById(req.params.id).select('+motDePasse');

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'Utilisateur non trouvé'
      });
    }

    // Vérifier l'ancien mot de passe
    const isMatch = await user.comparerMotDePasse(ancienMotDePasse);
    if (!isMatch) {
      return res.status(401).json({
        status: 'error',
        message: 'Ancien mot de passe incorrect'
      });
    }

    // Mettre à jour le mot de passe
    user.motDePasse = nouveauMotDePasse;
    await user.save();

    res.status(200).json({
      status: 'success',
      message: 'Mot de passe modifié avec succès'
    });

  } catch (error) {
    console.error('Erreur changement mot de passe:', error);
    res.status(500).json({
      status: 'error',
      message: 'Erreur lors du changement de mot de passe'
    });
  }
};

// === SUPPRIMER UN UTILISATEUR (Admin) ===
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'Utilisateur non trouvé'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Utilisateur supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur suppression utilisateur:', error);
    res.status(500).json({
      status: 'error',
      message: 'Erreur lors de la suppression'
    });
  }
};

// === CHANGER LE RÔLE D'UN UTILISATEUR (Admin) ===
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!role || !['client', 'cuisinier', 'livreur', 'admin'].includes(role)) {
      return res.status(400).json({
        status: 'error',
        message: 'Rôle invalide'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'Utilisateur non trouvé'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Rôle mis à jour avec succès',
      data: { user }
    });

  } catch (error) {
    console.error('Erreur mise à jour rôle:', error);
    res.status(500).json({
      status: 'error',
      message: 'Erreur lors de la mise à jour du rôle'
    });
  }
};

// === RÉCUPÉRER LES CUISINIERS ===
exports.getCookers = async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;

    const filter = { role: 'cuisinier' };
    if (search) {
      filter.$or = [
        { nom: { $regex: search, $options: 'i' } },
        { prenom: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;
    const cookers = await User.find(filter)
      .limit(parseInt(limit))
      .skip(skip)
      .select('nom prenom telephone adresse dateInscription');

    const total = await User.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      results: cookers.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      data: { cookers }
    });

  } catch (error) {
    console.error('Erreur récupération cuisiniers:', error);
    res.status(500).json({
      status: 'error',
      message: 'Erreur lors de la récupération des cuisiniers'
    });
  }
};

// === RÉCUPÉRER LES LIVREURS ===
exports.getDeliveryPersons = async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;

    const filter = { role: 'livreur' };
    if (search) {
      filter.$or = [
        { nom: { $regex: search, $options: 'i' } },
        { prenom: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;
    const deliveryPersons = await User.find(filter)
      .limit(parseInt(limit))
      .skip(skip)
      .select('nom prenom telephone dateInscription');

    const total = await User.countDocuments(filter);

    res.status(200).json({
      status: 'success',
      results: deliveryPersons.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      data: { deliveryPersons }
    });

  } catch (error) {
    console.error('Erreur récupération livreurs:', error);
    res.status(500).json({
      status: 'error',
      message: 'Erreur lors de la récupération des livreurs'
    });
  }
};