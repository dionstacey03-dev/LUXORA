import React, { useEffect, useMemo, useState } from 'react';
import { Compass, Eye, Sparkles, Volume2 } from 'lucide-react';
import { useLuxora } from '../context/LuxoraContext.tsx';
import {
  computeZoneAvailability,
  FLOOR_ZONES,
  type FloorZoneDefinition,
  type TableMarker,
  type ZoneAvailabilityStatus,
} from '../data/floorPlanZones.ts';
import type { FloorOccupancy, SeatingPreference } from '../types/luxora.ts';

interface DiningFloorMapProps {
  date: string;
  timeSlot: string;
  guestsCount: number;
  selectedZone: SeatingPreference;
  onSelectZone: (zone: SeatingPreference) => void;
}

function renderTableChairs(table: TableMarker, strokeColor: string, chairFill: string) {
  if (table.shape === 'round') {
    const r = table.r || 15;
    const offsets = [
      { x: 0, y: -(r + 5) },
      { x: r + 5, y: 0 },
      { x: 0, y: r + 5 },
      { x: -(r + 5), y: 0 },
    ];
    return offsets.map((o, idx) => (
      <circle
        key={idx}
        cx={table.cx + o.x}
        cy={table.cy + o.y}
        r={2.5}
        fill={chairFill}
        stroke={strokeColor}
        strokeWidth={0.75}
      />
    ));
  }

  if (table.shape === 'booth') {
    const w = table.w || 42;
    const h = table.h || 28;
    return (
      <path
        d={`M ${table.cx - w / 2 - 4} ${table.cy + h / 2 + 2} A ${w / 2 + 4} ${h / 2 + 6} 0 0 1 ${table.cx + w / 2 + 4} ${table.cy + h / 2 + 2}`}
        fill="none"
        stroke={strokeColor}
        strokeWidth={2.5}
        strokeLinecap="round"
        opacity={0.75}
      />
    );
  }

  const w = table.w || 40;
  const h = table.h || 26;
  const chairSpots = [
    { x: table.cx - w / 4, y: table.cy - h / 2 - 5 },
    { x: table.cx + w / 4, y: table.cy - h / 2 - 5 },
    { x: table.cx - w / 4, y: table.cy + h / 2 + 5 },
    { x: table.cx + w / 4, y: table.cy + h / 2 + 5 },
  ];
  return chairSpots.map((c, idx) => (
    <circle
      key={idx}
      cx={c.x}
      cy={c.y}
      r={2.5}
      fill={chairFill}
      stroke={strokeColor}
      strokeWidth={0.75}
    />
  ));
}

