const Base = require('../models/Base');
const capacityService = require('../services/capacityService');

const createBase = async (req, res) => {
  try {
    const base = new Base(req.body);
    await base.save();
    res.status(201).json(base);
  } catch (error) {
    res.status(400).json({ message: '创建基地失败', error: error.message });
  }
};

const getBases = async (req, res) => {
  try {
    const { type, status, keyword } = req.query;
    const query = {};
    if (type) query.type = type;
    if (status) query.status = status;
    if (keyword) query.name = { $regex: keyword, $options: 'i' };
    const bases = await Base.find(query).sort({ createdAt: -1 });
    res.json(bases);
  } catch (error) {
    res.status(500).json({ message: '获取基地列表失败', error: error.message });
  }
};

const getBaseById = async (req, res) => {
  try {
    const base = await Base.findById(req.params.id);
    if (!base) {
      return res.status(404).json({ message: '基地不存在' });
    }
    res.json(base);
  } catch (error) {
    res.status(500).json({ message: '获取基地详情失败', error: error.message });
  }
};

const updateBase = async (req, res) => {
  try {
    const base = await Base.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!base) {
      return res.status(404).json({ message: '基地不存在' });
    }
    res.json(base);
  } catch (error) {
    res.status(400).json({ message: '更新基地失败', error: error.message });
  }
};

const deleteBase = async (req, res) => {
  try {
    const base = await Base.findByIdAndDelete(req.params.id);
    if (!base) {
      return res.status(404).json({ message: '基地不存在' });
    }
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除基地失败', error: error.message });
  }
};

const getBaseCapacity = async (req, res) => {
  try {
    const { baseId, date } = req.params;
    const result = await capacityService.getBaseCapacity(baseId, date);

    if (!result.success) {
      return res
        .status(result.status || 400)
        .json({ message: result.error });
    }

    res.json(result.data);
  } catch (error) {
    res.status(500).json({ message: '获取接待容量失败', error: error.message });
  }
};

module.exports = {
  createBase,
  getBases,
  getBaseById,
  updateBase,
  deleteBase,
  getBaseCapacity
};
