const Review = require("../models/Review");
const Itinerary = require("../models/Itinerary");
const Application = require("../models/Application");
const dayjs = require("dayjs");

const addStudentEssay = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;
    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ message: "评价记录不存在" });
    }
    
    const essayData = {
      studentName: req.user.name,
      className: req.user.className || "",
      title: title || "研学心得",
      content,
      userId: req.user._id
    };
    
    review.studentEssays.push(essayData);
    await review.save();
    res.json(review);
  } catch (error) {
    res.status(400).json({ message: "添加研学心得失败", error: error.message });
  }
};

const addTeacherReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { baseId, baseName, rating, comment, guideQuality, contentQuality } =
      req.body;
    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ message: "评价记录不存在" });
    }
    if (
      req.user.role === "teacher" &&
      review.teacherId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "权限不足" });
    }

    const existingIndex = review.teacherReviews.findIndex(
      (r) => r.baseId.toString() === baseId.toString(),
    );
    if (existingIndex >= 0) {
      review.teacherReviews[existingIndex] = {
        baseId,
        baseName,
        rating,
        comment,
        guideQuality,
        contentQuality,
      };
    } else {
      review.teacherReviews.push({
        baseId,
        baseName,
        rating,
        comment,
        guideQuality,
        contentQuality,
      });
    }

    if (review.teacherReviews.length > 0) {
      const totalRating = review.teacherReviews.reduce(
        (sum, r) => sum + r.rating,
        0,
      );
      review.overallRating =
        Math.round((totalRating / review.teacherReviews.length) * 10) / 10;
    }

    await review.save();
    res.json(review);
  } catch (error) {
    res.status(400).json({ message: "添加评价失败", error: error.message });
  }
};

const getReviews = async (req, res) => {
  try {
    const { routeId, baseId, teacherId } = req.query;
    const query = {};
    if (routeId) query.routeId = routeId;
    if (teacherId) query.teacherId = teacherId;
    if (baseId) query["teacherReviews.baseId"] = baseId;

    if (req.user.role === "teacher") {
      query.teacherId = req.user._id;
    }

    if (req.user.role === "base_operator" && req.user.baseId) {
      query["teacherReviews.baseId"] = req.user.baseId;
    }

    const reviews = await Review.find(query).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: "获取评价列表失败", error: error.message });
  }
};

const getReviewById = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: "评价记录不存在" });
    }
    res.json(review);
  } catch (error) {
    res.status(500).json({ message: "获取评价详情失败", error: error.message });
  }
};

const getBaseReviews = async (req, res) => {
  try {
    const { baseId } = req.params;
    const reviews = await Review.find({ "teacherReviews.baseId": baseId }).sort(
      { createdAt: -1 },
    );
    const baseReviews = reviews.map((review) => {
      const relevantReview = review.teacherReviews.find(
        (r) => r.baseId.toString() === baseId.toString(),
      );
      return {
        _id: review._id,
        schoolName: review.schoolName,
        routeName: review.routeName,
        review: relevantReview,
        createdAt: review.createdAt,
      };
    });
    res.json(baseReviews);
  } catch (error) {
    res.status(500).json({ message: "获取基地评价失败", error: error.message });
  }
};

const getHotRoutes = async (req, res) => {
  try {
    const { days = 90 } = req.query;
    const startDate = dayjs().subtract(days, 'day').toDate();
    
    const pipeline = [
      { 
        $match: { 
          overallRating: { $gt: 0 },
          createdAt: { $gte: startDate }
        } 
      },
      {
        $group: {
          _id: "$routeId",
          routeName: { $first: "$routeName" },
          avgRating: { $avg: "$overallRating" },
          reviewCount: { $sum: 1 },
          totalStudents: { $sum: { $ifNull: ["$studentCount", 0] } },
          totalEssays: { $sum: { $size: "$studentEssays" } }
        },
      },
      { $sort: { reviewCount: -1, avgRating: -1 } },
      { $limit: 10 },
    ];
    const hotRoutes = await Review.aggregate(pipeline);
    
    const result = hotRoutes.map(item => ({
      ...item,
      avgRating: Math.round(item.avgRating * 10) / 10
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "获取热门线路失败", error: error.message });
  }
};

const getBaseReputation = async (req, res) => {
  try {
    const { days = 90 } = req.query;
    const startDate = dayjs().subtract(days, 'day').toDate();
    
    const pipeline = [
      { $match: { createdAt: { $gte: startDate } } },
      { $unwind: "$teacherReviews" },
      {
        $group: {
          _id: "$teacherReviews.baseId",
          baseName: { $first: "$teacherReviews.baseName" },
          averageRating: { $avg: "$teacherReviews.rating" },
          avgGuideQuality: { $avg: "$teacherReviews.guideQuality" },
          avgContentQuality: { $avg: "$teacherReviews.contentQuality" },
          reviewCount: { $sum: 1 },
        },
      },
      { $sort: { averageRating: -1, reviewCount: -1 } },
    ];
    const baseReputation = await Review.aggregate(pipeline);
    
    const result = baseReputation.map(item => ({
      ...item,
      averageRating: Math.round(item.averageRating * 10) / 10,
      avgGuideQuality: Math.round(item.avgGuideQuality * 10) / 10,
      avgContentQuality: Math.round(item.avgContentQuality * 10) / 10
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "获取基地口碑失败", error: error.message });
  }
};

const getMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ teacherId: req.user._id })
      .populate("itineraryId", "travelDate studentCount status")
      .sort({ createdAt: -1 });

    const result = reviews.map((review) => {
      const avgRating =
        review.teacherReviews.length > 0
          ? review.teacherReviews.reduce((sum, r) => sum + r.rating, 0) /
            review.teacherReviews.length
          : 0;
      return {
        _id: review._id,
        routeName: review.routeName,
        schoolName: review.schoolName,
        travelDate: review.itineraryId?.travelDate,
        averageRating: Math.round(avgRating * 10) / 10,
        essayCount: review.studentEssays.length,
        createdAt: review.createdAt,
      };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "获取我的评价失败", error: error.message });
  }
};