export const DiningFloorMap: React.FC<DiningFloorMapProps> = ({
  date,
  timeSlot,
  guestsCount,
  selectedZone,
  onSelectZone,
}) => {
  const { theme, reservations } = useLuxora();
  const [occupancyDocs, setOccupancyDocs] = useState<FloorOccupancy[]>([]);
  const [liveSyncedAt, setLiveSyncedAt] = useState<Date | null>(null);
  const [hoveredZone, setHoveredZone] = useState<SeatingPreference | null>(null);

  const isDark = theme === 'dark';

  // Poll the anonymous occupancy endpoint; guest contact data never reaches this view.
  useEffect(() => {
    if (!date) return;
    let active = true;
    async function loadOccupancy() {
      try {
        const response = await fetch('/api/reservations/occupancy?date=' + encodeURIComponent(date), {
          credentials: 'include',
        });
        if (!response.ok) throw new Error('Unable to load floor availability.');
        const data = await response.json();
        if (active) {
          setOccupancyDocs(data.occupancy || []);
          setLiveSyncedAt(new Date());
        }
      } catch (error) {
        console.warn('Floor occupancy refresh skipped:', error);
        if (active) setLiveSyncedAt(new Date());
      }
    }
    loadOccupancy();
    const timer = window.setInterval(loadOccupancy, 20_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [date]);

  const availabilityByZone = useMemo(
    () => computeZoneAvailability(occupancyDocs, reservations, date, timeSlot, guestsCount),
    [occupancyDocs, reservations, date, timeSlot, guestsCount]
  );

  const activeInfo = availabilityByZone.get(selectedZone) || availabilityByZone.get('main_dining')!;

  const handleZonePick = (zoneStatus: ZoneAvailabilityStatus) => {
    onSelectZone(zoneStatus.zone.id);
  };

  const getZonePalette = (status: ZoneAvailabilityStatus, isSelected: boolean, isHover: boolean) => {
    const unavailable =
      status.availabilityState === 'full' || status.availabilityState === 'party_too_large';

    if (isSelected) {
      return {
        fill: isDark ? 'rgba(214, 183, 121, 0.16)' : 'rgba(154, 123, 62, 0.14)',
        stroke: isDark ? '#D6B779' : '#9A7B3E',
        strokeWidth: 2,
        dotColor:
          status.availabilityState === 'limited'
            ? '#F59E0B'
            : unavailable
              ? '#EF4444'
              : '#10B981',
      };
    }

    if (unavailable) {
      return {
        fill: isDark ? 'rgba(255, 255, 255, 0.025)' : 'rgba(16, 16, 16, 0.035)',
        stroke: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(16, 16, 16, 0.14)',
        strokeWidth: 1,
        dotColor: '#EF4444',
      };
    }

    if (isHover) {
      return {
        fill: isDark ? 'rgba(214, 183, 121, 0.09)' : 'rgba(154, 123, 62, 0.08)',
        stroke: isDark ? 'rgba(214, 183, 121, 0.65)' : 'rgba(154, 123, 62, 0.7)',
        strokeWidth: 1.5,
        dotColor: status.availabilityState === 'limited' ? '#F59E0B' : '#10B981',
      };
    }

    return {
      fill: isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(255, 255, 255, 0.85)',
      stroke: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(16, 16, 16, 0.16)',
      strokeWidth: 1.1,
      dotColor: status.availabilityState === 'limited' ? '#F59E0B' : '#10B981',
    };
  };

  const renderZone = (zone: FloorZoneDefinition) => {
    const status = availabilityByZone.get(zone.id)!;
    const isSelected = selectedZone === zone.id;
    const isHover = hoveredZone === zone.id;
    const palette = getZonePalette(status, isSelected, isHover);
    const unavailable =
      status.availabilityState === 'full' || status.availabilityState === 'party_too_large';

    const statusBadgeText =
      status.availabilityState === 'party_too_large'
        ? `Max ${zone.maxPartySize} guests`
        : status.availabilityState === 'full'
          ? 'Fully Booked'
          : status.availabilityState === 'limited'
            ? `1 of ${zone.totalTables} left`
            : `${status.availableTables}/${zone.totalTables} open`;

    return (
      <g
        key={zone.id}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        aria-label={`${zone.label}: ${statusBadgeText}`}
        onClick={() => handleZonePick(status)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleZonePick(status);
          }
        }}
        onMouseEnter={() => setHoveredZone(zone.id)}
        onMouseLeave={() => setHoveredZone(null)}
        style={{ cursor: 'pointer', outline: 'none' }}
      >
        <rect
          x={zone.region.x}
          y={zone.region.y}
          width={zone.region.width}
          height={zone.region.height}
          rx={zone.region.rx}
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth={palette.strokeWidth}
          strokeDasharray={unavailable ? '4 4' : undefined}
        />

        {/* Zone Header Label inside blueprint box */}
        <text
          x={zone.region.x + 12}
          y={zone.region.y + 18}
          fill={isSelected ? (isDark ? '#D6B779' : '#9A7B3E') : isDark ? '#F8F5EF' : '#171717'}
          style={{
            fontSize: '10.5px',
            fontWeight: isSelected ? 700 : 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          {zone.shortLabel}
        </text>

        {/* Live Availability Dot + Count */}
        <circle
          cx={zone.region.x + zone.region.width - 14}
          cy={zone.region.y + 14}
          r={3.5}
          fill={palette.dotColor}
        />
        <text
          x={zone.region.x + zone.region.width - 23}
          y={zone.region.y + 17.5}
          textAnchor="end"
          fill={isDark ? '#CFC8BC' : '#4F4A43'}
          style={{
            fontSize: '9.5px',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontWeight: 500,
          }}
        >
          {statusBadgeText}
        </text>

        {/* Decorative Grand Chandelier motif in Main Salon */}
        {zone.id === 'main_dining' && (
          <g opacity={isSelected ? 0.45 : 0.2}>
            <circle
              cx={347}
              cy={217}
              r={26}
              fill="none"
              stroke={isDark ? '#D6B779' : '#9A7B3E'}
              strokeWidth={0.8}
              strokeDasharray="2 3"
            />
            <circle
              cx={347}
              cy={217}
              r={10}
              fill="none"
              stroke={isDark ? '#D6B779' : '#9A7B3E'}
              strokeWidth={0.8}
            />
          </g>
        )}

        {/* Individual Table Blueprint Markers */}
        {zone.tables.map((table, idx) => {
          const isOccupied = idx < status.bookedTables;
          const tableFill = isOccupied
            ? isDark
              ? 'rgba(239, 68, 68, 0.22)'
              : 'rgba(220, 38, 38, 0.15)'
            : isSelected
              ? isDark
                ? 'rgba(214, 183, 121, 0.28)'
                : 'rgba(154, 123, 62, 0.22)'
              : isDark
                ? '#1F1E1B'
                : '#FFFFFF';

          const tableStroke = isOccupied
            ? isDark
              ? 'rgba(248, 113, 113, 0.55)'
              : 'rgba(185, 28, 28, 0.45)'
            : isSelected
              ? isDark
                ? '#D6B779'
                : '#9A7B3E'
              : isDark
                ? 'rgba(255,255,255,0.28)'
                : 'rgba(16,16,16,0.28)';

          const chairFill = isDark ? '#171717' : '#F8F5EF';

          return (
            <g key={table.id} opacity={status.partyExceedsLimit ? 0.45 : 1}>
              {renderTableChairs(table, tableStroke, chairFill)}
              {table.shape === 'round' ? (
                <circle
                  cx={table.cx}
                  cy={table.cy}
                  r={table.r || 15}
                  fill={tableFill}
                  stroke={tableStroke}
                  strokeWidth={1.25}
                />
              ) : (
                <rect
                  x={table.cx - (table.w || 40) / 2}
                  y={table.cy - (table.h || 26) / 2}
                  width={table.w || 40}
                  height={table.h || 26}
                  rx={table.shape === 'booth' ? 8 : 5}
                  fill={tableFill}
                  stroke={tableStroke}
                  strokeWidth={1.25}
                />
              )}
              <text
                x={table.cx}
                y={table.cy + 3.5}
                textAnchor="middle"
                fill={
                  isOccupied
                    ? isDark
                      ? '#FCA5A5'
                      : '#B91C1C'
                    : isSelected
                      ? isDark
                        ? '#F8F5EF'
                        : '#101010'
                      : isDark
                        ? '#CFC8BC'
                        : '#4F4A43'
                }
                style={{
                  fontSize: '8.5px',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  fontWeight: 600,
                }}
              >
                {isOccupied ? 'RSV' : table.id}
              </text>
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-[#F8F5EF] dark:bg-[#101010] p-4 sm:p-5 space-y-4">
      {/* Header & Live Sync Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#D6B779] font-medium flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>Level 28 Interactive Floor Plan</span>
          </p>
          <p className="text-xs text-[#6B655C] dark:text-[#969086] mt-0.5">
            Select a dining zone on the map to preview real-time seating availability for{' '}
            <span className="font-mono-num text-[#171717] dark:text-[#F8F5EF]">
              {date} · {timeSlot}
            </span>
            .
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-num text-[#6B655C] dark:text-[#CFC8BC] shrink-0">
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rounded-full ${
              liveSyncedAt ? 'bg-emerald-500 animate-pulse' : 'bg-[#9A7B3E]'
            }`}
          />
          <span>{liveSyncedAt ? 'Live Slot Availability' : 'Syncing floor...'}</span>
        </div>
      </div>

      {/* SVG Architectural Blueprint */}
      <div className="w-full overflow-x-auto no-scrollbar rounded-lg border border-black/8 dark:border-white/8 bg-white dark:bg-[#141414] p-2">
        <svg
          viewBox="0 0 760 432"
          role="group"
          aria-label="LUXORA Level 28 Dining Room Floor Map"
          className="w-full min-w-[580px] h-auto select-none"
        >
          {/* Architectural Outer Framing */}
          <rect
            x={8}
            y={8}
            width={744}
            height={416}
            rx={16}
            fill={isDark ? '#141414' : '#FCFBF8'}
            stroke={isDark ? 'rgba(214,183,121,0.2)' : 'rgba(154,123,62,0.22)'}
            strokeWidth={1.2}
          />

          {/* North Facade: Indian Ocean Panoramic Glass */}
          <path
            d="M 24 26 Q 140 18 260 26 T 496 26 T 736 26"
            fill="none"
            stroke={isDark ? 'rgba(214,183,121,0.38)' : 'rgba(154,123,62,0.4)'}
            strokeWidth={1.2}
          />
          <text
            x={260}
            y={22}
            textAnchor="middle"
            fill={isDark ? '#D6B779' : '#9A7B3E'}
            style={{ fontSize: '9px', fontWeight: 600, letterSpacing: '0.2em' }}
          >
            INDIAN OCEAN HORIZON · PANORAMIC GLASS FACADE
          </text>

          {/* East Terrace Balustrade Label */}
          <text
            x={626}
            y={22}
            textAnchor="middle"
            fill={isDark ? '#969086' : '#6B655C'}
            style={{ fontSize: '8.5px', fontWeight: 600, letterSpacing: '0.14em' }}
          >
            GALLE FACE SKYLINE
          </text>

          {/* Culinary Pass Indicator */}
          <text
            x={103}
            y={139}
            textAnchor="middle"
            fill={isDark ? '#969086' : '#6B655C'}
            style={{ fontSize: '8px', letterSpacing: '0.14em' }}
          >
            OPEN CULINARY PASS
          </text>

          {/* South Reception / Maître D' Desk */}
          <rect
            x={330}
            y={334}
            width={166}
            height={68}
            rx={10}
            fill={isDark ? 'rgba(255,255,255,0.02)' : 'rgba(16,16,16,0.02)'}
            stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(16,16,16,0.1)'}
            strokeDasharray="3 3"
          />
          <text
            x={413}
            y={364}
            textAnchor="middle"
            fill={isDark ? '#969086' : '#6B655C'}
            style={{ fontSize: '9px', fontWeight: 600, letterSpacing: '0.12em' }}
          >
            MAÎTRE D&apos; DESK
          </text>
          <text
            x={413}
            y={380}
            textAnchor="middle"
            fill={isDark ? '#6B655C' : '#969086'}
            style={{ fontSize: '8px', letterSpacing: '0.1em' }}
          >
            PRIVATE ELEVATOR ARRIVAL
          </text>

          {/* Render All 6 Interactive Dining Zones */}
          {FLOOR_ZONES.map((zone) => renderZone(zone))}
        </svg>
      </div>

      {/* Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#6B655C] dark:text-[#969086]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm border-2 border-[#9A7B3E] dark:border-[#D6B779] bg-[#9A7B3E]/20 dark:bg-[#D6B779]/25" />
            <span>Selected Zone</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Available</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Last Table</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span>Full / Reserved (RSV)</span>
          </span>
        </div>
        <span className="font-mono-num">Party of {guestsCount}</span>
      </div>

      {/* Selected Zone Architectural Inspector Card */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#171717] border border-[#9A7B3E]/30 dark:border-[#D6B779]/30 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7B3E] dark:text-[#D6B779] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Selected Seating Sanctuary</span>
            </p>
            <h4 className="font-display text-xl font-semibold mt-0.5">{activeInfo.zone.label}</h4>
          </div>
          <div className="text-right">
            <p
              className={`font-mono-num text-xs font-semibold ${
                activeInfo.availabilityState === 'available'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : activeInfo.availabilityState === 'limited'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-red-600 dark:text-red-400'
              }`}
            >
              {activeInfo.partyExceedsLimit
                ? `Max party ${activeInfo.zone.maxPartySize} guests`
                : activeInfo.availableTables === 0
                  ? `Fully booked at ${timeSlot}`
                  : `${activeInfo.availableTables} of ${activeInfo.zone.totalTables} tables open`}
            </p>
            <p className="font-mono-num text-[11px] text-[#6B655C] dark:text-[#969086]">
              Up to {activeInfo.zone.maxPartySize} guests per table
            </p>
          </div>
        </div>

        <p className="text-xs text-[#4F4A43] dark:text-[#CFC8BC] leading-relaxed">
          {activeInfo.zone.description}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] text-[#6B655C] dark:text-[#969086]">
          <p className="flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#D6B779] shrink-0" />
            <span>{activeInfo.zone.vantage}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#D6B779] shrink-0" />
            <span>{activeInfo.zone.acoustics}</span>
          </p>
        </div>
      </div>
    </div>
  );
};
