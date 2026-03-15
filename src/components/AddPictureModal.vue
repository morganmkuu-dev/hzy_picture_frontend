<template>
  <a-modal
    v-model:open="visible"
    title="上传图片到空间"
    :footer="null"
    @cancel="closeModal"
    destroyOnClose
  >
    <a-tabs v-model:activeKey="uploadType">
      <a-tab-pane key="file" tab="文件上传">
        <PictureUpload :picture="picture" :spaceId="spaceId" :onSuccess="onUploadSuccess" />
      </a-tab-pane>
      <a-tab-pane key="url" tab="URL 上传" force-render>
        <UrlPictureUpload :picture="picture" :spaceId="spaceId" :onSuccess="onUploadSuccess" />
      </a-tab-pane>
    </a-tabs>

    <a-form
      v-if="picture"
      layout="vertical"
      :model="pictureForm"
      @finish="handleSubmit"
      style="margin-top: 16px"
    >
      <a-form-item label="名称" name="name">
        <a-input v-model:value="pictureForm.name" placeholder="请输入名称" />
      </a-form-item>

      <a-form-item label="分类" name="category">
        <a-auto-complete
          v-model:value="pictureForm.category"
          :options="categoryOptions"
          placeholder="请输入分类"
          allowClear
        />
      </a-form-item>

      <a-form-item label="标签" name="tags">
        <a-select
          v-model:value="pictureForm.tags"
          :options="tagOptions"
          mode="tags"
          placeholder="请输入标签"
          allowClear
        />
      </a-form-item>

      <a-form-item>
        <a-button type="primary" html-type="submit" style="width: 100%" :loading="loading">
          确认提交入库
        </a-button>
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import PictureUpload from '@/components/PictureUpload.vue'
import UrlPictureUpload from '@/components/UrlPictureUpload.vue'
import { editPictureUsingPost, listPictureTagCategoryUsingGet } from '@/api/pictureController'

interface Props {
  spaceId: string | number
}

const props = defineProps<Props>()
// 定义向父组件派发的事件
const emits = defineEmits(['success'])

const visible = ref(false)
const picture = ref<API.PictureVO>()
const pictureForm = reactive<API.PictureEditRequest>({})
const uploadType = ref<'file' | 'url'>('file')
const loading = ref(false)

const categoryOptions = ref<{ value: string; label: string }[]>([])
const tagOptions = ref<{ value: string; label: string }[]>([])

// 获取分类和标签选项
const getTagCategoryOptions = async () => {
  const res = await listPictureTagCategoryUsingGet()
  if (res.data.code === 0 && res.data.data) {
    tagOptions.value = (res.data.data.tagList ?? []).map((data: string) => ({
      value: data,
      label: data,
    }))
    categoryOptions.value = (res.data.data.categoryList ?? []).map((data: string) => ({
      value: data,
      label: data,
    }))
  }
}

// 暴露给父组件的方法，用于打开弹窗
const openModal = () => {
  visible.value = true
  picture.value = undefined // 重置图片状态
  Object.assign(pictureForm, { name: '', category: '', tags: [] }) // 重置表单
  getTagCategoryOptions() // 预加载选项
}

// 关闭弹窗
const closeModal = () => {
  visible.value = false
}

// 图片上传成功回调
const onUploadSuccess = (newPicture: API.PictureVO) => {
  picture.value = newPicture
  pictureForm.name = newPicture.name
}

// 提交表单（将草稿转正）
const handleSubmit = async () => {
  if (!picture.value?.id) return
  loading.value = true
  try {
    const res = await editPictureUsingPost({
      id: picture.value.id,
      spaceId: props.spaceId,
      ...pictureForm,
    })
    if (res.data.code === 0 && res.data.data) {
      message.success('图片上传并入库成功！')
      visible.value = false // 关闭弹窗
      emits('success') // ✨ 通知父组件刷新列表
    } else {
      message.error('提交失败，' + res.data.message)
    }
  } catch (error) {
    message.error('网络错误，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 将 openModal 方法暴露出去
defineExpose({
  openModal,
})
</script>
