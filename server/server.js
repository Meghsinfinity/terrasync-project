
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import pool from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import {
    authenticateUser
} from './middleware/authMiddleware.js';
import projectRoutes from './routes/projectRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

dotenv.config();

const app = express();

const allowedOrigins = [
    'http://localhost:5173',
    'https://terrasync-project-inky.vercel.app'
];

app.use(helmet());
app.use(cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);

app.get('/', (req, res) => {
    res.json({
        message: 'Welcome to TerraSync API!',
        status: 'Server is running'
    });
});

app.get('/api/health', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT NOW() AS database_time'
        );

        res.json({
            message: 'TerraSync database connected successfully!',
            database: 'Connected',
            time: result.rows[0].database_time
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Database connection failed'
        });
    }
});

app.get('/api/protected', authenticateUser, (req, res) => {
    res.json({
        message: 'Welcome to TerraSync protected API!',
        user: req.user
    });
});

const PORT = process.env.PORT || 5000;
app.use('/api/dashboard', dashboardRoutes);

app.listen(PORT, () => {
    console.log(`TerraSync server running on port ${PORT}`);
});
