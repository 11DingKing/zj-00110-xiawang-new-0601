require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dayjs = require("dayjs");

const User = require("./src/models/User");
const Base = require("./src/models/Base");
const Route = require("./src/models/Route");
const Application = require("./src/models/Application");
const Itinerary = require("./src/models/Itinerary");
const Review = require("./src/models/Review");
const DailyCapacity = require("./src/models/DailyCapacity");

const baseData = [
  {
    name: "湖北省博物馆",
    type: "museum",
    address: "武汉市武昌区东湖路160号",
    description:
      "国家一级博物馆，馆藏文物24万余件，镇馆之宝为越王勾践剑和曾侯乙编钟",
    themes: ["荆楚文化", "青铜文明", "古代礼乐", "楚汉文化"],
    suitableGrades: ["primary", "junior", "senior", "university"],
    maxCapacity: 150,
    dailyCapacity: 300,
    contactName: "王馆长",
    contactPhone: "027-86794127",
  },
  {
    name: "辛亥革命武昌起义纪念馆",
    type: "revolutionary_site",
    address: "武汉市武昌区武珞路1号",
    description: "红楼旧址，辛亥革命武昌起义的历史见证",
    themes: ["辛亥革命", "红色教育", "近代历史", "爱国主义"],
    suitableGrades: ["junior", "senior", "university"],
    maxCapacity: 100,
    dailyCapacity: 200,
    contactName: "李主任",
    contactPhone: "027-88875306",
  },
  {
    name: "盘龙城遗址博物院",
    type: "archaeological_site",
    address: "武汉市黄陂区盘龙城经济开发区",
    description: '商代早期古城遗址，被誉为"武汉城市之根"',
    themes: ["商代文明", "考古发现", "城市起源", "青铜文化"],
    suitableGrades: ["primary", "junior", "senior"],
    maxCapacity: 80,
    dailyCapacity: 160,
    contactName: "张院长",
    contactPhone: "027-61915778",
  },
  {
    name: "红安七里坪革命旧址",
    type: "revolutionary_site",
    address: "黄冈市红安县七里坪镇",
    description: '鄂豫皖革命根据地的中心，著名的"将军县"红色教育基地',
    themes: ["红色教育", "革命传统", "鄂豫皖苏区", "将军故里"],
    suitableGrades: ["junior", "senior", "university"],
    maxCapacity: 120,
    dailyCapacity: 240,
    contactName: "陈馆长",
    contactPhone: "0713-5510001",
  },
  {
    name: "荆州博物馆",
    type: "museum",
    address: "荆州市荆州区荆中路166号",
    description: "全国地市级最大的博物馆，馆藏珍贵文物13万余件",
    themes: ["楚文化", "楚汉文物", "古代漆器", "西汉古尸"],
    suitableGrades: ["primary", "junior", "senior", "university"],
    maxCapacity: 100,
    dailyCapacity: 200,
    contactName: "刘馆长",
    contactPhone: "0716-8494888",
  },
  {
    name: "屈原故里文化旅游区",
    type: "cultural_center",
    address: "宜昌市秭归县",
    description: "世界文化名人屈原的故乡，楚文化的重要发源地",
    themes: ["屈原文化", "楚辞", "爱国主义", "端午习俗"],
    suitableGrades: ["primary", "junior", "senior", "university"],
    maxCapacity: 200,
    dailyCapacity: 400,
    contactName: "周主任",
    contactPhone: "0717-2881259",
  },
  {
    name: "武当山古建筑群",
    type: "cultural_center",
    address: "十堰市丹江口市武当山特区",
    description: "世界文化遗产，道教圣地，明代皇家建筑典范",
    themes: ["道教文化", "古建筑", "世界遗产", "传统文化"],
    suitableGrades: ["junior", "senior", "university"],
    maxCapacity: 150,
    dailyCapacity: 300,
    contactName: "王局长",
    contactPhone: "0719-5665396",
  },
  {
    name: "赤壁古战场遗址",
    type: "archaeological_site",
    address: "咸宁市赤壁市赤壁镇",
    description: '三国赤壁之战的古战场，"火烧赤壁"的历史发生地',
    themes: ["三国文化", "历史战役", "军事文化", "古代战争"],
    suitableGrades: ["junior", "senior", "university"],
    maxCapacity: 100,
    dailyCapacity: 200,
    contactName: "吴馆长",
    contactPhone: "0715-5786888",
  },
];

