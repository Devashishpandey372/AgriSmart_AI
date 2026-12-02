import * as authService from '../services/authService.js';
import { clearAuthCookie, setAuthCookie } from '../utils/token.js';

export async function register(req, res, next) {
  try {
    const { user, token } = await authService.registerFarmer(req.body);
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Farmer account registered successfully.',
      user,
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { user, token } = await authService.loginFarmer(req.body);
    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      user,
    });
  } catch (error) {
    next(error);
  }
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
}

export function getMe(req, res) {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
}
