<!--
  组件：Settings（布局设置抽屉）
  功能：菜单导航模式、主题设置、标签页配置、组件尺寸、固定 Header、Logo 显隐、动态标题、底部版权等布局偏好设置
  @author xuxueli 2026-12-27
-->
<template>
  <el-drawer v-model="showSettingsRef" :withHeader="false" :lock-scroll="false" direction="rtl" size="300px">
    <!-- 导航模式 -->
    <div class="setting-drawer-title">
      <h3 class="drawer-title">{{ t('layout.settings.navTitle') }}</h3>
    </div>
    <div class="nav-wrap">
      <el-tooltip :content="t('layout.settings.sideMenu')" placement="bottom">
        <div class="item left" @click="handleNavType('side')" :class="{ activeItem: settingsStore.navType === 'side' }"><b></b><b></b></div>
      </el-tooltip>
      <el-tooltip :content="t('layout.settings.topMenu')" placement="bottom">
        <div class="item top" @click="handleNavType('top')" :class="{ activeItem: settingsStore.navType === 'top' }"><b></b><b></b></div>
      </el-tooltip>
      <el-tooltip :content="t('layout.settings.mixMenu')" placement="bottom">
        <div class="item mix" @click="handleNavType('mix')" :class="{ activeItem: settingsStore.navType === 'mix' }"><b></b><b></b></div>
      </el-tooltip>
    </div>

    <!-- 主题设置 -->
    <div class="setting-drawer-title">
      <h3 class="drawer-title">{{ t('layout.settings.themeTitle') }}</h3>
    </div>
    <div class="drawer-item">
      <span>{{ t('layout.settings.themeMode') }}</span>
      <span class="comp-style">
        <el-radio-group v-model="themeMode" size="small">
          <el-radio-button label="light">{{ t('layout.settings.themeLight') }}</el-radio-button>
          <el-radio-button label="dark">{{ t('layout.settings.themeDark') }}</el-radio-button>
        </el-radio-group>
      </span>
    </div>
    <div class="drawer-item">
      <span>{{ t('layout.settings.themeColor') }}</span>
      <span class="comp-style">
        <el-color-picker v-model="theme" :predefine="PREDEFINE_COLORS" />
      </span>
    </div>
    <div class="drawer-item side-theme-item">
      <span>{{ t('layout.settings.sidebarTheme') }}</span>
      <div class="side-theme-options">
        <el-tooltip v-for="item in sideThemeOptions" :key="item.value" :content="t(item.labelKey)" placement="bottom">
          <div
            class="side-theme-option"
            :class="{ activeItem: settingsStore.sideTheme === item.value }"
            @click="settingsStore.sideTheme = item.value"
          >
            <img :src="item.image" :alt="item.value" />
          </div>
        </el-tooltip>
      </div>
    </div>
    <el-divider class="setting-divider" />

    <!-- 系统布局配置 -->
    <h3 class="drawer-title">{{ t('layout.settings.layoutTitle') }}</h3>

    <div class="drawer-item">
      <span>{{ t('layout.settings.enableTags') }}</span>
      <span class="comp-style">
        <el-switch v-model="settingsStore.tagsView" class="drawer-switch" />
      </span>
    </div>

    <div class="drawer-item">
      <span>{{ t('layout.settings.persistTags') }}</span>
      <span class="comp-style">
        <el-switch v-model="tagsViewPersist" :disabled="!settingsStore.tagsView" class="drawer-switch" />
      </span>
    </div>

    <div class="drawer-item">
      <span>{{ t('layout.settings.showTagsIcon') }}</span>
      <span class="comp-style">
        <el-switch v-model="settingsStore.tagsIcon" :disabled="!settingsStore.tagsView" class="drawer-switch" />
      </span>
    </div>

    <div class="drawer-item">
      <span>{{ t('layout.settings.tagsStyle') }}</span>
      <span class="comp-style">
        <el-radio-group v-model="settingsStore.tagsViewStyle" :disabled="!settingsStore.tagsView" size="small">
          <el-radio-button label="card">{{ t('layout.settings.cardStyle') }}</el-radio-button>
          <el-radio-button label="chrome">{{ t('layout.settings.chromeStyle') }}</el-radio-button>
        </el-radio-group>
      </span>
    </div>

    <div class="drawer-item">
      <span>{{ t('layout.settings.componentSize') }}</span>
      <span class="comp-style">
        <el-radio-group v-model="settingsStore.size" size="small">
          <el-radio-button label="large">{{ t('layout.size.large') }}</el-radio-button>
          <el-radio-button label="default">{{ t('layout.size.default') }}</el-radio-button>
          <el-radio-button label="small">{{ t('layout.size.small') }}</el-radio-button>
        </el-radio-group>
      </span>
    </div>

    <div class="drawer-item">
      <span>{{ t('layout.settings.fixedHeader') }}</span>
      <span class="comp-style">
        <el-switch v-model="settingsStore.fixedHeader" class="drawer-switch" />
      </span>
    </div>

    <div class="drawer-item">
      <span>{{ t('layout.settings.showLogo') }}</span>
      <span class="comp-style">
        <el-switch v-model="settingsStore.sidebarLogo" class="drawer-switch" />
      </span>
    </div>

    <div class="drawer-item">
      <span>{{ t('layout.settings.dynamicTitle') }}</span>
      <span class="comp-style">
        <el-switch v-model="dynamicTitle" class="drawer-switch" />
      </span>
    </div>

    <div class="drawer-item">
      <span>{{ t('layout.settings.footer') }}</span>
      <span class="comp-style">
        <el-switch v-model="settingsStore.footerVisible" class="drawer-switch" />
      </span>
    </div>

    <el-divider />

    <el-button type="primary" plain icon="DocumentAdd" @click="saveSetting">{{ t('layout.settings.save') }}</el-button>
    <el-button plain icon="Refresh" @click="resetSetting">{{ t('layout.settings.reset') }}</el-button>
  </el-drawer>
