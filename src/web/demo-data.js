export const sampleStocks = [
  { id: 'case-kweichow', name: '贵州茅台', code: '600519', exchange: 'CN', focus: ['盈利能力', '渠道库存', '品牌优势', '行业动态'] },
  { id: 'case-byd', name: '比亚迪', code: '002594.SZ', exchange: 'CN', focus: ['股价走势和行业动态'] },
];

function source(id, title, publisher, url, publishedAt) {
  return { id, title, publisher, url, type: 'web_search', published_at: publishedAt };
}

function section(title, text, ...evidenceIds) {
  return { title, claims: [{ text, evidence_ids: evidenceIds }] };
}

function historicalReport({ id, recordedAt, summary, evidence, sections, monitor }) {
  return {
    id,
    generated_at: recordedAt,
    status: 'completed',
    change_status: 'initial',
    report: {
      generated_at: recordedAt,
      data_as_of: recordedAt.slice(0, 10),
      evidence,
      analysis: { summary, summary_evidence_ids: evidence.map((item) => item.id), sections },
      ...(monitor ? { monitor_outcome: { status: 'review' } } : {}),
    },
  };
}

const reports = {
  'case-kweichow': {
    brief: historicalReport({
      id: 'case-kweichow-brief-jul27',
      recordedAt: '2026-07-27T12:11:19Z',
      summary: '这份历史简评摘录关注贵州白酒行业政策，以及茅台管理层对市场竞争的判断。',
      evidence: [
        source(
          'guizhou-plan',
          '贵州省白酒产业行动方案（2026—2030 年）政策解读',
          '贵州省发展和改革委员会',
          'https://fgw.guizhou.gov.cn/zwgk/zcjd/202607/t20260713_90612022.html',
          '2026-07-13T10:08:00+08:00',
        ),
        source(
          'shareholder-meeting',
          '茅台股东大会划重点：回应了调价、稀缺性、拆股等热点问题',
          '第一财经',
          'https://www.yicai.com/news/103226213.html',
          '2026-06-11T19:53:00+08:00',
        ),
      ],
      sections: [
        section('关注方向', '贵州省发改委发布的解读介绍了未来五年白酒产业发展行动方案。方案关注拓展白酒消费场景。', 'guizhou-plan'),
        section('公司动态', '据第一财经对股东大会的报道，茅台管理层认为白酒行业将进入存量竞争阶段。', 'shareholder-meeting'),
        section('后续观察', '关注后续行业政策如何落地，以及公司在定期报告和股东沟通中披露的经营变化。', 'guizhou-plan', 'shareholder-meeting'),
      ],
    }),
    monitor: historicalReport({
      id: 'case-kweichow-monitor-jul29',
      recordedAt: '2026-07-29T09:00:57Z',
      monitor: true,
      summary: '历史盘后样例关注仁怀酒类行业的合规经营动态。',
      evidence: [
        source(
          'renhuai-training',
          '全市酒类生产经营企业合规经营培训会举行',
          '仁怀市人民政府网站（今日仁怀）',
          'https://www.rh.gov.cn/xwzx/rhyw/202607/t20260728_90668570.html',
          '2026-07-28T15:59:31+08:00',
        ),
      ],
      sections: [
        section('外部风险', '仁怀市政府网站报道了面向酒类生产经营企业的合规经营培训会。', 'renhuai-training'),
        section('后续观察', '这是一条行业背景资料，后续是否涉及贵州茅台的具体事项，以公司公告或主管部门披露为准。', 'renhuai-training'),
      ],
    }),
  },
  'case-byd': {
    brief: historicalReport({
      id: 'case-byd-brief-jul27',
      recordedAt: '2026-07-27T03:39:23Z',
      summary: '这份历史简评摘录关注比亚迪新能源汽车的生产里程碑。',
      evidence: [
        source(
          'xian-offline',
          '比亚迪第 1700 万辆新能源汽车在西安高新区下线',
          '西安高新技术产业开发区',
          'https://xdz.xa.gov.cn/xwzx/gxyw/2076490630527283201.html',
          '2026-07-13T10:05:00+08:00',
        ),
      ],
      sections: [
        section('经营与财务', '据西安高新区发布的信息，比亚迪第 1700 万辆新能源汽车在西安高新区下线。', 'xian-offline'),
        section('后续观察', '这个累计生产节点可以与后续定期披露的分期产销数据结合阅读。', 'xian-offline'),
      ],
    }),
    monitor: historicalReport({
      id: 'case-byd-monitor-jul27',
      recordedAt: '2026-07-27T03:40:50Z',
      monitor: true,
      summary: '这份历史盘后摘要摘录关注新能源汽车下乡政策这一行业动态。',
      evidence: [
        source(
          'rural-nev',
          '新能源汽车加速驶入乡村',
          '湖北省纪委监委网站',
          'https://www.hbjwjc.gov.cn/lzyw/158381.htm',
          '2026-07-25T07:58:00+08:00',
        ),
      ],
      sections: [
        section('外部风险', '湖北省纪委监委网站刊载的报道介绍了新能源汽车下乡政策及车型目录。', 'rural-nev'),
        section('后续观察', '继续跟踪政策实施安排和适用车型，具体影响需要结合公司披露核对。', 'rural-nev'),
      ],
    }),
  },
};

export function sampleReports(stock, type) {
  const sample = sampleStocks.find((item) => (
    stock.id === item.id && stock.name === item.name
      && stock.code === item.code && stock.exchange === item.exchange
  ));
  const report = sample && reports[sample.id][type];
  return report ? [report] : [];
}
