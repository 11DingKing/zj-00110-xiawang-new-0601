const Route = require('../models/Route');
const { checkRouteCapacity } = require('../utils/capacity');

const createRoute = async (req, res) => {
  try {
    const { points, ...rest } = req.body;
    const sortedPoints = points.sort((a, b) => a.order - b.order);
    const totalDuration = sortedPoints.reduce((sum, p) => sum + p.duration, 0);
    const route = new Route({ ...rest, points: sortedPoints, totalDuration });
    await route.save();
    res.status(201).json(route);
  } catch (error) {
    res.status(400).json({ message: '创建线路失败', error: error.message });
  }
};

const getRoutes = async (req, res) => {
  try {
    const { type, status, keyword } = req.query;
    const query = {};
    if (type) query.type = type;
    if (status) query.status = status;
    if (keyword) query.name = { $regex: keyword, $options: 'i' };
    const routes = await Route.find(query).populate('points.baseId', 'name type address').sort({ applicationCount: -1, createdAt: -1 });
    res.json(routes);
  } catch (error) {
    res.status(500).json({ message: '获取线路列表失败', error: error.message });
  }
};

const getRouteById = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id).populate('points.baseId', 'name type address');
    if (!route) {
      return res.status(404).json({ message: '线路不存在' });
    }
    res.json(route);
  } catch (error) {
    res.status(500).json({ message: '获取线路详情失败', error: error.message });
  }
};

const updateRoute = async (req, res) => {
  try {
    const { points, ...rest } = req.body;
    let updateData = { ...rest };
    if (points) {
      const sortedPoints = points.sort((a, b) => a.order - b.order);
      updateData.points = sortedPoints;
      updateData.totalDuration = sortedPoints.reduce((sum, p) => sum + p.duration, 0);
    }
    const route = await Route.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!route) {
      return res.status(404).json({ message: '线路不存在' });
    }
    res.json(route);
  } catch (error) {
    res.status(400).json({ message: '更新线路失败', error: error.message });
  }
};

const deleteRoute = async (req, res) => {
  try {
    const route = await Route.findByIdAndDelete(req.params.id);
    if (!route) {
      return res.status(404).json({ message: '线路不存在' });
    }
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除线路失败', error: error.message });
  }
};

const checkRouteAvailability = async (req, res) => {
  try {
    const { routeId, date, studentCount } = req.query;
    const route = await Route.findById(routeId);
    if (!route) {
      return res.status(404).json({ message: '线路不存在' });
    }
    const result = await checkRouteCapacity(route, date, parseInt(studentCount));
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: '检查线路可用性失败', error: error.message });
  }
};

module.exports = {
  createRoute,
  getRoutes,
  getRouteById,
  updateRoute,
  deleteRoute,
  checkRouteAvailability
};
