module.exports = {
    isAuthenticated: (req, res, next) => {
        if (req.session.user) {
            return next();
        }
        res.redirect('/login');
    },
    
    isInstructor: (req, res, next) => {
        if (req.session.user && req.session.user.user_type === 'instructor') {
            return next();
        }
        res.status(403).send('Access denied. Instructor only.');
    }
};