import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Flame } from 'lucide-react';
import { useLuxora } from '../context/LuxoraContext.tsx';
import { formatPrice } from '../data/i18n.ts';
import { toDateSafe } from '../data/orderWorkflow.ts';
import type { DiningOrder, MenuCategory, MenuItem } from '../types/luxora.ts';

interface TimeSlotDef {
  id: string;
  label: string;
  rangeLabel: string;
}

const TIME_SLOTS: TimeSlotDef[] = [
  { id: 'breakfast', label: 'Breakfast', rangeLabel: '06:00–10:30' },
  { id: 'mid_morning', label: 'Mid-Morning', rangeLabel: '10:30–12:00' },
  { id: 'lunch', label: 'Lunch', rangeLabel: '12:00–15:00' },
  { id: 'high_tea', label: 'High Tea', rangeLabel: '15:00–18:00' },
  { id: 'dinner', label: 'Dinner', rangeLabel: '18:00–21:30' },
  { id: 'late_night', label: 'Late Night', rangeLabel: '21:30–06:00' },
];

type CategoryFilter = 'all' | 'food' | 'beverages' | 'bakery_desserts';

function getTimeSlotId(date: Date | null): string {
  if (!date) return 'dinner';
  const mins = date.getHours() * 60 + date.getMinutes();
  if (mins >= 360 && mins < 630) return 'breakfast'; // 06:00 - 10:29
  if (mins >= 630 && mins < 720) return 'mid_morning'; // 10:30 - 11:59
  if (mins >= 720 && mins < 900) return 'lunch'; // 12:00 - 14:59
  if (mins >= 900 && mins < 1080) return 'high_tea'; // 15:00 - 17:59
  if (mins >= 1080 && mins < 1290) return 'dinner'; // 18:00 - 21:29
  return 'late_night'; // 21:30 - 05:59
}

function matchesCategoryFilter(category: MenuCategory | undefined, filter: CategoryFilter): boolean {
  if (filter === 'all' || !category) return true;
  if (filter === 'food') return category === 'food';
  if (filter === 'beverages') {
    return ['hot_drinks', 'cold_drinks', 'fresh_juices', 'mocktails', 'signature_beverages'].includes(
      category
    );
  }
  return ['short_eats', 'bakery', 'desserts'].includes(category);
}

interface HeatmapCellDatum {
  dishId: string;
  dishName: string;
  cuisine: string;
  slotId: string;
  slotLabel: string;
  slotRange: string;
  qty: number;
  orderCount: number;
  revenueLkr: number;
}

interface DishRowSummary {
  dishId: string;
  dishName: string;
  cuisine: string;
  totalQty: number;
  totalRevenueLkr: number;
}

interface PopularityHeatmapChartProps {
  orders: DiningOrder[];
  menuItems: MenuItem[];
}

