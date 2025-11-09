const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
};

const authorizeAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'Admin') {
        next();
    } else {
        res.status(403).json({ error: 'Admin access required' });
    }
};

const authorizeCustomer = (req, res, next) => {
    if (req.user && (req.user.role === 'Customer' || req.user.role === 'Admin')) {
        next();
    } else {
        res.status(403).json({ error: 'Customer access required' });
    }
};

module.exports = {
    authenticate,
    authorizeAdmin,
    authorizeCustomer
};
