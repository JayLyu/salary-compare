'use client';

import { useState, useMemo } from 'react';
import { Input, Button } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { OfferData, defaultOffer, calculateOffer, fmt, fmtW, CalculationResult } from '@/lib/calc';

type SectionId = 'salary' | 'insurance' | 'annual' | 'benefits' | 'leave' | 'other';

const SECTIONS: { id: SectionId; title: string }[] = [
  { id: 'salary', title: '月薪' },
  { id: 'insurance', title: '五险一金' },
  { id: 'annual', title: '年度收入' },
  { id: 'benefits', title: '补贴福利' },
  { id: 'leave', title: '假期' },
  { id: 'other', title: '其他' },
];

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs text-ink-muted">
        {label}
        {hint && <span className="text-ink-faint ml-1">{hint}</span>}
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
        {suffix && <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-ink-faint">{suffix}</span>}
      </div>
    </Field>
  );
}

function OfferForm({ data, onChange }: { data: OfferData; onChange: (d: OfferData) => void }) {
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
              <span className="text-ink-faint text-xs tabular-nums">{openSections.has(sec.id) ? '▾' : '▸'}</span>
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
                  <p className="text-xs text-ink-faint leading-relaxed">个人缴纳比例（常见：养老8% 医疗2% 失业0.5% 公积金7-12%）</p>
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
                  <label className="flex items-center gap-2 text-sm text-ink-muted">
                    <input
                      type="checkbox"
                      checked={data.flexibleWork}
                      onChange={e => u('flexibleWork', e.target.checked)}
                      className="size-3.5 rounded-[2px] border-line-strong text-ink accent-ink"
                    />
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
                      className="flex h-9 w-full rounded-[3px] border border-line-strong bg-surface-raised px-2.5 text-sm text-ink shadow-[inset_0_1px_0_rgba(55,53,47,0.03)] focus:border-ink-muted focus:outline-none focus:ring-1 focus:ring-ink-muted/25"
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
    <div
      className={`rounded-[3px] border px-3 py-3 ${
        highlight
          ? 'border-ink bg-ink text-white'
          : 'border-line bg-surface shadow-[inset_0_1px_0_rgba(55,53,47,0.03)]'
      }`}
    >
      <div className={`text-[11px] uppercase tracking-wide mb-1 ${highlight ? 'text-white/70' : 'text-ink-muted'}`}>{label}</div>
      <div className={`text-base font-semibold tabular-nums tracking-tight ${highlight ? '' : 'text-ink'}`}>{value}</div>
      {sub && <div className={`text-[11px] mt-1 ${highlight ? 'text-white/60' : 'text-ink-faint'}`}>{sub}</div>}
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
    <div className="min-h-screen bg-surface">
      <div className="max-w-lg mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-[1.65rem] font-semibold text-ink tracking-tight leading-tight">跳槽薪资对比</h1>
          <p className="text-sm text-ink-muted mt-2 leading-relaxed">填入两份 offer，看看值不值得跳</p>
        </div>

        {/* Tab switcher for mobile */}
        <div className="flex gap-1 p-0.5 mb-8 rounded-[3px] border border-line bg-surface-raised shadow-[0_1px_0_rgba(55,53,47,0.04)]">
          <button
            type="button"
            onClick={() => setShowCompare(false)}
            className={`flex-1 py-2 rounded-[2px] text-sm font-medium transition-colors ${
              !showCompare ? 'bg-ink text-white shadow-sm' : 'text-ink-muted hover:text-ink hover:bg-black/[0.04]'
            }`}
          >
            填写信息
          </button>
          <button
            type="button"
            onClick={() => setShowCompare(true)}
            className={`flex-1 py-2 rounded-[2px] text-sm font-medium transition-colors ${
              showCompare ? 'bg-ink text-white shadow-sm' : 'text-ink-muted hover:text-ink hover:bg-black/[0.04]'
            }`}
          >
            对比结果
          </button>
        </div>

        {!showCompare ? (
          /* Input mode */
          <div className="space-y-6">
            <div>
              <div className="text-[11px] font-medium text-ink-faint uppercase tracking-wider mb-2">方案 A</div>
              <OfferForm data={offerA} onChange={setOfferA} />
            </div>
            <div className="border-t border-line" />
            <div>
              <div className="text-[11px] font-medium text-ink-faint uppercase tracking-wider mb-2">方案 B</div>
              <OfferForm data={offerB} onChange={setOfferB} />
            </div>
            <Button className="w-full h-10 text-[13px]" onClick={() => setShowCompare(true)}>
              查看对比结果
            </Button>
          </div>
        ) : (
          /* Compare mode */
          <div className="space-y-6">
            {/* Diff summary */}
            <Card>
              <CardHeader>
                <CardTitle>涨跌一览</CardTitle>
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
            <div
              className={`rounded-[3px] border px-4 py-3 text-center text-sm leading-relaxed ${
                diff.totalComp > 0
                  ? 'border-ink bg-ink/[0.04] text-ink'
                  : diff.totalComp < 0
                    ? 'border-line-strong bg-surface-raised text-ink-muted'
                    : 'border-line bg-surface-raised text-ink-muted'
              }`}
            >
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
              <div className="text-[11px] font-medium text-ink-faint uppercase tracking-wider mb-2">{offerA.label || '方案 A'}</div>
              <ResultPanel result={resultA} label={offerA.label} />
            </div>
            <div>
              <div className="text-[11px] font-medium text-ink-faint uppercase tracking-wider mb-2">{offerB.label || '方案 B'}</div>
              <ResultPanel result={resultB} label={offerB.label} />
            </div>

            <Button variant="outline" className="w-full h-10 text-[13px]" onClick={() => setShowCompare(false)}>
              修改信息
            </Button>

            <p className="text-[11px] text-ink-faint text-center pb-4 leading-relaxed">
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
  const good = diff === 0 ? null : invert ? diff < 0 : diff > 0;
  return (
    <div className="flex items-center justify-between gap-2 text-[13px]">
      <span className="text-ink-muted w-[4.5rem] shrink-0">{label}</span>
      <span className="text-ink-faint text-xs tabular-nums shrink-0">{format(a)}</span>
      <span
        className={`text-xs font-medium tabular-nums shrink-0 min-w-[4.5rem] text-center ${
          diff === 0 ? 'text-ink-faint' : good ? 'text-ink' : 'text-ink-faint'
        }`}
      >
        {diff > 0 ? '+' : ''}
        {format(diff)}
      </span>
      <span className="text-ink font-medium w-[4.5rem] text-right tabular-nums shrink-0">{format(b)}</span>
    </div>
  );
}
