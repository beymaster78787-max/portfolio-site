"use client";

import React, { useState, useMemo } from "react";
import { Calculator } from "lucide-react";
import { formatCurrency } from "@/lib/format";

export function EmiCalculator({ basePrice }: { basePrice: number }) {
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);

  const stats = useMemo(() => {
    const downPayment = (basePrice * downPaymentPct) / 100;
    const principal = Math.max(basePrice - downPayment, 0);
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;

    if (monthlyRate === 0 || months === 0) {
      return {
        emi: months > 0 ? principal / months : 0,
        principal,
        downPayment,
        totalInterest: 0,
      };
    }

    const factor = Math.pow(1 + monthlyRate, months);
    const emi = (principal * monthlyRate * factor) / (factor - 1);
    const totalPayable = emi * months;
    const totalInterest = Math.max(totalPayable - principal, 0);

    return { emi, principal, downPayment, totalInterest };
  }, [basePrice, downPaymentPct, interestRate, tenureYears]);

  const principalShare =
    stats.principal + stats.totalInterest > 0
      ? Math.round((stats.principal / (stats.principal + stats.totalInterest)) * 100)
      : 100;

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#C8923A]/15 text-[#A97624] flex items-center justify-center">
            <Calculator className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">EMI & Budget Planner</h3>
            <p className="text-[11px] text-slate-500">
              Based on selected price {formatCurrency(basePrice)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-slate-400 uppercase">Est. Monthly EMI</p>
          <p className="text-lg font-bold text-[#0F172A]">
            ₹{Math.round(stats.emi).toLocaleString("en-IN")}/mo
          </p>
        </div>
      </div>

      <div className="space-y-3 text-xs">
        <div>
          <div className="flex justify-between mb-1">
            <span className="text-slate-600">Down Payment ({downPaymentPct}%)</span>
            <span className="font-semibold text-slate-900">
              {formatCurrency(stats.downPayment)}
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={60}
            step={5}
            value={downPaymentPct}
            onChange={(e) => setDownPaymentPct(Number(e.target.value))}
            className="w-full accent-[#C8923A]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-slate-600">Interest Rate</span>
              <span className="font-semibold text-slate-900">{interestRate}%</span>
            </div>
            <input
              type="range"
              min={6.5}
              max={12}
              step={0.25}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="w-full accent-[#C8923A]"
            />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-slate-600">Loan Tenure</span>
              <span className="font-semibold text-slate-900">{tenureYears} yrs</span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="w-full accent-[#C8923A]"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5 pt-1">
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
          <div
            style={{ width: `${principalShare}%` }}
            className="bg-[#0F172A] h-full"
          />
          <div
            style={{ width: `${100 - principalShare}%` }}
            className="bg-[#C8923A] h-full"
          />
        </div>
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>Loan Principal: {formatCurrency(stats.principal)}</span>
          <span>Est. Interest: {formatCurrency(stats.totalInterest)}</span>
        </div>
      </div>
    </div>
  );
}
