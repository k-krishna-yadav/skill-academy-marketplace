const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const dotenv = require('dotenv');
const db = require('./config/database');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(cookieParser());
app.use(session({
    secret: process.env.SESSION_SECRET || 'secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.use('/auth', require('./routes/auth'));
app.use('/courses', require('./routes/courses'));

// Home route
app.get('/', async (req, res) => {
    try {
        const [courses] = await db.query(`
            SELECT c.*, u.full_name as instructor_name, cat.name as category_name 
            FROM courses c 
            JOIN users u ON c.instructor_id = u.id 
            JOIN categories cat ON c.category_id = cat.id 
            ORDER BY c.created_at DESC 
            LIMIT 6
        `);
        
        res.render('index', { 
            user: req.session.user || null,
            courses: courses
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
});

// Dashboard
app.get('/dashboard', async (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }
    
    try {
        const userId = req.session.user.id;
        
        const [enrollments] = await db.query(`
            SELECT e.*, c.title, c.thumbnail_url, c.description 
            FROM enrollments e 
            JOIN courses c ON e.course_id = c.id 
            WHERE e.user_id = ?
        `, [userId]);
        
        res.render('dashboard', {
            user: req.session.user,
            enrollments: enrollments
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
});

// Login page
app.get('/login', (req, res) => {
    if (req.session.user) {
        return res.redirect('/dashboard');
    }
    res.render('login', { error: null });
});

// Register page
app.get('/register', (req, res) => {
    if (req.session.user) {
        return res.redirect('/dashboard');
    }
    res.render('register', { error: null });
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});