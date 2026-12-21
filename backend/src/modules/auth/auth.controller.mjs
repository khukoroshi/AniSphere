import * as authService from "./auth.service.mjs";
import { setAuthCookies, clearAuthCookies } from "../../utils/authCookies.mjs";

// Controller untuk Register
export const register = async (req, res, next) => {
  try {
    const newUser = await authService.registerUser(req.body);

    // Respon sukses ke frontend
    res.status(201).json({
      status: "success",
      message: "Registration successful",
      data: newUser,
    });
  } catch (error) {
    next(error); // Lempar error ke Global Error Handler
  }
};

// Controller untuk Login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await authService.loginUser(email, password);
    setAuthCookies(res, result.token);

    res.status(200).json({
      status: "success",
      message: "Login successful",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Controller untuk Get Profile
export const getProfile = async (req, res, next) => {
  try {
    // req.user didapat dari middleware protect
    const userInfo = await authService.getSessionUser(req.user);
    res.status(200).json({
      status: "success",
      message: "Profile retrieved successfully",
      data: { userInfo },
    });
  } catch (error) {
    next(error);
  }
};

// Controller untuk Logout (tanpa input, jadi tanpa schema Zod)
export const logout = (req, res) => {
  clearAuthCookies(res);
  res.status(200).json({ status: "success", message: "Logout successful" });
};