const routeData = [
  {
    name: "荆楚文化一日游",
    description: "探访湖北省博物馆和盘龙城遗址，感受荆楚文化的博大精深",
    type: "cultural",
    suitableGrades: ["primary", "junior", "senior"],
    totalDuration: 360,
    points: [
      {
        theme: "青铜文明与礼乐文化",
        duration: 120,
        maxCapacity: 150,
        suitableGrades: ["primary", "junior", "senior", "university"],
        order: 1,
        notes: "重点参观曾侯乙编钟和越王勾践剑",
      },
      {
        theme: "武汉城市之根探秘",
        duration: 120,
        maxCapacity: 80,
        suitableGrades: ["primary", "junior", "senior"],
        order: 2,
        notes: "了解商代盘龙城的城市布局和出土文物",
      },
    ],
  },
  {
    name: "红色教育一日游",
    description: "参观辛亥革命纪念馆和红安革命旧址，传承红色基因",
    type: "red",
    suitableGrades: ["junior", "senior"],
    totalDuration: 360,
    points: [
      {
        theme: "辛亥革命的历史意义",
        duration: 90,
        maxCapacity: 100,
        suitableGrades: ["junior", "senior", "university"],
        order: 1,
        notes: "了解武昌起义的历史背景和过程",
      },
      {
        theme: "鄂豫皖革命根据地的斗争史",
        duration: 180,
        maxCapacity: 120,
        suitableGrades: ["junior", "senior", "university"],
        order: 2,
        notes: "学习红安将军们的革命事迹",
      },
    ],
  },
  {
    name: "楚文化深度游",
    description: "荆州博物馆+屈原故里，深入了解楚文化的精髓",
    type: "cultural",
    suitableGrades: ["junior", "senior", "university"],
    totalDuration: 480,
    points: [
      {
        theme: "灿烂的楚文化",
        duration: 120,
        maxCapacity: 100,
        suitableGrades: ["primary", "junior", "senior", "university"],
        order: 1,
        notes: "参观楚国精美漆器和青铜器",
      },
      {
        theme: "屈原与楚辞",
        duration: 150,
        maxCapacity: 200,
        suitableGrades: ["primary", "junior", "senior", "university"],
        order: 2,
        notes: "学习屈原的爱国精神和文学成就",
      },
    ],
  },
  {
    name: "综合研学两日游",
    description: "涵盖博物馆、革命旧址、考古遗址的综合研学线路",
    type: "comprehensive",
    suitableGrades: ["senior", "university"],
    totalDuration: 720,
    points: [
      {
        theme: "湖北省博物馆精品导览",
        duration: 120,
        maxCapacity: 150,
        suitableGrades: ["junior", "senior", "university"],
        order: 1,
      },
      {
        theme: "辛亥革命与中国近代化",
        duration: 90,
        maxCapacity: 100,
        suitableGrades: ["junior", "senior", "university"],
        order: 2,
      },
      {
        theme: "盘龙城商代考古现场教学",
        duration: 120,
        maxCapacity: 80,
        suitableGrades: ["junior", "senior", "university"],
        order: 3,
      },
      {
        theme: "三国赤壁之战史话",
        duration: 120,
        maxCapacity: 100,
        suitableGrades: ["junior", "senior", "university"],
        order: 4,
      },
    ],
  },
  {
    name: "武当文化研学游",
    description: "探访世界文化遗产武当山，感受道教文化和古建筑艺术",
    type: "cultural",
    suitableGrades: ["senior", "university"],
    totalDuration: 480,
    points: [
      {
        theme: "道教文化与武当武术",
        duration: 180,
        maxCapacity: 150,
        suitableGrades: ["junior", "senior", "university"],
        order: 1,
        notes: "体验太极拳，了解道教养生文化",
      },
      {
        theme: "明代皇家建筑艺术",
        duration: 150,
        maxCapacity: 150,
        suitableGrades: ["junior", "senior", "university"],
        order: 2,
        notes: "欣赏武当山古建筑群的建筑特色",
      },
    ],
  },
];

