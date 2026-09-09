import { requestClient } from '#/api/request';

export namespace TestDebugApi {
  export interface DebugResponseParams {
    /** 响应体里的业务 code */
    code?: number;
    /** HTTP 网络状态码 */
    httpStatus?: number;
    /** 响应提示信息，不传则由后端自动生成 */
    message?: string;
  }
}

async function debugResponse(params: TestDebugApi.DebugResponseParams) {
  return requestClient.get<unknown>('/system/debug/response', { params });
}

export { debugResponse };
