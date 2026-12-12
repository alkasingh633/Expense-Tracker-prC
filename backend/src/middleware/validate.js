const ApiError = require("../utils/ApiError");

const validate =
  (schema, source = "body") =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        new ApiError(400, "Request validation failed", result.error.issues),
      );
    }
    if (source === "query") req.validatedQuery = result.data;
    else req[source] = result.data;
    next();
  };

module.exports = validate;
