const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Merchant = require('../models/businessOwner');
const Customer = require('../models/Customer');
const Driver = require('../models/Driver');

const models = { admin: Admin, merchant: Merchant, customer: Customer, driver: Driver };

exports.auth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) return res.status(401).json({ error: 'Token missing' });

  
  
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const role = decoded.role?.toLowerCase();
    const Model = models[role];
    if (!Model) return res.status(401).json({ error: 'Invalid role in token' });

    const user = await Model.findById(decoded.id);
    if (!user) return res.status(401).json({ error: 'User not found' });

    req.user = { id: user._id, role, doc: user };
    next();
  } catch (err) {
    res.status(401).json({ error: 'Not authorized: ' + err.message });
  }
};


exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};
