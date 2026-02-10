const Order = require('../models/order.model');
const Meal = require('../models/meal.model');
const User = require('../models/user.model'); 
const NotificationService = require('../services/notification.service');
const asyncHandler = require('../utils/asyncHandler'); // Importation du wrapper
const ResponseHandler = require('../utils/responseHandler'); 

// === CRÉER UNE COMMANDE ===
exports.createOrder = asyncHandler(async (req, res) => {
    const { orderItems, deliveryAddress, deliveryOption, paymentMethod, paymentRef } = req.body;

    if (!orderItems || !Array.isArray(orderItems) || orderItems.length === 0) {
        throw new Error('La commande doit contenir au moins un article');
    }

    let cookerId;
    const preparedItems = [];

    for (const item of orderItems) {
        const meal = await Meal.findById(item.meal);
        if (!meal || meal.deletedAt) {
            throw new Error(`Repas avec ID ${item.meal} non trouvé ou supprimé`);
        }

        if (!cookerId) cookerId = meal.cooker.toString();
        else if (cookerId !== meal.cooker.toString()) {
            throw new Error('Tous les repas doivent appartenir au même cuisinier');
        }

        if (!meal.isAvailable) {
            throw new Error(`Le repas "${meal.name}" n'est plus disponible.`);
        }

        preparedItems.push({
            meal: meal._id,
            name: meal.name,
            priceAtOrder: meal.price,
            quantity: item.quantity || 1
        });
    }

    const cooker = await User.findById(cookerId);
    if (!cooker) throw new Error('Cuisinier introuvable');

    // Un cuisinier ne peut pas commander ses propres repas
    if (req.user.role === 'cuisinier' && cookerId === req.user._id.toString()) {
        throw new Error('Un cuisinier ne peut pas commander ses propres repas');
    }

    const order = await Order.create({
        client: req.user._id,
        cooker: cookerId,
        orderItems: preparedItems,
        deliveryAddress: deliveryAddress || (deliveryOption === 'livraison' ? req.user.adresse : undefined),
        deliveryOption,
        paymentMethod,
        paymentRef
    });

    NotificationService.sendEmail(cooker.email, 'Nouvelle commande', `Commande ${order._id} reçue.`).catch(console.error);

    await order.populate('client cooker');

    ResponseHandler.success(res, { order }, 'Commande créée avec succès', 201);
});


// ---

// === RÉCUPÉRER TOUTES LES COMMANDES ===
exports.getAllOrders = asyncHandler(async (req, res) => {
    const { status, clientId, cookerId, deliveryPersonId, page = 1, limit = 10 } = req.query;

    // Construire le filtre
    const filter = {};
    if (status) filter.status = status;
    if (clientId) filter.client = clientId;
    if (cookerId) filter.cooker = cookerId;
    if (deliveryPersonId) filter.deliveryPerson = deliveryPersonId;

    // Pagination
    const limitNum = parseInt(limit);
    const skip = (parseInt(page) - 1) * limitNum;
    
    const orders = await Order.find(filter)
        .limit(limitNum)
        .skip(skip)
        .sort('-createdAt');

    const total = await Order.countDocuments(filter);
    const totalPages = Math.ceil(total / limitNum);

    ResponseHandler.success(res, { orders, total, page: parseInt(page), totalPages }, null, 200, orders.length);
});

// ---

// === RÉCUPÉRER UNE COMMANDE PAR ID ===
exports.getOrderById = asyncHandler(async (req, res) => {
    ResponseHandler.success(res, { order: req.order });
});

// ---

// === RÉCUPÉRER MES COMMANDES (Client) ===
exports.getMyOrders = asyncHandler(async (req, res) => {
    const { status, page = 1, limit = 10 } = req.query;

    const filter = { client: req.user._id };
    if (status) filter.status = status;

    const limitNum = parseInt(limit);
    const skip = (parseInt(page) - 1) * limitNum;
    
    const orders = await Order.find(filter)
        .limit(limitNum)
        .skip(skip)
        .sort('-createdAt');

    const total = await Order.countDocuments(filter);
    const totalPages = Math.ceil(total / limitNum);

    ResponseHandler.success(res, { orders, total, page: parseInt(page), totalPages }, null, 200, orders.length);
});

// ---

// === RÉCUPÉRER LES COMMANDES REÇUES (Cuisinier) ===
exports.getCookerOrders = asyncHandler(async (req, res) => {
    const { status, page = 1, limit = 10 } = req.query;

    const filter = { cooker: req.user._id };
    if (status) filter.status = status;

    const limitNum = parseInt(limit);
    const skip = (parseInt(page) - 1) * limitNum;
    
    const orders = await Order.find(filter)
        .limit(limitNum)
        .skip(skip)
        .sort('-createdAt');

    const total = await Order.countDocuments(filter);
    const totalPages = Math.ceil(total / limitNum);

    ResponseHandler.success(res, { orders, total, page: parseInt(page), totalPages }, null, 200, orders.length);
});

// ---

