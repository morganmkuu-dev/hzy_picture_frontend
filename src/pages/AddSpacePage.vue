<template>
  <div id="addSpacePage">
    <a-typography-title :level="2" class="page-title">
      {{ pageTitle }}
    </a-typography-title>

    <a-form layout="vertical" :model="formData" @finish="handleSubmit">
      <a-form-item label="空间名称" name="spaceName">
        <a-input v-model:value="formData.spaceName" placeholder="请输入空间名称" allow-clear />
      </a-form-item>

      <a-form-item label="空间级别" name="spaceLevel">
        <a-select
          v-model:value="formData.spaceLevel"
          :options="SPACE_LEVEL_OPTIONS"
          placeholder="请选择空间级别"
          style="min-width: 180px"
          allow-clear
        />
      </a-form-item>

      <a-form-item>
        <a-button
          type="primary"
          html-type="submit"
          style="width: 100%"
          size="large"
          :loading="loading"
        >
          提交
        </a-button>
      </a-form-item>
    </a-form>

    <a-card title="空间级别介绍" :bordered="false" class="info-card">
      <a-typography-paragraph>
        * 目前仅支持开通普通版，如需升级空间，请联系
        <a href="https://codefather.cn" target="_blank">管理员</a>。
      </a-typography-paragraph>
      <a-typography-paragraph v-for="spaceLevel in spaceLevelList" :key="spaceLevel.value">
        <a-tag color="blue">{{ spaceLevel.text }}</a-tag>
        大小上限：{{ formatSize(spaceLevel.maxSize) }}， 数量上限：{{ spaceLevel.maxCount }} 张
      </a-typography-paragraph>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted, computed } from 'vue'
import { message } from 'ant-design-vue'
import { useRouter, useRoute } from 'vue-router'
import {
  SPACE_LEVEL_ENUM,
  SPACE_LEVEL_OPTIONS,
  SPACE_TYPE_ENUM,
  SPACE_TYPE_MAP,
} from '@/constants/space'
import {
  addSpaceUsingPost,
  getSpaceVoByIdUsingGet,
  listSpaceLevelUsingGet,
  updateSpaceUsingPost,
} from '@/api/spaceController'

const router = useRouter()
const route = useRoute()

// --- 状态数据 ---
const oldSpace = ref<API.SpaceVO>()
const spaceLevelList = ref<API.SpaceLevel[]>([])
const loading = ref(false)

const formData = reactive<API.SpaceAddRequest | API.SpaceUpdateRequest>({
  spaceName: '',
  spaceLevel: SPACE_LEVEL_ENUM.COMMON,
})

// --- 计算属性 ---
// ✨ 空间类别 (严格兜底判断：只有明确传了 type=1 才是团队空间，其他统统默认私有)
const spaceType = computed(() => {
  if (route.query?.type === String(SPACE_TYPE_ENUM.TEAM)) {
    return SPACE_TYPE_ENUM.TEAM
  } else {
    return SPACE_TYPE_ENUM.PRIVATE
  }
})

// 是否为编辑模式
const isEdit = computed(() => !!route.query?.id)

// 动态页面标题
const pageTitle = computed(() => {
  const action = isEdit.value ? '修改' : '创建'
  const target = SPACE_TYPE_MAP[spaceType.value] || '空间'
  return `${action}${target}`
})

// --- 方法 ---
// 格式化文件大小
const formatSize = (size?: number) => {
  if (!size) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(size) / Math.log(k))
  return parseFloat((size / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 获取空间级别列表
const fetchSpaceLevelList = async () => {
  try {
    const res = await listSpaceLevelUsingGet()
    if (res.data.code === 0 && res.data.data) {
      spaceLevelList.value = res.data.data
    } else {
      message.error('加载空间级别失败，' + res.data.message)
    }
  } catch (e: any) {
    message.error('请求失败: ' + e.message)
  }
}

// 获取老数据 (用于编辑回显)
const getOldSpace = async () => {
  const id = route.query?.id
  if (id) {
    try {
      const res = await getSpaceVoByIdUsingGet({ id: id as string })
      if (res.data.code === 0 && res.data.data) {
        const data = res.data.data
        oldSpace.value = data
        formData.spaceName = data.spaceName
        formData.spaceLevel = data.spaceLevel
      }
    } catch (e: any) {
      message.error('获取空间信息失败: ' + e.message)
    }
  }
}

// 提交表单
const handleSubmit = async () => {
  loading.value = true
  try {
    let res
    if (isEdit.value && oldSpace.value?.id) {
      // 更新逻辑
      res = await updateSpaceUsingPost({
        id: oldSpace.value.id,
        ...formData,
      })
    } else {
      // 创建逻辑：附加上严格判断后的 spaceType
      res = await addSpaceUsingPost({
        ...formData,
        spaceType: spaceType.value,
      })
    }

    if (res.data.code === 0 && res.data.data) {
      message.success('操作成功')
      // 跳转到空间详情页
      const spaceId = oldSpace.value?.id ?? res.data.data
      router.push(`/space_detail?id=${spaceId}`)
    } else {
      message.error('操作失败，' + res.data.message)
    }
  } catch (e: any) {
    message.error('请求异常: ' + e.message)
  } finally {
    loading.value = false
  }
}

// --- 生命周期 ---
onMounted(() => {
  fetchSpaceLevelList()
  if (isEdit.value) {
    getOldSpace()
  }
})
</script>

<style scoped>
#addSpacePage {
  max-width: 480px;
  margin: 0 auto;
  padding: 24px 0;
}

.page-title {
  margin-bottom: 24px;
  text-align: center;
}

.info-card {
  margin-top: 24px;
  background-color: #fafafa;
}
</style>
