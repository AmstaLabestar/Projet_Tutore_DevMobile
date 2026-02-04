project-root/
├── models/
│   ├── user.model.js           # Modèle utilisateur
│   ├── meal.model.js           # Modèle repas
│   ├── order.model.js          # Modèle commande
│   └── refreshToken.model.js   # Modèle token de rafraîchissement
│
├── controllers/
│   ├── auth.controller.js      # Contrôleur authentification
│   ├── user.controller.js      # Contrôleur utilisateurs
│   ├── meal.controller.js      # Contrôleur repas
│   └── order.controller.js     # Contrôleur commandes
│
├── routes/
│   ├── auth.routes.js          # Routes authentification
│   ├── user.routes.js          # Routes utilisateurs
│   ├── meal.routes.js          # Routes repas
│   └── order.routes.js         # Routes commandes
│
├── middlewares/
│   ├── auth.middleware.js      # Middlewares d'authentification
│   └── validation.middleware.js # Middleware de validation
│
├── .env                        # Variables d'environnement (à créer)
├── .env.example               # Exemple de configuration
├── app.js                     # Configuration Express
├── server.js                  # Point d'entrée
└── package.json              # Dépendances