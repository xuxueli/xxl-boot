<!--
  组件：MixTopBar（混合模式顶部导航）
  功能：navType='mix' 时在顶部渲染一级菜单，选中后同步 mixMenuStore，驱动 MixSidebar 展示对应菜单
  @author xuxueli 2026-12-27
-->
<template>
  <el-menu :default-active="activeMenu" mode="horizontal" @select="handleSelect" :ellipsis="false">
    <!-- 可见的一级菜单项 -->
    <el-menu-item
      v-for="item in visibleTopMenus"
      :key="item.path"
      :style="{ '--theme': theme }"
      :index="item.path || ''"
      :disabled="isEmptyMixCatalog(item)"
      class="topmenu-catalog-item"
    >
      <SvgIcon v-if="item.meta?.icon && item.meta.icon !== '#'" :icon-class="item.meta.icon" />
      {{ item.meta?.title }}
    </el-menu-item>

    <!-- 超出的菜单：折叠到"更多" -->
    <el-sub-menu v-if="moreTopMenus.length > 0" :style="{ '--theme': theme }" index="more">
      <template #title>{{ t('common.more') }}</template>
      <el-menu-item
        v-for="item in moreTopMenus"
        :key="item.path"
        :index="item.path || ''"
        :disabled="isEmptyMixCatalog(item)"
        class="topmenu-catalog-item"
      >
        <SvgIcon v-if="item.meta?.icon && item.meta.icon !== '#'" :icon-class="item.meta.icon" />
        {{ item.meta?.title }}
      </el-menu-item>
    </el-sub-menu>
  </el-menu>
</template>

<script setup lang="ts">
import { isHttp } from '@/utils/validate'
import { useMixMenuStore, useRoutesStore, useSettingsStore } from '@/store'
import { useVisibleMenuCount } from '@/utils/menu'
import { getMixTopMenus, isEmptyMixCatalog, resolveMixTopPath } from '@/utils/mixMenu'
import type { RouteData } from '@/store/modules/routes'
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { t } from '@/i18n'
import { SvgIcon } from '@/components'

const mixMenuStore = useMixMenuStore()
const settingsStore = useSettingsStore()
const routesStore = useRoutesStore()
const route = useRoute() /* 读取当前路由信息 */
const router = useRouter() /* 控制路由跳转、后退、添加路由等 */

const theme = computed(() => settingsStore.theme)
const routers = computed(() => routesStore.dynamicRoutes)
const { visibleNumber } = useVisibleMenuCount(0)

/*
 * 顶部一级菜单列表
 *   - 过滤隐藏菜单；meta=null 的 Layout 包装容器用其首个子路由替代
 */
const topMenus = computed<RouteData[]>(() => getMixTopMenus(routers.value))

/* 可见的一级菜单 */
const visibleTopMenus = computed(() => topMenus.value.slice(0, visibleNumber.value))

/* 超出折叠的更多菜单 */
const moreTopMenus = computed(() => topMenus.value.slice(visibleNumber.value))

/*
 * 当前激活的一级菜单：以 store 中选中的一级菜单为准
 */
const activeMenu = computed(() => mixMenuStore.activeTopPath || route.path)

/*
 * 路由变化同步选中一级菜单：
 *   - 命中一级菜单时更新选中项；
 *   - 未命中（如个人中心等非菜单页）时保留原选中项，原选中项失效则回退到首个一级菜单
 */
watch(
  [() => route.path, routers],
  ([path]) => {
    const matchedTopPath = resolveMixTopPath(routers.value, path)
    if (matchedTopPath) {
      mixMenuStore.setActiveTopPath(matchedTopPath)
      return
    }
    const activeTopPath = mixMenuStore.activeTopPath
    if (!topMenus.value.some((item) => item.path === activeTopPath)) {
      mixMenuStore.setActiveTopPath(topMenus.value[0]?.path ?? '')
    }
  },
  { immediate: true }
)

/*
 * 顶部菜单选中：
 *   - 外部链接：新窗口打开
 *   - 目录：切换左侧菜单分支，不跳转自身路径
 *   - 一级菜单：跳转自身页面，并切换左侧菜单分支
 */
function handleSelect(key: string) {
  /* 外部链接分支：新窗口打开 */
  if (isHttp(key)) {
    mixMenuStore.setActiveTopPath(key)
    window.open(key, '_blank')
    return
  }

  const topMenu = topMenus.value.find((item) => item.path === key)
  /* 空目录仅展示，不跳转、不联动 */
  if (!topMenu || isEmptyMixCatalog(topMenu)) return

  mixMenuStore.setActiveTopPath(key)
  /* 目录分支：只切换左侧菜单分支，不跳转自身路径 */
  if (topMenu.meta?.menuType === 0) return

  /* 菜单分支：跳转当前页面，携带 query */
  const query = topMenu.query ? JSON.parse(topMenu.query as string) : undefined
  router.push(query ? { path: key, query } : { path: key })
}
</script>

<style lang="scss">
.topmenu-container.el-menu--horizontal {
  height: 50px !important;
  border-bottom: none;
}

.topmenu-container.el-menu--horizontal > .el-menu-item {
  float: left;
  height: 50px !important;
  line-height: 50px !important;
  color: #303133 !important;
  padding: 0 5px !important;
  margin: 0 10px !important;
}

.topmenu-container.el-menu--horizontal > .el-menu-item.is-active,
.el-menu--horizontal > .el-sub-menu.is-active .el-submenu__title {
  border-bottom: 2px solid #{'var(--theme)'} !important;
  color: #303133;
}

/* sub-menu item */
.topmenu-container.el-menu--horizontal > .el-sub-menu .el-sub-menu__title {
  float: left;
  height: 50px !important;
  line-height: 50px !important;
  color: #303133 !important;
  padding: 0 5px !important;
  margin: 0 10px !important;
}

/* 背景色隐藏 */
.topmenu-container.el-menu--horizontal > .el-menu-item:not(.is-disabled):focus,
.topmenu-container.el-menu--horizontal > .el-menu-item:not(.is-disabled):hover,
.topmenu-container.el-menu--horizontal > .el-submenu .el-submenu__title:hover {
  background-color: #ffffff;
}

/* 图标右间距 */
.topmenu-container .svg-icon {
  margin-right: 4px;
}

/* topmenu more arrow */
.topmenu-container .el-sub-menu .el-sub-menu__icon-arrow {
  position: static;
  vertical-align: middle;
  margin-left: 8px;
  margin-top: 0px;
}

/* 空目录顶部菜单项：禁用后保持正常展示样式，去掉禁用透明与 pointer 光标 */
.el-menu-item.topmenu-catalog-item.is-disabled {
  opacity: 1;
  cursor: default;
}

/* hover 时保留顶部菜单背景反馈（与 React 端一致），但不响应点击 */
.el-menu-item.topmenu-catalog-item.is-disabled:hover {
  background-color: var(--navbar-hover, #ffffff) !important;
}
</style>
