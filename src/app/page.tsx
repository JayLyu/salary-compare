'use client';

import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { OfferData, defaultOffer, calculateOffer, fmt, fmtW, CalculationResult } from '@/lib/calc';

type SectionId = 'salary' | 'insurance' | 'annual' | 'benefits' | 'leave' | 'other';

const SECTIONS: { id: SectionId; title: string }[] = [
  { id: 'salary', title: '💰 月薪' },
  { id: 'insurance', title: '🏥 五险一金' },
  { id: 'annual', title: '📈 年度收入' },
  { id: 'benefits', title: '🎁 补贴福利' },
  { id: 'leave', title: '🏖️ 假期' },
  { id: 'other', title: '⚙️ 其他' },
];

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="block text-sm text-gray-500 dark:text-gray-400">
        {label}
        {hint && <span className="text-gray-300 dark:text-gray-600 ml-1 text-xs">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

function NumField({ label, hint, value, onChange, suffix, ...props }: {
  label: string; hint?: string; value: number; onChange: (v: number) => void;
  suffix?: string; min?: number; max?: number; step?: number; placeholder?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <div className="relative">
        <Input
          type="number"
          value={value || ''}
          onChange={e => onChange(Number(e.target.value))}
          placeholder={props.placeholder || '0'}
          min={props.min ?? 0}
          step={props.step ?? 1}
          className={suffix ? 'pr-10' : ''}
        />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">{suffix}</span>}
      </div>
    </Field>
  );
}

function OfferForm({ data, onChange, color }: { data: OfferData; onChange: (d: OfferData) => void; color: string }) {
  const [openSections, setOpenSections] = useState<Set<SectionId>>(new Set(['salary', 'insurance']));

  const toggle = (id: SectionId) => {
    setOpenSections(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const u = <K extends keyof OfferData>(key: K, val: OfferData[K]) => onChange({ ...data, [key]: val });

  return (
    <div className="space-y-3">
      <div>
        <Input
          value={data.label}
          onChange={e => u('label', e.target.value)}
          placeholder="公司名称 / 方案名"
          className="text-base font-medium"
        />
      </div>

      {SECTIONS.map(sec => (
        <Card key={sec.id}>
          <CardHeader className="cursor-pointer select-none py-3" onClick={() => toggle(sec.id)}>
            <CardTitle className="text-sm flex items-center justify-between">
              {sec.title}
              <span className="text-gray-300 text-xs">{openSections.has(sec.id) ? '▼' : '▶'}</span>
            </CardTitle>
          </CardHeader>
          {openSections.has(sec.id) && (
            <CardContent>
              {sec.id === 'salary' && (
                <div className="space-y-3">
                  <NumField label="基本工资（税前月薪）" value={data.baseSalary} onChange={v => u('baseSalary', v)} suffix="元" />
                  <NumField label="绩效奖金（月）" hint="平均值" value={data.performanceBonus} onChange={v => u('performanceBonus', v)} suffix="元" />
                  <NumField label="其他补贴（月）" value={data.allowance} onChange={v => u('allowance', v)} suffix="元" />
                </div>
              )}
              {sec.id === 'insurance' && (
                <div className="space-y-3">
                  <p className="text-xs text-gray-400">个人缴纳比例（常见：养老8% 医疗2% 失业0.5% 公积金7-12%）</p>
                  <div className="grid grid-cols-2 gap-3">
                    <NumField label="养老" value={data.pensionRate} onChange={v => u('pensionRate', v)} suffix="%" step={0.5} />
                    <NumField label="医疗" value={data.medicalRate} onChange={v => u('medicalRate', v)} suffix="%" step={0.5} />
                    <NumField label="失业" value={data.unemploymentRate} onChange={v => u('unemploymentRate', v)} suffix="%" step={0.5} />
                    <NumField label="公积金" value={data.housingFundRate} onChange={v => u('housingFundRate', v)} suffix="%" step={0.5} />
                  </div>
                  <NumField label="补充公积金" value={data.supplementaryHousingRate} onChange={v => u('supplementaryHousingRate', v)} suffix="%" step={0.5} hint="部分公司有" />
                  <NumField label="社保基数" hint="留空则按月薪" value={data.socialInsuranceBase} onChange={v => u('socialInsuranceBase', v)} suffix="元" />
                  <NumField label="公积金基数" hint="留空则按月薪" value={data.housingFundBase} onChange={v => u('housingFundBase', v)} suffix="元" />
                </div>
              )}
              {sec.id === 'annual' && (
                <div className="space-y-3">
                  <NumField label="年终奖（固定金额）" value={data.annualBonus} onChange={v => u('annualBonus', v)} suffix="元" />
                  <NumField label="年终奖（月数）" hint="与固定金额取大" value={data.annualBonusMonths} onChange={v => u('annualBonusMonths', v)} suffix="个月" step={0.5} />
                  <NumField label="签字费/入职奖金" value={data.signingBonus} onChange={v => u('signingBonus', v)} suffix="元" />
                  <NumField label="股票/期权（年均）" value={data.stockAnnual} onChange={v => u('stockAnnual', v)} suffix="元/年" />
                  <NumField label="RSU（年均）" value={data.rsuAnnual} onChange={v => u('rsuAnnual', v)} suffix="元/年" />
                </div>
              )}
              {sec.id === 'benefits' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <NumField label="餐补" value={data.mealAllowance} onChange={v => u('mealAllowance', v)} suffix="元/月" />
                    <NumField label="交通补贴" value={data.transportAllowance} onChange={v => u('transportAllowance', v)} suffix="元/月" />
                    <NumField label="房补" value={data.housingAllowance} onChange={v => u('housingAllowance', v)} suffix="元/月" />
                    <NumField label="通讯补贴" value={data.phoneAllowance} onChange={v => u('phoneAllowance', v)} suffix="元/月" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <NumField label="商业保险" value={data.commercialInsurance} onChange={v => u('commercialInsurance', v)} suffix="元/年" />
                    <NumField label="培训预算" value={data.trainingBudget} onChange={v => u('trainingBudget', v)} suffix="元/年" />
                    <NumField label="健身/健康" value={data.gymAllowance} onChange={v => u('gymAllowance', v)} suffix="元/年" />
                    <NumField label="育儿补贴" value={data.childCareAllowance} onChange={v => u('childCareAllowance', v)} suffix="元/年" />
                  </div>
                  <NumField label="搬迁补贴（一次性）" value={data.relocationAllowance} onChange={v => u('relocationAllowance', v)} suffix="元" />
                </div>
              )}
              {sec.id === 'leave' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <NumField label="年假" value={data.annualLeave} onChange={v => u('annualLeave', v)} suffix="天" step={1} />
                    <NumField label="病假" value={data.sickLeave} onChange={v => u('sickLeave', v)} suffix="天" step={1} />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <input type="checkbox" checked={data.flexibleWork} onChange={e => u('flexibleWork', e.target.checked)} className="rounded" />
                    弹性工作制
                  </label>
                </div>
              )}
              {sec.id === 'other' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <NumField label="单程通勤" value={data.commuteMinutes} onChange={v => u('commuteMinutes', v)} suffix="分钟" />
                    <NumField label="每周工作" value={data.workDaysPerWeek} onChange={v => u('workDaysPerWeek', v)} suffix="天" />
                  </div>
                  <Field label="加班频率">
                    <select
                      value={data.overtimeFrequency}
                      onChange={e => u('overtimeFrequency', e.target.value as OfferData['overtimeFrequency'])}
                      className="flex h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                    >
                      <option value="never">从不</option>
                      <option value="rarely">偶尔（~4h/月）</option>
                      <option value="sometimes">有时（~10h/月）</option>
                      <option value="often">经常（~20h/月）</option>
                      <option value="always">严重（~36h/月）</option>
                    </select>
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <NumField label="试用期" value={data.probationMonths} onChange={v => u('probationMonths', v)} suffix="个月" />
                    <NumField label="试用期薪资" value={data.probationSalaryRate * 100} onChange={v => u('probationSalaryRate', v / 100)} suffix="%" step={5} />
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      ))}
    </div>
  );
}

function MetricCard({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-4 ${highlight ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' : 'bg-gray-50 dark:bg-gray-800/50'}`}>
      <div className="text-xs text-gray-400 dark:text-gray-500 mb-1">{label}</div>
      <div className={`text-lg font-bold ${highlight ? '' : 'text-gray-900 dark:text-gray-100'}`}>{value}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </div>
  );
}

function ResultPanel({ result, label }: { result: CalculationResult; label: string }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <MetricCard label="税前月薪" value={fmt(result.grossMonthly)} />
        <MetricCard label="税后月实收" value={fmt(result.netMonthly)} highlight />
        <MetricCard label="税前年薪" value={fmtW(result.grossAnnual)} sub={fmt(result.grossAnnual)} />
        <MetricCard label="税后年实收" value={fmtW(result.netAnnual)} sub={fmt(result.netAnnual)} highlight />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <MetricCard label="实际时薪" value={fmt(result.effectiveHourlyRate)} sub={`按${result.effectiveHoursPerMonth.toFixed(0)}h/月`} />
        <MetricCard label="公积金双边" value={fmt(result.housingFundTotalMonthly)} sub="/月" />
        <MetricCard label="试用期月收" value={fmt(result.probationNetMonthly)} />
        <MetricCard label="个人五险一金" value={fmt(result.personalInsuranceMonthly)} sub="/月" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <MetricCard label="福利年价值" value={fmt(result.welfareValue)} sub="补贴+公积金双边等" />
        <MetricCard label="总薪酬包" value={fmtW(result.totalCompensation)} sub="税后+福利" highlight />
        <MetricCard label="通勤时间成本" value={fmt(result.commuteCost)} sub="/年（按时薪折算）" />
        <MetricCard label="加班时间成本" value={fmt(result.overtimeCost)} sub="/年（按时薪折算）" />
      </div>
    </div>
  );
}

export default function Home() {
  const [offerA, setOfferA] = useState<OfferData>({ ...defaultOffer, label: '现公司' });
  const [offerB, setOfferB] = useState<OfferData>({ ...defaultOffer, label: '新公司' });
  const [showCompare, setShowCompare] = useState(false);

  const resultA = useMemo(() => calculateOffer(offerA), [offerA]);
  const resultB = useMemo(() => calculateOffer(offerB), [offerB]);

  const diff = useMemo(() => {
    return {
      netMonthly: resultB.netMonthly - resultA.netMonthly,
      netAnnual: resultB.netAnnual - resultA.netAnnual,
      hourlyRate: resultB.effectiveHourlyRate - resultA.effectiveHourlyRate,
      totalComp: resultB.totalCompensation - resultA.totalCompensation,
      commuteCost: resultB.commuteCost - resultA.commuteCost,
      overtimeCost: resultB.overtimeCost - resultA.overtimeCost,
    };
  }, [resultA, resultB]);

  const pct = (v: number, base: number) => base === 0 ? 0 : ((v / base) * 100).toFixed(1);

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      <div className="max-w-lg mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">跳槽薪资对比</h1>
          <p className="text-sm text-gray-400 mt-1">填入两份 offer，看看值不值得跳</p>
        </div>

        {/* Tab switcher for mobile */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setShowCompare(false)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition ${
              !showCompare ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
            }`}
          >
            📝 填写信息
          </button>
          <button
            onClick={() => setShowCompare(true)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition ${
              showCompare ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
            }`}
          >
            📊 对比结果
          </button>
        </div>

        {!showCompare ? (
          /* Input mode */
          <div className="space-y-6">
            <div>
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">方案 A</div>
              <OfferForm data={offerA} onChange={setOfferA} color="blue" />
            </div>
            <div className="border-t border-gray-100 dark:border-gray-800" />
            <div>
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">方案 B</div>
              <OfferForm data={offerB} onChange={setOfferB} color="green" />
            </div>
            <Button className="w-full" onClick={() => setShowCompare(true)}>
              查看对比结果 →
            </Button>
          </div>
        ) : (
          /* Compare mode */
          <div className="space-y-6">
            {/* Diff summary */}
            <Card>
              <CardHeader>
                <CardTitle>💡 涨跌一览</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Row label="月实收" a={resultA.netMonthly} b={resultB.netMonthly} format={fmt} />
                <Row label="年实收" a={resultA.netAnnual} b={resultB.netAnnual} format={fmt} />
                <Row label="实际时薪" a={resultA.effectiveHourlyRate} b={resultB.effectiveHourlyRate} format={fmt} />
                <Row label="总薪酬包" a={resultA.totalCompensation} b={resultB.totalCompensation} format={fmt} />
                <Row label="通勤成本" a={resultA.commuteCost} b={resultB.commuteCost} format={fmt} invert />
                <Row label="加班成本" a={resultA.overtimeCost} b={resultB.overtimeCost} format={fmt} invert />
              </CardContent>
            </Card>

            {/* Verdict */}
            <div className={`p-4 rounded-xl text-center text-sm font-medium ${
              diff.totalComp > 0 ? 'bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400' :
              diff.totalComp < 0 ? 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400' :
              'bg-gray-50 text-gray-500'
            }`}>
              {diff.totalComp > 0 ? (
                <>年总薪酬包增加 <strong>{fmt(diff.totalComp)}</strong>（+{pct(diff.totalComp, resultA.totalCompensation)}%）</>
              ) : diff.totalComp < 0 ? (
                <>年总薪酬包减少 <strong>{fmt(Math.abs(diff.totalComp))}</strong>（{pct(diff.totalComp, resultA.totalCompensation)}%）</>
              ) : (
                '两个方案差不多，填点数据看看？'
              )}
            </div>

            {/* Detail panels */}
            <div>
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">{offerA.label || '方案 A'}</div>
              <ResultPanel result={resultA} label={offerA.label} />
            </div>
            <div>
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">{offerB.label || '方案 B'}</div>
              <ResultPanel result={resultB} label={offerB.label} />
            </div>

            <Button variant="outline" className="w-full" onClick={() => setShowCompare(false)}>
              ← 修改信息
            </Button>

            <p className="text-xs text-gray-300 dark:text-gray-600 text-center pb-4">
              计算为粗估，个税按年度汇总简化计算，实际以税务局为准
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, a, b, format, invert }: { label: string; a: number; b: number; format: (v: number) => string; invert?: boolean }) {
  const diff = b - a;
  const positive = invert ? diff < 0 : diff > 0;
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-gray-500 dark:text-gray-400 w-20 shrink-0">{label}</span>
      <span className="text-gray-400 text-xs">{format(a)}</span>
      <span className={`text-xs font-medium ${diff === 0 ? 'text-gray-400' : positive ? 'text-green-600' : 'text-red-500'}`}>
        {diff > 0 ? '+' : ''}{format(diff)}
      </span>
      <span className="text-gray-900 dark:text-gray-100 font-medium w-20 text-right">{format(b)}</span>
    </div>
  );
}
