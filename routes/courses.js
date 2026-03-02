const express = require('express');
const router = express.Router();
const db = require('../config/database');
const auth = require('../middleware/auth');

// Get all courses
router.get('/', async (req, res) => {
    try {
        const [courses] = await db.query(`
            SELECT c.*, u.full_name as instructor_name, cat.name as category_name 
            FROM courses c 
            JOIN users u ON c.instructor_id = u.id 
            JOIN categories cat ON c.category_id = cat.id 
            ORDER BY c.created_at DESC
        `);
        
        res.render('courses', {
            user: req.session.user || null,
            courses: courses
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
});

// Get single course
router.get('/:id', async (req, res) => {
    try {
        const [courses] = await db.query(`
            SELECT c.*, u.full_name as instructor_name, u.id as instructor_id, 
                   cat.name as category_name, cat.id as category_id
            FROM courses c 
            JOIN users u ON c.instructor_id = u.id 
            JOIN categories cat ON c.category_id = cat.id 
            WHERE c.id = ?
        `, [req.params.id]);
        
        if (courses.length === 0) {
            return res.status(404).send('Course not found');
        }
        
        const course = courses[0];
        
        // Get reviews
        const [reviews] = await db.query(`
            SELECT r.*, u.full_name, u.username 
            FROM reviews r 
            JOIN users u ON r.user_id = u.id 
            WHERE r.course_id = ? 
            ORDER BY r.created_at DESC
        `, [req.params.id]);
        
        // Check if user is enrolled
        let isEnrolled = false;
        if (req.session.user) {
            const [enrollment] = await db.query(
                'SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?',
                [req.session.user.id, req.params.id]
            );
            isEnrolled = enrollment.length > 0;
        }
        
        res.render('course-detail', {
            user: req.session.user || null,
            course: course,
            reviews: reviews,
            isEnrolled: isEnrolled
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
});

// Enroll in course
router.post('/:id/enroll', auth.isAuthenticated, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const courseId = req.params.id;
        
        const [existing] = await db.query(
            'SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?',
            [userId, courseId]
        );
        
        if (existing.length === 0) {
            await db.query(
                'INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)',
                [userId, courseId]
            );
        }
        
        res.redirect(`/courses/${courseId}?enrolled=true`);
    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
});

module.exports = router;