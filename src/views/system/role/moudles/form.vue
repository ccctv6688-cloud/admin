<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import type { SystemMenuApi } from '#/api/system/menu';
import type { SystemRoleApi } from '#/api/system/role';

import { computed, nextTick, ref } from 'vue';

import { Tree, useVbenDrawer } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Spin } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getMenuList } from '#/api/system/menu';
import { createRole, updateRole } from '#/api/system/role';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emits = defineEmits(['success']);

const formData = ref<SystemRoleApi.SystemRole>();

const [Form, formApi] = useVbenForm<SystemRoleApi.RoleForm>({
  schema: useFormSchema(),
  showDefaultActions: false,
});

const permissions = ref<SystemMenuApi.SystemMenu[]>([]);
const loadingPermissions = ref(false);

const id = ref();
const [Drawer, drawerApi] = useVbenDrawer<null | SystemRoleApi.SystemRole>({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    const values = await formApi.getValues();
    values.permissions = normalizeRolePermissions(values.permissions);
    drawerApi.lock();
    (id.value ? updateRole(id.value, values) : createRole(values))
      .then(() => {
        emits('success');
        drawerApi.close();
      })
      .catch(() => {
        drawerApi.unlock();
      });
  },

  async onOpenChange(isOpen) {
    if (isOpen) {
      const data = drawerApi.getData();
      formApi.reset();

      if (data) {
        formData.value = data;
        id.value = data.id;
      } else {
        formData.value = undefined;
        id.value = undefined;
      }

      if (permissions.value.length === 0) {
        await loadPermissions();
      }
      // Wait for Vue to flush DOM updates (form fields mounted)
      await nextTick();
      if (data) {
        formApi.setValues(data);
      }
    }
  },
});

defineExpose({ drawerApi });

async function loadPermissions() {
  loadingPermissions.value = true;
  try {
    const res = await getMenuList();
    permissions.value = res;
  } finally {
    loadingPermissions.value = false;
  }
}

const getDrawerTitle = computed(() => {
  return formData.value?.id
    ? $t('common.edit', $t('system.role.name'))
    : $t('common.create', $t('system.role.name'));
});

function getNodeClass(node: Recordable<any>) {
  const classes: string[] = [];
  if (node.value?.type === 'button') {
    classes.push('inline-flex');
  }

  return classes.join(' ');
}

function getPermissionId(value: unknown) {
  if (typeof value === 'number') {
    return value;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const numberValue = Number(value);
    return Number.isFinite(numberValue) ? numberValue : undefined;
  }

  return undefined;
}

function isPagePermissionNode(node: SystemMenuApi.SystemMenu) {
  return (
    node.type !== 'catalog' && node.type !== 'button' && node.permissionCode
  );
}

function findNearestPageIdByChildId(
  nodes: SystemMenuApi.SystemMenu[],
  childId: number | string,
  nearestPageId?: number | string,
): number | string | undefined {
  for (const node of nodes) {
    const currentPageId = isPagePermissionNode(node) ? node.id : nearestPageId;

    if (String(node.id) === String(childId)) {
      return node.type === 'button' ? nearestPageId : currentPageId;
    }

    if (node.children?.length) {
      const result = findNearestPageIdByChildId(
        node.children,
        childId,
        currentPageId,
      );

      if (result !== undefined) {
        return result;
      }
    }
  }

  return undefined;
}

async function onPermissionSelect(node: Recordable<any>) {
  const value = node.value as SystemMenuApi.SystemMenu | undefined;

  if (value?.type !== 'button') {
    return;
  }

  await nextTick();

  const values = await formApi.getValues();
  const selectedPermissionIds = Array.isArray(values.permissions)
    ? values.permissions
    : [];
  const selectedKeys = new Set(selectedPermissionIds.map(String));

  if (!selectedKeys.has(String(value.id))) {
    return;
  }

  const nearestPageId = findNearestPageIdByChildId(permissions.value, value.id);

  if (nearestPageId === undefined || selectedKeys.has(String(nearestPageId))) {
    return;
  }

  const permissionId = getPermissionId(nearestPageId);

  if (permissionId === undefined) {
    return;
  }

  formApi.setValues({
    permissions: [...selectedPermissionIds, permissionId],
  });
}

function normalizeRolePermissions(value: unknown) {
  const result = new Map<string, number>();

  if (Array.isArray(value)) {
    value.forEach((item) => {
      const permissionId = getPermissionId(item);
      if (permissionId !== undefined) {
        result.set(String(permissionId), permissionId);
      }
    });
  }

  const selectedKeys = new Set(result.keys());

  const addPermission = (value: unknown) => {
    const permissionId = getPermissionId(value);
    if (permissionId !== undefined) {
      result.set(String(permissionId), permissionId);
      selectedKeys.add(String(permissionId));
    }
  };

  const visit = (
    nodes: SystemMenuApi.SystemMenu[],
    nearestPageId?: number | string,
  ) => {
    nodes.forEach((node) => {
      const currentPageId = isPagePermissionNode(node)
        ? node.id
        : nearestPageId;

      if (node.type === 'button' && selectedKeys.has(String(node.id))) {
        addPermission(currentPageId);
      }

      if (node.children?.length) {
        visit(node.children, currentPageId);
      }
    });
  };

  visit(permissions.value);

  return [...result.values()];
}
</script>
<template>
  <Drawer :title="getDrawerTitle">
    <Form>
      <template #permissions="slotProps">
        <Spin :spinning="loadingPermissions" :classes="{ root: 'w-full' }">
          <Tree
            :tree-data="permissions"
            multiple
            bordered
            check-strictly
            :auto-check-parent="false"
            :default-expanded-level="2"
            :get-node-class="getNodeClass"
            v-bind="slotProps.componentProps"
            value-field="id"
            label-field="meta.title"
            icon-field="meta.icon"
            @select="onPermissionSelect"
          >
            <template #node="{ value }">
              <IconifyIcon v-if="value.meta.icon" :icon="value.meta.icon" />
              {{ $t(value.meta.title) }}
            </template>
          </Tree>
        </Spin>
      </template>
    </Form>
  </Drawer>
</template>
<style lang="css" scoped>
:deep(.ant-tree-title) {
  .tree-actions {
    @apply ml-5 hidden;
  }
}

:deep(.ant-tree-title:hover) {
  .tree-actions {
    @apply ml-5 flex flex-auto justify-end;
  }
}
</style>
