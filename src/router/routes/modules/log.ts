import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'carbon:list',
      order: 9997,
      title: $t('log.title'),
      authority: ['READ_LOG_LOGIN', 'READ_LOG_OPERATION', 'READ_LOG_ERROR'],
    },
    name: 'Logs',
    path: '/logs',
    children: [
      {
        path: 'login',
        name: 'LogLogin',
        meta: {
          authority: ['READ_LOG_LOGIN'],
          icon: 'mdi:login',
          title: $t('log.login.title'),
        },
        component: () => import('#/views/log/login/list.vue'),
      },
      {
        path: 'operation',
        name: 'LogOperation',
        meta: {
          authority: ['READ_LOG_OPERATION'],
          icon: 'mdi:file-document-outline',
          title: $t('log.operation.title'),
        },
        component: () => import('#/views/log/operation/list.vue'),
      },
      {
        path: 'error',
        name: 'LogError',
        meta: {
          authority: ['READ_LOG_ERROR'],
          icon: 'mdi:alert-circle-outline',
          title: $t('log.error.title'),
        },
        component: () => import('#/views/log/error/list.vue'),
      },
    ],
  },
];

export default routes;
