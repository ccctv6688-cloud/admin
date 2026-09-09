<script setup lang="ts">
import { computed } from 'vue';

import { ProfileNotificationSetting } from '@vben/common-ui';

import { $t } from '#/locales';

const formSchema = computed(() => {
  return [
    {
      value: true,
      fieldName: 'accountPassword',
      label: $t('profile.notice.accountMessage'),
      description: $t('profile.notice.accountMessageDesc'),
    },
    {
      value: true,
      fieldName: 'systemMessage',
      label: $t('profile.notice.systemMessage'),
      description: $t('profile.notice.systemMessageDesc'),
    },
    {
      value: true,
      fieldName: 'todoTask',
      label: $t('profile.notice.todoTask'),
      description: $t('profile.notice.todoTaskDesc'),
    },
  ];
});
</script>
<template>
  <ProfileNotificationSetting :form-schema="formSchema" />
</template>
