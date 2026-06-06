const DailyCapacity = require('../models/DailyCapacity');
const Base = require('../models/Base');
const Itinerary = require('../models/Itinerary');

const checkCapacity = async (baseId, date, requestedCount, excludeItineraryId = null) => {
  const base = await Base.findById(baseId);
  if (!base) {
    return { available: 0, requested: requestedCount, hasConflict: true, baseId, baseName: '未知基地' };
  }

  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  let dailyCapacity = await DailyCapacity.findOne({
    baseId,
    date: { $gte: startOfDay, $lte: endOfDay }
  });

  if (!dailyCapacity) {
    dailyCapacity = new DailyCapacity({
      baseId,
      date: startOfDay,
      maxCapacity: base.dailyCapacity,
      totalBooked: 0
    });
  }

  let totalBooked = dailyCapacity.totalBooked;
  if (excludeItineraryId) {
    const existingBooking = dailyCapacity.bookings.find(b => b.itineraryId.toString() === excludeItineraryId.toString());
    if (existingBooking) {
      totalBooked -= existingBooking.studentCount;
    }
  }

  const available = dailyCapacity.maxCapacity - totalBooked;
  const hasConflict = requestedCount > available;

  return {
    available,
    requested: requestedCount,
    hasConflict,
    baseId,
    baseName: base.name,
    maxCapacity: dailyCapacity.maxCapacity,
    totalBooked
  };
};

const checkRouteCapacity = async (route, date, studentCount, excludeItineraryId = null) => {
  const conflicts = [];
  for (const point of route.points) {
    const result = await checkCapacity(point.baseId, date, studentCount, excludeItineraryId);
    if (result.hasConflict) {
      conflicts.push(result);
    }
  }
  return {
    hasConflict: conflicts.length > 0,
    conflicts
  };
};

const bookCapacity = async (baseId, date, itineraryId, studentCount, timeSlot) => {
  const base = await Base.findById(baseId);
  if (!base) throw new Error('基地不存在');

  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  let dailyCapacity = await DailyCapacity.findOne({
    baseId,
    date: { $gte: startOfDay, $lte: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1) }
  });

  if (!dailyCapacity) {
    dailyCapacity = new DailyCapacity({
      baseId,
      date: startOfDay,
      maxCapacity: base.dailyCapacity
    });
  }

  const existingIndex = dailyCapacity.bookings.findIndex(b => b.itineraryId.toString() === itineraryId.toString());
  if (existingIndex >= 0) {
    dailyCapacity.totalBooked -= dailyCapacity.bookings[existingIndex].studentCount;
    dailyCapacity.bookings.splice(existingIndex, 1);
  }

  if (dailyCapacity.totalBooked + studentCount > dailyCapacity.maxCapacity) {
    throw new Error(`${base.name} 当日接待容量不足`);
  }

  dailyCapacity.bookings.push({ itineraryId, studentCount, timeSlot });
  dailyCapacity.totalBooked += studentCount;
  dailyCapacity.updatedAt = new Date();

  await dailyCapacity.save();
  return dailyCapacity;
};

const releaseCapacity = async (baseId, date, itineraryId) => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const dailyCapacity = await DailyCapacity.findOne({
    baseId,
    date: { $gte: startOfDay, $lte: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1) }
  });

  if (dailyCapacity) {
    const bookingIndex = dailyCapacity.bookings.findIndex(b => b.itineraryId.toString() === itineraryId.toString());
    if (bookingIndex >= 0) {
      dailyCapacity.totalBooked -= dailyCapacity.bookings[bookingIndex].studentCount;
      dailyCapacity.bookings.splice(bookingIndex, 1);
      dailyCapacity.updatedAt = new Date();
      await dailyCapacity.save();
    }
  }
};

const getBaseDailyCapacity = async (baseId, date) => {
  const base = await Base.findById(baseId);
  if (!base) return null;

  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  let dailyCapacity = await DailyCapacity.findOne({
    baseId,
    date: { $gte: startOfDay, $lte: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1) }
  }).populate('bookings.itineraryId', 'schoolName routeName');

  if (!dailyCapacity) {
    dailyCapacity = {
      baseId,
      baseName: base.name,
      date: startOfDay,
      maxCapacity: base.dailyCapacity,
      totalBooked: 0,
      available: base.dailyCapacity,
      bookings: []
    };
  } else {
    dailyCapacity = dailyCapacity.toObject();
    dailyCapacity.baseName = base.name;
    dailyCapacity.available = dailyCapacity.maxCapacity - dailyCapacity.totalBooked;
  }

  return dailyCapacity;
};

module.exports = {
  checkCapacity,
  checkRouteCapacity,
  bookCapacity,
  releaseCapacity,
  getBaseDailyCapacity
};
