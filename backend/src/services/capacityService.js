const Route = require("../models/Route");
const Application = require("../models/Application");
const Itinerary = require("../models/Itinerary");
const DailyCapacity = require("../models/DailyCapacity");
const Base = require("../models/Base");
const {
  checkCapacity,
  checkRouteCapacity,
  bookCapacity,
  releaseCapacity,
  getBaseDailyCapacity,
} = require("../utils/capacity");

const formatConflictPoints = (conflicts) => {
  return conflicts.map((c) => ({
    baseId: c.baseId,
    baseName: c.baseName,
    available: c.available,
    requested: c.requested,
  }));
};

const validateApplicationCapacity = async (routeId, travelDate, studentCount) => {
  const route = await Route.findById(routeId);
  if (!route) {
    return {
      success: false,
      error: "线路不存在",
      status: 404,
    };
  }

  const capacityResult = await checkRouteCapacity(route, travelDate, studentCount);

  return {
    success: true,
    data: {
      hasConflict: capacityResult.hasConflict,
      conflictPoints: formatConflictPoints(capacityResult.conflicts),
    },
  };
};

const checkAndPrepareApplication = async (routeId, travelDate, studentCount) => {
  const route = await Route.findById(routeId);
  if (!route) {
    return {
      success: false,
      error: "线路不存在",
      status: 404,
    };
  }

  const capacityResult = await checkRouteCapacity(route, travelDate, studentCount);

  return {
    success: true,
    data: {
      route,
      conflictInfo: {
        hasConflict: capacityResult.hasConflict,
        conflictPoints: formatConflictPoints(capacityResult.conflicts),
      },
    },
  };
};

const verifyCapacityForApproval = async (application) => {
  const route = await Route.findById(application.routeId);
  if (!route) {
    return {
      success: false,
      error: "关联线路不存在",
      status: 404,
    };
  }

  const capacityResult = await checkRouteCapacity(
    route,
    application.travelDate,
    application.studentCount,
  );

  if (capacityResult.hasConflict) {
    return {
      success: false,
      error: "存在接待容量冲突，无法通过审核",
      status: 409,
      data: {
        conflictInfo: {
          hasConflict: true,
          conflictPoints: formatConflictPoints(capacityResult.conflicts),
        },
      },
    };
  }

  return {
    success: true,
    data: { route },
  };
};

const bookItineraryCapacity = async (itinerary, travelDate, studentCount) => {
  for (const point of itinerary.points) {
    await bookCapacity(
      point.baseId,
      travelDate,
      itinerary._id,
      studentCount,
      `${point.startTime}-${point.endTime}`,
    );
  }
};

const releaseItineraryCapacity = async (itinerary, travelDate) => {
  for (const point of itinerary.points) {
    await releaseCapacity(point.baseId, travelDate, itinerary._id);
  }
};

const adjustCapacityForStudentCount = async (
  itinerary,
  travelDate,
  pointsToUpdate,
  newCount,
) => {
  for (const point of pointsToUpdate) {
    await releaseCapacity(point.baseId, travelDate, itinerary._id);
    await bookCapacity(
      point.baseId,
      travelDate,
      itinerary._id,
      newCount,
      `${point.startTime}-${point.endTime}`,
    );
  }
};

const getBaseCapacity = async (baseId, date) => {
  const capacity = await getBaseDailyCapacity(baseId, date);
  if (!capacity) {
    return {
      success: false,
      error: "基地不存在",
      status: 404,
    };
  }
  return {
    success: true,
    data: capacity,
  };
};

module.exports = {
  validateApplicationCapacity,
  checkAndPrepareApplication,
  verifyCapacityForApproval,
  bookItineraryCapacity,
  releaseItineraryCapacity,
  adjustCapacityForStudentCount,
  getBaseCapacity,
  formatConflictPoints,
};
