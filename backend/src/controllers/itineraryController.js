const Itinerary = require("../models/Itinerary");
const itineraryService = require("../services/itineraryService");

const getItineraries = async (req, res) => {
  try {
    const result = await itineraryService.getItineraryList(req.query, req.user);
    res.json(result.data);
  } catch (error) {
    res.status(500).json({ message: "获取行程列表失败", error: error.message });
  }
};

const getItineraryById = async (req, res) => {
  try {
    const itinerary = await Itinerary.findById(req.params.id)
      .populate("applicationId")
      .populate("absenceAdjustments");
    if (!itinerary) {
      return res.status(404).json({ message: "行程不存在" });
    }
    res.json(itinerary);
  } catch (error) {
    res.status(500).json({ message: "获取行程详情失败", error: error.message });
  }
};

const getCurrentPoint = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await itineraryService.getCurrentPoint(id);

    if (!result.success) {
      return res
        .status(result.status || 400)
        .json({ message: result.error });
    }

    res.json(result.data);
  } catch (error) {
    res.status(500).json({ message: "获取当前点位失败", error: error.message });
  }
};

const checkInPoint = async (req, res) => {
  try {
    const { id, pointId } = req.params;
    const result = await itineraryService.checkInPoint(
      id,
      pointId,
      req.body,
      req.user,
    );

    if (!result.success) {
      return res
        .status(result.status || 400)
        .json({ message: result.error });
    }

    res.json(result.data);
  } catch (error) {
    res.status(400).json({ message: "签到失败", error: error.message });
  }
};

const completePoint = async (req, res) => {
  try {
    const { id, pointId } = req.params;
    const result = await itineraryService.completePoint(
      id,
      pointId,
      req.body,
      req.user,
    );

    if (!result.success) {
      return res
        .status(result.status || 400)
        .json({ message: result.error });
    }

    res.json(result.data);
  } catch (error) {
    res.status(400).json({ message: "完成点位失败", error: error.message });
  }
};

const updateStudentCount = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await itineraryService.updateStudentCount(
      id,
      req.body,
      req.user,
    );

    if (!result.success) {
      return res
        .status(result.status || 400)
        .json({ message: result.error });
    }

    res.json(result.data);
  } catch (error) {
    res.status(400).json({ message: "更新人数失败", error: error.message });
  }
};

const getAbsenceHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await itineraryService.getAbsenceHistory(id);

    if (!result.success) {
      return res
        .status(result.status || 400)
        .json({ message: result.error });
    }

    res.json(result.data);
  } catch (error) {
    res.status(500).json({ message: "获取缺勤调整记录失败", error: error.message });
  }
};

const skipPoint = async (req, res) => {
  try {
    const { id, pointId } = req.params;
    const result = await itineraryService.skipPoint(
      id,
      pointId,
      req.body,
      req.user,
    );

    if (!result.success) {
      return res
        .status(result.status || 400)
        .json({ message: result.error });
    }

    res.json(result.data);
  } catch (error) {
    res.status(400).json({ message: "跳过点位失败", error: error.message });
  }
};

module.exports = {
  getItineraries,
  getItineraryById,
  getCurrentPoint,
  checkInPoint,
  completePoint,
  updateStudentCount,
  getAbsenceHistory,
  skipPoint,
};
