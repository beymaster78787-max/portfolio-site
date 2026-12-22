'use client';

import React, { useState } from 'react';
import { SizeChartRow } from '@/lib/types';
import { inchesToCm } from '@/lib/format';

export function InlineSizeTable({
  sizeChart,
  note,
}: {
  sizeChart: SizeChartRow[];
  note: string;
}) {
  const [unit, setUnit] = useState<'in' | 'cm'>('in');
  const val = (v: number) => (unit === 'in' ? `${v}"` : `${inchesToCm(v)} cm`);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-editorial text-2xl text-[#1F1D1B]">Body & Garment Length Chart</h2>
        <div className="inline-flex border border-[#E5E0D8] bg-[#F2EEE8]">
          <button
            type="button"
            onClick={() => setUnit('in')}
            className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.12em] ${
              unit === 'in' ? 'bg-[#8C4A32] text-[#FAF8F5]' : 'text-[#1F1D1B]'
            }`}
          >
            Inches
          </button>
          <button
            type="button"
            onClick={() => setUnit('cm')}
            className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.12em] ${
              unit === 'cm' ? 'bg-[#8C4A32] text-[#FAF8F5]' : 'text-[#1F1D1B]'
            }`}
          >
            CM
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border border-[#E5E0D8]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E0D8] bg-[#F2EEE8] text-[11px] uppercase tracking-[0.1em] text-[#6A635B]">
            <tr>
              <th className="px-4 py-3 font-medium">Size</th>
              <th className="px-4 py-3 font-medium">UK Ref</th>
              <th className="px-4 py-3 font-medium">Bust</th>
              <th className="px-4 py-3 font-medium">Natural Waist</th>
              <th className="px-4 py-3 font-medium">Low Hip</th>
              <th className="px-4 py-3 font-medium">Midi Length</th>
              <th className="px-4 py-3 font-medium">Maxi Length</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D8]">
            {sizeChart.map((r) => (
              <tr key={r.size}>
                <td className="px-4 py-3 font-medium text-[#1F1D1B]">{r.size}</td>
                <td className="px-4 py-3 text-[#6A635B]">{r.ukSize}</td>
                <td className="px-4 py-3">{val(r.bustIn)}</td>
                <td className="px-4 py-3">{val(r.waistIn)}</td>
                <td className="px-4 py-3">{val(r.hipIn)}</td>
                <td className="px-4 py-3">{val(r.midiLengthIn)}</td>
                <td className="px-4 py-3">{val(r.maxiLengthIn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-[#6A635B]">{note}</p>
    </div>
  );
}
