// 跳槽薪资对比计算逻辑

export interface OfferData {
  label: string;
  // 月薪
  baseSalary: number;           // 基本工资（税前月薪）
  performanceBonus: number;     // 绩效奖金（月）
  allowance: number;            // 补贴（餐补/交通/通讯等，月）
  
  // 五险一金（个人缴纳比例 %）
  pensionRate: number;          // 养老保险 %
  medicalRate: number;          // 医疗保险 %
  unemploymentRate: number;     // 失业保险 %
  housingFundRate: number;      // 公积金 %
  housingFundBase: number;      // 公积金基数（0=用月薪）
  
  // 年度
  annualBonus: number;          // 年终奖
  annualBonusMonths: number;    // 年终奖=几个月工资（与上面二选一）
  signingBonus: number;         // 签字费/入职奖金
  stockAnnual: number;          // 股票/期权 年均价值
  rsuAnnual: number;            // RSU 年均价值

  // 福利
  mealAllowance: number;        // 餐补（月）
  transportAllowance: number;   // 交通补贴（月）
  housingAllowance: number;     // 房补（月）
  phoneAllowance: number;       // 通讯补贴（月）
  
  // 假期
  annualLeave: number;          // 年假天数
  sickLeave: number;            // 病假天数
  flexibleWork: boolean;        // 弹性工作制
  
  // 其他
  commuteMinutes: number;       // 通勤时间（分钟/单程）
  overtimeFrequency: 'never' | 'rarely' | 'sometimes' | 'often' | 'always';
  workDaysPerWeek: number;      // 每周工作天数
  probationMonths: number;      // 试用期月数
  probationSalaryRate: number;  // 试用期薪资比例（如 0.8）

  // 个人补充
  socialInsuranceBase: number;  // 社保基数（0=用月薪）
  supplementaryHousingRate: number; // 补充公积金 %
  commercialInsurance: number;  // 商业保险（年）
  trainingBudget: number;       // 培训预算（年）
  gymAllowance: number;         // 健身/健康补贴（年）
  childCareAllowance: number;   // 育儿补贴（年）
  relocationAllowance: number;  // 搬迁补贴（一次性）
}

export const defaultOffer: OfferData = {
  label: '',
  baseSalary: 0,
  performanceBonus: 0,
  allowance: 0,
  pensionRate: 8,
  medicalRate: 2,
  unemploymentRate: 0.5,
  housingFundRate: 7,
  housingFundBase: 0,
  annualBonus: 0,
  annualBonusMonths: 0,
  signingBonus: 0,
  stockAnnual: 0,
  rsuAnnual: 0,
  mealAllowance: 0,
  transportAllowance: 0,
  housingAllowance: 0,
  phoneAllowance: 0,
  annualLeave: 10,
  sickLeave: 10,
  flexibleWork: false,
  commuteMinutes: 30,
  overtimeFrequency: 'sometimes',
  workDaysPerWeek: 5,
  probationMonths: 3,
  probationSalaryRate: 0.8,
  socialInsuranceBase: 0,
  supplementaryHousingRate: 0,
  commercialInsurance: 0,
  trainingBudget: 0,
  gymAllowance: 0,
  childCareAllowance: 0,
  relocationAllowance: 0,
};

export interface CalculationResult {
  // 月度
  grossMonthly: number;         // 税前月薪总额
  personalInsuranceMonthly: number; // 个人五险一金月缴
  taxableIncomeMonthly: number; // 应税月收入
  taxMonthly: number;           // 月个税（粗估）
  netMonthly: number;           // 税后月实收
  
  // 年度
  grossAnnual: number;          // 税前年薪总额
  netAnnual: number;            // 税后年实收（粗估）
  companyInsuranceAnnual: number; // 公司缴纳五险一金（年）
  
  // 公积金
  housingFundMonthly: number;   // 个人公积金月缴
  housingFundTotalMonthly: number; // 双边公积金月缴
  
  // 时薪
  effectiveHoursPerMonth: number;
  effectiveHourlyRate: number;  // 税后时薪
  
  // 福利估值
  welfareValue: number;         // 各项福利折合年价值
  totalCompensation: number;    // 总薪酬包（netAnnual + welfareValue）
  
  // 对比指标
  commuteCost: number;          // 通勤时间成本（按时薪折算，年）
  overtimeCost: number;         // 加班时间成本
  leaveValue: number;           // 额外假期价值
  
  // 试用期
  probationNetMonthly: number;  // 试用期税后月薪
}

// 简化个税计算（按月，不考虑累计预扣）
function estimateTax(taxableAnnual: number): number {
  if (taxableAnnual <= 0) return 0;
  const thresholds = [
    { limit: 36000, rate: 0.03, deduct: 0 },
    { limit: 144000, rate: 0.10, deduct: 2520 },
    { limit: 300000, rate: 0.20, deduct: 16920 },
    { limit: 420000, rate: 0.25, deduct: 31920 },
    { limit: 660000, rate: 0.30, deduct: 52920 },
    { limit: 960000, rate: 0.35, deduct: 85920 },
    { limit: Infinity, rate: 0.45, deduct: 181920 },
  ];
  for (const t of thresholds) {
    if (taxableAnnual <= t.limit) {
      return taxableAnnual * t.rate - t.deduct;
    }
  }
  return 0;
}

