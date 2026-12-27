/**
 * @fileoverview LayoutSettingDrawer（主题设置面板）
 * @description 可视化调整布局/主题，设置变更实时写入 settingsStore；底部为自定义"保存/重置"操作区
 * @author xuxueli 2026-11-21
 */
import type { SettingDrawerProps } from '@ant-design/pro-components';
import { SettingDrawer } from '@ant-design/pro-components';
import { gLocaleObject } from '@ant-design/pro-components/es/layout/locales/index.js';
import { App, Button } from 'antd';
import { createGlobalStyle } from 'antd-style';
import type { ComponentType } from 'react';
import { t } from '@/i18n';
import { useSettingsStore } from '@/stores/settingsStore';

/** SettingDrawerStyle 入参：分组标题由组件渲染期传入，确保语言切换后重新求值 */
type SettingDrawerStyleProps = {
  /** 主题设置分组标题 */
  groupTitle: string;
};

/**
 * 面板分组样式：导航模式置顶，主题设置分组（整体风格/主题颜色/侧边栏类型）紧随其后
 * 说明：SettingDrawer 未开放分组与排序配置，这里仅通过 flex order 调整内置区块顺序并补充分组标题
 */
const SettingDrawerStyle = createGlobalStyle`
  .ant-pro-setting-drawer-drawer-content {
    display: flex;
    flex-direction: column;
  }

  .ant-pro-setting-drawer-drawer-content > * {
    order: 50;
  }

  .ant-pro-setting-drawer-drawer-content::before {
    order: 20;
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 600;
    line-height: 22px;
    content: ${(props: { theme: unknown; groupTitle?: string }) =>
      JSON.stringify(props.groupTitle ?? '')};
  }

  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-block-checkbox-layout-item) {
    order: 0;
  }

  /* 导航模式卡片：固定浅灰底 + 深蓝导航栏配色，避免暗色模式下与抽屉背景融为一体 */
  .ant-pro-setting-drawer-drawer-content .ant-pro-setting-drawer-block-checkbox-layout-item {
    /* biome-ignore lint/complexity/noImportantStyles: 覆盖 antd-pro CSS-in-JS 注入的暗色 token 背景，运行时注入顺序无法控制 */
    background-color: #f0f2f5 !important;
  }

  .ant-pro-setting-drawer-drawer-content .ant-pro-setting-drawer-block-checkbox-layout-item-side::before,
  .ant-pro-setting-drawer-drawer-content .ant-pro-setting-drawer-block-checkbox-layout-item-top::after,
  .ant-pro-setting-drawer-drawer-content .ant-pro-setting-drawer-block-checkbox-layout-item-mix::after {
    /* biome-ignore lint/complexity/noImportantStyles: 覆盖 antd-pro CSS-in-JS 注入的暗色导航栏配色 */
    background-color: #1b2a47 !important;
  }

  .ant-pro-setting-drawer-drawer-content .ant-pro-setting-drawer-block-checkbox-layout-item-side::after,
  .ant-pro-setting-drawer-drawer-content .ant-pro-setting-drawer-block-checkbox-layout-item-mix::before {
    /* biome-ignore lint/complexity/noImportantStyles: 覆盖 antd-pro CSS-in-JS 注入的暗色内容区配色 */
    background-color: #fff !important;
  }

  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-block-checkbox-theme-item) {
    order: 30;
  }

  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-theme-color) {
    order: 40;
  }

  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-block-checkbox-siderMenuType-item) {
    order: 45;
  }

  .ant-pro-setting-drawer-drawer-content > .ant-divider:has(+ div .ant-pro-setting-drawer-block-checkbox-layout-item) {
    order: 47;
  }

  /* 主题设置三个区块：内容右浮动，标题样式与内置「固定侧边菜单」列表项保持一致 */
  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-block-checkbox-theme-item),
  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-theme-color),
  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-block-checkbox-siderMenuType-item) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-block-checkbox-theme-item) > .ant-pro-setting-drawer-body-title,
  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-theme-color) > .ant-pro-setting-drawer-body-title,
  .ant-pro-setting-drawer-drawer-content > div:has(.ant-pro-setting-drawer-block-checkbox-siderMenuType-item) > .ant-pro-setting-drawer-body-title {
    margin: 0;
    color: inherit;
    font-weight: 400;
    font-size: 14px;
    line-height: 22px;
  }
` as unknown as ComponentType<SettingDrawerStyleProps>;

/**
 * 设置面板组件：SettingDrawer 封装
 */
const LayoutSettingDrawer = () => {
  const { message } = App.useApp();
  /* 设置面板开关：控制显隐 */
  const settingDrawerOpen = useSettingsStore((s) => s.settingDrawerOpen);
  /* 布局设置：传入面板回显当前配置 */
  const settings = useSettingsStore((s) => s.settings);
  /* 界面语言：同步 SettingDrawer 内置文案的语言 */
  const language = useSettingsStore((s) => s.language);

  // SettingDrawer 未提供 locale 入参且默认按浏览器语言取文案，这里按其语言来源同步应用语言并覆盖定制文案
  (window as unknown as { g_locale?: string }).g_locale =
    language === 'zh' ? 'zh-CN' : 'en-US';
  Object.assign(gLocaleObject(), {
    'app.setting.pagestyle': t('layout.settingDrawer.pagestyle'),
    'app.setting.pagestyle.light': t('layout.settingDrawer.pagestyleLight'),
    'app.setting.pagestyle.realdark': t(
      'layout.settingDrawer.pagestyleRealDark',
    ),
    'app.setting.themecolor': t('layout.settingDrawer.themeColor'),
    'app.setting.sidermenutype': t('layout.settingDrawer.siderMenuType'),
  });

  return (
    <>
      <SettingDrawerStyle
        groupTitle={t('layout.settingDrawer.themeSettings')}
      />
      <SettingDrawer
        disableUrlParams
        enableDarkTheme
        collapse={settingDrawerOpen}
        // 开关设置面板
        onCollapseChange={(open) =>
          useSettingsStore.getState().setSettingDrawerOpen(open)
        }
        settings={settings as SettingDrawerProps['settings']}
        // 设置变更：实时写入 store
        onSettingChange={(s) => useSettingsStore.getState().setSettings(s)}
        // 隐藏内置"复制设置"按钮与"生产环境提示"，由底部自定义保存/重置按钮接管
        hideCopyButton
        hideHintAlert
        // 自定义底部操作区：保存设置 / 重置设置（恢复默认）
        drawerProps={{
          footer: (
            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                type="primary"
                block
                onClick={() => {
                  useSettingsStore.getState().saveSettings();
                  message.success(t('layout.settingSaved'));
                }}
              >
                {t('layout.saveSetting')}
              </Button>
              <Button
                block
                onClick={() => {
                  useSettingsStore.getState().resetSettings();
                  message.success(t('layout.settingReset'));
                }}
              >
                {t('layout.resetSetting')}
              </Button>
            </div>
          ),
        }}
      />
    </>
  );
};

export default LayoutSettingDrawer;
