// === CONSTANTES HTTP ===
exports.HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
};

// === MESSAGES D'ERREUR ===
exports.ERROR_MESSAGES = {
  INVALID_TOKEN: 'Token invalide',
  TOKEN_EXPIRED: 'Token expiré, veuillez vous reconnecter',
  INVALID_ID: 'ID invalide',
  NOT_FOUND: (resource) => `${resource} non trouvé(e)`,
  ALREADY_EXISTS: (field) => `Ce ${field} est déjà utilisé`,
  VALIDATION_ERROR: 'Erreur de validation',
  UNAUTHORIZED: 'Non autorisé',
  FORBIDDEN: 'Accès interdit',
  SERVER_ERROR: 'Erreur serveur'
};

// === MESSAGES DE SUCCÈS ===
exports.SUCCESS_MESSAGES = {
  CREATED: (resource) => `${resource} créé(e) avec succès`,
  UPDATED: (resource) => `${resource} mis(e) à jour avec succès`,
  DELETED: (resource) => `${resource} supprimé(e) avec succès`
};