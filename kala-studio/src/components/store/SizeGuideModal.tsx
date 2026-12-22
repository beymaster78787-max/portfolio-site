'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { SizeChartRow } from '@/lib/types';
import { inchesToCm } from '@/lib/format';

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  sizeChart: SizeChartRow[];
  sizeGuideNote: string;
}

export function SizeGuideModal({
  open,
  onClose,
  sizeChart,
  sizeGuideNote,
}: SizeGuideModalProps) {
  const [unit, setUnit] = useState<'in' | 'cm'>('in');

  if (!open) return null;

  const val = (inches: number) => (unit === 'in' ? `${inches}"` : `${inchesToCm(inches)} cm`);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close size guide"
        onClick={onClose}
        className="fixed inset-0 bg-[#1F1D1B]/40"
      />
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#E5E0D8] bg-[#FAF8F5] p-6 sm:p-8 overflow-y-auto">
        <div className="flex items-start justify-between border-b border-[#E5E0D8] pb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#6A635B]">
              Kala Studio Pattern Block
            </p>
            <h3 className="font-editorial text-3xl text-[#1F1D1B]">Size & Fit Guide</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#1F1D1B] hover:text-[#8C4A32]"
          >
            <X className="h-5 w-5 stroke-[1.5]" />
          </button>
        </div>

        {/* Unit Toggle */}
        <div className="mt-5 flex items-center justify-between">
          <span className="text-xs text-[#6A635B]">Body & Garment Length Chart</span>
          <div className="inline-flex border border-[#E5E0D8] bg-[#F2EEE8]">
            <button
              type="button"
              onClick={() => setUnit('in')}
              className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.12em] transition-colors ${
                unit === 'in'
                  ? 'bg-[#8C4A32] text-[#FAF8F5]'
                  : 'text-[#1F1D1B] hover:bg-[#FAF8F5]'
              }`}
            >
              Inches
            </button>
            <button
              type="button"
              onClick={() => setUnit('cm')}
              className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.12em] transition-colors ${
                unit === 'cm'
                  ? 'bg-[#8C4A32] text-[#FAF8F5]'
                  : 'text-[#1F1D1B] hover:bg-[#FAF8F5]'
              }`}
            >
              CM
            </button>
          </div>
        </div>

        {/* Chart Table */}
        <div className="mt-4 overflow-x-auto border border-[#E5E0D8]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E0D8] bg-[#F2EEE8] text-[11px] uppercase tracking-[0.1em] text-[#6A635B]">
              <tr>
                <th className="px-3.5 py-3 font-medium">Size</th>
                <th className="px-3.5 py-3 font-medium">Ref</th>
                <th className="px-3.5 py-3 font-medium">Bust</th>
                <th className="px-3.5 py-3 font-medium">Waist</th>
                <th className="px-3.5 py-3 font-medium">Hip</th>
                <th className="px-3.5 py-3 font-medium">Midi Len</th>
                <th className="px-3.5 py-3 font-medium">Maxi Len</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]">
              {sizeChart.map((row) => (
                <tr key={row.size} className="hover:bg-[#F2EEE8]/50">
                  <td className="px-3.5 py-3 font-medium text-[#1F1D1B]">{row.size}</td>
                  <td className="px-3.5 py-3 text-[#6A635B]">{row.ukSize}</td>
                  <td className="px-3.5 py-3">{val(row.bustIn)}</td>
                  <td className="px-3.5 py-3">{val(row.waistIn)}</td>
                  <td className="px-3.5 py-3">{val(row.hipIn)}</td>
                  <td className="px-3.5 py-3">{val(row.midiLengthIn)}</td>
                  <td className="px-3.5 py-3">{val(row.maxiLengthIn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#6A635B]">{sizeGuideNote}</p>

        <div className="mt-6 border-t border-[#E5E0D8] pt-5 space-y-3 text-xs">
          <p className="font-medium uppercase tracking-[0.14em] text-[#1F1D1B]">
            How to Measure Yourself
          </p>
          <p className="text-[#6A635B] leading-relaxed">
            <strong className="text-[#1F1D1B]">Bust:</strong> Measure around the fullest part of your
            chest keeping the tape level under the arms without pulling tight.
          </p>
          <p className="text-[#6A635B] leading-relaxed">
            <strong className="text-[#1F1D1B]">Natural Waist:</strong> Measure at the narrowest crease
            above your navel.
          </p>
          <p className="text-[#6A635B] leading-relaxed">
            <strong className="text-[#1F1D1B]">Low Hip:</strong> Stand with heels together and measure
            around the widest curve (roughly 8&quot; below waist).
          </p>
        </div>
      </div>
    </div>
  );
}
