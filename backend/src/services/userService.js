import User from '../models/User.js';
import AppError from '../utils/AppError.js';

const ALLOWED_PROFILE_FIELDS = [
  'name',
  'phone',
  'language',
  'village',
  'district',
  'state',
  'pinCode',
];

export async function getUserProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Farmer profile not found.', 404);
  }
  return user.toJSON();
}

export async function updateUserProfile(userId, updates) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Farmer profile not found.', 404);
  }

  for (const field of ALLOWED_PROFILE_FIELDS) {
    if (updates[field] !== undefined) {
      user[field] =
        typeof updates[field] === 'string' ? updates[field].trim() : updates[field];
    }
  }

  await user.save();
  return user.toJSON();
}
