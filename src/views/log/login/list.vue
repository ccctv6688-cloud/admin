<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type {
  OnActionClickParams,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';
import type { LoginLogApi } from '#/api/logs';

import { ref } from 'vue';

import { useAccess } from '@vben/access';
import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  InputNumber,
  message,
  Modal,
  Space,
  Spin,
  Tag,
} from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { clearLoginLogs, getLoginLogDetail, getLoginLogList } from '#/api/logs';
import { $t } from '#/locales';
import { createDateRangeCodec } from '#/utils/date-range-codec';

import { useColumns, useGridFormSchema } from './data';

interface LoginLogSearchFormValues extends Record<string, unknown> {
  createTime?: [Dayjs, Dayjs];
}

const { hasAccessByCodes } = useAccess();

const loginLogSearchCodec = createDateRangeCodec<LoginLogSearchFormValues>()({
  endField: 'endTime',
  rangeField: 'createTime',
  startField: 'startTime',
});

type LoginLogSearchSubmitValues = ReturnType<typeof loginLogSearchCodec.encode>;

const clearBeforeDays = ref(90);
const detailOpen = ref(false);
const detailLoading = ref(false);
const currentDetail = ref<LoginLogApi.LoginLog>();

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: true,
    codec: loginLogSearchCodec,
    schema: useGridFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useColumns(onActionClick),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues: LoginLogSearchSubmitValues) => {
          return await getLoginLogList({
            page: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
    },
    toolbarConfig: {
      custom: true,
      export: false,
      refresh: true,
      search: true,
      zoom: true,
    },
  } as VxeTableGridOptions<LoginLogApi.LoginLog>,
});

function onActionClick(e: OnActionClickParams<LoginLogApi.LoginLog>) {
  if (e.code === 'detail') {
    onDetail(e.row);
  }
}

async function onDetail(row: LoginLogApi.LoginLog) {
  detailOpen.value = true;
  detailLoading.value = true;
  currentDetail.value = undefined;

  try {
    currentDetail.value = await getLoginLogDetail(row.id);
  } finally {
    detailLoading.value = false;
  }
}

function onClear() {
  const beforeDays = normalizeBeforeDays(clearBeforeDays.value, 90);

  Modal.confirm({
    cancelText: $t('common.cancel'),
    content: $t('log.login.clearConfirmContent', [beforeDays, beforeDays]),
    okText: $t('common.confirm'),
    onOk: async () => {
      const result = await clearLoginLogs(beforeDays);
      message.success($t('log.login.clearSuccess', [result.deletedCount ?? 0]));
      onRefresh();
    },
    title: $t('log.login.clearConfirmTitle'),
  });
}

function onRefresh() {
  gridApi.query();
}

function normalizeBeforeDays(value: number | undefined, defaultDays: number) {
  const days = Number(value ?? defaultDays);
  return Number.isFinite(days) && days >= 30 ? days : defaultDays;
}

function displayValue(value: unknown) {
  return value === undefined || value === null || value === ''
    ? '-'
    : String(value);
}

function getStatusColor(status?: number) {
  return status === 1 ? 'success' : 'error';
}

function getStatusText(log?: LoginLogApi.LoginLog) {
  if (!log) {
    return '-';
  }
  return (
    log.statusText ||
    (log.status === 1
      ? $t('log.login.status.success')
      : $t('log.login.status.failed'))
  );
}
</script>

<template>
  <Page auto-content-height>
    <Grid :table-title="$t('log.login.title')">
      <template #toolbar-tools>
        <Space v-if="hasAccessByCodes(['CLEAR_LOG_LOGIN'])" :size="8">
          <InputNumber
            v-model:value="clearBeforeDays"
            :max="3650"
            :min="30"
            :precision="0"
            :addon-after="$t('log.login.days')"
          />
          <Button danger @click="onClear">
            <IconifyIcon class="size-4" icon="mdi:broom" />
            {{ $t('log.login.clearHistory') }}
          </Button>
        </Space>
      </template>
    </Grid>

    <Modal
      v-model:open="detailOpen"
      :footer="null"
      :title="$t('log.login.detailTitle')"
      width="760px"
    >
      <Spin :spinning="detailLoading">
        <div v-if="currentDetail" class="space-y-4">
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.login.fields.username') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.username) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.login.fields.userId') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.userId) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.login.fields.ip') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.ip) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.login.fields.status') }}
              </div>
              <div class="mt-1">
                <Tag :color="getStatusColor(currentDetail.status)">
                  {{ getStatusText(currentDetail) }}
                </Tag>
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.login.fields.createTime') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{
                  displayValue(
                    currentDetail.createTime || currentDetail.createdTime,
                  )
                }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.login.fields.content') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.message) }}
              </div>
            </div>
          </div>
          <div>
            <div class="text-muted-foreground mb-1 text-xs">
              {{ $t('log.login.fields.browser') }}
            </div>
            <pre
              class="bg-muted/40 max-h-48 overflow-auto rounded p-3 text-xs"
              >{{ displayValue(currentDetail.userAgent) }}</pre>
          </div>
        </div>
      </Spin>
    </Modal>
  </Page>
</template>
