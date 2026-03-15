<template>
  <div class="space-tag-analyze">
    <a-card title="图库标签词云" :loading="loading">
      <v-chart
        v-if="dataList && dataList.length > 0"
        :option="chartOptions"
        style="height: 320px; max-width: 100%"
        autoresize
      />
      <a-empty v-else description="暂无标签数据" style="margin: 50px 0" />
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { message } from 'ant-design-vue'
import { getSpaceTagAnalyzeUsingPost } from '@/api/spaceTagAnalyzeController'

// 引入 ECharts 核心和 VueECharts
import VChart from 'vue-echarts'
import 'echarts'
// 引入词云扩展包
import 'echarts-wordcloud'

interface Props {
  queryAll?: boolean
  queryPublic?: boolean
  spaceId?: number
}

const props = withDefaults(defineProps<Props>(), {
  queryAll: false,
  queryPublic: false,
})

// 图表数据状态 (注意：如果你后端返回的实体类名字不同，可以替换 any，通常有 tag 和 count 字段)
const dataList = ref<any[]>([])
const loading = ref(true)

// ✨ 核心重构：专属于词云的 ECharts 配置
const chartOptions = computed(() => {
  // 将后端数据映射为词云需要的 { name, value } 格式
  const wordCloudData = dataList.value.map((item) => ({
    name: item.tag || '无标签', // 假设后端返回的字段叫 tag
    value: item.count || 0, // 假设后端返回的字段叫 count
  }))

  return {
    tooltip: {
      show: true,
      formatter: '{b} : {c} 次', // 悬浮时显示：标签名 : 次数
    },
    series: [
      {
        type: 'wordCloud',
        shape: 'circle', // 词云的形状：circle, cardioid, diamond, triangle-forward 等
        keepAspect: false,
        // 设置绘制区域的大小和位置
        left: 'center',
        top: 'center',
        width: '100%',
        height: '100%',
        sizeRange: [14, 60], // 字体大小的范围（最小 14px，最大 60px）
        rotationRange: [-90, 90], // 字体旋转角度的范围
        rotationStep: 45, // 旋转的步长
        gridSize: 8, // 词与词之间的间距
        drawOutOfBound: false, // 允许词超出边界
        layoutAnimation: true, // 布局动画
        textStyle: {
          fontFamily: 'sans-serif',
          fontWeight: 'bold',
          // ✨ 魔法函数：随机生成深色系或亮色系的字体颜色
          color: function () {
            return (
              'rgb(' +
              [
                Math.round(Math.random() * 200),
                Math.round(Math.random() * 200),
                Math.round(Math.random() * 200),
              ].join(',') +
              ')'
            )
          },
        },
        emphasis: {
          focus: 'self',
          textStyle: {
            textShadowBlur: 10,
            textShadowColor: '#333',
          },
        },
        data: wordCloudData,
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
    const res = await getSpaceTagAnalyzeUsingPost({
      queryAll: props.queryAll,
      queryPublic: props.queryPublic,
      spaceId: props.spaceId,
    })
    if (res.data.code === 0) {
      dataList.value = res.data.data ?? []
    } else {
      message.error('获取标签数据失败，' + res.data.message)
    }
  } catch (error: any) {
    message.error('请求标签数据异常：' + error.message)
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
.space-tag-analyze {
  /* 外层样式 */
}
</style>
