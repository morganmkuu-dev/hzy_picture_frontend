<template>
  <a-modal
    v-model:visible="visible"
    title="发放空间扩容包"
    @ok="handleOk"
    @cancel="handleCancel"
    :confirmLoading="loading"
  >
    <a-form layout="vertical" :model="formData">
      <a-form-item label="扩容说明/名称" name="packName">
        <a-input v-model:value="formData.packName" placeholder="例如：2026年终奖励扩容" />
      </a-form-item>

      <a-form-item label="增加容量 (MB)" name="addSizeMB" tooltip="换算为字节存入数据库">
        <a-input-number
          v-model:value="formData.addSizeMB"
          placeholder="请输入增加的 MB 数"
          style="width: 100%"
          :min="0"
        />
      </a-form-item>

      <a-form-item label="增加图片条数" name="addCount">
        <a-input-number
          v-model:value="formData.addCount"
          placeholder="请输入增加的条数"
          style="width: 100%"
          :min="0"
          :step="100"
        />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { message } from 'ant-design-vue'
// 替换为你实际的接口引入路径
import { addResourcePackUsingPost } from '@/api/spaceController'

const visible = ref(false)
const loading = ref(false)
const currentSpaceId = ref<number | string>('')

// 表单数据，前端为了方便填写容量，用 MB 作为单位
const formData = reactive({
  packName: '',
  addSizeMB: 0,
  addCount: 0,
})

// 暴露给父组件的方法，用于打开弹窗
const openModal = (spaceId: number | string) => {
  currentSpaceId.value = spaceId
  formData.packName = ''
  formData.addSizeMB = 0
  formData.addCount = 0
  visible.value = true
}

// 定义事件，发放成功后通知父组件刷新列表
const emit = defineEmits(['success'])

const handleCancel = () => {
  visible.value = false
}

const handleOk = async () => {
  if (!formData.addSizeMB && !formData.addCount) {
    message.warning('容量和条数不能都为 0')
    return
  }

  loading.value = true
  try {
    // 将 MB 转换为 Byte 传给后端
    const addSizeBytes = formData.addSizeMB ? formData.addSizeMB * 1024 * 1024 : 0

    const res = await addResourcePackUsingPost({
      spaceId: currentSpaceId.value,
      addSize: addSizeBytes,
      addCount: formData.addCount,
      packName: formData.packName,
    })

    if (res.data.code === 0) {
      message.success('扩容包发放成功')
      visible.value = false
      emit('success') // 通知父页面（例如 SpaceManagePage）重新请求数据
    } else {
      message.error('发放失败，' + res.data.message)
    }
  } catch (error) {
    message.error('请求失败，请检查网络')
  } finally {
    loading.value = false
  }
}

// 暴露 openModal 给父组件引用
defineExpose({
  openModal,
})
</script>
