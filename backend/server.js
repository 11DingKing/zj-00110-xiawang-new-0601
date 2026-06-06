require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./src/routes/auth');
const baseRoutes = require('./src/routes/base');
const routeRoutes = require('./src/routes/route');
const applicationRoutes = require('./src/routes/application');
const itineraryRoutes = require('./src/routes/itinerary');
const reviewRoutes = require('./src/routes/review');
const statsRoutes = require('./src/routes/stats');

const app = express();

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/yanxue')
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.error('MongoDB connection error:', err));

app.use('/api/auth', authRoutes);
app.use('/api/bases', baseRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/itineraries', itineraryRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/stats', statsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '研学平台后端服务运行正常' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: '服务器内部错误', error: err.message });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`研学平台后端服务运行在端口 ${PORT}`);
});
