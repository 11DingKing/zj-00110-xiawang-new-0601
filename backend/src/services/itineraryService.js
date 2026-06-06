const Itinerary = require("../models/Itinerary");
const Application = require("../models/Application");
const Review = require("../models/Review");
const Route = require("../models/Route");
const AbsenceAdjustment = require("../models/AbsenceAdjustment");
const { generateItineraryPoints, calculateProgress } = require("../utils/itineraryGenerator");
const capacityService = require("./capacityService");

const createItineraryForApprovedApplication = async (application, route) => {
  const itineraryPoints = await generateItineraryPoints(
    route.points,
    application.travelDate,
  );

  const itinerary = new Itinerary({
    applicationId: application._id,
    schoolName: application.schoolName,
    routeId: application.routeId,
    routeName: application.routeName,
    travelDate: application.travelDate,
    studentCount: application.studentCount,
    points: itineraryPoints,
    status: "pending",
  });

  await itinerary.save();
  await capacityService.bookItineraryCapacity(
    itinerary,
    application.travelDate,
    application.studentCount,
  );

  return itinerary;
};

const processApproval = async (application) => {
  const capacityCheck = await capacityService.verifyCapacityForApproval(application);
  if (!capacityCheck.success) {
    return capacityCheck;
  }

  const { route } = capacityCheck.data;
  const itinerary = await createItineraryForApprovedApplication(application, route);

  application.itineraryId = itinerary._id;
  application.status = "approved";
  application.reviewedAt = new Date();
  await application.save();

  route.applicationCount += 1;
  await route.save();

  const review = new Review({
    itineraryId: itinerary._id,
    applicationId: application._id,
    schoolName: application.schoolName,
    teacherId: application.teacherId,
    routeId: application.routeId,
    routeName: application.routeName,
  });
  await review.save();

  return {
    success: true,
    data: { application, itinerary },
  };
};

const processCancellation = async (application) => {
  if (application.status === "approved" && application.itineraryId) {
    const itinerary = await Itinerary.findById(application.itineraryId);
    if (itinerary) {
      await capacityService.releaseItineraryCapacity(
        itinerary,
        application.travelDate,
      );
      itinerary.status = "cancelled";
      await itinerary.save();
    }
  }

  application.status = "cancelled";
  await application.save();

  return {
    success: true,
    data: application,
  };
};

const getItineraryList = async (query, user) => {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.date) {
    const startOfDay = new Date(query.date);
    startOfDay.setHours(0, 0, 0, 0);
    filter.travelDate = {
      $gte: startOfDay,
      $lt: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000),
    };
  }

  if (user.role === "teacher") {
    const apps = await Application.find({ teacherId: user._id }).select("_id");
    filter.applicationId = { $in: apps.map((a) => a._id) };
  }

  if (user.role === "base_operator" && user.baseId) {
    filter["points.baseId"] = user.baseId;
  }

  if (query.baseId) {
    filter["points.baseId"] = query.baseId;
  }

  const itineraries = await Itinerary.find(filter)
    .populate("applicationId", "teacherName studentCount grade")
    .populate("absenceAdjustments")
    .sort({ travelDate: -1, createdAt: -1 });

  return {
    success: true,
    data: itineraries,
  };
};

const getCurrentPoint = async (itineraryId) => {
  const itinerary = await Itinerary.findById(itineraryId);
  if (!itinerary) {
    return {
      success: false,
      error: "行程不存在",
      status: 404,
    };
  }

  const sortedPoints = [...itinerary.points].sort((a, b) => a.order - b.order);
  const currentIndex = itinerary.currentPointIndex || 0;
  const currentPoint = sortedPoints[currentIndex] || sortedPoints[0];

  return {
    success: true,
    data: {
      currentPoint,
      currentIndex,
      totalPoints: sortedPoints.length,
      progress: itinerary.progress,
    },
  };
};

const checkPointPermission = (itinerary, pointIndex, user) => {
  if (user.role === "base_operator" && user.baseId) {
    if (itinerary.points[pointIndex].baseId.toString() !== user.baseId.toString()) {
      return {
        success: false,
        error: "权限不足，只能管理您负责的基地",
        status: 403,
      };
    }
  }
  return { success: true };
};

const verifyPointOrder = (itinerary, pointId, actionName) => {
  const pointIndex = itinerary.points.findIndex(
    (p) => p._id.toString() === pointId,
  );
  if (pointIndex === -1) {
    return {
      success: false,
      error: "行程点不存在",
      status: 404,
    };
  }

  const sortedPoints = [...itinerary.points].sort((a, b) => a.order - b.order);
  const sortedIndex = sortedPoints.findIndex(
    (p) => p._id.toString() === pointId,
  );
  const expectedIndex = itinerary.currentPointIndex || 0;

  if (sortedIndex !== expectedIndex) {
    return {
      success: false,
      error: `请按顺序${actionName}`,
      status: 400,
    };
  }

  return { success: true, pointIndex, sortedPoints, sortedIndex };
};

