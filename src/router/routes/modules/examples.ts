import type { RouteRecordRaw } from 'vue-router';

import { IFrameView } from '#/layouts';
import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'ion:layers-outline',
      keepAlive: true,
      order: 1000,
      title: $t('examples.title'),
      authority: [
        'READ_EXAMPLES_FORM',
        'READ_EXAMPLES_CROPPER',
        'READ_EXAMPLES_CAPTCHA',
        'READ_EXAMPLES_CAPTCHA_SLIDER',
        'READ_EXAMPLES_CAPTCHA_SLIDER_ROTATE',
        'READ_EXAMPLES_CAPTCHA_SLIDER_TRANSLATE',
        'READ_EXAMPLES_CAPTCHA_POINT_SELECTION',
        'READ_EXAMPLES_TAILWINDCSS',
      ],
    },
    name: 'Examples',
    path: '/examples',
    children: [
      {
        name: 'FormExample',
        path: 'form',
        meta: {
          authority: ['READ_EXAMPLES_FORM'],
          icon: 'mdi:form-select',
          title: $t('examples.form.title'),
        },
        children: [],
      },
      {
        name: 'CropperDemo',
        path: 'cropper',
        component: () => import('#/views/examples/cropper/index.vue'),
        meta: {
          authority: ['READ_EXAMPLES_CROPPER'],
          icon: 'mdi:crop',
          title: $t('examples.cropper.title'),
        },
      },
      {
        name: 'CaptchaExample',
        path: 'captcha',
        meta: {
          icon: 'logos:recaptcha',
          title: $t('examples.captcha.title'),
          authority: [
            'READ_EXAMPLES_CAPTCHA_SLIDER',
            'READ_EXAMPLES_CAPTCHA_SLIDER_ROTATE',
            'READ_EXAMPLES_CAPTCHA_SLIDER_TRANSLATE',
            'READ_EXAMPLES_CAPTCHA_POINT_SELECTION',
          ],
        },
        children: [
          {
            name: 'DragVerifyExample',
            path: 'slider',
            component: () =>
              import('#/views/examples/captcha/slider-captcha.vue'),
            meta: {
              authority: ['READ_EXAMPLES_CAPTCHA_SLIDER'],
              title: $t('examples.captcha.sliderCaptcha'),
            },
          },
          {
            name: 'RotateVerifyExample',
            path: 'slider-rotate',
            component: () =>
              import('#/views/examples/captcha/slider-rotate-captcha.vue'),
            meta: {
              authority: ['READ_EXAMPLES_CAPTCHA_SLIDER_ROTATE'],
              title: $t('examples.captcha.sliderRotateCaptcha'),
            },
          },
          {
            name: 'TranslateVerifyExample',
            path: 'slider-translate',
            component: () =>
              import('#/views/examples/captcha/slider-translate-captcha.vue'),
            meta: {
              authority: ['READ_EXAMPLES_CAPTCHA_SLIDER_TRANSLATE'],
              title: $t('examples.captcha.sliderTranslateCaptcha'),
            },
          },
          {
            name: 'CaptchaPointSelectionExample',
            path: 'point-selection',
            component: () =>
              import('#/views/examples/captcha/point-selection-captcha.vue'),
            meta: {
              authority: ['READ_EXAMPLES_CAPTCHA_POINT_SELECTION'],
              title: $t('examples.captcha.pointSelection'),
            },
          },
        ],
      },
      {
        name: 'TailwindcssDemo',
        path: 'tailwindcss',
        component: IFrameView,
        meta: {
          icon: 'devicon:tailwindcss',
          iframeSrc: 'https://tailwindcss.com/',
          // keepAlive: true,
          title: 'Tailwindcss',
          authority: ['READ_EXAMPLES_TAILWINDCSS'],
        },
      },
      {
        name: 'VueUseDemo',
        path: 'vue-use',
        component: IFrameView,
        meta: {
          icon: 'logos:vueuse',
          link: 'https://vueuse.org',
          title: 'VueUse',
        },
      },
    ],
  },
];

export default routes;
