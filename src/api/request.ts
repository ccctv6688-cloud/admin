/**
 * 该文件可自行根据业务逻辑进行调整
 */
import type { RequestClientOptions } from '@vben/request';

import { useAppConfig } from '@vben/hooks';
import { preferences } from '@vben/preferences';
import {
  authenticateResponseInterceptor,
  defaultResponseInterceptor,
  errorMessageResponseInterceptor,
  RequestClient,
} from '@vben/request';
import { useAccessStore } from '@vben/stores';

import { message } from 'ant-design-vue';

import { useAuthStore } from '#/store';

import { refreshTokenApi } from './core';

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);

const FALLBACK_REDIRECT_PATHS = {
  forbidden: '/403',
  internalError: '/500',
  offline: '/offline',
} as const;

type FallbackRedirectPath =
  (typeof FALLBACK_REDIRECT_PATHS)[keyof typeof FALLBACK_REDIRECT_PATHS];

let fallbackRedirectingPath: FallbackRedirectPath | undefined;

/**
 * 将后端返回的状态码统一转换成 number。
 * 有些后端会把 code 写成字符串，这里统一兼容一下。
 */
function getNumberCode(value: unknown) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : undefined;
}

/**
 * 根据接口错误判断是否需要跳转到兜底页面。
 *
 * 401 不在这里处理，因为 token 过期已经由
 * authenticateResponseInterceptor 统一接管。
 */
function getFallbackRedirectPath(error: any): FallbackRedirectPath | undefined {
  const errorText = error?.toString?.() ?? '';

  if (errorText.includes('Network Error')) {
    return FALLBACK_REDIRECT_PATHS.offline;
  }

  const response = error?.response;
  const httpStatus = getNumberCode(response?.status);
  const businessCode = getNumberCode(response?.data?.code);

  if (httpStatus === 401 || businessCode === 401) {
    return undefined;
  }

  if (httpStatus === 403 || businessCode === 403) {
    return FALLBACK_REDIRECT_PATHS.forbidden;
  }

  if ((httpStatus !== undefined && httpStatus >= 500) || businessCode === 500) {
    return FALLBACK_REDIRECT_PATHS.internalError;
  }
}

/**
 * 跳转到 403、500、offline 等兜底页面。
 *
 * 这里使用动态 import，避免 request.ts 顶层直接引用 router
 * 导致初始化时出现循环依赖。
 */
async function redirectToFallbackPage(path: FallbackRedirectPath) {
  if (fallbackRedirectingPath === path) {
    return;
  }

  fallbackRedirectingPath = path;

  try {
    const { router } = await import('#/router');
    const currentRoute = router.currentRoute.value;

    if (currentRoute.path !== path) {
      if (path === FALLBACK_REDIRECT_PATHS.offline) {
        await router.replace({
          path,
          query: {
            redirect: currentRoute.fullPath,
          },
        });
        return;
      }

      await router.replace(path);
    }
  } catch (error) {
    console.warn('Failed to redirect fallback page:', error);
  } finally {
    fallbackRedirectingPath = undefined;
  }
}

/**
 * 处理需要整页跳转的接口错误。
 *
 * 返回 true 表示错误已经通过兜底页面展示，调用方不需要再弹 message。
 * 返回 false 表示不是整页错误，仍然交给通用 message 提示。
 */
function handleFallbackRedirect(error: any) {
  const fallbackPath = getFallbackRedirectPath(error);

  if (fallbackPath) {
    void redirectToFallbackPage(fallbackPath);
    return true;
  }

  return false;
}

function createRequestClient(baseURL: string, options?: RequestClientOptions) {
  const client = new RequestClient({
    ...options,
    baseURL,
  });

  /**
   * 重新认证逻辑
   */
  async function doReAuthenticate() {
    console.warn('Access token or refresh token is invalid or expired. ');
    const accessStore = useAccessStore();
    const authStore = useAuthStore();
    accessStore.setAccessToken(null);
    if (
      preferences.app.loginExpiredMode === 'modal' &&
      accessStore.isAccessChecked
    ) {
      accessStore.setLoginExpired(true);
    } else {
      await authStore.logout();
    }
  }

  /**
   * 刷新token逻辑
   */
  async function doRefreshToken() {
    const accessStore = useAccessStore();
    const resp = await refreshTokenApi();
    const responseData = resp.data;

    if (typeof responseData !== 'string') {
      throw Object.assign(
        new Error(responseData?.message ?? '登录已失效，请重新登录'),
        {
          response: resp,
        },
      );
    }

    const newToken = responseData;
    accessStore.setAccessToken(newToken);
    return newToken;
  }

  function formatToken(token: null | string) {
    return token ? `Bearer ${token}` : null;
  }

  // 请求头处理
  client.addRequestInterceptor({
    fulfilled: async (config) => {
      const accessStore = useAccessStore();

      config.headers.Authorization = formatToken(accessStore.accessToken);
      config.headers['Accept-Language'] = preferences.app.locale;
      return config;
    },
  });

  // 处理返回的响应数据格式
  client.addResponseInterceptor(
    defaultResponseInterceptor({
      codeField: 'code',
      dataField: 'data',
      successCode: 200,
    }),
  );

  // token过期的处理
  client.addResponseInterceptor(
    authenticateResponseInterceptor({
      client,
      doReAuthenticate,
      doRefreshToken,
      enableRefreshToken: preferences.app.enableRefreshToken,
      formatToken,
    }),
  );

  // 通用的错误处理,如果没有进入上面的错误处理逻辑，就会进入这里
  client.addResponseInterceptor(
    errorMessageResponseInterceptor((msg: string, error) => {
      // 这里可以根据业务进行定制,你可以拿到 error 内的信息进行定制化处理，根据不同的 code 做不同的提示，而不是直接使用 message.error 提示 msg
      // 当前接口错误信息统一放在 message 字段
      const responseData = error?.response?.data ?? {};
      const errorMessage = responseData?.message ?? '';
      const hasRedirected = handleFallbackRedirect(error);

      if (hasRedirected) {
        return;
      }

      // 如果没有错误信息，则会根据状态码进行提示
      message.error(errorMessage || msg);
    }),
  );

  return client;
}

export const requestClient = createRequestClient(apiURL, {
  responseReturn: 'data',
});

export const baseRequestClient = new RequestClient({ baseURL: apiURL });
