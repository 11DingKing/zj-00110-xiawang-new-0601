const dayjs = require("dayjs");
const Base = require("../models/Base");

const generateItineraryPoints = async (
  routePoints,
  travelDate,
  startTime = "08:00",
  lunchBreak = 60,
) => {
  const sortedPoints = [...routePoints].sort((a, b) => a.order - b.order);
  const points = [];
  let currentTime = dayjs(travelDate).format("YYYY-MM-DD") + " " + startTime;

  for (let i = 0; i < sortedPoints.length; i++) {
    const point = sortedPoints[i];
    const base = await Base.findById(point.baseId);
    if (!base) continue;

    const startMoment = dayjs(currentTime);
    const endMoment = startMoment.add(point.duration, "minute");

    points.push({
      baseId: point.baseId,
      baseName: base.name,
      theme: point.theme,
      startTime: startMoment.format("HH:mm"),
      endTime: endMoment.format("HH:mm"),
      duration: point.duration,
      order: point.order,
      maxCapacity: point.maxCapacity,
      checkInStatus: "pending",
      notes: point.notes || "",
    });

    if (i < sortedPoints.length - 1) {
      const nextPoint = sortedPoints[i + 1];
      const isLunchTime = endMoment.hour() >= 11 && endMoment.hour() < 13;

      if (isLunchTime && lunchBreak > 0) {
        currentTime = endMoment
          .add(lunchBreak, "minute")
          .format("YYYY-MM-DD HH:mm");
      } else {
        currentTime = endMoment.add(30, "minute").format("YYYY-MM-DD HH:mm");
      }
    }
  }

  return points;
};

const calculateProgress = (itineraryPoints) => {
  if (!itineraryPoints || itineraryPoints.length === 0) return 0;
  const completed = itineraryPoints.filter(
    (p) => p.checkInStatus === "completed",
  ).length;
  return Math.round((completed / itineraryPoints.length) * 100);
};

module.exports = {
  generateItineraryPoints,
  calculateProgress,
};
