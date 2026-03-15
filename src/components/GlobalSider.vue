<template>
  <a-layout-sider
    v-if="loginUserStore.loginUser.id"
    class="sider"
    width="200"
    breakpoint="lg"
    collapsed-width="0"
  >
    <a-menu v-model:selectedKeys="current" mode="inline" :items="menuItems" @click="doMenuClick" />
  </a-layout-sider>
</template>

<script setup lang="ts">
import { computed, h, ref, watch, watchEffect } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { PictureOutlined, UserOutlined, TeamOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import { useLoginUserStore } from '@/stores/useLoginUserStore'
import { SPACE_TYPE_ENUM } from '@/constants/space'
import { listMyTeamSpaceUsingPost } from '@/api/spaceUserController'

const loginUserStore = useLoginUserStore()
const router = useRouter()
const route = useRoute()

// --- 状态数据 ---
const teamSpaceList = ref<API.SpaceUserVO[]>([])

// --- 菜单配置 ---
// 1. 固定的基础菜单
const fixedMenuItems = [
  {
    key: '/',
    label: '公共图库',
    icon: () => h(PictureOutlined),
  },
  {
    key: '/my_space',
    label: '我的空间',
    icon: () => h(UserOutlined),
  },
  {
    key: '/add_space?type=' + SPACE_TYPE_ENUM.TEAM,
    label: '创建团队',
    icon: () => h(TeamOutlined),
  },
]

// 2. ✨ 动态计算最终菜单 (固定菜单 + 团队空间分组)
const menuItems = computed(() => {
  // 将团队空间数据映射为 Ant Design Menu 需要的格式
  const teamSpaceSubMenus = teamSpaceList.value.map((spaceUser) => {
    return {
      key: `/space/${spaceUser.spaceId}`,
      // 增强：增加容错兜底，防止 space 对象为空导致页面崩溃
      label: spaceUser.space?.spaceName || '未命名团队',
    }
  })

  // 架构师 UX 优化：如果还没有团队空间，给一个友好的“暂无团队”占位提示
  if (teamSpaceSubMenus.length === 0) {
    teamSpaceSubMenus.push({
      key: 'empty_team',
      label: '暂无团队',
      disabled: true, // 变灰且不可点击
    } as any)
  }

  // 组装成“分组”类型
  const teamSpaceMenuGroup = {
    type: 'group',
    label: '我的团队',
    key: 'teamSpaceGroup',
    children: teamSpaceSubMenus,
  }

  // 合并返回
  return [...fixedMenuItems, teamSpaceMenuGroup]
})

// --- 数据加载 ---
const fetchTeamSpaceList = async () => {
  try {
    const res = await listMyTeamSpaceUsingPost()
    if (res.data.code === 0 && res.data.data) {
      teamSpaceList.value = res.data.data
    } else {
      message.error('加载我的团队空间失败，' + res.data.message)
    }
  } catch (error: any) {
    message.error('请求团队空间异常：' + error.message)
  }
}

// 监听登录状态，按需加载或清空数据
watchEffect(() => {
  if (loginUserStore.loginUser?.id) {
    fetchTeamSpaceList()
  } else {
    // 增强：退出登录时主动清空列表，防止数据残留
    teamSpaceList.value = []
  }
})

// --- 路由与高亮 ---
const current = ref<string[]>([route.fullPath])

// 监听完整路由变化，动态更新选中高亮
watch(
  () => route.fullPath,
  (newPath) => {
    current.value = [newPath]
  },
)

const doMenuClick = ({ key }: { key: string }) => {
  router.push(key)
}
</script>

<style scoped>
/* 侧边栏样式 */
.sider {
  background: #fff;
  border-right: 1px solid #f0f0f0;
  padding-top: 16px;
}

/* 调整菜单本身的样式，去除右侧多余边框 */
.sider :deep(.ant-menu) {
  border-right: none;
}
</style>
