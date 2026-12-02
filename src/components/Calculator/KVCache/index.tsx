import { useState, useMemo } from 'react';
import FormItem from '../FormItem';
import styles from './styles.module.css';

const MODE_OPTIONS = {
  standard: {
    title: 'Standard Calculation',
    default: {
      b: 1,
      s: 1024,
      l: 32,
      h: 32,
      d: 128,
      q: 16,
    },
  },
  simplified: {
    title: 'Simplified Calculation',
    default: {
      b: 1,
      s: 1024,
      l: 32,
      hxd: 4096,
      q: 16,
    },
  },
};

type StandardKVCacheData = {
  type: 'standard';
  b: number; // Batch Size (B)
  s: number; // Sequence Length (S)
  l: number; // Number of Layers (L)
  h: number; // KV Heads (H)
  d: number; // Head Dimension (D)
  q: number; // Bit Precision (Q)
};

type SimplifiedKVCacheData = {
  type: 'simplified';
  b: number; // Batch Size (B)
  s: number; // Sequence Length (S)
  l: number; // Number of Layers (L)
  hxd: number; // KV Heads (H) * Head Dimension (D)
  q: number; // Bit Precision (Q)
};

type KVCacheData = StandardKVCacheData | SimplifiedKVCacheData;
type ModeKey = keyof typeof MODE_OPTIONS;

function getDefaultData(type: ModeKey): KVCacheData {
  if (type === 'standard') {
    return {
      type,
      ...MODE_OPTIONS.standard.default,
    };
  }

  return {
    type,
    ...MODE_OPTIONS.simplified.default,
  };
}

function KVCacheCalculator() {
  const [data, setData] = useState<KVCacheData>(getDefaultData('standard'));
  const result = useMemo(() => {
    if (data.type === 'standard') {
      return (
        (2 * data.b * data.s * data.l * data.h * data.d * (data.q / 8)) /
        Math.pow(1024, 3)
      );
    } else {
      return (
        (2 * data.b * data.s * data.l * data.hxd * (data.q / 8)) /
        Math.pow(1024, 3)
      );
    }
  }, [data]);

  return (
    <div className={styles.calculator}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <div className={styles.headerIcon} />
          <span>KV Cache Memory Calculator</span>
        </div>
        <div className={styles.headerDescription}>
          Calculate the memory required for KV cache in transformer-based LLMs
        </div>
      </div>
      <div className={styles.body}>
        <div className={styles.modeSelector}>
          {(Object.keys(MODE_OPTIONS) as ModeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={key === data.type ? styles.active : undefined}
              onClick={() => setData(getDefaultData(key))}
            >
              {MODE_OPTIONS[key].title}
            </button>
          ))}
        </div>
        <div className={styles.bodyContent}>
          <div className={styles.input}>
            <div className={styles.title}>Model Parameters</div>
            <FormItem
              title="Batch Size (B)"
              description="Number of sequences processed in parallel"
            >
              <input
                type="number"
                step="1"
                min="1"
                value={data.b}
                onChange={(e) =>
                  setData({ ...data, b: Number(e.target.value) })
                }
              />
            </FormItem>
            <FormItem
              title="Sequence Length (S)"
              note="Common values: 1024, 2048, 4096, 8192"
              description="Number of cached tokens per sequence"
            >
              <input
                type="number"
                step="1"
                min="1"
                value={data.s}
                onChange={(e) =>
                  setData({ ...data, s: Number(e.target.value) })
                }
              />
            </FormItem>
            <FormItem
              title="Number of Layers (L)"
              description="Number of transformer layers"
            >
              <input
                type="number"
                step="1"
                min="1"
                value={data.l}
                onChange={(e) =>
                  setData({ ...data, l: Number(e.target.value) })
                }
              />
            </FormItem>
            {data.type === 'standard' ? (
              <>
                <FormItem
                  title="KV Heads (H)"
                  description="Number of key/value heads per layer (often num_key_value_heads in config.json)."
                >
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={data.h}
                    onChange={(e) =>
                      setData({ ...data, h: Number(e.target.value) })
                    }
                  />
                </FormItem>
                <FormItem
                  title="Head Dimension (D)"
                  description="Dimension of each attention head"
                >
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={data.d}
                    onChange={(e) =>
                      setData({ ...data, d: Number(e.target.value) })
                    }
                  />
                </FormItem>
              </>
            ) : (
              <FormItem
                title="KV Dimension (H × D)"
                description="KV heads × head dimension."
              >
                <input
                  type="number"
                  step="1"
                  min="1"
                  value={data.hxd}
                  onChange={(e) =>
                    setData({ ...data, hxd: Number(e.target.value) })
                  }
                />
              </FormItem>
            )}
            <FormItem
              title="Bit Precision (Q)"
              description="Bit precision per value (e.g., 16 for FP16, 32 for FP32), division by 8 converts bits to bytes"
            >
              <select
                value={data.q}
                onChange={(e) =>
                  setData({ ...data, q: Number(e.target.value) })
                }
              >
                <option value={32}>FP32 (32-bit)</option>
                <option value={16}>BF16 or FP16 (16-bit)</option>
                <option value={8}>FP8 or INT8 (8-bit)</option>
                <option value={4}>FP4 (4-bit, before scale overhead)</option>
              </select>
            </FormItem>
          </div>
          <div className={styles.output}>
            <div className={styles.result}>
              KV Cache Size: <span>{result} GiB</span>
            </div>
            <div className={styles.description}>
              This is the estimated memory required for storing the key and
              value vectors for all tokens in the sequence.
            </div>
            <div className={styles.formula}>
              <div className={styles.label}>Formula:</div>
              {data.type === 'standard' ? (
                <>
                  <div className={styles.code}>
                    KV Cache Size (GiB) = 2 × B × S × L × H × D × (Q / 8) /
                    (1024^3)
                  </div>
                  <div className={styles.code}>
                    = 2 × {data.b} × {data.s} × {data.l} × {data.h} × {data.d} ×
                    ({data.q} / 8) / (1024^3) = {result.toFixed(2)} GiB
                  </div>
                </>
              ) : (
                <>
                  <div className={styles.code}>
                    KV Cache Size (GiB) = 2 × B × S × L × KV_Dim × (Q / 8) /
                    (1024^3)
                  </div>
                  <div className={styles.code}>
                    = 2 × {data.b} × {data.s} × {data.l} × {data.hxd} × (
                    {data.q} / 8) / (1024^3) = {result.toFixed(2)} GiB
                  </div>
                </>
              )}
            </div>
            <div className={styles.note}>
              <div className={styles.label}>Note:</div>
              <div>
                The KV cache size grows linearly with sequence length. For long
                conversations or documents, this can become a significant memory
                bottleneck.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default KVCacheCalculator;