const getFeaturedEssays = async (req, res) => {
  try {
    const { limit = 8, days = 180 } = req.query;
    const startDate = dayjs().subtract(days, 'day').toDate();
    
    const reviews = await Review.find({ 
      "studentEssays.0": { $exists: true },
      createdAt: { $gte: startDate }
    })
      .sort({ createdAt: -1 })
      .limit(20);

    const allEssays = [];
    reviews.forEach((review) => {
      review.studentEssays.forEach((essay) => {
        allEssays.push({
          _id: essay._id,
          studentName: essay.studentName,
          className: essay.className || "",
          title: essay.title || "研学心得",
          content: essay.content,
          schoolName: review.schoolName,
          routeName: review.routeName,
          createdAt: essay.createdAt || review.createdAt,
        });
      });
    });

    const featured = allEssays.sort(() => Math.random() - 0.5).slice(0, parseInt(limit));

    res.json(featured);
  } catch (error) {
    res.status(500).json({ message: "获取精选心得失败", error: error.message });
  }
};

const getMyEssays = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: '只有学生可以查看心得' });
    }

    const reviews = await Review.find({
      "studentEssays.userId": req.user._id
    }).sort({ createdAt: -1 });

    const myEssays = [];
    reviews.forEach((review) => {
      review.studentEssays.forEach((essay) => {
        if (essay.userId && essay.userId.toString() === req.user._id.toString()) {
          myEssays.push({
            _id: essay._id,
            title: essay.title || "研学心得",
            content: essay.content,
            routeName: review.routeName,
            schoolName: review.schoolName,
            createdAt: essay.createdAt || review.createdAt,
          });
        }
      });
    });

    res.json(myEssays.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  } catch (error) {
    res.status(500).json({ message: '获取我的心得失败', error: error.message });
  }
};

const getStudentAvailableReviews = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: '只有学生可以查看可提交的行程' });
    }

    const schoolName = req.user.school;
    if (!schoolName) {
      return res.status(400).json({ message: '学生账号未关联学校' });
    }

    const itineraries = await Itinerary.find({
      schoolName,
      status: 'completed'
    }).sort({ travelDate: -1 }).limit(10);

    const result = await Promise.all(itineraries.map(async (itinerary) => {
      const review = await Review.findOne({ itineraryId: itinerary._id });
      const hasSubmitted = review?.studentEssays?.some(
        essay => essay.userId && essay.userId.toString() === req.user._id.toString()
      );
      return {
        itineraryId: itinerary._id,
        reviewId: review?._id,
        routeName: itinerary.routeName,
        travelDate: itinerary.travelDate,
        hasSubmitted: !!hasSubmitted,
        bases: itinerary.points.map(p => ({ baseName: p.baseName, theme: p.theme }))
      };
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: '获取可提交行程失败', error: error.message });
  }
};

const createReview = async (req, res) => {
  try {
    const { itineraryId, pointReviews, essays } = req.body;

    const itinerary = await Itinerary.findById(itineraryId);
    if (!itinerary) {
      return res.status(404).json({ message: '行程不存在' });
    }

    if (itinerary.status !== 'completed') {
      return res.status(400).json({ message: '行程未完成，无法评价' });
    }

    let review = await Review.findOne({ itineraryId });
    if (!review) {
      const application = await Application.findById(itinerary.applicationId);
      review = new Review({
        itineraryId,
        applicationId: application?._id,
        schoolName: itinerary.schoolName,
        teacherId: req.user._id,
        routeId: itinerary.routeId,
        routeName: itinerary.routeName
      });
    }

    if (req.user.role === 'teacher' && review.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: '权限不足' });
    }

    pointReviews.forEach(pr => {
      const existingIndex = review.teacherReviews.findIndex(r => r.baseId.toString() === pr.pointId.toString());
      const point = itinerary.points.find(p => p._id.toString() === pr.pointId.toString());
      
      const reviewData = {
        baseId: point?.baseId || pr.pointId,
        baseName: point?.baseName || '',
        rating: Math.round((pr.qualityRating + pr.serviceRating) / 2 * 10) / 10,
        comment: pr.feedback,
        guideQuality: pr.serviceRating,
        contentQuality: pr.qualityRating
      };

      if (existingIndex >= 0) {
        review.teacherReviews[existingIndex] = reviewData;
      } else {
        review.teacherReviews.push(reviewData);
      }
    });

    if (essays && essays.length > 0) {
      essays.forEach(essay => {
        review.studentEssays.push({
          studentName: essay.studentName,
          className: essay.className,
          title: essay.title,
          content: essay.content
        });
      });
    }

    if (review.teacherReviews.length > 0) {
      const totalRating = review.teacherReviews.reduce((sum, r) => sum + r.rating, 0);
      review.overallRating = Math.round((totalRating / review.teacherReviews.length) * 10) / 10;
    }

    await review.save();
    res.json(review);
  } catch (error) {
    res.status(400).json({ message: '创建评价失败', error: error.message });
  }
};

module.exports = {
  addStudentEssay,
  addTeacherReview,
  getReviews,
  getReviewById,
  getBaseReviews,
  getHotRoutes,
  getBaseReputation,
  getMyReviews,
  getFeaturedEssays,
  getMyEssays,
  getStudentAvailableReviews,
  createReview
};
