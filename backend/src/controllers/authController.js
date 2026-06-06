const jwt = require('jsonwebtoken');
const User = require('../models/User');

const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'yanxue_platform_secret_key_2024',
      { expiresIn: '7d' }
    );
    res.json({
      token,
      user: {
        _id: user._id,
        username: user.username,
        name: user.name,
        role: user.role,
        school: user.school,
        baseId: user.baseId,
        phone: user.phone
      }
    });
  } catch (error) {
    res.status(500).json({ message: '登录失败', error: error.message });
  }
};

const register = async (req, res) => {
  try {
    const { username, password, name, role, school, phone } = req.body;
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: '用户名已存在' });
    }
    const user = new User({ username, password, name, role, school, phone });
    await user.save();
    res.status(201).json({ message: '注册成功', userId: user._id });
  } catch (error) {
    res.status(500).json({ message: '注册失败', error: error.message });
  }
};

const getCurrentUser = async (req, res) => {
  try {
    res.json({ user: req.user });
  } catch (error) {
    res.status(500).json({ message: '获取用户信息失败', error: error.message });
  }
};

module.exports = { login, register, getCurrentUser };
