<template>
  <div id="basicLayout">
    <a-layout style="min-height: 100vh">
      <a-layout-header class="header">
        <GlobalHeader />
      </a-layout-header>

      <a-layout>
        <GlobalSider />

        <a-layout class="main-content-wrapper">
          <a-layout-content class="content">
            <router-view />
          </a-layout-content>

        </a-layout>
      </a-layout>
    </a-layout>
  </div>
</template>

<script setup lang="ts">
// ✨ 代码大幅瘦身，只保留当前布局需要的依赖
import GlobalHeader from '@/components/GlobalHeader.vue'
import GlobalSider from '@/components/GlobalSider.vue'
</script>

<style scoped>
/* 顶部导航栏样式 */
#basicLayout .header {
  padding-inline: 20px;
  background: white;
  color: unset;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  z-index: 10;
}

/* 右侧包裹区域背景色 */
#basicLayout .main-content-wrapper {
  background: #f0f2f5;
}

/* 右侧内容区域 */
#basicLayout .content {
  background: #fff;
  margin: 16px;
  padding: 24px;
  border-radius: 4px;
}

/* 底部样式 */
#basicLayout .footer {
  background: transparent;
  padding: 16px;
  text-align: center;
}
</style>
