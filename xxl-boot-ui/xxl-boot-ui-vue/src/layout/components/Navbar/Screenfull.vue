<!--
  组件：Screenfull（全屏切换）
  功能：点击切换浏览器全屏/退出全屏模式
-->
<template>
  <div @click="toggle">
    <!-- isFullscreen 为 true 时显示"退出全屏"图标，否则显示"全屏"图标 -->
    <SvgIcon :icon-class="isFullscreen ? 'exit-fullscreen' : 'fullscreen'" />
  </div>
</template>

<script setup lang="ts">
import { useFullscreen } from '@vueuse/core'
import { SvgIcon } from '@/components'
/* 解构：isFullscreen 当前全屏状态，toggle 切换方法 */
const { isFullscreen, toggle } = useFullscreen()
</script>