const checkInPoint = async (itineraryId, pointId, checkInData, user) => {
  const session = await Itinerary.startSession();
  session.startTransaction();

  try {
    const itinerary = await Itinerary.findById(itineraryId).session(session);
    if (!itinerary) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "行程不存在",
        status: 404,
      };
    }

    const pointIndex = itinerary.points.findIndex(
      (p) => p._id.toString() === pointId,
    );
    if (pointIndex === -1) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "行程点不存在",
        status: 404,
      };
    }

    const permCheck = checkPointPermission(itinerary, pointIndex, user);
    if (!permCheck.success) {
      await session.abortTransaction();
      session.endSession();
      return permCheck;
    }

    const orderCheck = verifyPointOrder(itinerary, pointId, "签到");
    if (!orderCheck.success) {
      await session.abortTransaction();
      session.endSession();
      return orderCheck;
    }

    const point = itinerary.points[pointIndex];
    point.checkInStatus = "checked_in";
    point.checkInTime = new Date();
    point.checkedInBy = user._id;
    if (checkInData.actualStudentCount !== undefined) {
      point.actualStudentCount = checkInData.actualStudentCount;
    }
    if (checkInData.notes) {
      point.notes = checkInData.notes;
    }

    if (itinerary.status === "pending") {
      itinerary.status = "in_progress";
    }

    itinerary.progress = calculateProgress(itinerary.points);
    await itinerary.save({ session });

    await session.commitTransaction();
    session.endSession();

    return {
      success: true,
      data: itinerary,
    };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

const completePoint = async (itineraryId, pointId, completeData, user) => {
  const session = await Itinerary.startSession();
  session.startTransaction();

  try {
    const itinerary = await Itinerary.findById(itineraryId).session(session);
    if (!itinerary) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "行程不存在",
        status: 404,
      };
    }

    const pointIndex = itinerary.points.findIndex(
      (p) => p._id.toString() === pointId,
    );
    if (pointIndex === -1) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "行程点不存在",
        status: 404,
      };
    }

    const permCheck = checkPointPermission(itinerary, pointIndex, user);
    if (!permCheck.success) {
      await session.abortTransaction();
      session.endSession();
      return permCheck;
    }

    const orderCheck = verifyPointOrder(itinerary, pointId, "完成点位");
    if (!orderCheck.success) {
      await session.abortTransaction();
      session.endSession();
      return orderCheck;
    }

    const { sortedPoints, sortedIndex } = orderCheck;

    const point = itinerary.points[pointIndex];
    point.checkInStatus = "completed";
    point.completeTime = new Date();
    if (completeData?.actualStudentCount !== undefined) {
      point.actualStudentCount = completeData.actualStudentCount;
    }

    const nextIndex = sortedIndex + 1;
    itinerary.currentPointIndex = nextIndex;

    const allCompleted = sortedPoints.every(
      (p) => p.checkInStatus === "completed",
    );
    if (allCompleted) {
      itinerary.status = "completed";
      itinerary.completedAt = new Date();
      itinerary.actualStudentCount =
        completeData?.actualStudentCount ||
        point.actualStudentCount ||
        itinerary.studentCount;

      let review = await Review.findOne({ itineraryId: itinerary._id }).session(
        session,
      );
      if (!review) {
        const application = await Application.findById(
          itinerary.applicationId,
        ).session(session);
        review = new Review({
          itineraryId: itinerary._id,
          applicationId: itinerary.applicationId,
          schoolName: itinerary.schoolName,
          teacherId: application?.teacherId,
          routeId: itinerary.routeId,
          routeName: itinerary.routeName,
        });
        await review.save({ session });
      }

      const route = await Route.findById(itinerary.routeId).session(session);
      if (route) {
        route.applicationCount = (route.applicationCount || 0) + 1;
        await route.save({ session });
      }
    }

    itinerary.progress = calculateProgress(itinerary.points);
    await itinerary.save({ session });

    await session.commitTransaction();
    session.endSession();

    return {
      success: true,
      data: itinerary,
    };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

