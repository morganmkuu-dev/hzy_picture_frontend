import wx from 'weixin-js-sdk'
// ✨ 确保这里的接口名称和你生成的 wechatController 里的一模一样！
import { getJsapiSignatureUsingGet } from '@/api/wechatController'

export interface ShareData {
  title: string
  desc: string
  link: string
  imgUrl: string
  // ✨ 修改：这个回调现在只能用来确认“配置完毕”，不能作为真实分享的埋点
  onConfigSuccess?: () => void
}

export const useWechatShare = () => {
  // 将逻辑封装到 initShare 方法中暴露出去
  const initShare = async (shareData: ShareData) => {
    // 1. 获取当前页面的完整 URL
    // 注意：如果是 iOS，通常需要在 App.vue 入口处把第一次进来的 URL 存入 sessionStorage 的 'initUrl' 中
    const url = /(Android)/i.test(navigator.userAgent)
      ? window.location.href.split('#')[0]
      : window.sessionStorage.getItem('initUrl') || window.location.href.split('#')[0]

    try {
      // 2. 请求后端获取签名
      const res = await getJsapiSignatureUsingGet({ url })

      if (res.data.code === 0 && res.data.data) {
        const { appId, timestamp, nonceStr, signature } = res.data.data

        // 3. 注入权限验证配置
        wx.config({
          debug: false, // 测试阶段可改为 true 排查签名问题
          appId,
          timestamp,
          nonceStr,
          signature,
          jsApiList: ['updateAppMessageShareData', 'updateTimelineShareData'],
        })

        // 4. 配置分享卡片内容
        wx.ready(() => {
          // 自定义“分享给朋友”及“分享到QQ”的卡片
          wx.updateAppMessageShareData({
            title: shareData.title,
            desc: shareData.desc,
            link: shareData.link,
            imgUrl: shareData.imgUrl,
            success: () => {
              console.log('分享朋友卡片配置成功')
              // ⚠️ 注意：这里一加载就会执行，不能算作真实分享次数！
              if (shareData.onConfigSuccess) {
                shareData.onConfigSuccess()
              }
            },
          })

          // 自定义“分享到朋友圈”及“分享到QQ空间”的卡片
          wx.updateTimelineShareData({
            title: shareData.title,
            link: shareData.link,
            imgUrl: shareData.imgUrl,
            success: () => {
              console.log('分享朋友圈卡片配置成功')
            },
          })
        })

        wx.error((err: any) => {
          console.error('微信 SDK 配置失败，请检查签名或安全域名', err)
        })
      } else {
        console.error('获取微信签名失败', res.data.message)
      }
    } catch (error) {
      console.error('请求微信签名接口异常', error)
    }
  }

  // 抛出初始化方法
  return {
    initShare,
  }
}
