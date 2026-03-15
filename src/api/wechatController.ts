// @ts-ignore
/* eslint-disable */
import request from '@/request'

/** getJsapiSignature GET /api/api/wechat/jsapi-signature */
export async function getJsapiSignatureUsingGet(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getJsapiSignatureUsingGETParams,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseWxJsapiSignature_>('/api/api/wechat/jsapi-signature', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  })
}