// 加班频率对应每月额外小时数
function overtimeHours(freq: OfferData['overtimeFrequency']): number {
  const map: Record<string, number> = {
    never: 0,
    rarely: 4,
    sometimes: 10,
    often: 20,
    always: 36,
  };
  return map[freq] || 0;
}

export function calculateOffer(offer: OfferData): CalculationResult {
  const monthlyBase = offer.baseSalary + offer.performanceBonus + offer.allowance;
  const siBase = offer.socialInsuranceBase || monthlyBase;
  const hfBase = offer.housingFundBase || monthlyBase;
  
  // 个人五险一金月缴
  const pension = siBase * (offer.pensionRate / 100);
  const medical = siBase * (offer.medicalRate / 100);
  const unemployment = siBase * (offer.unemploymentRate / 100);
  const housingFund = hfBase * (offer.housingFundRate / 100);
  const suppHousing = hfBase * (offer.supplementaryHousingRate / 100);
  const personalInsurance = pension + medical + unemployment + housingFund + suppHousing;
  
  // 公司五险一金（粗估，约个人2倍左右）
  const companyInsurance = personalInsurance * 2;
  
  // 月应税收入
  const taxableMonthly = monthlyBase - personalInsurance - 5000; // 起征点5000
  const taxableAnnual = taxableMonthly * 12;
  
  // 年终奖（取较大值：固定金额 or 月薪×月数）
  const annualBonus = Math.max(offer.annualBonus, monthlyBase * offer.annualBonusMonths);
  
  // 年终奖单独计税（简化）
  const annualBonusTax = annualBonus > 0 ? estimateTax(annualBonus) : 0;
  
  // 年度
  const grossAnnual = monthlyBase * 12 + annualBonus + offer.signingBonus + offer.stockAnnual + offer.rsuAnnual;
  const annualTax = estimateTax(Math.max(0, taxableAnnual)) + annualBonusTax;
  const netAnnual = grossAnnual - personalInsurance * 12 - annualTax;
  
  // 月度（摊平）
  const netMonthly = netAnnual / 12;
  
  // 试用期
  const probationGross = monthlyBase * offer.probationSalaryRate;
  const probationPersonalInsurance = personalInsurance; // 五险一金基数不变
  const probationTaxableMonthly = probationGross - probationPersonalInsurance - 5000;
  const probationTaxAnnual = probationTaxableMonthly * offer.probationMonths;
  const probationTaxTotal = estimateTax(Math.max(0, probationTaxAnnual));
  const probationNetMonthly = probationGross - probationPersonalInsurance - (probationTaxTotal / offer.probationMonths);
  
  // 公积金双边
  const housingFundTotal = housingFund * 2 + suppHousing * 2;
  
  // 时薪计算
  const standardHoursPerMonth = offer.workDaysPerWeek * 4.33 * 8;
  const otHoursPerMonth = overtimeHours(offer.overtimeFrequency);
  const effectiveHours = standardHoursPerMonth + otHoursPerMonth;
  const hourlyRate = netMonthly / effectiveHours;
  
  // 通勤成本（年：每天2趟 × 250天 × 时薪）
  const commuteHoursPerYear = (offer.commuteMinutes / 60) * 2 * (offer.workDaysPerWeek * 52);
  const commuteCost = commuteHoursPerYear * hourlyRate;
  
  // 加班成本（年）
  const overtimeHoursAnnual = otHoursPerMonth * 12;
  const overtimeCost = overtimeHoursAnnual * hourlyRate;
  
  // 假期价值（超出法定5天的部分 × 日薪）
  const dailyRate = netMonthly / 21.75;
  const leaveValue = Math.max(0, offer.annualLeave - 5) * dailyRate;
  
  // 福利估值
  const welfareValue = 
    (offer.mealAllowance + offer.transportAllowance + offer.housingAllowance + offer.phoneAllowance) * 12 +
    offer.commercialInsurance + offer.trainingBudget + offer.gymAllowance + offer.childCareAllowance +
    offer.relocationAllowance + housingFundTotal * 12; // 公积金双边都是你的钱
  
  const totalCompensation = netAnnual + welfareValue;
  
  return {
    grossMonthly: monthlyBase,
    personalInsuranceMonthly: personalInsurance,
    taxableIncomeMonthly: taxableMonthly,
    taxMonthly: annualTax / 12,
    netMonthly,
    grossAnnual,
    netAnnual,
    companyInsuranceAnnual: companyInsurance * 12,
    housingFundMonthly: housingFund + suppHousing,
    housingFundTotalMonthly: housingFundTotal,
    effectiveHoursPerMonth: effectiveHours,
    effectiveHourlyRate: hourlyRate,
    welfareValue,
    totalCompensation,
    commuteCost,
    overtimeCost,
    leaveValue,
    probationNetMonthly,
  };
}

export function fmt(v: number): string {
  return `¥${v.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function fmtW(v: number): string {
  return `${(v / 10000).toFixed(1)}万`;
}
