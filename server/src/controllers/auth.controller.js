const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const HttpError = require('../utils/http-error');

function issueToken(user) {
  if (!process.env.JWT_SECRET) throw new HttpError(503, 'Authentication is not configured. Set JWT_SECRET.');
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
  return {
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role, clubId: user.clubId },
  };
}

exports.register = async (req, res) => {
  if (!process.env.JWT_SECRET) throw new HttpError(503, 'Authentication is not configured. Set JWT_SECRET.');
  const { name, email, password, rollNumber } = req.body || {};
  if (!name?.trim() || !email?.trim() || !password) throw new HttpError(400, 'Name, email, and password are required.');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters.');
  const normalizedEmail = email.toLowerCase().trim();
  if (await User.exists({ email: normalizedEmail })) throw new HttpError(409, 'Email is already registered.');

  const user = await User.create({
    name: name.trim(), email: normalizedEmail, password: await bcrypt.hash(password, 10), rollNumber,
    role: 'student',
  });
  res.status(201).json({ success: true, message: 'Registered successfully.', data: issueToken(user) });
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email?.trim() || !password) throw new HttpError(400, 'Email and password are required.');
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, 'Invalid email or password.');
  }
  res.json({ success: true, message: 'Login successful.', data: issueToken(user) });
};
