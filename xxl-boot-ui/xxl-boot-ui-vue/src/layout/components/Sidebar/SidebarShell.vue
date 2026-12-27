<!--
  组件：SidebarShell（侧边栏展示壳）
  功能：侧边栏统一展示容器，负责 Logo、主题配色、折叠与菜单渲染；菜单数据与选中项由调用方传入
  @author xuxueli 2026-12-27
-->
<template>
  <div :class="['sidebar-theme-wrapper', { 'has-logo': showLogo }, sideTheme]" class="sidebar-container">
    <!-- Logo -->
    <SidebarLogo v-if="showLogo" :collapse="isCollapse" />
    <!-- 菜单滚动容器 -->
    <el-scrollbar wrap-class="scrollbar-wrapper">
      <el-menu
        :key="menuKey"
        :default-active="activeMenu"
        :collapse="isCollapse"
        :background-color="getMenuBackground"
        :text-color="getMenuTextColor"
        :unique-opened="true"
        :active-text-color="theme"
        :collapse-transition="false"
        mode="vertical"
        :class="sideTheme"
      >
        <!-- 菜单项 -->
        <SidebarItem v-for="(route, index) in menus" :key="(route.path || '') + index" :item="route" :base-path="route.path" />
      </el-menu>
    </el-scrollbar>
  </div>
</template>

<script setup lang="ts">
import SidebarLogo from './SidebarLogo.vue'
import SidebarItem from './SidebarItem.vue'
import variables from '@/assets/styles/variables.module.scss'
import { useAppStore, useSettingsStore } from '@/store'
import type { RouteData } from '@/store/modules/routes'
import { computed } from 'vue'

withDefaults(
  defineProps<{
    /** 侧边栏菜单树 */
    menus: RouteData[]
    /** 当前激活菜单路径 */
    activeMenu: string
    /** 菜单重渲染 key（mix 模式切换一级菜单时重置菜单状态） */
    menuKey?: string
  }>(),
  {
    menuKey: ''
  }
)

const appStore = useAppStore()
const settingsStore = useSettingsStore()

const showLogo = computed(() => settingsStore.sidebarLogo)
const sideTheme = computed(() => settingsStore.sideTheme)
const theme = computed(() => settingsStore.theme)
const isCollapse = computed(() => !appStore.sidebar.opened)

/*
 * 菜单背景色：深色模式 / theme-dark / theme-light
 */
const getMenuBackground = computed(() => {
  if (settingsStore.isDark) {
    return 'var(--sidebar-bg)'
  }
  return sideTheme.value === 'theme-dark' ? variables.menuBg : variables.menuLightBg
})

/*
 * 菜单文字色：深色模式 / theme-dark / theme-light
 */
const getMenuTextColor = computed(() => {
  if (settingsStore.isDark) {
    return 'var(--sidebar-text)'
  }
  return sideTheme.value === 'theme-dark' ? variables.menuText : variables.menuLightText
})
</script>

<style lang="scss" scoped>
.sidebar-container {
  background-color: v-bind(getMenuBackground);

  .scrollbar-wrapper {
    background-color: v-bind(getMenuBackground);
  }

  .el-menu {
    border: none;
    height: 100%;
    width: 100% !important;

    .el-menu-item,
    .el-sub-menu__title {
      &:hover {
        background-color: var(--menu-hover, rgba(0, 0, 0, 0.06)) !important;
      }
    }

    .el-menu-item {
      color: v-bind(getMenuTextColor);

      &.is-active {
        color: var(--menu-active-text, #409eff);
        background-color: var(--menu-hover, rgba(0, 0, 0, 0.06)) !important;
      }
    }

    .el-sub-menu__title {
      color: v-bind(getMenuTextColor);
    }
  }
}
</style>
