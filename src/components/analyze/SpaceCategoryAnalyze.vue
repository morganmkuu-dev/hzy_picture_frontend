<template>
  <div class="space-category-analyze">
    <a-card title="图库分类占用">
      <v-chart :option="chartOptions" style="height: 320px; max-width: 100%" :loading="loading" />
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { message } from 'ant-design-vue'
// ✨ 修复 2：清理无用导入，引入真正需要的 API
import { getSpaceCategoryAnalyzeUsingPost } from '@/api/spaceCategoryAnalyzeController'

// 必须显式引入 ECharts 相关组件
import VChart from 'vue-echarts'
import 'echarts'

interface Props {
  queryAll?: boolean
  queryPublic?: boolean
  spaceId?: number
}

const props = withDefaults(defineProps<Props>(), {
  queryAll: false,
  queryPublic: false,
})

// 图表数据状态
const dataList = ref<API.SpaceCategoryAnalyzeResponse[]>([])
const loading = ref(true)

// ✨ 修复 3：动态计算 ECharts 的配置项（模仿参考图的高颜值柱状图）
const chartOptions = computed(() => {
  // 提取分类名称和数量数据
  const categories = dataList.value.map((item) => item.category || '未分类')
  const counts = dataList.value.map((item) => item.count)

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
      },
    },
    legend: {
      bottom: '0%', // 更改位置到下方，如参考图
      data: ['图片数量'], // 更改图例
    },
    grid: {
      // 增加网格
      left: '3%',
      right: '4%',
      bottom: '10%',
      containLabel: true,
    },
    xAxis: [
      {
        type: 'category',
        data: categories,
        axisTick: {
          alignWithLabel: true,
        },
      },
    ],
    yAxis: [
      {
        type: 'value',
        name: '图片数量', // 更改 y轴名称
      },
    ],
    series: [
      {
        name: '图片数量',
        type: 'bar', // 更改为柱状图
        barWidth: '60%', // 调整柱子宽度
        data: counts, // 绑定数量数据
        itemStyle: {
          // 更改颜色为参考图的蓝色
          color: '#5470c6',
        },
      },
    ],
  }
})

/**
 * 加载数据
 */
const fetchData = async () => {
  loading.value = true
  try {
    const res = await getSpaceCategoryAnalyzeUsingPost({
      queryAll: props.queryAll,
      queryPublic: props.queryPublic,
      spaceId: props.spaceId,
    })

    if (res.data.code === 0) {
      dataList.value = res.data.data ?? []
    } else {
      message.error('获取分类数据失败，' + res.data.message)
    }
  } catch (error: any) {
    message.error('请求分析数据异常：' + error.message)
  } finally {
    loading.value = false
  }
}

/**
 * 监听变量，改变时触发数据的重新加载
 */
watchEffect(() => {
  fetchData()
})
</script>

<style scoped>
.space-category-analyze {
  /* 预留一点外层样式空间 */
}
</style>
