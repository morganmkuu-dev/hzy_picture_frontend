<template>
  <a-modal
    v-model:open="visible"
    :title="title"
    :footer="false"
    :width="400"
    centered
    @cancel="closeModal"
  >
    <div class="share-modal-content">
      <div class="share-section">
        <h4 class="section-title">复制分享链接</h4>
        <div class="link-wrapper">
          <a-typography-link copyable class="share-link" :content="link">
            {{ link }}
          </a-typography-link>
        </div>
      </div>

      <a-divider style="margin: 16px 0" />

      <div class="share-section qrcode-section">
        <h4 class="section-title">手机扫码查看与分享</h4>
        <p class="wechat-tip">
          <wechat-outlined style="color: #07c160; margin-right: 4px" />
          微信扫一扫，打开后点击右上角分享给好友或朋友圈
        </p>

        <div class="qrcode-wrapper">
          <a-qrcode :value="link" :size="180" icon="/logo.png" error-level="H" bordered />
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { WechatOutlined } from '@ant-design/icons-vue'

/**
 * 定义组件属性类型
 */
interface Props {
  title?: string
  link: string
}

/**
 * 给组件指定初始值
 */
const props = withDefaults(defineProps<Props>(), {
  title: () => '分享图片',
  link: () => 'https://laoyujianli.com/share/yupi',
})

// 是否可见
const visible = ref(false)

// 打开弹窗
const openModal = () => {
  visible.value = true
}

// 关闭弹窗
const closeModal = () => {
  visible.value = false
}

// 暴露函数给父组件
defineExpose({
  openModal,
})
</script>

<style scoped>
.share-modal-content {
  padding: 8px 0;
}

.share-section {
  display: flex;
  flex-direction: column;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 12px;
}

.link-wrapper {
  background-color: #f5f5f5;
  padding: 10px 12px;
  border-radius: 6px;
  word-break: break-all;
}

.share-link {
  color: #1677ff;
  font-size: 14px;
}

.qrcode-section {
  align-items: center;
  text-align: center;
}

.wechat-tip {
  font-size: 13px;
  color: #8c8c8c;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qrcode-wrapper {
  padding: 12px;
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  display: inline-block;
}
</style>
