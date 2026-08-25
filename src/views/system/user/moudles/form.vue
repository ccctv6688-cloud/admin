<script lang="ts" setup>
import type { SystemUserApi } from '#/api/system/user';

import { computed, nextTick, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createUser, updateUser } from '#/api/system/user';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emits = defineEmits(['success']);

const formData = ref<SystemUserApi.SystemUser>();
const id = ref<number | string>();

const [Form, formApi] = useVbenForm<SystemUserApi.UserForm>({
  commonConfig: {
    colon: true,
  },
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Drawer, drawerApi] = useVbenDrawer<null | SystemUserApi.SystemUser>({
  async onConfirm() {
    const { valid } = await formApi.validate();

    if (!valid) {
      return;
    }

    const values = await formApi.getValues();

    if (!id.value && !values.password) {
      message.error('新增用户时密码不能为空');
      return;
    }

    drawerApi.lock();

    try {
      await (id.value ? updateUser(id.value, values) : createUser(values));
      emits('success');
      drawerApi.close();
    } finally {
      drawerApi.unlock();
    }
  },

  async onOpenChange(isOpen) {
    if (!isOpen) {
      return;
    }

    const data = drawerApi.getData();

    formApi.reset();

    if (data) {
      formData.value = data;
      id.value = data.id;
    } else {
      formData.value = undefined;
      id.value = undefined;
    }

    await nextTick();

    if (data) {
      await formApi.setValues({
        ...data,
        password: '',
        roles: data.roleIds?.length ? data.roleIds : data.roles,
      });
      return;
    }

    await formApi.setValues({
      roles: [],
      status: 1,
    });
  },
});

defineExpose({ drawerApi });

const getDrawerTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', [$t('system.user.name')])
    : $t('ui.actionTitle.create', [$t('system.user.name')]);
});
</script>

<template>
  <Drawer class="w-full max-w-160" :title="getDrawerTitle">
    <Form />
  </Drawer>
</template>
