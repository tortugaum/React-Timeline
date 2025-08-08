import React, { useEffect, useMemo, useRef, useState } from 'react';
import { normalizeItems } from '../../helpers/normalizeItems';
import { assignLanes } from '../../helpers/assignLanes';
import {
  DEFAULT_PPD,
  PPD_MIN,
  PPD_MAX,
  ZOOM_STEP,
  MIN_BAR_WIDTH,
  LANE_HEIGHT,
  LANE_GAP,
  DOMAIN_PADDING_DAYS,
  MS_PER_DAY,
  LABEL_GUARD_BAND,
} from '../../helpers/constants';
import './styles.css';
import { useZoom } from '../../hooks/useZoom';

const fromDayNumber = (dayNum) => {
  return new Date(dayNum * MS_PER_DAY);
};

const toIso = (dayNum) => {
  const date = fromDayNumber(dayNum);
  const year = date.getUTCFullYear();
  const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
  const day = date.getUTCDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatMonth = (dateUtc) => {
  const month = dateUtc.toLocaleString('en-US', {
    month: 'short',
    timeZone: 'UTC',
  });
  return `${month} ${dateUtc.getUTCFullYear()}`;
};

const generateTicks = (minDay, maxDay, ppd) => {
  const ticks = [];
  const totalDays = maxDay - minDay + 1;

  if (totalDays <= 0) return ticks;

  const pushTick = (day, label) => ticks.push({ day, label });

  const generateDailyTicks = () => {
    for (let d = minDay; d <= maxDay; d++) {
      pushTick(d, String(fromDayNumber(d).getUTCDate()));
    }
  };

  const generateWeeklyTicks = () => {
    let d = minDay;
    while (new Date(d * MS_PER_DAY).getUTCDay() !== 1 && d <= maxDay) {
      d++;
    }
    for (; d <= maxDay; d += 7) {
      const dt = fromDayNumber(d);
      const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const day = String(dt.getUTCDate()).padStart(2, '0');
      pushTick(d, `Wk ${month}-${day}`);
    }
  };

  const generateMonthlyTicks = () => {
    const startDate = fromDayNumber(minDay);
    let y = startDate.getUTCFullYear();
    let m = startDate.getUTCMonth();
    let firstOfMonth = Date.UTC(y, m, 1) / MS_PER_DAY;

    if (firstOfMonth < minDay) {
      m += 1;
      firstOfMonth = Date.UTC(y, m, 1) / MS_PER_DAY;
    }

    let day = Math.floor(firstOfMonth);
    while (day <= maxDay) {
      const date = fromDayNumber(day);
      pushTick(day, formatMonth(date));
      const nextMonthDate = new Date(
        Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)
      );
      day = Math.floor(nextMonthDate / MS_PER_DAY);
    }
  };

  if (ppd >= 20 && totalDays <= 120) {
    generateDailyTicks();
  } else if (ppd >= 10) {
    generateWeeklyTicks();
  } else {
    generateMonthlyTicks();
  }

  return ticks;
};

