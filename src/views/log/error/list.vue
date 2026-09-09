<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type {
  OnActionClickParams,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';
import type { ErrorLogApi } from '#/api/logs';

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
import { clearErrorLogs, getErrorLogDetail, getErrorLogList } from '#/api/logs';
import { $t } from '#/locales';
import { createDateRangeCodec } from '#/utils/date-range-codec';

import { useColumns, useGridFormSchema } from './data';

interface ErrorLogSearchFormValues extends Record<string, unknown> {
  createTime?: [Dayjs, Dayjs];
}

const { hasAccessByCodes } = useAccess();

const errorLogSearchCodec = createDateRangeCodec<ErrorLogSearchFormValues>()({
  endField: 'endTime',
  rangeField: 'createTime',
  startField: 'startTime',
});

type ErrorLogSearchSubmitValues = ReturnType<typeof errorLogSearchCodec.encode>;

const clearBeforeDays = ref(180);
const detailOpen = ref(false);
const detailLoading = ref(false);
const currentDetail = ref<ErrorLogApi.ErrorLog>();

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: true,
    codec: errorLogSearchCodec,
    schema: useGridFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useColumns(onActionClick),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues: ErrorLogSearchSubmitValues) => {
          return await getErrorLogList({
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
  } as VxeTableGridOptions<ErrorLogApi.ErrorLog>,
});

function onActionClick(e: OnActionClickParams<ErrorLogApi.ErrorLog>) {
  if (e.code === 'detail') {
    onDetail(e.row);
  }
}

async function onDetail(row: ErrorLogApi.ErrorLog) {
  detailOpen.value = true;
  detailLoading.value = true;
  currentDetail.value = undefined;

  try {
    currentDetail.value = await getErrorLogDetail(row.id);
  } finally {
    detailLoading.value = false;
  }
}

function onClear() {
  const beforeDays = normalizeBeforeDays(clearBeforeDays.value, 180);

  Modal.confirm({
    cancelText: $t('common.cancel'),
    content: $t('log.error.clearConfirmContent', [beforeDays, beforeDays]),
    okText: $t('common.confirm'),
    onOk: async () => {
      const result = await clearErrorLogs(beforeDays);
      message.success($t('log.error.clearSuccess', [result.deletedCount ?? 0]));
      onRefresh();
    },
    title: $t('log.error.clearConfirmTitle'),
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

function displayJsonValue(value: unknown) {
  if (value === undefined || value === null || value === '') {
    return '-';
  }

  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;

    return JSON.stringify(parsed, null, 2);
  } catch {
    return String(value);
  }
}

function getStatusCodeColor(statusCode?: number) {
  if (!statusCode) {
    return 'default';
  }
  if (statusCode >= 500) {
    return 'error';
  }
  if (statusCode >= 400) {
    return 'warning';
  }
  return 'success';
}
</script>

<template>
  <Page auto-content-height>
    <Grid :table-title="$t('log.error.title')">
      <template #toolbar-tools>
        <Space v-if="hasAccessByCodes(['CLEAR_LOG_ERROR'])" :size="8">
          <InputNumber
            v-model:value="clearBeforeDays"
            :addon-after="$t('log.error.days')"
            :max="3650"
            :min="30"
            :precision="0"
          />
          <Button danger @click="onClear">
            <IconifyIcon class="size-4" icon="mdi:broom" />
            {{ $t('log.error.clearHistory') }}
          </Button>
        </Space>
      </template>
    </Grid>

    <Modal
      v-model:open="detailOpen"
      :footer="null"
      :title="$t('log.error.detailTitle')"
      width="900px"
    >
      <Spin :spinning="detailLoading">
        <div v-if="currentDetail" class="space-y-4">
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.error.fields.username') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.username) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.error.fields.userId') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.userId) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.error.fields.errorType') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.errorType) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.error.fields.statusCode') }}
              </div>
              <div class="mt-1">
                <Tag :color="getStatusCodeColor(currentDetail.statusCode)">
                  {{ displayValue(currentDetail.statusCode) }}
                </Tag>
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.error.fields.method') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.method) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.error.fields.ip') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.ip) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.error.fields.createTime') }}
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
                {{ $t('log.error.fields.path') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.path) }}
              </div>
            </div>
          </div>
          <div>
            <div class="text-muted-foreground mb-1 text-xs">
              {{ $t('log.error.fields.userAgent') }}
            </div>
            <pre
              class="bg-muted/40 max-h-40 overflow-auto rounded p-3 text-xs whitespace-pre-wrap break-all"
              >{{ displayValue(currentDetail.userAgent) }}</pre>
          </div>
          <div>
            <div class="text-muted-foreground mb-1 text-xs">
              {{ $t('log.error.fields.requestBody') }}
            </div>
            <pre
              class="bg-muted/40 max-h-52 overflow-auto rounded p-3 font-mono text-xs leading-5 whitespace-pre-wrap break-all"
              >{{ displayJsonValue(currentDetail.requestBody) }}</pre>
          </div>
          <div>
            <div class="text-muted-foreground mb-1 text-xs">
              {{ $t('log.error.fields.errorMessage') }}
            </div>
            <pre
              class="bg-muted/40 max-h-52 overflow-auto rounded p-3 text-xs whitespace-pre-wrap break-all"
              >{{ displayValue(currentDetail.errorMessage) }}</pre>
          </div>
          <div>
            <div class="text-muted-foreground mb-1 text-xs">
              {{ $t('log.error.fields.stackTrace') }}
            </div>
            <pre
              class="bg-muted/40 max-h-80 overflow-auto rounded p-3 font-mono text-xs leading-5 whitespace-pre-wrap break-all"
              >{{ displayValue(currentDetail.stackTrace) }}</pre>
          </div>
        </div>
      </Spin>
    </Modal>
  </Page>
</template>