export const PopularityHeatmapChart: React.FC<PopularityHeatmapChartProps> = ({
  orders,
  menuItems,
}) => {
  const { theme, currency, language } = useLuxora();
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [hoveredCell, setHoveredCell] = useState<{
    cell: HeatmapCellDatum;
    xPercent: number;
    yPercent: number;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const legendSvgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(820);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const nextWidth = Math.round(entries[0]?.contentRect.width || 820);
      if (nextWidth > 200) {
        setContainerWidth(nextWidth);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const heatmapModel = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const catalogById = new Map(menuItems.map((m) => [m.id, m]));

    // Aggregate quantities per (dishId, slotId)
    const rowMap = new Map<string, DishRowSummary>();
    const cellMap = new Map<string, HeatmapCellDatum>();
    const slotTotals = new Map<string, number>();

    for (const order of validOrders) {
      const orderDate = toDateSafe(order.createdAt) ?? toDateSafe(order.updatedAt);
      const slotId = getTimeSlotId(orderDate);
      const slotDef = TIME_SLOTS.find((s) => s.id === slotId) || TIME_SLOTS[4];
      const seenInOrder = new Set<string>();

      for (const item of order.items) {
        const matched = catalogById.get(item.dishId);
        if (!matchesCategoryFilter(matched?.category, categoryFilter)) continue;

        const dishName = matched?.name || item.name;
        const cuisine = matched?.cuisine || 'Culinary';

        const existingRow = rowMap.get(item.dishId) || {
          dishId: item.dishId,
          dishName,
          cuisine,
          totalQty: 0,
          totalRevenueLkr: 0,
        };
        existingRow.totalQty += item.quantity;
        existingRow.totalRevenueLkr += item.lineTotalLkr;
        rowMap.set(item.dishId, existingRow);

        slotTotals.set(slotId, (slotTotals.get(slotId) || 0) + item.quantity);

        const cellKey = `${item.dishId}::${slotId}`;
        const existingCell = cellMap.get(cellKey) || {
          dishId: item.dishId,
          dishName,
          cuisine,
          slotId,
          slotLabel: slotDef.label,
          slotRange: slotDef.rangeLabel,
          qty: 0,
          orderCount: 0,
          revenueLkr: 0,
        };
        existingCell.qty += item.quantity;
        existingCell.revenueLkr += item.lineTotalLkr;
        if (!seenInOrder.has(item.dishId)) {
          existingCell.orderCount += 1;
          seenInOrder.add(item.dishId);
        }
        cellMap.set(cellKey, existingCell);
      }
    }

    const hasLiveData = rowMap.size > 0;
    let rows: DishRowSummary[] = [];

    if (hasLiveData) {
      rows = Array.from(rowMap.values())
        .sort((a, b) => b.totalQty - a.totalQty || b.totalRevenueLkr - a.totalRevenueLkr)
        .slice(0, 9);
    } else {
      // Display top curated catalog dishes with 0 values so the D3 grid remains cleanly rendered before orders arrive
      rows = menuItems
        .filter((m) => matchesCategoryFilter(m.category, categoryFilter))
        .sort((a, b) => b.popularityScore - a.popularityScore)
        .slice(0, 7)
        .map((m) => ({
          dishId: m.id,
          dishName: m.name,
          cuisine: m.cuisine,
          totalQty: 0,
          totalRevenueLkr: 0,
        }));
    }

    const cells: HeatmapCellDatum[] = [];
    for (const row of rows) {
      for (const slot of TIME_SLOTS) {
        const found = cellMap.get(`${row.dishId}::${slot.id}`);
        cells.push(
          found || {
            dishId: row.dishId,
            dishName: row.dishName,
            cuisine: row.cuisine,
            slotId: slot.id,
            slotLabel: slot.label,
            slotRange: slot.rangeLabel,
            qty: 0,
            orderCount: 0,
            revenueLkr: 0,
          }
        );
      }
    }

    const maxCellQty = d3.max(cells, (c) => c.qty) || 0;
    const totalUnits = Array.from(rowMap.values()).reduce((s, r) => s + r.totalQty, 0);

    let peakSlot: { label: string; rangeLabel: string; qty: number } | null = null;
    for (const slot of TIME_SLOTS) {
      const q = slotTotals.get(slot.id) || 0;
      if (q > 0 && (!peakSlot || q > peakSlot.qty)) {
        peakSlot = { label: slot.label, rangeLabel: slot.rangeLabel, qty: q };
      }
    }

    return {
      hasLiveData,
      rows,
      cells,
      maxCellQty,
      totalUnits,
      peakSlot,
      topDish: hasLiveData ? rows[0] : null,
    };
  }, [orders, menuItems, categoryFilter]);

  // Render D3 SVG Heatmap
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const { rows, cells, maxCellQty } = heatmapModel;
    const isDark = theme === 'dark';

    const svgWidth = Math.max(660, containerWidth);
    const margin = {
      top: 52,
      right: 68,
      bottom: 22,
      left: Math.min(220, Math.max(155, Math.round(svgWidth * 0.25))),
    };
    const rowHeight = 42;
    const innerWidth = svgWidth - margin.left - margin.right;
    const innerHeight = Math.max(120, rows.length * rowHeight);
    const svgHeight = innerHeight + margin.top + margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svg
      .attr('viewBox', `0 0 ${svgWidth} ${svgHeight}`)
      .attr('width', '100%')
      .attr('height', svgHeight);

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleBand<string>()
      .domain(TIME_SLOTS.map((s) => s.id))
      .range([0, innerWidth])
      .padding(0.12);

    const yScale = d3
      .scaleBand<string>()
      .domain(rows.map((r) => r.dishId))
      .range([0, innerHeight])
      .padding(0.16);

    const domainMax = Math.max(1, maxCellQty);
    const colorInterpolator = isDark
      ? d3.interpolateRgbBasis(['#23211D', '#5E4B28', '#B8924C', '#E6C684'])
      : d3.interpolateRgbBasis(['#F5F0E6', '#E4D1AA', '#B58E46', '#7A5B21']);

    const colorScale = d3.scaleSequential(colorInterpolator).domain([0, domainMax]);

    const emptyCellFill = isDark ? '#1E1D1B' : '#F6F2EA';
    const cellBorderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(16,16,16,0.08)';
    const labelColor = isDark ? '#F8F5EF' : '#171717';
    const subLabelColor = isDark ? '#969086' : '#6B655C';
    const highlightStroke = isDark ? '#D6B779' : '#101010';

    // Top X-axis Time Slot Headers
    const xAxisGroup = g.append('g').attr('class', 'x-axis-headers');
    TIME_SLOTS.forEach((slot) => {
      const cx = (xScale(slot.id) ?? 0) + xScale.bandwidth() / 2;
      xAxisGroup
        .append('text')
        .attr('x', cx)
        .attr('y', -26)
        .attr('text-anchor', 'middle')
        .attr('fill', labelColor)
        .style('font-size', '11px')
        .style('font-weight', '600')
        .text(slot.label);

      xAxisGroup
        .append('text')
        .attr('x', cx)
        .attr('y', -11)
        .attr('text-anchor', 'middle')
        .attr('fill', subLabelColor)
        .style('font-size', '9.5px')
        .style('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
        .text(slot.rangeLabel);
    });

    // Right Total Header
    xAxisGroup
      .append('text')
      .attr('x', innerWidth + 34)
      .attr('y', -18)
      .attr('text-anchor', 'middle')
      .attr('fill', isDark ? '#D6B779' : '#9A7B3E')
      .style('font-size', '10px')
      .style('font-weight', '700')
      .style('letter-spacing', '0.08em')
      .text('TOTAL');

    // Left Y-axis Dish Labels + Right Row Totals
    const maxDishChars = margin.left > 190 ? 25 : 19;
    rows.forEach((row) => {
      const cy = (yScale(row.dishId) ?? 0) + yScale.bandwidth() / 2;
      const truncated =
        row.dishName.length > maxDishChars
          ? `${row.dishName.slice(0, maxDishChars - 1)}…`
          : row.dishName;

      g.append('text')
        .attr('x', -12)
        .attr('y', cy - 2)
        .attr('text-anchor', 'end')
        .attr('fill', labelColor)
        .style('font-size', '11.5px')
        .style('font-weight', '500')
        .text(truncated);

      g.append('text')
        .attr('x', -12)
        .attr('y', cy + 11)
        .attr('text-anchor', 'end')
        .attr('fill', subLabelColor)
        .style('font-size', '9.5px')
        .text(row.cuisine);

      g.append('text')
        .attr('x', innerWidth + 34)
        .attr('y', cy + 4)
        .attr('text-anchor', 'middle')
        .attr('fill', row.totalQty > 0 ? (isDark ? '#D6B779' : '#9A7B3E') : subLabelColor)
        .style('font-size', '11.5px')
        .style('font-weight', '600')
        .style('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
        .text(String(row.totalQty));
    });

    // Heatmap Cells
    const cellGroups = g
      .selectAll<SVGGElement, HeatmapCellDatum>('g.heatmap-cell')
      .data(cells, (d) => `${d.dishId}::${d.slotId}`)
      .join('g')
      .attr('class', 'heatmap-cell')
      .attr(
        'transform',
        (d) => `translate(${xScale(d.slotId) ?? 0}, ${yScale(d.dishId) ?? 0})`
      )
      .style('cursor', 'pointer')
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr(
        'aria-label',
        (d) => `${d.dishName}, ${d.slotLabel} (${d.slotRange}): ${d.qty} ordered`
      );

    const rects = cellGroups
      .append('rect')
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('rx', 6)
      .attr('ry', 6)
      .attr('stroke', cellBorderColor)
      .attr('stroke-width', 1)
      .attr('fill', emptyCellFill)
      .attr('opacity', 0.35);

    rects
      .transition()
      .duration(360)
      .attr('opacity', 1)
      .attr('fill', (d) => (d.qty === 0 ? emptyCellFill : colorScale(d.qty)));

    // Cell Numeric Values
    cellGroups
      .append('text')
      .attr('x', xScale.bandwidth() / 2)
      .attr('y', yScale.bandwidth() / 2 + 4)
      .attr('text-anchor', 'middle')
      .style('font-size', '11px')
      .style('font-weight', (d) => (d.qty > 0 ? '700' : '400'))
      .style('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
      .style('pointer-events', 'none')
      .attr('fill', (d) => {
        if (d.qty === 0) return isDark ? 'rgba(255,255,255,0.22)' : 'rgba(16,16,16,0.25)';
        const ratio = d.qty / domainMax;
        if (isDark) {
          return ratio >= 0.45 ? '#101010' : '#F8F5EF';
        }
        return ratio >= 0.55 ? '#F8F5EF' : '#171717';
      })
      .text((d) => (d.qty > 0 ? String(d.qty) : '0'));

    const handleActivate = (d: HeatmapCellDatum, rectNode: SVGRectElement) => {
      rects
        .attr('stroke', cellBorderColor)
        .attr('stroke-width', 1);
      d3.select(rectNode)
        .attr('stroke', highlightStroke)
        .attr('stroke-width', 2);

      const cx = margin.left + (xScale(d.slotId) ?? 0) + xScale.bandwidth() / 2;
      const cy = margin.top + (yScale(d.dishId) ?? 0);
      setHoveredCell({
        cell: d,
        xPercent: Math.min(82, Math.max(18, (cx / svgWidth) * 100)),
        yPercent: (cy / svgHeight) * 100,
      });
    };

    cellGroups
      .on('mouseenter', function (_event, d) {
        const rectNode = this.querySelector('rect');
        if (rectNode) handleActivate(d, rectNode);
      })
      .on('focus', function (_event, d) {
        const rectNode = this.querySelector('rect');
        if (rectNode) handleActivate(d, rectNode);
      })
      .on('mouseleave', () => {
        rects.attr('stroke', cellBorderColor).attr('stroke-width', 1);
        setHoveredCell(null);
      })
      .on('blur', () => {
        rects.attr('stroke', cellBorderColor).attr('stroke-width', 1);
        setHoveredCell(null);
      });
  }, [heatmapModel, theme, containerWidth]);

  // Render D3 Continuous Intensity Legend
  useEffect(() => {
    const legendEl = legendSvgRef.current;
    if (!legendEl) return;

    const isDark = theme === 'dark';
    const width = 180;
    const height = 26;
    const barWidth = 140;
    const barX = 18;

    const svg = d3.select(legendEl);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('width', width).attr('height', height);

    const defs = svg.append('defs');
    const gradId = `luxora-heatmap-grad-${isDark ? 'dark' : 'light'}`;
    const grad = defs
      .append('linearGradient')
      .attr('id', gradId)
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');

    const stops = isDark
      ? [
          { offset: '0%', color: '#1E1D1B' },
          { offset: '35%', color: '#5E4B28' },
          { offset: '70%', color: '#B8924C' },
          { offset: '100%', color: '#E6C684' },
        ]
      : [
          { offset: '0%', color: '#F6F2EA' },
          { offset: '35%', color: '#E4D1AA' },
          { offset: '70%', color: '#B58E46' },
          { offset: '100%', color: '#7A5B21' },
        ];

    stops.forEach((s) => {
      grad.append('stop').attr('offset', s.offset).attr('stop-color', s.color);
    });

    const textFill = isDark ? '#969086' : '#6B655C';

    svg
      .append('text')
      .attr('x', 0)
      .attr('y', 11)
      .attr('fill', textFill)
      .style('font-size', '9.5px')
      .style('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
      .text('0');

    svg
      .append('rect')
      .attr('x', barX)
      .attr('y', 3)
      .attr('width', barWidth)
      .attr('height', 9)
      .attr('rx', 4)
      .attr('fill', `url(#${gradId})`)
      .attr('stroke', isDark ? 'rgba(255,255,255,0.12)' : 'rgba(16,16,16,0.12)')
      .attr('stroke-width', 0.8);

    svg
      .append('text')
      .attr('x', barX + barWidth + 6)
      .attr('y', 11)
      .attr('fill', textFill)
      .style('font-size', '9.5px')
      .style('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
      .text(String(Math.max(1, heatmapModel.maxCellQty)));
  }, [theme, heatmapModel.maxCellQty]);

  return (
    <section
      aria-labelledby="popularity-heatmap-heading"
      className="p-6 rounded-xl bg-white dark:bg-[#171717] border border-black/10 dark:border-white/10 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#D6B779] mb-1">
            <Flame className="w-3.5 h-3.5" />
            <span>D3 Time-Slot Demand Matrix</span>
          </div>
          <h2 id="popularity-heatmap-heading" className="font-display text-2xl font-semibold">
            Menu Popularity Heatmap
          </h2>
          <p className="text-xs text-[#6B655C] dark:text-[#969086] mt-0.5">
            {heatmapModel.hasLiveData
              ? 'Frequency of ordered menu selections across hotel service windows based on stored non-cancelled orders.'
              : '0 recorded orders in this timeframe — matrix is live-bound and illuminates automatically as guest orders arrive.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Courses' },
              { id: 'food', label: 'Mains & Food' },
              { id: 'beverages', label: 'Beverages' },
              { id: 'bakery_desserts', label: 'Bakery & Desserts' },
            ] as Array<{ id: CategoryFilter; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setCategoryFilter(f.id)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                categoryFilter === f.id
                  ? 'bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010]'
                  : 'bg-[#F8F5EF] dark:bg-[#101010] border border-black/10 dark:border-white/10 text-[#4F4A43] dark:text-[#CFC8BC] hover:border-[#9A7B3E]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Peak Telemetry Summary + Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 px-4 rounded-xl bg-[#F8F5EF] dark:bg-[#101010] border border-black/8 dark:border-white/8 text-xs">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
          <div>
            <span className="text-[#6B655C] dark:text-[#969086]">Units Plotted: </span>
            <span className="font-mono-num font-semibold text-[#171717] dark:text-[#F8F5EF]">
              {heatmapModel.totalUnits}
            </span>
          </div>
          <div>
            <span className="text-[#6B655C] dark:text-[#969086]">Peak Slot: </span>
            <span className="font-medium text-[#9A7B3E] dark:text-[#D6B779]">
              {heatmapModel.peakSlot
                ? `${heatmapModel.peakSlot.label} (${heatmapModel.peakSlot.qty} units)`
                : 'Awaiting orders'}
            </span>
          </div>
          {heatmapModel.topDish && (
            <div>
              <span className="text-[#6B655C] dark:text-[#969086]">Top Dish: </span>
              <span className="font-medium text-[#171717] dark:text-[#F8F5EF]">
                {heatmapModel.topDish.dishName}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-[#6B655C] dark:text-[#969086]">Order Frequency:</span>
          <svg ref={legendSvgRef} aria-label="Heatmap color scale legend" className="overflow-visible" />
        </div>
      </div>

      {/* Responsive D3 SVG Heatmap Container */}
      <div ref={containerRef} className="relative w-full overflow-x-auto no-scrollbar">
        <div className="min-w-[660px] relative">
          <svg
            ref={svgRef}
            role="img"
            aria-label="D3 popularity heatmap of menu items ordered across service time slots"
            className="block w-full select-none"
          />

          {hoveredCell && (
            <div
              role="status"
              style={{
                left: `${hoveredCell.xPercent}%`,
                top: `${Math.max(4, hoveredCell.yPercent - 2)}%`,
                transform: 'translate(-50%, -100%)',
              }}
              className="pointer-events-none absolute z-20 w-60 p-3 rounded-xl bg-[#101010] text-[#F8F5EF] dark:bg-[#F8F5EF] dark:text-[#101010] shadow-xl border border-[#D6B779]/40 text-xs space-y-1"
            >
              <p className="font-semibold truncate">{hoveredCell.cell.dishName}</p>
              <p className="text-[11px] opacity-80">
                {hoveredCell.cell.slotLabel} ·{' '}
                <span className="font-mono-num">{hoveredCell.cell.slotRange}</span>
              </p>
              <div className="pt-1 border-t border-white/15 dark:border-black/15 flex items-center justify-between font-mono-num">
                <span>
                  {hoveredCell.cell.qty} unit{hoveredCell.cell.qty === 1 ? '' : 's'} (
                  {hoveredCell.cell.orderCount} order{hoveredCell.cell.orderCount === 1 ? '' : 's'})
                </span>
                <span className="text-[#D6B779] dark:text-[#9A7B3E] font-semibold">
                  {formatPrice(hoveredCell.cell.revenueLkr, currency, language)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
