/**
 * @fileoverview Dashboard（首页）
 * @description 统计概览、日志趋势、最新消息
 * @author xuxueli 2026-11-21
 */

import {
  FileTextOutlined,
  MessageOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { PageContainer, ProCard } from '@ant-design/pro-components';
import { useQuery } from '@tanstack/react-query';
import { Card, Empty, Radio, Tag } from 'antd';
import { createStyles } from 'antd-style';
import * as echarts from 'echarts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEnumOption } from '@/hooks/useEnumOption';
import { t } from '@/i18n';
import { dashboardApi } from '@/modules/framework/dashboard/api';
import { messageApi } from '@/modules/framework/system/message/api';
import MessageDetail from '@/modules/framework/system/message/pages/MessageDetail';

const useStyles = createStyles(({ token, css }) => ({
  statCard: css`
    margin-bottom: 16px;
    border-radius: ${token.borderRadiusLG}px;
  `,
  statBody: css`
    display: flex;
    align-items: center;
    gap: 14px;
  `,
  statIconWrap: css`
    width: 50px;
    height: 50px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  `,
  statIcon: css`
    font-size: 22px;
  `,
  statInfo: css`
    display: flex;
    flex-direction: column;
  `,
  statValue: css`
    font-size: 26px;
    font-weight: 500;
    color: ${token.colorText};
    line-height: 1.2;
  `,
  statLabel: css`
    font-size: 13px;
    color: ${token.colorTextTertiary};
    margin-top: 4px;
  `,
  msgList: css`
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: space-between;
  `,
  msgItem: css`
    padding: 10px 0;
    border-bottom: 1px solid ${token.colorBorderSecondary};
    cursor: pointer;

    &:last-child {
      border-bottom: none;
    }
  `,
  msgTitle: css`
    font-size: 13px;
    line-height: 20px;
    color: ${token.colorText};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin-bottom: 4px;
  `,
  msgMeta: css`
    display: flex;
    align-items: center;
    gap: 8px;
  `,
  msgTime: css`
    font-size: 11px;
    color: ${token.colorTextQuaternary};
  `,
}));

/** 首页：统计概览、日志趋势、最新消息 */
const Dashboard = () => {
  const { styles } = useStyles();
  const [detailOpen, setDetailOpen] = useState(false); /* 详情抽屉显隐 */
  const [detailPayload, setDetailPayload] =
    useState<number>(); /* 详情消息 ID */

  const [chartDays, setChartDays] = useState(30);

  /* 指标卡片配置在渲染期求值，避免模块加载时固化当前语言 */
  const statConfig = [
    {
      key: 'userCount',
      label: t('dashboard.statCard.user'),
      icon: <UserOutlined />,
      color: '#5b6abf',
      bg: '#eef0fb',
    },
    {
      key: 'roleCount',
      label: t('dashboard.statCard.role'),
      icon: <TeamOutlined />,
      color: '#319c8a',
      bg: '#e8f6f3',
    },
    {
      key: 'logCount',
      label: t('dashboard.statCard.log'),
      icon: <FileTextOutlined />,
      color: '#d4943c',
      bg: '#fcf4e8',
    },
    {
      key: 'messageCount',
      label: t('dashboard.statCard.message'),
      icon: <MessageOutlined />,
      color: '#c5566a',
      bg: '#fbeef1',
    },
  ] as const;

  // 消息分类映射：文案取后端枚举，颜色按枚举顺序（首项高亮）区分
  const messageCategoryOptions = useEnumOption('MessageCategoryEnum');
  const categoryMap = useMemo(() => {
    const map: Record<number, { text: string; color: string }> = {};
    messageCategoryOptions.forEach((o, index) => {
      map[o.code] = {
        text: o.title || '',
        color: index === 0 ? 'success' : 'warning',
      };
    });
    return map;
  }, [messageCategoryOptions]);

  /** 指标卡片 - 数据加载（TanStack Query） */
  const { data: stats = {} } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => dashboardApi.stats().then((res) => res.data || {}),
  });

  /** 消息列表 - 数据加载（TanStack Query） */
  const { data: messages = [] } = useQuery({
    queryKey: ['dashboard', 'messageTop'],
    queryFn: () => messageApi.listTop().then((res) => res.data || []),
  });

  /** 日志趋势折线图：补全连续日期，无数据补 0（TanStack Query） */
  const { data: trendData = [] } = useQuery({
    queryKey: ['dashboard', 'logTrend', chartDays],
    queryFn: async () => {
      const res = await dashboardApi.logTrend(chartDays);
      const list = res.data || [];
      const dateMap: Record<string, number> = {};
      list.forEach((i) => {
        if (i.date) dateMap[i.date] = i.count || 0;
      });
      const data: API.LogTrendItem[] = [];
      const now = new Date();
      for (let i = chartDays - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        data.push({ date: key, count: dateMap[key] || 0 });
      }
      return data;
    },
  });

  /** 消息列表 - 点击查看详情，标记已读 */
  const handleMsgClick = (item: API.Message) => {
    setDetailPayload(item.id as number);
    setDetailOpen(true);
    messageApi.markRead(item.id as number).catch(() => {});
  };

  const chartRef = useRef<HTMLDivElement>(null);

  /** 渲染 ECharts 折线图（日志趋势） */
  useEffect(() => {
    if (!chartRef.current) return;
    const chart = echarts.init(chartRef.current);
    chart.setOption({
      animation: false, // 关闭开场动画，数据一次性渲染
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 20, bottom: 20, top: 12 },
      // X轴：日期，标签横向展示，过密时自动隐藏部分刻度
      xAxis: {
        type: 'category',
        data: trendData.map((i) => i.date),
        axisLabel: {
          fontSize: 11,
          color: '#909399',
          rotate: 0,
          hideOverlap: true,
        },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { fontSize: 11, color: '#909399' },
      },
      series: [
        {
          data: trendData.map((i) => i.count),
          type: 'line',
          smooth: true,
          lineStyle: { width: 2, color: '#1677ff' },
          itemStyle: { color: '#1677ff' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(64,158,255,0.3)' },
              { offset: 1, color: 'rgba(64,158,255,0.02)' },
            ]),
          },
        },
      ],
    });
    // 容器尺寸变化时自适应重绘：窗口缩放、侧边栏折叠等场景
    const resizeObserver = new ResizeObserver(() => chart.resize());
    resizeObserver.observe(chartRef.current);
    return () => {
      resizeObserver.disconnect();
      chart.dispose();
    };
  }, [trendData]);

  return (
    <PageContainer ghost title={false}>
      {/* 第一排：指标卡片 */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {statConfig.map((item) => (
          <Card
            key={item.key}
            className={styles.statCard}
            style={{ flex: 1, minWidth: 220 }}
            variant="borderless"
          >
            <div className={styles.statBody}>
              <div
                className={styles.statIconWrap}
                style={{ background: item.bg }}
              >
                <span className={styles.statIcon} style={{ color: item.color }}>
                  {item.icon}
                </span>
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{stats[item.key] ?? 0}</span>
                <span className={styles.statLabel}>{item.label}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* 第二排：折线图 + 消息列表 */}
      <div
        style={{
          display: 'flex',
          gap: 16,
          flexWrap: 'wrap',
          alignItems: 'stretch',
        }}
      >
        <ProCard
          style={{ flex: 1, minWidth: 480, marginBottom: 20 }}
          title={t('dashboard.auditLog')}
          extra={
            <Radio.Group
              size="small"
              value={chartDays}
              onChange={(e) => setChartDays(e.target.value)}
            >
              <Radio.Button value={7}>{t('dashboard.days', [7])}</Radio.Button>
              <Radio.Button value={14}>
                {t('dashboard.days', [14])}
              </Radio.Button>
              <Radio.Button value={30}>
                {t('dashboard.days', [30])}
              </Radio.Button>
            </Radio.Group>
          }
        >
          <div ref={chartRef} style={{ height: 360, width: '100%' }} />
        </ProCard>

        <ProCard
          style={{
            width: 320,
            minWidth: 260,
            marginBottom: 20,
            display: 'flex',
            flexDirection: 'column',
          }}
          styles={{
            body: { flex: 1, display: 'flex', flexDirection: 'column' },
          }}
          title={t('dashboard.msgTitle')}
        >
          {messages.length === 0 ? (
            <Empty description={t('dashboard.msgEmpty')} />
          ) : (
            <div className={styles.msgList}>
              {messages.map((item) => (
                <div
                  key={item.id}
                  className={styles.msgItem}
                  onClick={() => handleMsgClick(item)}
                >
                  <div className={styles.msgTitle}>{item.title}</div>
                  <div className={styles.msgMeta}>
                    <Tag
                      color={
                        categoryMap[item.category ?? -1]?.color || 'default'
                      }
                      style={{
                        marginRight: 0,
                        paddingInline: 5,
                        fontSize: 11,
                        lineHeight: '18px',
                      }}
                    >
                      {categoryMap[item.category ?? -1]?.text || item.category}
                    </Tag>
                    <span className={styles.msgTime}>{item.addTime}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ProCard>
      </div>

      <MessageDetail
        open={detailOpen}
        payload={detailPayload}
        onClose={() => setDetailOpen(false)}
      />
    </PageContainer>
  );
};

export default Dashboard;
