const mongoose = require('mongoose');
const User = require('../models/user.model');
const HttpError = require('../utils/http-error');

const roles = ['student', 'club_admin', 'super_admin'];

exports.getProfile = (req, res) => {
  res.json({ success: true, data: req.user });
};

exports.updateUserRole = async (req, res) => {
  const { id } = req.params;
  const { role, clubId } = req.body || {};
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid user ID.');
  if (!roles.includes(role)) throw new HttpError(400, 'Role must be student, club_admin, or super_admin.');
  if (id === req.user.id) throw new HttpError(400, 'You cannot change your own role.');
  if (role === 'club_admin' && (!clubId || !mongoose.isValidObjectId(clubId))) {
    throw new HttpError(400, 'A valid clubId is required for club_admin.');
  }

  const user = await User.findByIdAndUpdate(id, {
    role,
    clubId: role === 'club_admin' ? clubId : null,
  }, { new: true, runValidators: true }).select('name email role clubId');
  if (!user) throw new HttpError(404, 'User not found.');
  res.json({ success: true, message: 'Role updated.', data: user });
};