</template>

<script setup lang="ts">
import { useAppStore, useMixMenuStore, useSettingsStore, useTagsViewStore } from '@/store'
import type { NavType } from '@/types'
import modal from '@/utils/modal'
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import darkSidebarImg from '@/assets/images/dark.svg'
import lightSidebarImg from '@/assets/images/light.svg'

const appStore = useAppStore()
const mixMenuStore = useMixMenuStore()
const settingsStore = useSettingsStore()
const tagsViewStore = useTagsViewStore()

const showSettingsRef = ref(false)

/*
 * 主题模式：浅色 / 深色
 */
const themeMode = computed({
  get: () => (settingsStore.isDark ? 'dark' : 'light'),
  set: (v: string) => settingsStore.setDark(v === 'dark')
})

/*
 * 主题色
 */
const theme = computed({
  get: () => settingsStore.theme,
  set: (v) => settingsStore.setTheme(v)
})
// 主题色：预设颜色（参考 Ant Design 主色板 + Tailwind 500 级调校色值；默认色置顶，其余按色相环冷→暖→冷完整一圈）
const PREDEFINE_COLORS = [
  '#409EFF' /* 蓝 */,
  '#3c8dbc' /* 深蓝 */,
  '#8B5CF6' /* 紫 */,
  '#00838F' /* 深青 */,
  '#14B8A6' /* 青 */,
  '#22C55E' /* 绿 */,
  '#F59E0B' /* 金 */,
  '#F97316' /* 橙 */,
  '#EF4444' /* 红 */,
  '#EC4899' /* 玫红 */
]

/* 侧边栏主题选项 */
const sideThemeOptions = [
  { value: 'theme-dark', labelKey: 'layout.settings.sidebarDark', image: darkSidebarImg },
  { value: 'theme-light', labelKey: 'layout.settings.sidebarLight', image: lightSidebarImg }
] as const

/*
 * 标签页持久化：关闭时清除已保存标签
 */
const tagsViewPersist = computed({
  get: () => settingsStore.tagsViewPersist,
  set: function (val) {
    settingsStore.tagsViewPersist = val

    // 联动变更：若不保存标签页，主动清除 - 标签页缓存
    if (!val) {
      tagsViewStore.clearVisitedViews()
    }
  }
})

/*
 * 动态标题
 */
const dynamicTitle = computed({
  get: () => settingsStore.dynamicTitle,
  set: (v) => settingsStore.setDynamicTitle(v) // 联动更新：动态标题刷新
})

