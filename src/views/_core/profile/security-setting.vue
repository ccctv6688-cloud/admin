<script setup lang="ts">
import { computed } from 'vue';

import { ProfileSecuritySetting } from '@vben/common-ui';

import { $t } from '#/locales';

const formSchema = computed(() => {
  return [
    {
      value: true,
      fieldName: 'accountPassword',
      label: $t('profile.security.accountPassword'),
      description: $t('profile.security.accountPasswordDesc'),
    },
    {
      value: true,
      fieldName: 'securityPhone',
      label: $t('profile.security.securityPhone'),
      description: $t('profile.security.securityPhoneDesc'),
    },
    {
      value: true,
      fieldName: 'securityQuestion',
      label: $t('profile.security.securityQuestion'),
      description: $t('profile.security.securityQuestionDesc'),
    },
    {
      value: true,
      fieldName: 'securityEmail',
      label: $t('profile.security.securityEmail'),
      description: $t('profile.security.securityEmailDesc'),
    },
    {
      value: false,
      fieldName: 'securityMfa',
      label: $t('profile.security.securityMfa'),
      description: $t('profile.security.securityMfaDesc'),
    },
  ];
});
</script>
<template>
  <ProfileSecuritySetting :form-schema="formSchema" />
</template>