const userData = [
  {
    username: "admin",
    password: "admin123",
    name: "系统管理员",
    role: "admin",
    phone: "13800000000",
    email: "admin@yanxue.com",
  },
  {
    username: "teacher1",
    password: "teacher123",
    name: "张老师",
    role: "teacher",
    school: "武汉市第一中学",
    phone: "13800000001",
    email: "zhang@wh1z.com",
  },
  {
    username: "teacher2",
    password: "teacher123",
    name: "李老师",
    role: "teacher",
    school: "黄冈中学",
    phone: "13800000002",
    email: "li@hgzx.com",
  },
  {
    username: "teacher3",
    password: "teacher123",
    name: "王老师",
    role: "teacher",
    school: "华中师范大学第一附属中学",
    phone: "13800000003",
    email: "wang@hsdfz.com",
  },
  {
    username: "base1",
    password: "base123",
    name: "省博物馆管理员",
    role: "base_operator",
    phone: "13800000011",
    email: "museum@hubei.gov.cn",
  },
  {
    username: "base2",
    password: "base123",
    name: "红楼管理员",
    role: "base_operator",
    phone: "13800000012",
    email: "honglou@wh.gov.cn",
  },
  {
    username: "base3",
    password: "base123",
    name: "盘龙城管理员",
    role: "base_operator",
    phone: "13800000013",
    email: "panlongcheng@wh.gov.cn",
  },
  {
    username: "base4",
    password: "base123",
    name: "红安管理员",
    role: "base_operator",
    phone: "13800000014",
    email: "hongan@ha.gov.cn",
  },
  {
    username: "student1",
    password: "student123",
    name: "小明",
    role: "student",
    school: "武汉市第一中学",
    className: "高一(1)班",
    studentNo: "2024001",
    phone: "13900000001",
  },
  {
    username: "student2",
    password: "student123",
    name: "小红",
    role: "student",
    school: "武汉市第一中学",
    className: "高一(1)班",
    studentNo: "2024002",
    phone: "13900000002",
  },
  {
    username: "student3",
    password: "student123",
    name: "小刚",
    role: "student",
    school: "武汉市第一中学",
    className: "高一(2)班",
    studentNo: "2024003",
    phone: "13900000003",
  },
  {
    username: "student4",
    password: "student123",
    name: "小李",
    role: "student",
    school: "黄冈中学",
    className: "高二(3)班",
    studentNo: "2024004",
    phone: "13900000004",
  },
  {
    username: "student5",
    password: "student123",
    name: "小张",
    role: "student",
    school: "黄冈中学",
    className: "高二(3)班",
    studentNo: "2024005",
    phone: "13900000005",
  },
];

const generateItineraryPoints = (
  routePoints,
  travelDate,
  baseIdsToNames,
  startTime = "08:00",
) => {
  const points = [];
  let currentTime = dayjs(travelDate).format("YYYY-MM-DD") + " " + startTime;
  for (let i = 0; i < routePoints.length; i++) {
    const point = routePoints[i];
    const startMoment = dayjs(currentTime);
    const endMoment = startMoment.add(point.duration, "minute");
    points.push({
      baseId: point.baseId,
      baseName: baseIdsToNames[point.baseId.toString()] || "未知基地",
      theme: point.theme,
      startTime: startMoment.format("HH:mm"),
      endTime: endMoment.format("HH:mm"),
      duration: point.duration,
      order: point.order,
      maxCapacity: point.maxCapacity,
      checkInStatus: i === 0 ? "completed" : i === 1 ? "checked_in" : "pending",
      checkInTime: i <= 1 ? new Date() : null,
      actualStudentCount: i <= 1 ? 45 : null,
      notes: point.notes || "",
    });
    currentTime = endMoment.format("YYYY-MM-DD HH:mm");
    if (i === Math.floor(routePoints.length / 2) && routePoints.length > 2) {
      currentTime = endMoment.add(60, "minute").format("YYYY-MM-DD HH:mm");
    } else if (i < routePoints.length - 1) {
      currentTime = endMoment.add(30, "minute").format("YYYY-MM-DD HH:mm");
    }
  }
  return points;
};