export default function Timeline({ items, onChange, onRename }) {
  const tracksRef = useRef(null);
  const [ppd, setPpd] = useState(DEFAULT_PPD);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  useZoom(tracksRef, setPpd);

  const [liveItems, setLiveItems] = useState(items);
  useEffect(() => setLiveItems(items), [items]);

  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');

  const normalized = useMemo(() => normalizeItems(liveItems), [liveItems]);
  const { items: placed, laneCount } = useMemo(
    () => assignLanes(normalized),
    [normalized]
  );

  const laneBuckets = useMemo(() => {
    const map = new Map();
    for (const it of placed) {
      if (!map.has(it.laneIndex)) map.set(it.laneIndex, []);
      map.get(it.laneIndex).push(it);
    }

    return map;
  }, [placed]);

  const { minDay, maxDay } = useMemo(() => {
    if (normalized.length === 0) return { minDay: 0, maxDay: 0 };
    let min = Infinity;
    let max = -Infinity;
    for (const it of normalized) {
      if (it.__startDay < min) min = it.__startDay;
      if (it.__endDay > max) max = it.__endDay;
    }
    return { minDay: min, maxDay: max };
  }, [normalized]);

  const paddedMinDay = minDay - DOMAIN_PADDING_DAYS;
  const paddedMaxDay = maxDay + DOMAIN_PADDING_DAYS;
  const totalDays = Math.max(0, paddedMaxDay - paddedMinDay + 1);
  const totalWidth = totalDays * ppd;

  useEffect(() => {
    const el = tracksRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setViewportWidth(el.clientWidth);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onScroll = (e) => setScrollLeft(e.currentTarget.scrollLeft);

  const xForDay = (day) => (day - paddedMinDay) * ppd;
  const widthForRange = (startDay, endDay) =>
    Math.max((endDay - startDay + 1) * ppd, MIN_BAR_WIDTH);

  const clientXToDay = (clientX) => {
    const el = tracksRef.current;
    const rect = el.getBoundingClientRect();
    const xInViewport = clientX - rect.left;
    const contentX = el.scrollLeft + xInViewport;
    const day = paddedMinDay + contentX / ppd;
    return Math.round(day);
  };

  const clampPpd = (v) => Math.max(PPD_MIN, Math.min(PPD_MAX, v));
  const zoomAroundX = (clientX, newPpd) => {
    const el = tracksRef.current;
    if (!el) {
      setPpd(newPpd);
      return;
    }
    const rect = el.getBoundingClientRect();
    const xInViewport = clientX - rect.left;
    const anchorX = el.scrollLeft + xInViewport;
    const anchorDay = paddedMinDay + anchorX / ppd;

    setPpd(newPpd);

    const newAnchorX = (anchorDay - paddedMinDay) * newPpd;
    const newScrollLeft = Math.max(
      0,
      Math.min(newAnchorX - xInViewport, totalWidth)
    );
    requestAnimationFrame(() => {
      el.scrollLeft = newScrollLeft;
      setScrollLeft(newScrollLeft);
    });
  };
  const handleZoomIn = () => {
    const el = tracksRef.current;
    const cx = el ? el.getBoundingClientRect().left + el.clientWidth / 2 : 0;
    zoomAroundX(cx, clampPpd(ppd * ZOOM_STEP));
  };
  const handleZoomOut = () => {
    const el = tracksRef.current;
    const cx = el ? el.getBoundingClientRect().left + el.clientWidth / 2 : 0;
    zoomAroundX(cx, clampPpd(ppd / ZOOM_STEP));
  };
  const handleFit = () => {
    const el = tracksRef.current;
    if (!el) return;
    const newP = clampPpd(el.clientWidth / Math.max(1, totalDays));
    setPpd(newP);
    requestAnimationFrame(() => {
      el.scrollLeft = 0;
      setScrollLeft(0);
    });
  };
  const onWheel = (e) => {
    const el = tracksRef.current;
    if (!el) return;

    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1 / ZOOM_STEP : ZOOM_STEP;
      zoomAroundX(e.clientX, clampPpd(ppd * factor));
      return;
    }

    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;

    e.preventDefault();
    el.scrollLeft += delta;
  };

  const dragRef = useRef(null);

  const startDrag = (e, it, mode) => {
    if (editingId === it.id) return;

    e.preventDefault();
    e.stopPropagation();

    const startOrig = it.__startDay;
    const endOrig = it.__endDay;

    let grabOffsetDays = 0;
    if (mode === 'move') {
      const pointerDay = clientXToDay(e.clientX);
      grabOffsetDays = pointerDay - startOrig;
    }

    dragRef.current = {
      mode,
      id: it.id,
      startOrig,
      endOrig,
      grabOffsetDays,
    };

    e.currentTarget.setPointerCapture?.(e.pointerId);

    document.addEventListener('pointermove', onDragMove, { passive: false });
    document.addEventListener('pointerup', onDragEnd, { passive: false });
  };

  const onDragMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    e.preventDefault();

    const pointerDay = clientXToDay(e.clientX);
    let nextStart = d.startOrig;
    let nextEnd = d.endOrig;

    if (d.mode === 'move') {
      const duration = d.endOrig - d.startOrig;
      nextStart = pointerDay - d.grabOffsetDays;
      nextEnd = nextStart + duration;
    } else if (d.mode === 'resize-start') {
      nextStart = Math.min(pointerDay, d.endOrig);
    } else if (d.mode === 'resize-end') {
      nextEnd = Math.max(pointerDay, d.startOrig);
    }

    setLiveItems((prev) =>
      prev.map((x) =>
        x.id === d.id
          ? { ...x, start: toIso(nextStart), end: toIso(nextEnd) }
          : x
      )
    );
  };

  const onDragEnd = () => {
    const d = dragRef.current;
    dragRef.current = null;
    document.removeEventListener('pointermove', onDragMove);
    document.removeEventListener('pointerup', onDragEnd);
    if (!d) return;

    const updated = liveItems.find((x) => x.id === d.id);
    if (!updated) return;

    if (onChange) onChange(d.id, { start: updated.start, end: updated.end });
  };

  const beginEdit = (item) => {
    setEditingId(item.id);
    setEditingName(item.name);
  };

  const commitEdit = (itemId) => {
    const name = editingName.trim();
    if (!name) {
      cancelEdit();
      return;
    }
    setLiveItems((prev) =>
      prev.map((x) => (x.id === itemId ? { ...x, name } : x))
    );
    if (onRename) onRename(itemId, name);
    setEditingId(null);
    setEditingName('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingName('');
  };

  const ticks = useMemo(
    () => generateTicks(paddedMinDay, paddedMaxDay, ppd),
    [paddedMinDay, paddedMaxDay, ppd]
  );

  return (
    <div className='timeline'>
      <div className='timeline__controls'>
        <strong>Timeline</strong>
        <span style={{ color: '#6b7280', marginLeft: 8 }}>
          {liveItems.length} items · {laneCount} lanes
        </span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button onClick={handleZoomOut} disabled={ppd <= PPD_MIN}>
            − Zoom Out
          </button>
          <button onClick={handleZoomIn} disabled={ppd >= PPD_MAX}>
            + Zoom In
          </button>
          <button onClick={handleFit}>Fit</button>
        </div>
      </div>

      <div className='timeline__ruler'>
        <div className='ruler__outer'>
          <div
            className='ruler__inner'
            style={{
              width: Math.max(totalWidth, viewportWidth),
              transform: `translateX(${-scrollLeft}px)`,
            }}
          >
            {ticks.map((t) => (
              <div
                key={t.day}
                className='ruler__tick'
                style={{ left: xForDay(t.day) }}
              >
                {t.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        className='timeline__tracks'
        ref={tracksRef}
        onScroll={onScroll}
        onWheel={onWheel}
      >
        <div
          className='timeline__canvas'
          style={{
            height: laneCount * (LANE_HEIGHT + LANE_GAP),
            position: 'relative',
          }}
        >
          {[...Array(laneCount)].map((_, laneIndex) => (
            <div
              key={laneIndex}
              className='lane'
              style={{
                height: LANE_HEIGHT,
                top: laneIndex * (LANE_HEIGHT + LANE_GAP),
                left: 0,
                right: 0,
                position: 'absolute',
              }}
            />
          ))}

          {placed.map((it) => {
            const x = xForDay(it.__startDay);
            const w = widthForRange(it.__startDay, it.__endDay);
            const y = it.laneIndex * (LANE_HEIGHT + LANE_GAP);
            const isDragging = dragRef.current?.id === it.id;
            const isEditing = editingId === it.id;

            const laneList = laneBuckets.get(it.laneIndex) || [];
            const idxInLane = laneList.indexOf(it);
            const nextInLane = idxInLane >= 0 ? laneList[idxInLane + 1] : null;

            const barLeft = x;
            const barRight = x + w;
            const nextLeft = nextInLane
              ? xForDay(nextInLane.__startDay)
              : totalWidth;

            const availableRightPx = Math.max(
              0,
              nextLeft - barRight - LABEL_GUARD_BAND
            );

            const maxLabelWidth = w + availableRightPx;

            const labelCanOverflow = availableRightPx > 0 && !isEditing;

            return (
              <div
                key={it.id}
                className={`item ${isDragging ? 'dragging' : ''} ${
                  isEditing ? 'item--editing' : ''
                }`}
                title={`${it.name} • ${it.start} → ${it.end}`}
                style={{ transform: `translate(${x}px, ${y}px)`, width: w }}
                tabIndex={0}
                aria-label={`${it.name}, starts ${it.start}, ends ${it.end}`}
                onPointerDown={(e) => startDrag(e, it, 'move')}
                onKeyDown={(e) => {
                  if (e.key === 'F2') {
                    e.preventDefault();
                    beginEdit(it);
                  }
                }}
                onDoubleClick={() => beginEdit(it)}
              >
                {!isEditing && (
                  <>
                    <div
                      className='item__handle item__handle--left'
                      onPointerDown={(e) => startDrag(e, it, 'resize-start')}
                    />
                    <div
                      className='item__handle item__handle--right'
                      onPointerDown={(e) => startDrag(e, it, 'resize-end')}
                    />
                  </>
                )}

                {!isEditing ? (
                  <div
                    className={`item__label ${
                      labelCanOverflow ? 'item__label--overflow' : ''
                    }`}
                    style={{ maxWidth: maxLabelWidth }}
                    title={it.name}
                  >
                    {it.name}
                    {labelCanOverflow && <span className='item__fade' />}
                  </div>
                ) : (
                  <div
                    className='item__editor'
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <input
                      className='item__input'
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={() => commitEdit(it.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit(it.id);
                        if (e.key === 'Escape') cancelEdit();
                      }}
                      aria-label={`Editing name for ${it.name}`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
