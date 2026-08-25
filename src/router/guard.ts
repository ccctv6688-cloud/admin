import type { RouteLocationNormalized, Router } from 'vue-router';

import { LOGIN_PATH } from '@vben/constants';
import { preferences } from '@vben/preferences';
import { useAccessStore, useUserStore } from '@vben/stores';
import { startProgress, stopProgress } from '@vben/utils';

import { accessRoutes, coreRouteNames } from '#/router/routes';
import { useAuthStore } from '#/store';

import { generateAccess } from './access';

const FORBIDDEN_PATH = '/403';
const FALLBACK_NOT_FOUND_ROUTE_NAME = 'FallbackNotFound';

interface AccessMenu {
  children?: AccessMenu[];
  path?: string;
}

interface RouteLike {
  matched: Array<{ name?: unknown }>;
  name?: unknown;
}

function decodePath(path: string) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

function getRedirectQueryValue(from: RouteLocationNormalized) {
  const redirect = from.query.redirect;
  if (Array.isArray(redirect)) {
    return redirect.find((item): item is string => !!item) ?? '';
  }
  return redirect ?? '';
}

function getPreferredRedirectPath(
  to: RouteLocationNormalized,
  from: RouteLocationNormalized,
  homePath?: string,
) {
  const redirectPath = getRedirectQueryValue(from);
  if (redirectPath) {
    return decodePath(redirectPath);
  }

  if (to.path === preferences.app.defaultHomePath) {
    return homePath || preferences.app.defaultHomePath;
  }

  return to.fullPath;
}

function isAccessibleRoutePath(router: Router, path: string) {
  const resolvedRoute = router.resolve(path);
  if (resolvedRoute.matched.length === 0) {
    return false;
  }

  return !isFallbackNotFoundRoute(resolvedRoute);
}

function isFallbackNotFoundRoute(route: RouteLike) {
  return (
    route.name === FALLBACK_NOT_FOUND_ROUTE_NAME ||
    route.matched.some(({ name }) => name === FALLBACK_NOT_FOUND_ROUTE_NAME)
  );
}

function isExternalPath(path: string) {
  return /^(?:https?:)?\/\//.test(path);
}

function findFirstAccessibleMenuPath(menus: AccessMenu[]): string | undefined {
  for (const menu of menus) {
    if (menu.children?.length) {
      const childPath = findFirstAccessibleMenuPath(menu.children);
      if (childPath) {
        return childPath;
      }
    }

    if (menu.path && !isExternalPath(menu.path)) {
      return menu.path;
    }
  }
}

function resolveAccessibleRedirectPath({
  accessibleMenus,
  preferredPath,
  router,
}: {
  accessibleMenus: AccessMenu[];
  preferredPath: string;
  router: Router;
}) {
  if (preferredPath && isAccessibleRoutePath(router, preferredPath)) {
    return preferredPath;
  }

  return findFirstAccessibleMenuPath(accessibleMenus) || FORBIDDEN_PATH;
}

/**
 * 通用守卫配置
 * @param router
 */
function setupCommonGuard(router: Router) {
  // 记录已经加载的页面
  const loadedPaths = new Set<string>();

  router.beforeEach((to) => {
    to.meta.loaded = loadedPaths.has(to.path);

    // 页面加载进度条
    if (!to.meta.loaded && preferences.transition.progress) {
      startProgress();
    }
    return true;
  });

  router.afterEach((to) => {
    // 记录页面是否加载,如果已经加载，后续的页面切换动画等效果不在重复执行

    loadedPaths.add(to.path);

    // 关闭页面加载进度条
    if (preferences.transition.progress) {
      stopProgress();
    }
  });
}

/**
 * 权限访问守卫配置
 * @param router
 */
function setupAccessGuard(router: Router) {
  router.beforeEach(async (to, from) => {
    const accessStore = useAccessStore();
    const userStore = useUserStore();
    const authStore = useAuthStore();

    // 基本路由，这些路由不需要进入权限拦截
    if (coreRouteNames.includes(to.name as string)) {
      if (to.path === LOGIN_PATH && accessStore.accessToken) {
        return decodeURIComponent(
          (to.query?.redirect as string) ||
            userStore.userInfo?.homePath ||
            preferences.app.defaultHomePath,
        );
      }
      return true;
    }

    // accessToken 检查
    if (!accessStore.accessToken) {
      // 明确声明忽略权限访问权限，则可以访问
      if (to.meta.ignoreAccess) {
        return true;
      }

      // 没有访问权限，跳转登录页面
      if (to.fullPath !== LOGIN_PATH) {
        return {
          path: LOGIN_PATH,
          // 如不需要，直接删除 query
          query:
            to.fullPath === preferences.app.defaultHomePath
              ? {}
              : { redirect: encodeURIComponent(to.fullPath) },
          // 携带当前跳转的页面，登录后重新跳转该页面
          replace: true,
        };
      }
      return to;
    }

    // 是否已经生成过动态路由
    if (accessStore.isAccessChecked) {
      return true;
    }

    // 生成路由表
    // 页面/菜单权限使用 userInfo.permissions 里的权限名，例如 READ_DASHBOARD_WORKSPACE。
    const userInfo =
      userStore.userInfo && accessStore.accessCodes.length > 0
        ? userStore.userInfo
        : await authStore.fetchUserInfo();
    const accessCodes = accessStore.accessCodes;

    // 生成菜单和路由
    const { accessibleMenus, accessibleRoutes } = await generateAccess({
      roles: accessCodes,
      router,
      // 则会在菜单中显示，但是访问会被重定向到403
      routes: accessRoutes,
    });

    // 保存菜单信息和路由信息
    accessStore.setAccessMenus(accessibleMenus);
    accessStore.setAccessRoutes(accessibleRoutes);
    accessStore.setIsAccessChecked(true);

    if (isFallbackNotFoundRoute(to)) {
      const resolvedRoute = router.resolve(to.fullPath);

      if (isFallbackNotFoundRoute(resolvedRoute)) {
        return true;
      }

      return {
        ...resolvedRoute,
        replace: true,
      };
    }

    const preferredPath = getPreferredRedirectPath(to, from, userInfo.homePath);
    const redirectPath = resolveAccessibleRedirectPath({
      accessibleMenus,
      preferredPath,
      router,
    });

    return {
      ...router.resolve(redirectPath),
      replace: true,
    };
  });
}

/**
 * 项目守卫配置
 * @param router
 */
function createRouterGuard(router: Router) {
  /** 通用 */
  setupCommonGuard(router);
  /** 权限访问 */
  setupAccessGuard(router);
}

export { createRouterGuard };
