const User = require('../models/User.model');

const requireSameDept = async (req, res, next) => {
  try {
    const admin = await User.findById(req.user.id);

    if (!admin || !admin.department) {
      return res.status(403).json({ message: 'Forbidden: your account has no department assigned' });
    }

    req.adminDept = admin.department;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = requireSameDept;