/**
 * 切换菜单导航模式
 *
 * @param type 导航模式：side=左侧、mix=混合、top=顶部
 */
function handleNavType(type: NavType) {
  // 模式未变化时直接返回，避免重复处理侧栏状态
  if (type === settingsStore.navType) return

  settingsStore.navType = type
  // 每次切换模式重置混合菜单选中项，由 MixTopBar 按当前路由重新派生
  mixMenuStore.reset()
  // 非顶部模式均展示侧边栏，切换时展开保存的折叠状态
  if (type !== 'top') {
    appStore.openSideBar({ withoutAnimation: true })
  }
}

/*
 * 保存设置到 localStorage
 */
function saveSetting() {
  modal.loading(t('layout.settings.saving'))

  // 若不保存标签页，主动清除 - 标签页缓存
  if (!tagsViewPersist.value) {
    tagsViewStore.clearVisitedViews()
  }

  // Setting设置：持久化
  settingsStore.saveSetting()

  // 弹框提示： Close
  setTimeout(function () {
    modal.closeLoading()
    closeSetting()
  }, 500)
}

/*
 * 重置设置：清除缓存并刷新页面
 */
function resetSetting() {
  // 主动清除 - 标签页缓存
  tagsViewStore.clearVisitedViews()

  // 弹框提示：Open
  modal.loading(t('layout.settings.resetting'))

  // Setting设置：持久化
  settingsStore.resetSetting()

  // 弹框提示： Close
  setTimeout(() => window.location.reload(), 500)
}

/**
 * 打开布局设置
 */
function openSetting() {
  showSettingsRef.value = true
}

/**
 * 关闭布局设置
 */
function closeSetting() {
  showSettingsRef.value = false
}

/**
 * 暴露方法
 */
defineExpose({
  openSetting
})
</script>

<style lang="scss" scoped>
.setting-drawer-title {
  margin-bottom: 12px;
}

.drawer-title {
  margin: 0;
  color: var(--el-text-color-primary, rgba(0, 0, 0, 0.85));
  font-size: 14px;
  font-weight: bold;
  line-height: 22px;
}

// 分隔线：与上方内容间隔 10px，与下方标题间隔 20px
.setting-divider {
  margin: 0 0 20px;
}

// 侧边栏主题：标签与缩略图居中对齐
.side-theme-item {
  display: flex;
  align-items: center;
  justify-content: space-between;

  .side-theme-options {
    display: flex;
    gap: 12px;
  }

  .side-theme-option {
    box-sizing: border-box;
    width: 44px;
    height: 44px;
    border: 2px solid transparent;
    border-radius: 4px;
    cursor: pointer;

    &.activeItem {
      border-color: var(--el-color-primary);
    }

    img {
      display: block;
      width: 40px;
      height: 40px;
      border-radius: 2px;
    }
  }
}

.drawer-item {
  color: var(--el-text-color-regular, rgba(0, 0, 0, 0.65));
  padding: 12px 0;
  font-size: 14px;

  .comp-style {
    float: right;
    margin: -3px 8px 0px 0px;
  }
}

// 导航模式
.nav-wrap {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  margin-top: 10px;
  margin-bottom: 20px;

  .activeItem {
    border: 2px solid var(--el-color-primary) !important;
  }

  .item {
    position: relative;
    margin-right: 16px;
    cursor: pointer;
    width: 56px;
    height: 48px;
    border-radius: 4px;
    background: #f0f2f5;
    border: 2px solid transparent;
  }

  .left {
    b:first-child {
      display: block;
      height: 30%;
      background: #fff;
    }

    b:last-child {
      width: 30%;
      background: #1b2a47;
      position: absolute;
      height: 100%;
      top: 0;
      border-radius: 4px 0 0 4px;
    }
  }

  .mix {
    b:first-child {
      border-radius: 4px 4px 0 0;
      display: block;
      height: 30%;
      background: #1b2a47;
    }

    b:last-child {
      width: 30%;
      background: #1b2a47;
      position: absolute;
      height: 70%;
      border-radius: 0 0 0 4px;
    }
  }

  .top {
    b:first-child {
      display: block;
      height: 30%;
      background: #1b2a47;
      border-radius: 4px 4px 0 0;
    }
  }
}
</style>
