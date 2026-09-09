<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type {
  OnActionClickParams,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';
import type { OperationLogApi } from '#/api/logs';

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
import {
  clearOperateLogs,
  getOperateLogDetail,
  getOperateLogList,
} from '#/api/logs';
import { $t } from '#/locales';
import { createDateRangeCodec } from '#/utils/date-range-codec';

import { useColumns, useGridFormSchema } from './data';

interface OperateLogSearchFormValues extends Record<string, unknown> {
  createTime?: [Dayjs, Dayjs];
}

const { hasAccessByCodes } = useAccess();

const operateLogSearchCodec =
  createDateRangeCodec<OperateLogSearchFormValues>()({
    endField: 'endTime',
    rangeField: 'createTime',
    startField: 'startTime',
  });

type OperateLogSearchSubmitValues = ReturnType<
  typeof operateLogSearchCodec.encode
>;

const clearBeforeDays = ref(180);
const detailOpen = ref(false);
const detailLoading = ref(false);
const currentDetail = ref<OperationLogApi.OperateLog>();

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: true,
    codec: operateLogSearchCodec,
    schema: useGridFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useColumns(onActionClick),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues: OperateLogSearchSubmitValues) => {
          return await getOperateLogList({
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
  } as VxeTableGridOptions<OperationLogApi.OperateLog>,
});

function onActionClick(e: OnActionClickParams<OperationLogApi.OperateLog>) {
  if (e.code === 'detail') {
    onDetail(e.row);
  }
}

async function onDetail(row: OperationLogApi.OperateLog) {
  detailOpen.value = true;
  detailLoading.value = true;
  currentDetail.value = undefined;

  try {
    currentDetail.value = await getOperateLogDetail(row.id);
  } finally {
    detailLoading.value = false;
  }
}

function onClear() {
  const beforeDays = normalizeBeforeDays(clearBeforeDays.value, 180);

  Modal.confirm({
    cancelText: $t('common.cancel'),
    content: $t('log.operation.clearConfirmContent', [beforeDays, beforeDays]),
    okText: $t('common.confirm'),
    onOk: async () => {
      const result = await clearOperateLogs(beforeDays);
      message.success(
        $t('log.operation.clearSuccess', [result.deletedCount ?? 0]),
      );
      onRefresh();
    },
    title: $t('log.operation.clearConfirmTitle'),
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

function getStatusColor(status?: number) {
  return status === 1 ? 'success' : 'error';
}

function getStatusText(log?: OperationLogApi.OperateLog) {
  if (!log) {
    return '-';
  }
  return (
    log.statusText ||
    (log.status === 1
      ? $t('log.operation.status.success')
      : $t('log.operation.status.failed'))
  );
}
</script>

<template>
  <Page auto-content-height>
    <Grid :table-title="$t('log.operation.title')">
      <template #toolbar-tools>
        <Space v-if="hasAccessByCodes(['CLEAR_LOG_OPERATION'])" :size="8">
          <InputNumber
            v-model:value="clearBeforeDays"
            :max="3650"
            :min="30"
            :precision="0"
            :addon-after="$t('log.operation.days')"
          />
          <Button danger @click="onClear">
            <IconifyIcon class="size-4" icon="mdi:broom" />
            {{ $t('log.operation.clearHistory') }}
          </Button>
        </Space>
      </template>
    </Grid>

    <Modal
      v-model:open="detailOpen"
      :footer="null"
      :title="$t('log.operation.detailTitle')"
      width="860px"
    >
      <Spin :spinning="detailLoading">
        <div v-if="currentDetail" class="space-y-4">
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.operation.fields.username') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.username) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.operation.fields.userId') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.userId) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.operation.fields.module') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.module) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.operation.fields.action') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.action) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.operation.fields.method') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.method) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.operation.fields.status') }}
              </div>
              <div class="mt-1">
                <Tag :color="getStatusColor(currentDetail.status)">
                  {{ getStatusText(currentDetail) }}
                </Tag>
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.operation.fields.ip') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.ip) }}
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.operation.fields.costMs') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.costMs) }} ms
              </div>
            </div>
            <div>
              <div class="text-muted-foreground text-xs">
                {{ $t('log.operation.fields.createTime') }}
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
                {{ $t('log.operation.fields.path') }}
              </div>
              <div class="mt-1 break-all text-sm">
                {{ displayValue(currentDetail.path) }}
              </div>
            </div>
          </div>
          <div>
            <div class="text-muted-foreground mb-1 text-xs">
              {{ $t('log.operation.fields.requestBody') }}
            </div>
            <pre
              class="bg-muted/40 max-h-52 overflow-auto rounded p-3 font-mono text-xs leading-5 whitespace-pre-wrap"
              >{{ displayJsonValue(currentDetail.requestBody) }}</pre>
          </div>
          <div>
            <div class="text-muted-foreground mb-1 text-xs">
              {{ $t('log.operation.fields.responseBody') }}
            </div>
            <pre
              class="bg-muted/40 max-h-52 overflow-auto rounded p-3 font-mono text-xs leading-5 whitespace-pre-wrap"
              >{{ displayJsonValue(currentDetail.responseBody) }}</pre>
          </div>
          <div>
            <div class="text-muted-foreground mb-1 text-xs">
              {{ $t('log.operation.fields.errorMessage') }}
            </div>
            <pre
              class="bg-muted/40 max-h-52 overflow-auto rounded p-3 text-xs"
              >{{ displayValue(currentDetail.errorMessage) }}</pre>
          </div>
        </div>
      </Spin>
    </Modal>
  </Page>
</template>
