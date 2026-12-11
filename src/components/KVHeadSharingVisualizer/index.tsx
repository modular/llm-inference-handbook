import { useState } from 'react';
import styles from './styles.module.css';

type ModeKey = 'mha' | 'gqa' | 'mqa';

// Llama 3.1 70B: 80 layers, 64 query heads, head dimension 128, BF16 KV cache.
const LAYERS = 80;
const QUERY_HEADS = 64;
const HEAD_DIM = 128;
const BYTES = 2;
const TOKENS = 131_072; // 128K

const MODES: Record<ModeKey, { label: string; kvHeads: number; note: string }> = {
  mha: { label: 'MHA', kvHeads: 64, note: 'Every query head has its own KV head' },
  gqa: { label: 'GQA', kvHeads: 8, note: 'Each group of 8 query heads shares one KV head (Llama 3.1 70B)' },
  mqa: { label: 'MQA', kvHeads: 1, note: 'All query heads share one KV head' },
};

// The diagram shows 16 of the 64 query heads, keeping the same sharing ratio.
const SHOWN_Q = 16;

// SVG layout
const W = 640;
const H = 150;
const PAD = 12;
const SLOT = (W - PAD * 2) / SHOWN_Q;
const BOX = SLOT - 6;
const Q_Y = 22;
const KV_Y = 108;
const BOX_H = 22;

function formatBytes(bytes: number): string {
  const units = ['B', 'KiB', 'MiB', 'GiB'];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${Number.isInteger(v) ? v : v.toFixed(1)} ${units[i]}`;
}

export default function KVHeadSharingVisualizer() {
  const [mode, setMode] = useState<ModeKey>('gqa');
  const [hoverKv, setHoverKv] = useState<number | null>(null);

  const { kvHeads, note } = MODES[mode];
  const groupSize = QUERY_HEADS / kvHeads;
  const shownKv = SHOWN_Q / groupSize >= 1 ? SHOWN_Q / groupSize : 1;

  const perToken = 2 * LAYERS * kvHeads * HEAD_DIM * BYTES;
  const total = perToken * TOKENS;
  const mhaTotal = 2 * LAYERS * QUERY_HEADS * HEAD_DIM * BYTES * TOKENS;
  const pct = (total / mhaTotal) * 100;

  const qX = (i: number) => PAD + i * SLOT + (SLOT - BOX) / 2;
  const qCenter = (i: number) => qX(i) + BOX / 2;
  // Center each shown KV head under the query heads it serves.
  const kvCenter = (k: number) => {
    const span = SHOWN_Q / shownKv;
    return PAD + (k * span + span / 2) * SLOT;
  };
  const kvWidth = Math.min(BOX * 2.4, (SHOWN_Q / shownKv) * SLOT - 6);
  const kvOf = (q: number) => Math.floor(q / (SHOWN_Q / shownKv));

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>KV Head Sharing Visualizer</div>
        <div className={styles.headerDesc}>
          Compare how MHA, GQA, and MQA share KV heads, using Llama 3.1 70B with a
          128K-token request in BF16
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.presets}>
          {(Object.keys(MODES) as ModeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`${styles.preset} ${mode === key ? styles.presetActive : ''}`}
              onClick={() => {
                setMode(key);
                setHoverKv(null);
              }}
            >
              {MODES[key].label}
              <span className={styles.presetSub}>
                {MODES[key].kvHeads} KV {MODES[key].kvHeads === 1 ? 'head' : 'heads'}
              </span>
            </button>
          ))}
        </div>

        <div className={styles.diagram}>
          <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={note}>
            <text x={PAD} y={12} className={styles.rowLabel}>
              Query heads (16 of 64 shown)
            </text>
            <text x={PAD} y={H - 4} className={styles.rowLabel}>
              KV heads (cached)
            </text>

            {Array.from({ length: SHOWN_Q }, (_, q) => {
              const k = kvOf(q);
              const active = hoverKv === null || hoverKv === k;
              return (
                <line
                  key={`l${q}`}
                  x1={qCenter(q)}
                  y1={Q_Y + BOX_H}
                  x2={kvCenter(k)}
                  y2={KV_Y}
                  className={active ? styles.link : styles.linkDim}
                />
              );
            })}

            {Array.from({ length: SHOWN_Q }, (_, q) => {
              const active = hoverKv === null || hoverKv === kvOf(q);
              return (
                <rect
                  key={`q${q}`}
                  x={qX(q)}
                  y={Q_Y}
                  width={BOX}
                  height={BOX_H}
                  rx={3}
                  className={active ? styles.qHead : styles.qHeadDim}
                />
              );
            })}

            {Array.from({ length: shownKv }, (_, k) => (
              <rect
                key={`kv${k}`}
                x={kvCenter(k) - kvWidth / 2}
                y={KV_Y}
                width={kvWidth}
                height={BOX_H}
                rx={3}
                className={hoverKv === k ? styles.kvHeadHover : styles.kvHead}
                onMouseEnter={() => setHoverKv(k)}
                onMouseLeave={() => setHoverKv(null)}
              />
            ))}
          </svg>
          <div className={styles.note}>{note}</div>
        </div>

        <div className={styles.result}>
          <div className={styles.resultMain}>
            <span className={styles.resultLabel}>KV cache for one 128K-token request</span>
            <span className={styles.resultValue}>{formatBytes(total)}</span>
          </div>
          <div className={styles.bar}>
            <div className={styles.barFill} style={{ width: `${Math.max(pct, 1)}%` }} />
          </div>
          <div className={styles.resultSub}>
            {formatBytes(perToken)} per token · {pct === 100 ? 'baseline' : `${pct.toFixed(pct < 10 ? 1 : 0)}% of MHA`}
          </div>
        </div>
      </div>
    </div>
  );
}
