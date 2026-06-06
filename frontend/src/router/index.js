import { createRouter, createWebHistory } from "vue-router";
import { useUserStore } from "@/store/user";

const routes = [
  {
    path: "/login",
    name: "Login",
    component: () => import("@/views/Login.vue"),
    meta: { requiresAuth: false },
  },
  {
    path: "/",
    component: () => import("@/views/Layout.vue"),
    meta: { requiresAuth: true },
    children: [
      {
        path: "",
        redirect: "/dashboard",
      },
      {
        path: "dashboard",
        name: "Dashboard",
        component: () => import("@/views/Dashboard.vue"),
        meta: { roles: ["admin", "teacher", "base_operator"] },
      },
      {
        path: "bases",
        name: "Bases",
        component: () => import("@/views/Bases.vue"),
        meta: { roles: ["admin"] },
      },
      {
        path: "routes",
        name: "Routes",
        component: () => import("@/views/Routes.vue"),
        meta: { roles: ["admin", "teacher", "student"] },
      },
      {
        path: "applications",
        name: "Applications",
        component: () => import("@/views/Applications.vue"),
        meta: { roles: ["admin", "teacher"] },
      },
      {
        path: "itineraries",
        name: "Itineraries",
        component: () => import("@/views/Itineraries.vue"),
        meta: { roles: ["admin", "teacher", "base_operator"] },
      },
      {
        path: "reviews",
        name: "Reviews",
        component: () => import("@/views/Reviews.vue"),
        meta: { roles: ["admin", "teacher", "base_operator"] },
      },
      {
        path: "ranking",
        name: "Ranking",
        component: () => import("@/views/Ranking.vue"),
        meta: { roles: ["admin", "teacher", "base_operator", "student"] },
      },
      {
        path: "base-management",
        name: "BaseManagement",
        component: () => import("@/views/BaseManagement.vue"),
        meta: { roles: ["base_operator"] },
      },
      {
        path: "apply",
        name: "Apply",
        component: () => import("@/views/Apply.vue"),
        meta: { roles: ["teacher"] },
      },
      {
        path: "my-applications",
        name: "MyApplications",
        component: () => import("@/views/MyApplications.vue"),
        meta: { roles: ["teacher"] },
      },
      {
        path: "my-reviews",
        name: "MyReviews",
        component: () => import("@/views/MyReviews.vue"),
        meta: { roles: ["teacher"] },
      },
      {
        path: "student-essays",
        name: "StudentEssays",
        component: () => import("@/views/StudentEssays.vue"),
        meta: { roles: ["student"] },
      },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const userStore = useUserStore();

  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    next("/login");
  } else if (to.path === "/login" && userStore.isLoggedIn) {
    if (userStore.role === "student") {
      next("/student-essays");
    } else {
      next("/dashboard");
    }
  } else if (to.meta.roles && !to.meta.roles.includes(userStore.role)) {
    if (userStore.role === "admin") {
      next("/dashboard");
    } else if (userStore.role === "teacher") {
      next("/dashboard");
    } else if (userStore.role === "base_operator") {
      next("/base-management");
    } else if (userStore.role === "student") {
      next("/student-essays");
    } else {
      next("/login");
    }
  } else {
    next();
  }
});

export default router;
