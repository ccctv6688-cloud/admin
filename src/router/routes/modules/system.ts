import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      authority: [
        'READ_SYSTEM_USER',
        'READ_SYSTEM_ROLE',
        'READ_SYSTEM_MENU',
        'READ_SYSTEM_DICT',
        'READ_SYSTEM_CONFIG',
      ],
      icon: 'ion:settings-outline',
      order: 9997,
      title: $t('system.title'),
    },
    name: 'System',
    path: '/system',
    children: [
      {
        path: 'user',
        name: 'SystemUser',
        meta: {
          authority: ['READ_SYSTEM_USER'],
          icon: 'mdi:user',
          title: $t('system.user.title'),
        },
        component: () => import('#/views/system/user/list.vue'),
      },
      {
        path: 'role',
        name: 'SystemRole',
        meta: {
          authority: ['READ_SYSTEM_ROLE'],
          icon: 'mdi:account-group',
          title: $t('system.role.title'),
        },
        component: () => import('#/views/system/role/list.vue'),
      },
      {
        path: 'menu',
        name: 'SystemMenu',
        meta: {
          authority: ['READ_SYSTEM_MENU'],
          icon: 'mdi:menu',
          title: $t('system.menu.title'),
        },
        component: () => import('#/views/system/menu/list.vue'),
      },
      {
        path: 'dict',
        name: 'SystemDict',
        meta: {
          authority: ['READ_SYSTEM_DICT'],
          icon: 'lucide:book-open-text',
          title: $t('system.dict.title'),
        },
        component: () => import('#/views/system/dict/list.vue'),
      },
      {
        path: 'config',
        name: 'SystemConfig',
        meta: {
          authority: ['READ_SYSTEM_CONFIG'],
          icon: 'mdi:cog-outline',
          title: $t('system.config.title'),
        },
        component: () => import('#/views/system/config/list.vue'),
      },
    ],
  },
];

export default routes;
