import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { signAuthToken } from '../utils/token.js';

export async function registerFarmer(payload) {
  const normalizedEmail = payload.email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409, {
      email: 'Email is already registered.',
    });
  }

  const user = await User.create({
    name: payload.name.trim(),
    email: normalizedEmail,
    phone: payload.phone.trim(),
    password: payload.password,
    language: payload.language || 'en',
    village: payload.village.trim(),
    district: payload.district.trim(),
    state: payload.state.trim(),
    pinCode: payload.pinCode.trim(),
  });

  const token = signAuthToken(user._id.toString());
  return { user: user.toJSON(), token };
}

export async function loginFarmer({ identifier, password }) {
  const trimmed = identifier.trim();
  const query = trimmed.includes('@')
    ? { email: trimmed.toLowerCase() }
    : { phone: trimmed };

  const user = await User.findOne(query).select('+password');
  if (!user) {
    throw new AppError('Invalid email/mobile number or password.', 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email/mobile number or password.', 401);
  }

  const token = signAuthToken(user._id.toString());
  return { user: user.toJSON(), token };
}
