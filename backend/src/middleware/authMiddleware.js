const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");

const protect = async (req, res, next) => {
  try {
    let token;

    // Check Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }
    token ||= req.cookies?.token;

    if (!token) {
      throw new ApiError(401, "Not authorized. Please login first.");
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user information to request
    req.user = {
      id: decoded.id,
    };

    return next();
  } catch (error) {
    return next(
      new ApiError(401, "Invalid or expired token. Please login again."),
    );
  }
};

module.exports = { protect };