// === RÉCUPÉRER LES LIVRAISONS (Livreur) ===
exports.getDeliveryOrders = asyncHandler(async (req, res) => {
    const { status, page = 1, limit = 10 } = req.query;

    const filter = { deliveryPerson: req.user._id };
    if (status) filter.status = status;

    const limitNum = parseInt(limit);
    const skip = (parseInt(page) - 1) * limitNum;
    
    const orders = await Order.find(filter)
        .limit(limitNum)
        .skip(skip)
        .sort('-createdAt');

    const total = await Order.countDocuments(filter);
    const totalPages = Math.ceil(total / limitNum);

    ResponseHandler.success(res, { orders, total, page: parseInt(page), totalPages }, null, 200, orders.length);
});

// ---

// === METTRE À JOUR LE STATUT D'UNE COMMANDE ===
exports.updateOrderStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;
    const order = req.order;

    if (!status) {
        throw new Error('Le nouveau statut est requis'); // 400 Bad Request par défaut
    }

    // Vérifier les permissions selon le rôle
    if (req.user.role === 'cuisinier') {
        const cookerId = order?.cooker?._id
            ? order.cooker._id.toString()
            : order.cooker?.toString?.();

        // Vérifier que c'est bien le cuisinier de cette commande
        if (!cookerId || cookerId !== req.user._id.toString()) {
            throw new Error('Vous ne pouvez modifier que vos propres commandes', 403);
        }

        if (!['acceptée', 'refusée', 'préparée'].includes(status)) {
            throw new Error('Action non autorisée pour un cuisinier', 403);
        }
    } else if (req.user.role === 'livreur') {
        if (!['en_livraison', 'livrée'].includes(status)) {
            throw new Error('Action non autorisée pour un livreur', 403);
        }
    } else if (req.user.role === 'client') {
        // Le client n'a que le droit d'annuler
        throw new Error('Action non autorisée pour un client', 403);
    }

    const oldStatus = order.status;

    // Utiliser la méthode de transition du modèle
    // Cette méthode doit lancer une erreur si la transition est impossible
    await order.updateStatus(status);

    // Envoyer une notification au client si c'est un changement de statut de cuisinier
    if (req.user.role === 'cuisinier' && ['acceptée', 'refusée'].includes(status)) {
        const clientEmail = order.client.email;
        const statusFr = status === 'acceptée' ? 'acceptée' : 'refusée';
        const message = status === 'acceptée'
            ? `Excellente nouvelle ! Votre commande ${order._id} a été acceptée par le cuisinier et sa préparation a commencé.`
            : `Nous sommes désolés. Votre commande ${order._id} a été refusée par le cuisinier. Veuillez contacter le support si vous avez des questions.`;

        NotificationService.sendEmail(clientEmail, `Commande ${statusFr}`, message).catch(console.error);
        NotificationService.sendPush(order.client._id, {
            title: `Commande ${statusFr}`,
            body: message
        }).catch(console.error);
    }

    ResponseHandler.success(res, { order }, 'Statut de la commande mis à jour');
});

// ---

// === ASSIGNER UN LIVREUR (Cuisinier ou Admin) ===
exports.assignDeliveryPerson = asyncHandler(async (req, res) => {
    const { deliveryPersonId } = req.body;
    const order = req.order;

    if (!deliveryPersonId) {
        throw new Error('ID du livreur requis');
    }

    // Vérifier que la commande est au bon statut
    if (order.status !== 'préparée') {
        throw new Error('La commande doit être préparée avant d\'assigner un livreur');
    }

    // Vérifier que deliveryOption est 'livraison'
    if (order.deliveryOption !== 'livraison') {
        throw new Error('Pas besoin de livreur pour une commande en retrait');
    }

    // Vérifier que l'ID est celui d'un livreur (non implémenté ici, mais important)

    order.deliveryPerson = deliveryPersonId;
    await order.save();

    await order.populate('deliveryPerson', 'nom prenom telephone');

    ResponseHandler.success(res, { order }, 'Livreur assigné avec succès');
});

// ---

// === ANNULER UNE COMMANDE (Client uniquement si statut = reçu) ===
exports.cancelOrder = asyncHandler(async (req, res) => {
    const order = req.order;

    // Seul le client peut annuler
    if (req.userOrderRole !== 'client') {
        throw new Error('Seul le client peut annuler la commande', 403);
    }

    // On peut annuler seulement si la commande est encore "reçu"
    if (order.status !== 'reçu') {
        throw new Error('La commande ne peut plus être annulée');
    }

    // Utiliser la méthode de transition
    await order.updateStatus('refusée');

    ResponseHandler.success(res, { order }, 'Commande annulée avec succès');
});

// ---

// === STATISTIQUES DES COMMANDES (Admin/Cuisinier) ===
exports.getOrderStats = asyncHandler(async (req, res) => {
    const filter = {};
    
    // Si cuisinier, filtrer par ses commandes
    if (req.user.role === 'cuisinier') {
        filter.cooker = req.user._id;
    }

    const stats = await Order.aggregate([
        { $match: filter },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalAmount: { $sum: '$totalAmount' }
            }
        }
    ]);

    const totalOrders = await Order.countDocuments(filter);
    
    const totalRevenueResult = await Order.aggregate([
        { $match: { ...filter, status: 'livrée' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    
    const totalRevenue = totalRevenueResult[0]?.total || 0;

    ResponseHandler.success(res, { stats, totalOrders, totalRevenue });
});