const updateStudentCount = async (itineraryId, updateData, user) => {
  const session = await Itinerary.startSession();
  session.startTransaction();

  try {
    const itinerary = await Itinerary.findById(itineraryId).session(session);
    if (!itinerary) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "行程不存在",
        status: 404,
      };
    }

    if (itinerary.status === "completed" || itinerary.status === "cancelled") {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "行程已完成或已取消，无法调整人数",
        status: 400,
      };
    }

    const application = await Application.findById(
      itinerary.applicationId,
    ).session(session);
    if (!application) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "关联申请不存在",
        status: 404,
      };
    }

    const oldCount = itinerary.studentCount;
    if (updateData.newCount > oldCount) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "调整后的人数不能大于原有人数",
        status: 400,
      };
    }

    const absentCount = oldCount - updateData.newCount;
    if (absentCount < 0) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "请输入有效的人数",
        status: 400,
      };
    }

    const sortedPoints = [...itinerary.points].sort((a, b) => a.order - b.order);
    let startIndex = 0;

    if (updateData.pointId) {
      const point = sortedPoints.find(
        (p) => p._id.toString() === updateData.pointId,
      );
      if (point) {
        startIndex = sortedPoints.findIndex(
          (p) => p._id.toString() === updateData.pointId,
        );
        point.actualStudentCount = updateData.newCount;
        point.absentCount = absentCount;
      }
    }

    const affectedPoints = sortedPoints.slice(startIndex).map((p) => ({
      baseId: p.baseId,
      baseName: p.baseName,
      order: p.order,
    }));

    const adjustment = new AbsenceAdjustment({
      itineraryId: itinerary._id,
      applicationId: itinerary.applicationId,
      pointId: updateData.pointId || null,
      adjustedBy: user._id,
      adjustedByName: user.name,
      originalCount: oldCount,
      newCount: updateData.newCount,
      absentCount: absentCount,
      reason: updateData.reason || "缺勤调整",
      affectedPoints,
    });
    await adjustment.save({ session });

    itinerary.studentCount = updateData.newCount;
    itinerary.totalAbsentCount =
      (itinerary.totalAbsentCount || 0) + absentCount;
    itinerary.absenceAdjustments.push(adjustment._id);
    application.studentCount = updateData.newCount;

    const pointsToUpdate = sortedPoints.slice(startIndex);
    for (const point of pointsToUpdate) {
      const pointInItinerary = itinerary.points.find(
        (p) => p._id.toString() === point._id.toString(),
      );
      if (
        pointInItinerary &&
        pointInItinerary.checkInStatus === "pending"
      ) {
        pointInItinerary.actualStudentCount = updateData.newCount;
      }
    }

    await capacityService.adjustCapacityForStudentCount(
      itinerary,
      itinerary.travelDate,
      pointsToUpdate,
      updateData.newCount,
    );

    await itinerary.save({ session });
    await application.save({ session });

    await session.commitTransaction();
    session.endSession();

    return {
      success: true,
      data: itinerary,
    };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

const skipPoint = async (itineraryId, pointId, skipData, user) => {
  const session = await Itinerary.startSession();
  session.startTransaction();

  try {
    const itinerary = await Itinerary.findById(itineraryId).session(session);
    if (!itinerary) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "行程不存在",
        status: 404,
      };
    }

    const pointIndex = itinerary.points.findIndex(
      (p) => p._id.toString() === pointId,
    );
    if (pointIndex === -1) {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "行程点不存在",
        status: 404,
      };
    }

    if (user.role !== "admin" && user.role !== "teacher") {
      await session.abortTransaction();
      session.endSession();
      return {
        success: false,
        error: "权限不足",
        status: 403,
      };
    }

    const orderCheck = verifyPointOrder(itinerary, pointId, "跳过点位");
    if (!orderCheck.success) {
      await session.abortTransaction();
      session.endSession();
      return orderCheck;
    }

    const { sortedPoints, sortedIndex } = orderCheck;

    const point = itinerary.points[pointIndex];
    point.checkInStatus = "skipped";
    point.notes = skipData.reason || "跳过";

    itinerary.currentPointIndex = sortedIndex + 1;

    const allDone = sortedPoints.every(
      (p) =>
        p.checkInStatus === "completed" || p.checkInStatus === "skipped",
    );
    if (allDone) {
      itinerary.status = "completed";
      itinerary.completedAt = new Date();
    }

    itinerary.progress = calculateProgress(itinerary.points);
    await itinerary.save({ session });

    await session.commitTransaction();
    session.endSession();

    return {
      success: true,
      data: itinerary,
    };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

const getAbsenceHistory = async (itineraryId) => {
  const adjustments = await AbsenceAdjustment.find({ itineraryId }).sort({
    createdAt: -1,
  });
  return {
    success: true,
    data: adjustments,
  };
};

module.exports = {
  createItineraryForApprovedApplication,
  processApproval,
  processCancellation,
  getItineraryList,
  getCurrentPoint,
  checkPointPermission,
  verifyPointOrder,
  checkInPoint,
  completePoint,
  updateStudentCount,
  skipPoint,
  getAbsenceHistory,
  calculateProgress,
};