const initData = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/yanxue",
    );
    console.log("MongoDB connected");

    await User.deleteMany({});
    await Base.deleteMany({});
    await Route.deleteMany({});
    await Application.deleteMany({});
    await Itinerary.deleteMany({});
    await Review.deleteMany({});
    await DailyCapacity.deleteMany({});
    console.log("Old data cleared");

    const createdUsers = await User.create(userData);
    console.log(`Created ${createdUsers.length} users`);

    const createdBases = await Base.create(baseData);
    console.log(`Created ${createdBases.length} bases`);

    const baseIdsToNames = {};
    createdBases.forEach((base) => {
      baseIdsToNames[base._id.toString()] = base.name;
    });

    createdUsers[4].baseId = createdBases[0]._id;
    createdUsers[5].baseId = createdBases[1]._id;
    createdUsers[6].baseId = createdBases[2]._id;
    createdUsers[7].baseId = createdBases[3]._id;
    await Promise.all(createdUsers.slice(4).map((u) => u.save()));
    console.log("Updated base operators with baseId");

    const routeBases = [
      [createdBases[0]._id, createdBases[2]._id],
      [createdBases[1]._id, createdBases[3]._id],
      [createdBases[4]._id, createdBases[5]._id],
      [
        createdBases[0]._id,
        createdBases[1]._id,
        createdBases[2]._id,
        createdBases[7]._id,
      ],
      [createdBases[6]._id, createdBases[6]._id],
    ];

    const routesWithBaseIds = routeData.map((route, idx) => ({
      ...route,
      points: route.points.map((p, i) => ({
        ...p,
        baseId: routeBases[idx][i],
      })),
    }));

    const createdRoutes = await Route.create(routesWithBaseIds);
    console.log(`Created ${createdRoutes.length} routes`);

    const teacher1 = createdUsers[1];
    const teacher2 = createdUsers[2];
    const teacher3 = createdUsers[3];
    const today = dayjs();

    const applications = [
      {
        schoolName: teacher1.school,
        teacherId: teacher1._id,
        teacherName: teacher1.name,
        routeId: createdRoutes[0]._id,
        routeName: createdRoutes[0].name,
        studentCount: 45,
        grade: "junior",
        travelDate: today.add(3, "day").toDate(),
        status: "pending",
        conflictInfo: { hasConflict: false, conflictPoints: [] },
      },
      {
        schoolName: teacher2.school,
        teacherId: teacher2._id,
        teacherName: teacher2.name,
        routeId: createdRoutes[1]._id,
        routeName: createdRoutes[1].name,
        studentCount: 60,
        grade: "senior",
        travelDate: today.add(5, "day").toDate(),
        status: "pending",
        conflictInfo: { hasConflict: false, conflictPoints: [] },
      },
      {
        schoolName: teacher1.school,
        teacherId: teacher1._id,
        teacherName: teacher1.name,
        routeId: createdRoutes[2]._id,
        routeName: createdRoutes[2].name,
        studentCount: 50,
        grade: "senior",
        travelDate: today.add(7, "day").toDate(),
        status: "pending",
        conflictInfo: {
          hasConflict: true,
          conflictPoints: [
            {
              baseId: createdBases[4]._id,
              baseName: createdBases[4].name,
              available: 30,
              requested: 50,
            },
          ],
        },
      },
      {
        schoolName: teacher3.school,
        teacherId: teacher3._id,
        teacherName: teacher3.name,
        routeId: createdRoutes[0]._id,
        routeName: createdRoutes[0].name,
        studentCount: 40,
        grade: "primary",
        travelDate: today.add(2, "day").toDate(),
        status: "approved",
        conflictInfo: { hasConflict: false, conflictPoints: [] },
        reviewedAt: new Date(),
      },
      {
        schoolName: teacher2.school,
        teacherId: teacher2._id,
        teacherName: teacher2.name,
        routeId: createdRoutes[1]._id,
        routeName: createdRoutes[1].name,
        studentCount: 55,
        grade: "junior",
        travelDate: today.add(1, "day").toDate(),
        status: "approved",
        conflictInfo: { hasConflict: false, conflictPoints: [] },
        reviewedAt: new Date(),
      },
      {
        schoolName: teacher1.school,
        teacherId: teacher1._id,
        teacherName: teacher1.name,
        routeId: createdRoutes[2]._id,
        routeName: createdRoutes[2].name,
        studentCount: 48,
        grade: "senior",
        travelDate: today.subtract(1, "day").toDate(),
        status: "rejected",
        rejectionReason: "该日期荆州博物馆接待容量不足，建议更换日期或减少人数",
        conflictInfo: {
          hasConflict: true,
          conflictPoints: [
            {
              baseId: createdBases[4]._id,
              baseName: createdBases[4].name,
              available: 20,
              requested: 48,
            },
          ],
        },
        reviewedAt: new Date(),
      },
      {
        schoolName: teacher3.school,
        teacherId: teacher3._id,
        teacherName: teacher3.name,
        routeId: createdRoutes[3]._id,
        routeName: createdRoutes[3].name,
        studentCount: 80,
        grade: "university",
        travelDate: today.add(10, "day").toDate(),
        status: "pending",
        conflictInfo: { hasConflict: false, conflictPoints: [] },
      },
      {
        schoolName: teacher1.school,
        teacherId: teacher1._id,
        teacherName: teacher1.name,
        routeId: createdRoutes[4]._id,
        routeName: createdRoutes[4].name,
        studentCount: 65,
        grade: "senior",
        travelDate: today.add(14, "day").toDate(),
        status: "pending",
        conflictInfo: { hasConflict: false, conflictPoints: [] },
      },
    ];

    const createdApplications = await Application.create(applications);
    console.log(`Created ${createdApplications.length} applications`);

    const itineraryPoints1 = generateItineraryPoints(
      createdRoutes[0].points,
      today.add(2, "day").toDate(),
      baseIdsToNames,
    );
    const itinerary1 = await Itinerary.create({
      applicationId: createdApplications[3]._id,
      schoolName: createdApplications[3].schoolName,
      routeId: createdRoutes[0]._id,
      routeName: createdRoutes[0].name,
      travelDate: today.add(2, "day").toDate(),
      studentCount: 40,
      points: itineraryPoints1,
      status: "pending",
      progress: 0,
    });
    createdApplications[3].itineraryId = itinerary1._id;
    await createdApplications[3].save();

    const itineraryPoints2 = generateItineraryPoints(
      createdRoutes[1].points,
      today.add(1, "day").toDate(),
      baseIdsToNames,
    );
    const itinerary2 = await Itinerary.create({
      applicationId: createdApplications[4]._id,
      schoolName: createdApplications[4].schoolName,
      routeId: createdRoutes[1]._id,
      routeName: createdRoutes[1].name,
      travelDate: today.add(1, "day").toDate(),
      studentCount: 55,
      points: itineraryPoints2,
      status: "pending",
      progress: 0,
    });
    createdApplications[4].itineraryId = itinerary2._id;
    await createdApplications[4].save();

    const yesterdayPoints = generateItineraryPoints(
      createdRoutes[2].points,
      today.subtract(2, "day").toDate(),
      baseIdsToNames,
    );
    const yesterdayItinerary = await Itinerary.create({
      applicationId: new mongoose.Types.ObjectId(),
      schoolName: "武汉市实验小学",
      routeId: createdRoutes[2]._id,
      routeName: createdRoutes[2].name,
      travelDate: today.subtract(2, "day").toDate(),
      studentCount: 42,
      actualStudentCount: 42,
      points: yesterdayPoints.map((p) => ({
        ...p,
        checkInStatus: "completed",
      })),
      status: "completed",
      progress: 100,
    });

    const completedApp = await Application.create({
      schoolName: "武汉市实验小学",
      teacherId: teacher1._id,
      teacherName: teacher1.name,
      routeId: createdRoutes[2]._id,
      routeName: createdRoutes[2].name,
      studentCount: 42,
      grade: "primary",
      travelDate: today.subtract(2, "day").toDate(),
      status: "approved",
      itineraryId: yesterdayItinerary._id,
      reviewedAt: today.subtract(5, "day").toDate(),
      conflictInfo: { hasConflict: false, conflictPoints: [] },
    });
    yesterdayItinerary.applicationId = completedApp._id;
    await yesterdayItinerary.save();

    const completedApp2 = await Application.create({
      schoolName: "黄冈中学",
      teacherId: teacher2._id,
      teacherName: teacher2.name,
      routeId: createdRoutes[1]._id,
      routeName: createdRoutes[1].name,
      studentCount: 50,
      grade: "junior",
      travelDate: today.subtract(5, "day").toDate(),
      status: "approved",
      reviewedAt: today.subtract(7, "day").toDate(),
      conflictInfo: { hasConflict: false, conflictPoints: [] },
    });
    const yesterdayPoints2 = generateItineraryPoints(
      createdRoutes[1].points,
      today.subtract(5, "day").toDate(),
      baseIdsToNames,
    );
    const yesterdayItinerary2 = await Itinerary.create({
      applicationId: completedApp2._id,
      schoolName: completedApp2.schoolName,
      routeId: createdRoutes[1]._id,
      routeName: createdRoutes[1].name,
      travelDate: today.subtract(5, "day").toDate(),
      studentCount: 50,
      actualStudentCount: 50,
      points: yesterdayPoints2.map((p) => ({
        ...p,
        checkInStatus: "completed",
      })),
      status: "completed",
      progress: 100,
    });
    completedApp2.itineraryId = yesterdayItinerary2._id;
    await completedApp2.save();

    console.log(`Created ${3} itineraries`);

    await Review.create([
      {
        itineraryId: yesterdayItinerary._id,
        applicationId: completedApp._id,
        schoolName: completedApp.schoolName,
        teacherId: teacher1._id,
        routeId: createdRoutes[2]._id,
        routeName: createdRoutes[2].name,
        studentEssays: [
          {
            studentName: "小明",
            content:
              "今天参观了荆州博物馆，看到了好多精美的文物，特别是楚国的漆器，色彩鲜艳，图案精美，让我感受到了古代工匠的智慧。屈原的故事也让我很感动，他的爱国精神值得我们学习。",
          },
          {
            studentName: "小红",
            content:
              "这次研学让我了解了楚文化的博大精深，屈原的《离骚》虽然有些难懂，但老师讲解后我感受到了他的忧国忧民之心。荆州博物馆的西汉古尸也很神奇，保存得太完好了！",
          },
          {
            studentName: "小刚",
            content:
              "我最喜欢的是荆州博物馆的青铜器，那些精美的纹饰展现了楚人的浪漫和想象力。屈原故里的端午习俗展示也很有趣，我学会了怎么包粽子。",
          },
        ],
        teacherReviews: [
          {
            baseId: createdBases[4]._id,
            baseName: createdBases[4].name,
            rating: 5,
            comment: "讲解非常专业，文物介绍生动有趣，学生们都很感兴趣",
            guideQuality: 5,
            contentQuality: 5,
          },
          {
            baseId: createdBases[5]._id,
            baseName: createdBases[5].name,
            rating: 4,
            comment: "屈原文化展示很全面，但互动环节可以再丰富一些",
            guideQuality: 4,
            contentQuality: 5,
          },
        ],
        overallRating: 4.5,
      },
      {
        itineraryId: yesterdayItinerary2._id,
        applicationId: completedApp2._id,
        schoolName: completedApp2.schoolName,
        teacherId: teacher2._id,
        routeId: createdRoutes[1]._id,
        routeName: createdRoutes[1].name,
        studentEssays: [
          {
            studentName: "小李",
            content:
              "参观辛亥革命纪念馆，我了解了孙中山先生领导的辛亥革命的伟大意义，无数革命先烈为了国家的未来献出了宝贵的生命，我们要珍惜今天的幸福生活。",
          },
          {
            studentName: "小张",
            content:
              "红安是将军县，从这里走出了两百多位将军，他们的革命事迹让我深受感动。我们要继承和发扬革命传统，努力学习，报效祖国。",
          },
        ],
        teacherReviews: [
          {
            baseId: createdBases[1]._id,
            baseName: createdBases[1].name,
            rating: 5,
            comment: "历史讲解详实，实物展示丰富，教育效果很好",
            guideQuality: 5,
            contentQuality: 5,
          },
          {
            baseId: createdBases[3]._id,
            baseName: createdBases[3].name,
            rating: 5,
            comment: "红色教育内容深刻，将军事迹感人至深",
            guideQuality: 5,
            contentQuality: 5,
          },
        ],
        overallRating: 5.0,
      },
    ]);
    console.log("Created reviews");

    for (let i = -2; i <= 10; i++) {
      const date = today.add(i, "day").toDate();
      if (i === -2) {
        await DailyCapacity.create([
          {
            baseId: createdBases[4]._id,
            date,
            maxCapacity: 200,
            totalBooked: 42,
            bookings: [
              {
                itineraryId: yesterdayItinerary._id,
                studentCount: 42,
                timeSlot: "08:00-10:00",
              },
            ],
          },
          {
            baseId: createdBases[5]._id,
            date,
            maxCapacity: 400,
            totalBooked: 42,
            bookings: [
              {
                itineraryId: yesterdayItinerary._id,
                studentCount: 42,
                timeSlot: "13:00-15:30",
              },
            ],
          },
        ]);
      }
      if (i === -5) {
        await DailyCapacity.create([
          {
            baseId: createdBases[1]._id,
            date,
            maxCapacity: 200,
            totalBooked: 50,
            bookings: [
              {
                itineraryId: yesterdayItinerary2._id,
                studentCount: 50,
                timeSlot: "08:00-09:30",
              },
            ],
          },
          {
            baseId: createdBases[3]._id,
            date,
            maxCapacity: 240,
            totalBooked: 50,
            bookings: [
              {
                itineraryId: yesterdayItinerary2._id,
                studentCount: 50,
                timeSlot: "11:00-14:00",
              },
            ],
          },
        ]);
      }
      if (i === 2) {
        await DailyCapacity.create([
          {
            baseId: createdBases[0]._id,
            date,
            maxCapacity: 300,
            totalBooked: 40,
            bookings: [
              {
                itineraryId: itinerary1._id,
                studentCount: 40,
                timeSlot: "08:00-10:00",
              },
            ],
          },
          {
            baseId: createdBases[2]._id,
            date,
            maxCapacity: 160,
            totalBooked: 40,
            bookings: [
              {
                itineraryId: itinerary1._id,
                studentCount: 40,
                timeSlot: "11:30-13:30",
              },
            ],
          },
        ]);
      }
      if (i === 1) {
        await DailyCapacity.create([
          {
            baseId: createdBases[1]._id,
            date,
            maxCapacity: 200,
            totalBooked: 55,
            bookings: [
              {
                itineraryId: itinerary2._id,
                studentCount: 55,
                timeSlot: "08:00-09:30",
              },
            ],
          },
          {
            baseId: createdBases[3]._id,
            date,
            maxCapacity: 240,
            totalBooked: 55,
            bookings: [
              {
                itineraryId: itinerary2._id,
                studentCount: 55,
                timeSlot: "11:00-14:00",
              },
            ],
          },
        ]);
      }
      if (i === 3) {
        await DailyCapacity.create([
          {
            baseId: createdBases[0]._id,
            date,
            maxCapacity: 300,
            totalBooked: 100,
            bookings: [],
          },
          {
            baseId: createdBases[2]._id,
            date,
            maxCapacity: 160,
            totalBooked: 80,
            bookings: [],
          },
        ]);
      }
      if (i === 5) {
        await DailyCapacity.create([
          {
            baseId: createdBases[1]._id,
            date,
            maxCapacity: 200,
            totalBooked: 140,
            bookings: [],
          },
          {
            baseId: createdBases[3]._id,
            date,
            maxCapacity: 240,
            totalBooked: 180,
            bookings: [],
          },
        ]);
      }
      if (i === 7) {
        await DailyCapacity.create([
          {
            baseId: createdBases[4]._id,
            date,
            maxCapacity: 200,
            totalBooked: 170,
            bookings: [],
          },
          {
            baseId: createdBases[5]._id,
            date,
            maxCapacity: 400,
            totalBooked: 200,
            bookings: [],
          },
        ]);
      }
    }
    console.log("Created daily capacity records");

    await mongoose.connection.close();
    console.log("Data initialization completed successfully!");

    console.log("\n=== 测试账号 ===");
    console.log("管理员: admin / admin123");
    console.log("老师(武汉一中): teacher1 / teacher123");
    console.log("老师(黄冈中学): teacher2 / teacher123");
    console.log("老师(华师一附中): teacher3 / teacher123");
    console.log("基地(省博物馆): base1 / base123");
    console.log("基地(红楼): base2 / base123");
    console.log("基地(盘龙城): base3 / base123");
    console.log("基地(红安): base4 / base123");
    console.log("学生(武汉一中): student1 / student123");
    console.log("学生(武汉一中): student2 / student123");
    console.log("学生(武汉一中): student3 / student123");
    console.log("学生(黄冈中学): student4 / student123");
    console.log("学生(黄冈中学): student5 / student123");
    console.log("\n=== 数据概览 ===");
    console.log(`基地: ${createdBases.length} 个`);
    console.log(`线路: ${createdRoutes.length} 条`);
    console.log(`申请: ${createdApplications.length + 2} 条`);
    console.log(`行程: 3 条`);
    console.log(`评价: 2 条`);
    console.log(`学生用户: 5 个`);
  } catch (error) {
    console.error("Error initializing data:", error);
    process.exit(1);
  }
};

initData();
