module.exports = (error, _req, res, _next) => {
  let statusCode = error.statusCode || 500;
  let message = error.message || "Internal server error";
  let errors = error.errors;

  if (error.name === "ValidationError" || error.name === "CastError")
    statusCode = 400;
  if (error.code === 11000) {
    statusCode = 409;
    message = "A record with this value already exists";
  }

  res.status(statusCode).json({ message, ...(errors ? { errors } : {}) });
};
