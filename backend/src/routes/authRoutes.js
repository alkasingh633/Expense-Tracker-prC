const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getUserProfile,
  updateProfile,
  changePassword,
  deleteAccount,
  logoutUser,
} = require("../controllers/authController");

// Import protect middleware correctly
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { registerSchema, loginSchema } = require("../schemas/authSchemas");
const { z } = require("zod");

router.post("/register", validate(registerSchema), registerUser);
router.post("/login", validate(loginSchema), loginUser);
router.get("/profile", protect, getUserProfile);
router.post("/logout", logoutUser);
router.patch(
  "/profile",
  protect,
  validate(
    z
      .object({
        name: z.string().trim().min(1).max(100).optional(),
        profileImage: z.string().url().max(2048).optional(),
      })
      .strict()
      .refine(
        (body) => Object.keys(body).length > 0,
        "At least one profile field is required",
      ),
  ),
  updateProfile,
);
router.patch(
  "/password",
  protect,
  validate(
    z
      .object({
        currentPassword: z.string().min(1).max(128),
        newPassword: z.string().min(6).max(128),
      })
      .strict(),
  ),
  changePassword,
);
router.delete(
  "/account",
  protect,
  validate(z.object({ password: z.string().min(1).max(128) }).strict()),
  deleteAccount,
);

module.exports = router;
