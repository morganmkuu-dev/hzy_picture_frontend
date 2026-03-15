<template>
  <div class="picture-sort-container">
    <a-space>
      <span class="sort-label">排序方式：</span>

      <a-select
        v-model:value="currentField"
        :options="sortFieldOptions"
        style="width: 120px"
        @change="handleFieldChange"
        :bordered="false"
        class="sort-select"
      />

      <a-tooltip
        :title="
          currentOrder === 'ascend'
            ? '当前为升序 (从小到大/从旧到新)'
            : '当前为降序 (从大到小/从新到旧)'
        "
      >
        <a-button type="text" shape="circle" @click="toggleOrder" class="sort-order-btn">
          <template #icon>
            <SortAscendingOutlined v-if="currentOrder === 'ascend'" />
            <SortDescendingOutlined v-else />
          </template>
        </a-button>
      </a-tooltip>
    </a-space>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { SortAscendingOutlined, SortDescendingOutlined } from '@ant-design/icons-vue'

// 定义 Props（支持 v-model 双向绑定）
interface Props {
  sortField?: string
  sortOrder?: string
}

const props = withDefaults(defineProps<Props>(), {
  sortField: 'createTime',
  sortOrder: 'descend',
})

// 定义抛出的事件
const emit = defineEmits(['update:sortField', 'update:sortOrder', 'change'])

// 内部状态
const currentField = ref(props.sortField)
const currentOrder = ref(props.sortOrder)

// 监听外部数据变化，保持同步
watch(
  () => props.sortField,
  (val) => {
    currentField.value = val
  },
)
watch(
  () => props.sortOrder,
  (val) => {
    currentOrder.value = val
  },
)

// 排序字段可选项（根据你的后端实体类定制）
const sortFieldOptions = [
  { label: '上传时间', value: 'createTime' },
  { label: '更新时间', value: 'editTime' },
  { label: '图片名称', value: 'name' },
  { label: '图片大小', value: 'picSize' },
]

// 字段改变时触发
const handleFieldChange = () => {
  emit('update:sortField', currentField.value)
  // 通知父组件去调用后端接口刷新数据
  emit('change')
}

// 切换升降序
const toggleOrder = () => {
  currentOrder.value = currentOrder.value === 'ascend' ? 'descend' : 'ascend'
  emit('update:sortOrder', currentOrder.value)
  // 通知父组件去调用后端接口刷新数据
  emit('change')
}
</script>

<style scoped>
.picture-sort-container {
  display: inline-block;
  background-color: #f5f5f5;
  padding: 4px 12px;
  border-radius: 20px;
}

.sort-label {
  color: #8c8c8c;
  font-size: 14px;
}

/* 去除下拉框默认的背景，让它融入胶囊背景 */
.sort-select :deep(.ant-select-selector) {
  background-color: transparent !important;
  padding: 0 4px !important;
}

.sort-order-btn {
  color: #1890ff;
  transition: all 0.3s;
}

.sort-order-btn:hover {
  background-color: #e6f7ff;
}
</style>
