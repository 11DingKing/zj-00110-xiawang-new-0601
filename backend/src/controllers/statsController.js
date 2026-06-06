const Application = require('../models/Application');
const Itinerary = require('../models/Itinerary');
const Route = require('../models/Route');
const Base = require('../models/Base');
const Review = require('../models/Review');
const DailyCapacity = require('../models/DailyCapacity');
const dayjs = require('dayjs');

const getOverview = async (req, res) => {
  try {
    const today = dayjs().startOf('day').toDate();
    const endOfToday = dayjs().endOf('day').toDate();

    const [
      totalBases,
      totalRoutes,
      totalApplications,
      pendingApplications,
      approvedApplications,
      todayItineraries,
      inProgressItineraries,
      completedItineraries
    ] = await Promise.all([
      Base.countDocuments({ status: 'active' }),
      Route.countDocuments({ status: 'active' }),
      Application.countDocuments(),
      Application.countDocuments({ status: 'pending' }),
      Application.countDocuments({ status: 'approved' }),
      Itinerary.countDocuments({ travelDate: { $gte: today, $lte: endOfToday }, status: { $ne: 'cancelled' } }),
      Itinerary.countDocuments({ status: 'in_progress' }),
      Itinerary.countDocuments({ status: 'completed' })
    ]);

    const recentApplications = await Application.find()
      .populate('routeId', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    const upcomingItineraries = await Itinerary.find({
      travelDate: { $gte: today },
      status: { $nin: ['cancelled', 'completed'] }
    })
      .populate('applicationId', 'teacherName')
      .sort({ travelDate: 1 })
      .limit(10);

    res.json({
      stats: {
        totalBases,
        totalRoutes,
        totalApplications,
        pendingApplications,
        approvedApplications,
        todayItineraries,
        inProgressItineraries,
        completedItineraries
      },
      recentApplications,
      upcomingItineraries
    });
  } catch (error) {
    res.status(500).json({ message: '获取概览数据失败', error: error.message });
  }
};

const getRoutePopularity = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const startDate = dayjs().subtract(days, 'day').toDate();

    const pipeline = [
      {
        $match: {
          createdAt: { $gte: startDate },
          status: { $in: ['approved', 'completed'] }
        }
      },
      {
        $group: {
          _id: '$routeId',
          routeName: { $first: '$routeName' },
          applicationCount: { $sum: 1 },
          totalStudents: { $sum: '$studentCount' }
        }
      },
      { $sort: { applicationCount: -1, totalStudents: -1 } },
      { $limit: 10 }
    ];

    const popularity = await Application.aggregate(pipeline);
    res.json(popularity);
  } catch (error) {
    res.status(500).json({ message: '获取线路热度失败', error: error.message });
  }
};

const getBaseSaturation = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date ? dayjs(date).startOf('day').toDate() : dayjs().startOf('day').toDate();
    const endDate = dayjs(targetDate).endOf('day').toDate();

    const capacities = await DailyCapacity.find({
      date: { $gte: targetDate, $lte: endDate }
    }).populate('baseId', 'name dailyCapacity');

    const bases = await Base.find({ status: 'active' });

    const saturation = bases.map(base => {
      const cap = capacities.find(c => c.baseId._id.toString() === base._id.toString());
      const totalBooked = cap ? cap.totalBooked : 0;
      const maxCapacity = base.dailyCapacity;
      const saturationRate = maxCapacity > 0 ? Math.round((totalBooked / maxCapacity) * 100) : 0;

      return {
        baseId: base._id,
        baseName: base.name,
        totalBooked,
        maxCapacity,
        available: maxCapacity - totalBooked,
        saturationRate
      };
    }).sort((a, b) => b.saturationRate - a.saturationRate);

    res.json(saturation);
  } catch (error) {
    res.status(500).json({ message: '获取基地饱和度失败', error: error.message });
  }
};

