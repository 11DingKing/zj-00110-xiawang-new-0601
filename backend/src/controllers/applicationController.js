const Application = require("../models/Application");
const capacityService = require("../services/capacityService");
const itineraryService = require("../services/itineraryService");

const createApplication = async (req, res) => {
  try {
    const { routeId, studentCount, travelDate, grade } = req.body;

    const prepareResult = await capacityService.checkAndPrepareApplication(
      routeId,
      travelDate,
      studentCount,
    );

    if (!prepareResult.success) {
      return res
        .status(prepareResult.status || 400)
        .json({ message: prepareResult.error });
    }

    const { route, conflictInfo } = prepareResult.data;

    const application = new Application({
      schoolName: req.user.school,
      teacherId: req.user._id,
      teacherName: req.user.name,
      routeId,
      routeName: route.name,
      studentCount,
      grade,
      travelDate,
      conflictInfo,
    });

    await application.save();
    res.status(201).json(application);
  } catch (error) {
    res.status(400).json({ message: "创建申请失败", error: error.message });
  }
};

const getApplications = async (req, res) => {
  try {
    const { status, teacherId, routeId } = req.query;
    const query = {};
    if (status) query.status = status;
    if (teacherId) query.teacherId = teacherId;
    if (routeId) query.routeId = routeId;

    if (req.user.role === "teacher") {
      query.teacherId = req.user._id;
    }

    const applications = await Application.find(query)
      .populate("routeId", "name type")
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: "获取申请列表失败", error: error.message });
  }
};

const getApplicationById = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id).populate(
      "routeId",
    );
    if (!application) {
      return res.status(404).json({ message: "申请不存在" });
    }
    if (
      req.user.role === "teacher" &&
      application.teacherId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "权限不足" });
    }
    res.json(application);
  } catch (error) {
    res.status(500).json({ message: "获取申请详情失败", error: error.message });
  }
};

const reviewApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;
    const application = await Application.findById(id);

    if (!application) {
      return res.status(404).json({ message: "申请不存在" });
    }
    if (application.status !== "pending") {
      return res.status(400).json({ message: "申请已处理" });
    }

    if (status === "rejected") {
      application.status = status;
      application.rejectionReason = rejectionReason;
      application.reviewedAt = new Date();
      await application.save();
      return res.json(application);
    }

    if (status === "approved") {
      const result = await itineraryService.processApproval(application);
      if (!result.success) {
        return res
          .status(result.status || 400)
          .json({ message: result.error, ...result.data });
      }
      return res.json(result.data);
    }

    application.status = status;
    application.reviewedAt = new Date();
    await application.save();
    res.json(application);
  } catch (error) {
    res.status(400).json({ message: "审核申请失败", error: error.message });
  }
};

const cancelApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const application = await Application.findById(id);

    if (!application) {
      return res.status(404).json({ message: "申请不存在" });
    }
    if (
      req.user.role === "teacher" &&
      application.teacherId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "权限不足" });
    }

    const result = await itineraryService.processCancellation(application);
    if (!result.success) {
      return res
        .status(result.status || 400)
        .json({ message: result.error });
    }

    res.json(result.data);
  } catch (error) {
    res.status(400).json({ message: "取消申请失败", error: error.message });
  }
};

const validateCapacity = async (req, res) => {
  try {
    const { routeId, travelDate, studentCount } = req.body;
    const result = await capacityService.validateApplicationCapacity(
      routeId,
      travelDate,
      studentCount,
    );

    if (!result.success) {
      return res
        .status(result.status || 400)
        .json({ message: result.error });
    }

    res.json(result.data);
  } catch (error) {
    res.status(500).json({ message: "容量校验失败", error: error.message });
  }
};

const getMyApplications = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { teacherId: req.user._id };
    if (status) query.status = status;

    const applications = await Application.find(query)
      .populate("routeId", "name type points")
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: "获取我的申请失败", error: error.message });
  }
};

module.exports = {
  createApplication,
  getApplications,
  getApplicationById,
  reviewApplication,
  cancelApplication,
  validateCapacity,
  getMyApplications,
};
