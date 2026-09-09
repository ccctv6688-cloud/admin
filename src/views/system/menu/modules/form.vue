<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import type { VbenFormSchema } from '#/adapter/form';

import { computed, h, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { getPopupContainer } from '@vben/utils';

import { breakpointsTailwind, useBreakpoints } from '@vueuse/core';

import { useVbenForm, z } from '#/adapter/form';
import {
  createMenu,
  getMenuList,
  SystemMenuApi,
  updateMenu,
} from '#/api/system/menu';
import { $t, $te } from '#/locales';

import { getMenuTypeOptions } from '../data';

const emit = defineEmits<{
  success: [];
}>();

const formData = ref<SystemMenuApi.SystemMenu>();

type MenuDrawerData =
  | SystemMenuApi.SystemMenu
  | { pid?: SystemMenuApi.SystemMenu['pid'] };
type MenuSubmitValues = Omit<SystemMenuApi.SystemMenu, 'children' | 'id'>;
type MenuFormValues = MenuSubmitValues & { icon?: string; linkSrc?: string };

function getMenuTitle(title?: string, fallback = '') {
  if (!title) {
    return fallback;
  }
  return $te(title) ? $t(title) : fallback || title;
}

function encodeMenuFormValues(
  values: Readonly<MenuFormValues>,
): MenuSubmitValues {
  const { icon, linkSrc, ...formValues } = values;
  const data: MenuSubmitValues = {
    ...formValues,
    meta: { ...formValues.meta },
  };

  if (icon !== undefined && data.meta?.icon === undefined) {
    data.meta = { ...data.meta, icon };
  }

  if (values.type === 'embedded') {
    data.component = 'IFrameView';
    data.meta = { ...data.meta, iframeSrc: linkSrc };
    Reflect.deleteProperty(data.meta, 'link');
    return data;
  }

  if (values.type === 'link') {
    data.component = 'IFrameView';
    data.meta = { ...data.meta, link: linkSrc };
    Reflect.deleteProperty(data.meta, 'iframeSrc');
    return data;
  }

  Reflect.deleteProperty(data.meta ?? {}, 'iframeSrc');
  Reflect.deleteProperty(data.meta ?? {}, 'link');

  if (values.type !== 'menu') {
    Reflect.deleteProperty(data, 'component');
  }

  return data;
}

function decodeMenuFormValues(
  values: Readonly<MenuSubmitValues>,
): MenuFormValues {
  let linkSrc: string | undefined;

  if (values.type === 'embedded') {
    linkSrc = values.meta?.iframeSrc;
  } else if (values.type === 'link') {
    linkSrc = values.meta?.link;
  }

  return {
    ...values,
    meta: {
      ...values.meta,
      icon: values.meta?.icon ?? values.icon,
    },
    linkSrc,
  };
}

const schema: VbenFormSchema<MenuFormValues>[] = [
  {
    component: 'RadioGroup',
    componentProps: {
      buttonStyle: 'solid',
      options: getMenuTypeOptions(),
      optionType: 'button',
    },
    defaultValue: 'menu',
    fieldName: 'type',
    formItemClass: 'col-span-2 md:col-span-2',
    label: $t('system.menu.type'),
  },
  {
    component: 'Input',
    fieldName: 'name',
    label: $t('system.menu.menuName'),
    rules: z
      .string()
      .min(2, $t('ui.formRules.minLength', [$t('system.menu.menuName'), 2]))
      .max(50, $t('ui.formRules.maxLength', [$t('system.menu.menuName'), 50])),
  },
  {
    component: 'ApiTreeSelect',
    componentProps: {
      allowClear: true,
      api: getMenuList,
      class: 'w-full',
      filterTreeNode(input: string, node: Recordable<any>) {
        if (!input) {
          return true;
        }

        const title = String(node.label ?? node.meta?.title ?? node.name ?? '');
        const translatedTitle = getMenuTitle(node.meta?.title, node.name);
        return (
          title.includes(input) ||
          translatedTitle.includes(input) ||
          String(node.name ?? '').includes(input)
        );
      },
      getPopupContainer,
      labelFn(item: Recordable<any>) {
        return getMenuTitle(item.meta?.title ?? item.title, item.name);
      },
      afterFetch(data: Recordable<any>[]) {
        const normalizeMenus = (menus: Recordable<any>[]): Recordable<any>[] =>
          menus.map((item) => ({
            ...item,
            icon: item.meta?.icon ?? item.icon,
            children: Array.isArray(item.children)
              ? normalizeMenus(item.children)
              : item.children,
          }));

        return normalizeMenus(data);
      },
      labelField: 'meta.title',
      showSearch: true,
      treeDefaultExpandAll: true,
      valueField: 'id',
      childrenField: 'children',
    },
    fieldName: 'pid',
    label: $t('system.menu.parent'),
    renderComponentContent() {
      return {
        title({
          icon,
          label,
          meta,
          name,
          title,
        }: {
          icon?: string;
          label?: string;
          meta?: Recordable<any>;
          name?: string;
          title?: string;
        }) {
          const menuTitle = getMenuTitle(meta?.title, label || title || name);
          const menuIcon = meta?.icon ?? icon;

          return h('div', { class: 'flex items-center gap-1' }, [
            menuIcon
              ? h(IconifyIcon, {
                  class: 'size-4 shrink-0',
                  icon: menuIcon,
                })
              : null,
            h('span', menuTitle),
          ]);
        },
      };
    },
  },
  {
    component: 'Input',
    fieldName: 'meta.title',
    label: $t('system.menu.menuTitle'),
    rules: 'required',
  },
  {
    component: 'Input',
    dependencies: {
      show: (values) => values.type !== 'button',
      triggerFields: ['type'],
    },
    fieldName: 'path',
    label: $t('system.menu.path'),
    rules: z
      .string()
      .min(1, $t('ui.formRules.required', [$t('system.menu.path')]))
      .max(100, $t('ui.formRules.maxLength', [$t('system.menu.path'), 100])),
  },
  {
    component: 'Input',
    componentProps: {
      placeholder: '/system/user/list',
    },
    dependencies: {
      rules: (values) => (values.type === 'menu' ? 'required' : null),
      show: (values) => values.type === 'menu',
      triggerFields: ['type'],
    },
    fieldName: 'component',
    label: $t('system.menu.component'),
  },
  {
    component: 'Input',
    dependencies: {
      rules: (values) =>
        ['embedded', 'link'].includes(values.type) ? z.url() : null,
      show: (values) => ['embedded', 'link'].includes(values.type),
      triggerFields: ['type'],
    },
    fieldName: 'linkSrc',
    label: $t('system.menu.linkSrc'),
  },
  {
    component: 'Input',
    componentProps: {
      placeholder: 'SYSTEM_USER',
    },
    dependencies: {
      show: (values) => values.type !== 'catalog',
      triggerFields: ['type'],
    },
    fieldName: 'permissionModule',
    label: $t('system.menu.permissionModule'),
  },
  {
    component: 'Input',
    componentProps: {
      placeholder: 'READ_SYSTEM_MENU',
    },
    dependencies: {
      rules: (values) => (values.type === 'catalog' ? null : 'required'),
      triggerFields: ['type'],
    },
    fieldName: 'permissionCode',
    label: $t('system.menu.authCode'),
  },
  {
    component: 'IconPicker',
    componentProps: {
      prefix: 'carbon',
    },
    dependencies: {
      show: (values) => values.type !== 'button',
      triggerFields: ['type'],
    },
    fieldName: 'meta.icon',
    label: $t('system.menu.icon'),
    modelPropName: 'value',
  },
  {
    component: 'InputNumber',
    componentProps: {
      min: 0,
      precision: 0,
    },
    defaultValue: 0,
    fieldName: 'meta.order',
    label: $t('system.menu.sortOrder'),
  },
  {
    component: 'RadioGroup',
    componentProps: {
      buttonStyle: 'solid',
      options: [
        { label: $t('common.enabled'), value: 1 },
        { label: $t('common.disabled'), value: 0 },
      ],
      optionType: 'button',
    },
    defaultValue: 1,
    fieldName: 'status',
    label: $t('system.menu.status'),
  },
];

const breakpoints = useBreakpoints(breakpointsTailwind);
const isHorizontal = computed(() => breakpoints.greaterOrEqual('md').value);

const [Form, formApi] = useVbenForm({
  codec: {
    decode: decodeMenuFormValues,
    encode: encodeMenuFormValues,
  },
  commonConfig: {
    colon: true,
    formItemClass: 'col-span-2 md:col-span-1',
  },
  schema,
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2 gap-x-4',
});

const [Drawer, drawerApi] = useVbenDrawer<MenuDrawerData>({
  onConfirm: onSubmit,
  async onOpenChange(isOpen) {
    if (!isOpen) {
      return;
    }

    const data = drawerApi.getData();

    if (data && 'id' in data) {
      formData.value = data;
      await formApi.setSubmitValues(data);
      return;
    }

    formData.value = undefined;
    formApi.reset();
    await formApi.setValues(data ?? {});
  },
});

defineExpose({ drawerApi });

async function onSubmit() {
  const { valid } = await formApi.validate();

  if (!valid) {
    return;
  }

  drawerApi.lock();
  const data = await formApi.getValues();

  try {
    await (formData.value?.id
      ? updateMenu(String(formData.value.id), data)
      : createMenu(data));
    drawerApi.close();
    emit('success');
  } finally {
    drawerApi.unlock();
  }
}

const getDrawerTitle = computed(() =>
  formData.value?.id
    ? $t('ui.actionTitle.edit', [$t('system.menu.name')])
    : $t('ui.actionTitle.create', [$t('system.menu.name')]),
);
</script>

<template>
  <Drawer class="w-full max-w-200" :title="getDrawerTitle">
    <Form class="mx-4" :layout="isHorizontal ? 'horizontal' : 'vertical'" />
  </Drawer>
</template>
