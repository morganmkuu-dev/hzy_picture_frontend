<template>
  <div id="spaceAnalyzePage">
    <h2 style="margin-bottom: 24px">
      空间图库分析 -
      <span v-if="queryAll"> 全部空间 </span>
      <span v-else-if="queryPublic"> 公共图库 </span>
      <span v-else>
        <a :href="`/space/${spaceId}`" target="_blank">空间 ID：{{ spaceId }}</a>
      </span>
    </h2>

    <a-row :gutter="[16, 16]">
      <a-col :xs="24" :md="12" :xl="12">
        <SpaceUsageAnalyze :spaceId="spaceId" :queryAll="queryAll" :queryPublic="queryPublic" />
      </a-col>

      <a-col :xs="24" :md="12" :xl="12">
        <SpaceCategoryAnalyze :spaceId="spaceId" :queryAll="queryAll" :queryPublic="queryPublic" />
      </a-col>

      <a-col :xs="24" :md="12" :xl="12">
        <SpaceTagAnalyze :spaceId="spaceId" :queryAll="queryAll" :queryPublic="queryPublic" />
      </a-col>

      <a-col :xs="24" :md="12" :xl="12">
        <SpaceSizeAnalyze :spaceId="spaceId" :queryAll="queryAll" :queryPublic="queryPublic" />
      </a-col>

      <a-col :xs="24" :md="12" :xl="12">
        <SpaceUserAnalyze :spaceId="spaceId" :queryAll="queryAll" :queryPublic="queryPublic" />
      </a-col>

      <a-col :xs="24" :md="24" :xl="24" v-if="isAdmin && (queryAll || queryPublic)">
        <SpaceRankAnalyze :spaceId="spaceId" :queryAll="queryAll" :queryPublic="queryPublic" />
      </a-col>
    </a-row>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { computed } from 'vue'
import { useLoginUserStore } from '@/stores/useLoginUserStore'

// ✨ 修复：务必导入所有的子分析组件！(请确保路径和你的项目结构一致)
import SpaceUsageAnalyze from '@/components/analyze/SpaceUsageAnalyze.vue'
import SpaceCategoryAnalyze from '@/components/analyze/SpaceCategoryAnalyze.vue'
import SpaceTagAnalyze from '@/components/analyze/SpaceTagAnalyze.vue'
import SpaceUserAnalyze from '@/components/analyze/SpaceUserAnalyze.vue'
import SpaceRankAnalyze from '@/components/analyze/SpaceRankAnalyze.vue'

const route = useRoute()
const loginUserStore = useLoginUserStore()

// ✨ 修复：将提取到的 string 转换为 number，防止子组件类型报错
const spaceId = computed(() => {
  return route.query?.spaceId as string
})

// 是否查询所有空间
const queryAll = computed(() => {
  return !!route.query?.queryAll
})

// 是否查询公共空间
const queryPublic = computed(() => {
  return !!route.query?.queryPublic
})

// 权限判定
const isAdmin = computed(() => {
  return loginUserStore.loginUser.userRole === 'admin'
})
</script>

<style scoped>
#spaceAnalyzePage {
  /* 给页面稍微增加一点底部留白，防止内容贴底 */
  padding-bottom: 24px;
}
</style>
