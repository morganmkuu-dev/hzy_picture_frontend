<template>
  <div id="app">
    <a-config-provider :locale="customLocale">
      <BasicLayout />
    </a-config-provider>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import BasicLayout from '@/layouts/BasicLayout.vue'
import { healthUsingGet } from '@/api/mainController'

// 1. 引入 Ant Design Vue 的官方中文包
import zhCN from 'ant-design-vue/es/locale/zh_CN'
// 2. 引入 dayjs 的中文包（解决日历、时间选择器的英文问题）
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

// 设置 dayjs 全局为中文
dayjs.locale('zh-cn')

// 3. 自定义覆盖官方的文案配置
const customLocale = ref({
  ...zhCN, // 继承所有官方中文配置
  Pagination: {
    ...zhCN.Pagination, // 继承分页器的其他默认配置 (如 "条/页")
    jump_to: '跳转至', // ✨ 关键修改：把默认的 "跳至" 强制改为 "跳转至"
  },
})

// 健康检查测试接口
healthUsingGet().then((res) => {
  console.log('后端连通性测试:', res)
})
</script>

<style>
#app {
}
</style>
