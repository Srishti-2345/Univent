module.exports = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  let status = error.status || 500;
  let message = error.message || 'Internal server error.';
  if (error.name === 'ValidationError' || error.name === 'CastError') status = 400;
  if (error.code === 11000) { status = 409; message = 'An event with those details already exists.'; }
  if (status === 500) console.error(error);
  res.status(status).json({ success: false, error: message });
};
