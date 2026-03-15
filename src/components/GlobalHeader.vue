<template>
  <div class="globalHeader">
    <a-row :wrap="false" align="middle">
      <a-col flex="200px">
        <RouterLink to="/">
          <div class="title-bar">
            <img class="logo" src="../assets/logo.png" alt="logo" />
            <div class="title">星云智图</div>
          </div>
        </RouterLink>
      </a-col>

      <a-col flex="auto">
        <a-menu
          v-model:selectedKeys="current"
          mode="horizontal"
          :items="items"
          @click="doMenuClick"
          class="nav-menu"
        />
      </a-col>

      <a-col flex="120px">
        <div class="user-login-status">
          <div v-if="loginUserStore.loginUser.id">
            <a-dropdown placement="bottomRight">
              <a-space class="user-dropdown-link">
                <a-avatar
                  :src="loginUserStore.loginUser.userAvatar"
                  style="background-color: #1890ff"
                >
                  {{ loginUserStore.loginUser.userName?.slice(-1) ?? '无' }}
                </a-avatar>
                <span class="user-name">{{ loginUserStore.loginUser.userName ?? '无名' }}</span>
              </a-space>

              <template #overlay>
                <a-menu @click="handleUserMenuClick">
                  <a-menu-item key="copyId" class="user-id-item">
                    <div class="user-id-wrapper" @click.stop>
                      <span class="id-label">我的 ID：</span>
                      <a-typography-text
                        copyable
                        :content="String(loginUserStore.loginUser.id)"
                        class="id-text"
                      >
                        {{ loginUserStore.loginUser.id }}
                      </a-typography-text>
                    </div>
                  </a-menu-item>

                  <a-menu-divider />

                  <a-menu-item key="/my_space">
                    <UserOutlined />
                    我的空间
                  </a-menu-item>
                  <a-menu-divider />
                  <a-menu-item key="logout" class="logout-item">
                    <LogoutOutlined />
                    退出登录
                  </a-menu-item>
                </a-menu>
              </template>
            </a-dropdown>
          </div>

          <div v-else>
            <a-button type="primary" shape="round" href="/user/login">登录</a-button>
          </div>
        </div>
      </a-col>
    </a-row>
  </div>
</template>

<script lang="ts" setup>
import { computed, h, ref } from 'vue'
import {
  HomeOutlined,
  CloudUploadOutlined,
  PictureOutlined,
  TeamOutlined,
  AppstoreOutlined,
  LogoutOutlined,
  UserOutlined,
} from '@ant-design/icons-vue'
import { type MenuProps, message } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { useLoginUserStore } from '@/stores/useLoginUserStore'
import { userLogoutUsingPost } from '@/api/userController'

const loginUserStore = useLoginUserStore()
const router = useRouter()

// 当前选中菜单
const current = ref<string[]>([])

// 监听路由变化，更新当前选中菜单
router.afterEach((to) => {
  current.value = [to.path]
})

// 主菜单路由跳转事件
const doMenuClick = ({ key }: { key: string }) => {
  router.push({ path: key })
}

// 用户下拉菜单点击事件
const handleUserMenuClick = async ({ key }: { key: string }) => {
  // ✨ 如果点击的是复制 ID 那一行，不需要进行路由跳转
  if (key === 'copyId') return

  if (key === 'logout') {
    await doLogout()
  } else {
    router.push({ path: key })
  }
}

// 菜单列表（全面补充了图标）
const originItems = [
  {
    key: '/',
    icon: () => h(HomeOutlined),
    label: '主页',
    title: '主页',
  },
  {
    key: '/add_picture',
    icon: () => h(CloudUploadOutlined),
    label: '创建图片',
    title: '创建图片',
  },
  {
    key: '/admin/pictureManage',
    icon: () => h(PictureOutlined),
    label: '图片管理',
    title: '图片管理',
  },
  {
    key: '/admin/userManage',
    icon: () => h(TeamOutlined),
    label: '用户管理',
    title: '用户管理',
  },
  {
    key: '/admin/spaceManage',
    icon: () => h(AppstoreOutlined),
    label: '空间管理',
    title: '空间管理',
  },
]

// 过滤菜单项
const filterMenus = (menus = [] as MenuProps['items']) => {
  return menus?.filter((menu) => {
    // 处理带子节点的特殊情况（如有）
    const menuKey = (menu as any).key
    if (menuKey?.startsWith('/admin')) {
      const loginUser = loginUserStore.loginUser
      if (!loginUser || loginUser.userRole !== 'admin') {
        return false
      }
    }
    return true
  })
}

// 展示在菜单的路由数组
const items = computed<MenuProps['items']>(() => filterMenus(originItems))

// 用户注销
const doLogout = async () => {
  try {
    const res = await userLogoutUsingPost()
    if (res.data.code === 0) {
      loginUserStore.setLoginUser({
        userName: '未登录',
      })
      message.success('退出登录成功')
      await router.push('/user/login')
    } else {
      message.error('退出登录失败，' + res.data.message)
    }
  } catch (error) {
    message.error('退出操作异常，请稍后重试')
  }
}
</script>

<style scoped>
.globalHeader {
  background: #fff;
  padding: 0 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.title-bar {
  display: flex;
  align-items: center;
  cursor: pointer;
}

.title {
  color: #1890ff; /* 将标题颜色改为主题蓝，更具科技感 */
  font-size: 20px;
  font-weight: 600;
  margin-left: 12px;
  letter-spacing: 1px;
}

.logo {
  height: 40px; /* 稍微缩小 logo，让整体比例更协调 */
}

/* 消除 Antd 菜单默认底部边框，与阴影融合更好 */
.nav-menu {
  border-bottom: none;
  font-size: 15px;
}

.user-login-status {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.user-dropdown-link {
  cursor: pointer;
  padding: 0 8px;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.user-dropdown-link:hover {
  background-color: #f5f5f5;
}

.user-name {
  color: #333;
  font-weight: 500;
}

/* ✨ 新增：ID 栏样式 */
.user-id-item {
  cursor: default; /* 覆盖菜单默认的指针样式 */
}

.user-id-item:hover {
  background-color: transparent; /* 去掉悬浮高亮效果 */
}

.user-id-wrapper {
  display: flex;
  align-items: center;
  padding: 4px 0;
}

.id-label {
  color: #8c8c8c;
  font-size: 13px;
  margin-right: 4px;
}

.id-text {
  color: #1677ff;
  font-family: monospace; /* 用等宽字体显示数字更清晰 */
}

.logout-item {
  color: #ff4d4f;
}

.logout-item:hover {
  color: #ff7875;
}
</style>
