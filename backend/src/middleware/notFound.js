module.exports = (req, _res, next) => {
  const ApiError = require("../utils/ApiError");
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};
