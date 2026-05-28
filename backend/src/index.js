require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const { testConnection } = require('./config/db');
const auth = require('./middlewares/authMiddleware');
const errorHandler = require('./middlewares/errorHandler');
const { generalLimiter } = require('./middlewares/rateLimiter');

const app = express();

app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan('dev'));
app.use(generalLimiter);

app.get('/api/health', (_, res) => res.json({ success: true, message: 'FraudSentinel API is running', timestamp: new Date().toISOString() }));

app.use('/api/auth',         require('./routes/auth'));
app.use('/api/dashboard',    auth, require('./routes/dashboard'));
app.use('/api/transactions', auth, require('./routes/transactions'));
app.use('/api/alerts',       auth, require('./routes/alerts'));
app.use('/api/ai',           auth, require('./routes/ai'));
app.use('/api/users',        auth, require('./routes/users'));

app.use((_, res) => res.status(404).json({ success: false, message: 'Route not found', code: 'NOT_FOUND' }));
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
testConnection().then(() => {
  app.listen(PORT, () => console.log(`\n🛡️  FraudSentinel API → http://localhost:${PORT}\n`));
});
