<script lang="ts" setup>
import type { SystemConfigApi } from '#/api/system/config';

import { computed, nextTick, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { useVbenForm } from '#/adapter/form';
import { createConfig, updateConfig } from '#/api/system/config';
import { $t } from '#/locales';

import { useConfigFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();

const formData = ref<SystemConfigApi.SystemConfig>();
const id = ref<number | string>();

const [Form, formApi] = useVbenForm<SystemConfigApi.ConfigForm>({
  commonConfig: {
    colon: true,
  },
  schema: useConfigFormSchema(),
  showDefaultActions: false,
});

const [Drawer, drawerApi] = useVbenDrawer<null | SystemConfigApi.SystemConfig>({
  async onConfirm() {
    const { valid } = await formApi.validate();

    if (!valid) {
      return;
    }

    drawerApi.lock();

    try {
      const values = await formApi.getValues();

      await (id.value ? updateConfig(id.value, values) : createConfig(values));
      emit('success');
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

    await formApi.setValues(
      data ?? {
        group: 'system',
        status: 1,
        type: 'string',
        value: '',
      },
    );
  },
});

defineExpose({ drawerApi });

const getDrawerTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', [$t('system.config.nameShort')])
    : $t('ui.actionTitle.create', [$t('system.config.nameShort')]);
});
</script>

<template>
  <Drawer class="w-full max-w-160" :title="getDrawerTitle">
    <Form />
  </Drawer>
</template>