const getItineraryCompletion = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const startDate = dayjs().subtract(days, 'day').toDate();

    const itineraries = await Itinerary.find({
      travelDate: { $gte: startDate },
      status: { $ne: 'cancelled' }
    });

    const total = itineraries.length;
    const completed = itineraries.filter(i => i.status === 'completed').length;
    const inProgress = itineraries.filter(i => i.status === 'in_progress').length;
    const pending = itineraries.filter(i => i.status === 'pending').length;
    const avgProgress = total > 0
      ? Math.round(itineraries.reduce((sum, i) => sum + i.progress, 0) / total)
      : 0;

    const dailyStats = [];
    for (let i = 0; i < days; i++) {
      const day = dayjs().subtract(i, 'day').startOf('day').toDate();
      const nextDay = dayjs(day).add(1, 'day').toDate();
      const dayItineraries = itineraries.filter(it =>
        dayjs(it.travelDate).isSame(day, 'day')
      );
      dailyStats.unshift({
        date: dayjs(day).format('YYYY-MM-DD'),
        total: dayItineraries.length,
        completed: dayItineraries.filter(i => i.status === 'completed').length,
        inProgress: dayItineraries.filter(i => i.status === 'in_progress').length
      });
    }

    res.json({
      summary: {
        total,
        completed,
        inProgress,
        pending,
        avgProgress,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0
      },
      dailyStats
    });
  } catch (error) {
    res.status(500).json({ message: '获取行程完成情况失败', error: error.message });
  }
};

const getTeacherStats = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const [
      myApplications,
      myApprovedApplications,
      myItineraries,
      myCompletedItineraries,
      myReviews
    ] = await Promise.all([
      Application.countDocuments({ teacherId }),
      Application.countDocuments({ teacherId, status: 'approved' }),
      Itinerary.countDocuments({ 'application.teacherId': teacherId }),
      Itinerary.countDocuments({ 'application.teacherId': teacherId, status: 'completed' }),
      Review.countDocuments({ teacherId })
    ]);

    res.json({
      myApplications,
      myApprovedApplications,
      myItineraries,
      myCompletedItineraries,
      myReviews
    });
  } catch (error) {
    res.status(500).json({ message: '获取老师统计失败', error: error.message });
  }
};

const getBaseOperatorStats = async (req, res) => {
  try {
    const baseId = req.user.baseId;
    if (!baseId) {
      return res.status(400).json({ message: '未关联基地' });
    }

    const today = dayjs().startOf('day').toDate();
    const endOfToday = dayjs().endOf('day').toDate();

    const [
      todayItineraries,
      todayCheckedIn,
      todayCompleted,
      capacity
    ] = await Promise.all([
      Itinerary.countDocuments({
        'points.baseId': baseId,
        travelDate: { $gte: today, $lte: endOfToday },
        status: { $ne: 'cancelled' }
      }),
      Itinerary.countDocuments({
        'points.baseId': baseId,
        'points.checkInStatus': 'checked_in',
        travelDate: { $gte: today, $lte: endOfToday }
      }),
      Itinerary.countDocuments({
        'points.baseId': baseId,
        'points.checkInStatus': 'completed',
        travelDate: { $gte: today, $lte: endOfToday }
      }),
      DailyCapacity.findOne({
        baseId,
        date: { $gte: today, $lte: endOfToday }
      })
    ]);

    const base = await Base.findById(baseId);
    const totalBooked = capacity ? capacity.totalBooked : 0;
    const maxCapacity = base ? base.dailyCapacity : 0;

    res.json({
      todayItineraries,
      todayCheckedIn,
      todayCompleted,
      todayBooked: totalBooked,
      todayCapacity: maxCapacity,
      todayAvailable: maxCapacity - totalBooked
    });
  } catch (error) {
    res.status(500).json({ message: '获取基地运营统计失败', error: error.message });
  }
};

const getBaseReputationStats = async (req, res) => {
  try {
    const pipeline = [
      { $unwind: '$teacherReviews' },
      {
        $group: {
          _id: '$teacherReviews.baseId',
          baseName: { $first: '$teacherReviews.baseName' },
          averageRating: { $avg: '$teacherReviews.rating' },
          avgGuideQuality: { $avg: '$teacherReviews.guideQuality' },
          avgContentQuality: { $avg: '$teacherReviews.contentQuality' },
          reviewCount: { $sum: 1 }
        }
      },
      { $sort: { averageRating: -1, reviewCount: -1 } }
    ];
    const baseReputation = await Review.aggregate(pipeline);
    
    const result = baseReputation.map(item => ({
      ...item,
      averageRating: Math.round(item.averageRating * 10) / 10
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: '获取基地口碑失败', error: error.message });
  }
};

module.exports = {
  getOverview,
  getRoutePopularity,
  getBaseSaturation,
  getItineraryCompletion,
  getTeacherStats,
  getBaseOperatorStats,
  getBaseReputationStats
};
