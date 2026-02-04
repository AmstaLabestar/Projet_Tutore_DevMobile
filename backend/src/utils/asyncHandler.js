/**
 * Wrapper pour gérer les erreurs asynchrones dans les contrôleurs
 * Évite d'avoir à écrire try/catch partout
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncHandler;