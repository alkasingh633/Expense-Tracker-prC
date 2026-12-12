const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Expense = require("../models/Expense");
const Budget = require("../models/Budget");
const RecurringRule = require("../models/RecurringRule");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
const persistentCookieOptions = {
  ...cookieOptions,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const createToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  profileImage: user.profileImage || "",
});

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser)
    throw new ApiError(409, "An account already exists with this email");
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
  });
  res.cookie("token", createToken(user._id), persistentCookieOptions);
  res
    .status(201)
    .json({ message: "Registration successful", user: publicUser(user) });
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password, remember } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    "+password",
  );
  if (!user || !(await user.comparePassword(password)))
    throw new ApiError(401, "Invalid email or password");
  res.cookie(
    "token",
    createToken(user._id),
    remember ? persistentCookieOptions : cookieOptions,
  );
  res.json({ message: "Login successful", user: publicUser(user) });
});

const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");
  res.json({ user: publicUser(user) });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, profileImage } = req.body;
  const fields = Object.fromEntries(
    Object.entries({ name, profileImage }).filter(
      ([, value]) => value !== undefined,
    ),
  );
  if (!Object.keys(fields).length)
    throw new ApiError(400, "Provide at least one profile field");
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: fields },
    { returnDocument: "after", runValidators: true },
  );
  if (!user) throw new ApiError(404, "User not found");
  res.json({ user: publicUser(user) });
});

const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("+password");
  if (!user || !(await user.comparePassword(req.body.currentPassword)))
    throw new ApiError(400, "Current password is incorrect");
  user.password = req.body.newPassword;
  await user.save();
  res.json({ message: "Password updated successfully" });
});

const deleteAccount = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("+password");
  if (!user || !(await user.comparePassword(req.body.password)))
    throw new ApiError(400, "Password is incorrect");
  await Promise.all([
    Expense.deleteMany({ user: user._id }),
    Budget.deleteMany({ user: user._id }),
    RecurringRule.deleteMany({ user: user._id }),
  ]);
  await user.deleteOne();
  res.clearCookie("token", cookieOptions);
  res.json({ message: "Account deleted" });
});

const logoutUser = (_req, res) => {
  res.clearCookie("token", cookieOptions);
  res.json({ message: "Logged out" });
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateProfile,
  changePassword,
  deleteAccount,
  logoutUser,
};
