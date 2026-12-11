import { useState } from 'react';
import styles from './styles.module.css';

const MAX_SEQ = 40;
const MAX_WINDOW = 10;

export default function SlidingWindowVisualizer() {
  const [seq, setSeq] = useState(20);
  const [win, setWin] = useState(5);

  const cached = Math.min(seq, win);
  const reduction = (1 - cached / seq) * 100;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>Sliding Window Attention Visualizer</div>
        <div className={styles.headerDesc}>
          See how a sliding window caps the KV cache as the sequence grows
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.control}>
          <div className={styles.controlHead}>
            <span className={styles.label}>Sequence length</span>
            <span className={styles.value}>{seq} tokens</span>
          </div>
          <input
            type="range"
            min={1}
            max={MAX_SEQ}
            step={1}
            value={seq}
            onChange={(e) => setSeq(Number(e.target.value))}
            className={styles.slider}
            aria-label="Sequence length"
          />
        </div>

        <div className={styles.control}>
          <div className={styles.controlHead}>
            <span className={styles.label}>Window size</span>
            <span className={styles.value}>
              {win} {win === 1 ? 'token' : 'tokens'}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={MAX_WINDOW}
            step={1}
            value={win}
            onChange={(e) => setWin(Number(e.target.value))}
            className={styles.slider}
            aria-label="Window size"
          />
        </div>

        <div className={styles.rows}>
          <div className={styles.rowLabel}>Full attention</div>
          <div className={styles.cells}>
            {Array.from({ length: MAX_SEQ }, (_, i) => (
              <div key={i} className={i < seq ? styles.cellFull : styles.cellNone} />
            ))}
          </div>

          <div className={styles.rowLabel}>Sliding window attention</div>
          <div className={styles.cells}>
            {Array.from({ length: MAX_SEQ }, (_, i) => (
              <div
                key={i}
                className={i < seq && i >= seq - cached ? styles.cellWindow : styles.cellNone}
              />
            ))}
          </div>
        </div>

        <div className={styles.stats}>
          <div>
            <div className={styles.label}>Cached tokens</div>
            <div className={styles.statValue}>
              {cached} / {seq}
            </div>
          </div>
          <div>
            <div className={styles.label}>KV cache reduction</div>
            <div className={styles.statValue}>{reduction.toFixed(1)}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
