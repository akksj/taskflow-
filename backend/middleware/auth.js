const passport = require('passport');

// Protect routes - require authentication
const protect = (req, res, next) => {
  passport.authenticate('jwt', { session: false }, (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Please log in to continue',
      });
    }
    req.user = user;
    next();
  })(req, res, next);
};

module.exports = { protect };
