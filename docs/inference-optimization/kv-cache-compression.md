---
sidebar_position: 9
description: Learn how KV cache compression shrinks the memory each token takes up during LLM inference, from GQA and MLA to FP8 KV cache quantization and token eviction.
keywords:
    - KV cache compression, KV cache quantization, FP8 KV cache
    - Grouped-query attention, GQA, multi-query attention, MQA
    - Multi-head latent attention, MLA, sliding window attention
    - KV cache eviction, StreamingLLM, H2O, SnapKV, KIVI
    - vLLM, SGLang
    - Inference optimization, long-context inference
---

import Tabs from '@theme/Tabs'; import TabItem from '@theme/TabItem'; import
LinkList from '@site/src/components/LinkList'; import KVHeadSharingVisualizer
from '@site/src/components/KVHeadSharingVisualizer'; import
SlidingWindowVisualizer from '@site/src/components/SlidingWindowVisualizer';

# KV cache compression

KV cache compression reduces how much memory the attention keys and values take
up for each token. It lets a GPU hold longer contexts and serve more concurrent
requests without adding hardware.

## Why compress the KV cache?

The KV cache grows linearly with sequence length and batch size. For long
conversations, it can take more GPU memory than the model weights.

For a model with the same KV cache layout and precision in every attention
layer, you can estimate the cache size using a simple formula:

```text
KV cache size (GiB) = 2 × B × S × L × H × D × (Q / 8) / 1024³
```

| Factor  | Meaning                                                    |
|---------|------------------------------------------------------------|
| `2`     | One key and one value per token                            |
| `B`     | Batch size, or concurrent sequences                        |
| `S`     | Sequence length, or tokens kept in the cache               |
| `L`     | Number of attention layers included in the estimate        |
| `H`     | Number of KV heads per layer                               |
| `D`     | Head dimension                                             |
| `Q`     | Numerical precision in bits (e.g., 16 for BF16, 8 for FP8) |
| `1024³` | Converts bytes to GiB                                      |

For example, Llama 3.1 70B has 80 layers (`L`), 8 KV heads (`H`), and a head
dimension (`D`) of 128. For one request (`B = 1`) of 128K tokens
(`S = 131,072`) in BF16 (`Q = 16`), it needs about 40 GiB of KV cache:

```text
2 × 1 × 131,072 × 80 × 8 × 128 × (16 / 8) / 1024³ = 40 GiB
```

That's roughly a third of the model's BF16 weights, for one request. A dozen
such requests would fill all the memory left on an 8×H100 node after loading the
weights.

:::note
For hybrid attention or mixed-precision caches, calculate each layer separately
and add the results. The formula also excludes allocation and scale metadata.
:::

A smaller KV cache helps in two ways:

- **More capacity.** More tokens fit in the same memory, so the server can run
  longer contexts and larger batches. This can raise throughput when KV cache
  memory limits the number of concurrent sequences.
- **Less data movement.** Each decode step reads the whole KV cache of every
  active sequence. At long context lengths, these reads can cost more than
  reading the weights, so a smaller cache can also lower inter-token latency.

To estimate the KV cache size for your own model, use the calculator in
[KV cache offloading](/inference-optimization/kv-cache-offloading/#how-to-calculate-the-kv-cache-size).

## How to compress the KV cache

Different approaches can make the KV cache smaller by reducing one or more of
the factors in the formula above. The following sections explain them in more
detail.

### Efficient attention architectures

The biggest reductions come from how the model is built. These methods generally
require a model designed or adapted for them; they aren't simple runtime
settings. Still, they explain why models of similar size can need very
different amounts of KV cache memory.

Attention in each layer is split into several **heads**. Each head looks at the
context in its own way, using a query to search the keys and values stored for
earlier tokens. The architectures below change what gets stored.

#### Sharing keys and values across heads (GQA and MQA)

**Shrinks:** `H`

In standard multi-head attention (MHA), every query head has its own key and
value heads, so `H` equals the number of query heads. GQA and MQA reduce `H` by
letting multiple query heads share the same key and value heads:

- [Grouped-query attention](https://arxiv.org/abs/2305.13245) (GQA) splits the
  query heads into groups, and each group shares one set of key and value
  heads.
- [Multi-query attention](https://arxiv.org/abs/1911.02150) (MQA) has all query
  heads share a single set of key and value heads, so `H` is 1.

<KVHeadSharingVisualizer />

Llama 3.1 70B uses GQA with 64 query heads and 8 KV heads, so its `H` is 8
instead of 64. Without GQA, the 128K-token request above would need about
320 GiB instead of 40 GiB.

#### Compressing each token's keys and values (MLA)

**Shrinks:** `2 × H × D`

Multi-head latent attention (MLA), introduced in
[DeepSeek-V2](https://arxiv.org/abs/2405.04434), works a bit like compressing a
file. Instead of storing full keys and values, the model stores one compact
summary of each token and expands it back into keys and values when it needs
them.

Because of this, the standard KV cache formula above
**doesn't directly apply to MLA**, which doesn't store two conventional tensors
with `H × D` elements each. Instead, each layer stores one compressed latent
vector per token, plus a small vector that carries positional (RoPE)
information. A more appropriate formula for its compressed cache is:

```text
MLA cache size (GiB) = B × S × L × (D_c + D_R) × (Q / 8) / 1024³
```

`D_c` is the latent dimension (`kv_lora_rank` in `config.json`), and `D_R` is
the positional dimension (`qk_rope_head_dim`). For example, DeepSeek-V3 uses
`D_c = 512` and `D_R = 64`, so it stores 576 values per token per layer,
compared with 2,048 for Llama 3.1 70B, even though DeepSeek-V3 is nearly 10
times larger (671B vs. 70B parameters).

MLA needs dedicated attention kernels, such as
[FlashMLA](https://github.com/deepseek-ai/FlashMLA), to run efficiently. Check
that your inference framework supports it on your hardware.

MLA is a form of low-rank projection that's built in during training. Research
methods such as [Palu](https://arxiv.org/abs/2407.21118) apply a similar idea
to existing models after training, storing a smaller projected version of each
token's keys and values.

#### Sliding window attention

**Shrinks:** `S`

Sliding window attention restricts each token to attending to a fixed window of
recent tokens. In layers that use it, the KV cache grows until it reaches the
window size and then stays constant, because older entries are discarded as new
tokens arrive. For example, with a 32,768-token sequence and a 4,096-token
window, a sliding window layer needs only one-eighth of the KV cache of a full
attention layer.

<SlidingWindowVisualizer />

One limitation of sliding window attention is that it can make it harder for the
model to capture long-range dependencies. For example, if a 30,000-token
document mentions an event near the beginning and you ask about it
at the end, the model needs to connect information nearly 30,000 tokens apart.

To address this limitation, some models use hybrid local and global attention,
combining sliding window attention layers with full attention layers. For
example, Gemma 3 uses five local layers with a 1,024-token window for every
global layer, so only one in six layers keeps a cache that grows with the full
context.

- The local layers restrict attention to a fixed window of recent tokens,
  reducing KV cache memory consumption.
- The global layers allow tokens to attend to the entire preceding context,
  helping the model capture relationships between distant tokens.

#### Sharing the cache across layers

**Shrinks:** `L`

In a conventional Transformer architecture, each attention layer maintains its
own KV cache. Cross-layer sharing allows multiple layers to reuse the same keys
and values. For example:

- [Cross-Layer Attention](https://arxiv.org/abs/2405.12981) (CLA) lets
  adjacent layers share the same keys and values.
- [YOCO](https://arxiv.org/abs/2405.05254) (You Only Cache Once) splits the
  model into two stacks of layers. The first stack uses efficient attention
  with a small, fixed-size cache and produces a single global KV cache, and
  every layer in the second stack reuses it.

If every two attention layers share one KV cache, the number of independent KV
caches is halved, even though the model still has the same number of layers.

### KV cache quantization

**Shrinks:** `Q`

By default, inference frameworks usually store the KV cache in the model's
native precision, which is BF16 (16 bits per value) for most modern LLMs. KV
cache quantization stores keys and values in fewer bits. It's the most practical
compression method for most teams with self-hosting needs, because it works on
existing models and is a single setting in major inference frameworks.

This is separate from
[weight quantization](/model-preparation/llm-quantization/). A model with FP8
weights typically still stores the KV cache in BF16 unless you also quantize
the cache.

#### FP8 KV cache

FP8 halves the KV cache size compared with BF16. It's widely supported and used
in production, and on most models the accuracy loss is small. When you enable
it, you usually choose between two FP8 formats. Both use 1 sign bit, and their
names show how they split the other 7 bits between exponent bits (E), which set
how large or small a value can be, and mantissa bits (M), which set how
precisely it's stored:

- **E4M3** has more precision but a smaller range, up to ±448. It's the usual
  choice for the KV cache when appropriate scaling keeps values in range.
- **E5M2** has a wider range, up to ±57,344, but stores values more coarsely.

#### INT8 KV cache

INT8 is another 8-bit option that offers roughly the same memory savings as FP8.
Unlike FP8, INT8 uses evenly spaced values within a scaled numerical range. With
appropriate scaling, it can preserve model quality while reducing the KV cache
footprint.

<figure>
  <Diagram name="int8-vs-fp8-spacing" alt="" />
  <figcaption><b>Figure 1.</b> Where INT8 and FP8 (E4M3) values fall when both
  are scaled to the same range.</figcaption>
</figure>

One advantage of INT8 is that it provides broader native hardware support. Older
GPUs such as the NVIDIA A100 and RTX A5000 support native INT8 computation but
lack native FP8 computation. While these GPUs can still store the KV cache in
FP8 and convert values to a higher precision during attention computation,
support and performance for both formats depend on the inference framework and
the attention backend.

#### Lower-bit KV cache

Some inference frameworks now support 4-bit KV cache formats, such as NVFP4 on
NVIDIA Blackwell GPUs. NVFP4 can nearly halve the memory footprint of an FP8 KV
cache, leaving more room for longer contexts and larger batches. Although some
benchmarks show that
[NVFP4 can achieve accuracy close to FP8](https://developer.nvidia.com/blog/optimizing-inference-for-long-context-and-large-batch-sizes-with-nvfp4-kv-cache),
4-bit quantization is more susceptible to numerical errors. The impact on model
quality depends on the model, quantization method, and workload, so it's
important to validate accuracy before adopting it in production.

Research on KV cache quantization goes even further, exploring how to store keys
and values at 2-bit or 3-bit precision, such as
[KIVI](https://arxiv.org/abs/2402.02750) and
[KVQuant](https://arxiv.org/abs/2401.18079). While they offer further
memory savings, their ecosystem and production adoption are less mature than
those of FP8. Realizing their performance benefits also requires efficient
attention kernels that can work with these compressed formats.

#### How to enable KV cache quantization

Most inference frameworks let you enable KV cache quantization with a single
flag when you start the server.

<Tabs groupId="inference-framework">
<TabItem value="max" label="MAX">

```bash
max serve --model meta-llama/Llama-3.1-8B-Instruct \
  --kv-cache-format float8_e4m3fn
```

MAX supports FP8 KV cache quantization and, on supported model architectures,
NVFP4 (`float4_e2m1fn`). For more information, see the
[MAX documentation](https://max.modular.com/cli/serve/#--kv-cache-format-kv_cache_format).

</TabItem>
<TabItem value="vllm" label="vLLM">

```bash
vllm serve --model meta-llama/Llama-3.1-8B-Instruct \
  --kv-cache-dtype fp8
```

vLLM supports FP8 KV cache quantization. The flag alone uses scale factors of
1.0. For better accuracy, calibrate the scales as described in
[Quantized KV Cache](https://docs.vllm.ai/en/stable/features/quantization/quantized_kvcache/).
vLLM also lists `int8_per_token_head` as a KV cache dtype. Check
[backend support](https://docs.vllm.ai/en/stable/configuration/engine_args/#--kv-cache-dtype)
before using it.

</TabItem>
<TabItem value="sglang" label="SGLang">

```bash
sglang serve meta-llama/Llama-3.1-8B-Instruct \
  --kv-cache-dtype fp8_e4m3
```

SGLang supports FP8 KV cache quantization and experimental FP4 formats. For
more information, see
[Quantized KV Cache](https://docs.sglang.io/docs/advanced_features/quantized_kv_cache).

</TabItem>
</Tabs>

:::note
These flag names might be outdated, because KV cache quantization is under
active development. Check the documentation for the version you're running.
:::

### Token eviction

**Shrinks:** `S`

Not every token in the context matters equally to the next prediction. Some
compression methods identify which tokens are most useful and discard the KV
cache entries of less important ones.

<figure>
  <Diagram name="kv-cache-token-eviction" alt="" />
  <figcaption><b>Figure 2.</b> Token eviction shrinks the KV cache by keeping
  only the most important tokens.</figcaption>
</figure>

- [StreamingLLM](https://arxiv.org/abs/2309.17453) found that models put a lot
  of attention on the first few tokens, which it calls attention sinks.
  Keeping those tokens plus a window of recent tokens lets a model run on very
  long streams with a fixed-size cache.
- [H2O](https://arxiv.org/abs/2306.14048) (Heavy-Hitter Oracle) retains recent
  tokens and tokens that receive the most attention.
- [SnapKV](https://arxiv.org/abs/2404.14469) builds on the finding that the last
  few tokens of a prompt, such as the user's question, already focus on the same
  earlier tokens the model needs during generation. SnapKV uses their attention
  scores to pick which earlier tokens each attention head keeps, along with
  their neighbors, and drops the rest.
- [PyramidKV](https://arxiv.org/abs/2406.02069) dynamically adjusts the KV cache
  size across different layers, giving lower layers a larger cache budget than
  higher layers.

These methods can cut the cache to a small fraction of its full size. However,
they have two practical problems:

- **Accuracy risk.** A dropped token is gone for good. If a later question
  depends on it, the model can't recover. Benchmarks such as
  [this one](https://arxiv.org/abs/2407.01527) show that eviction methods that
  do well on summarization can degrade badly on retrieval tasks, such as finding
  a specific fact or line of code in a long prompt.
- **Kernel compatibility.** Standard attention kernels are optimized for
  particular KV cache layouts and access patterns. Depending on the compression
  algorithm, this can introduce several challenges, including irregular memory
  access, additional indexing metadata, variable cache lengths across layers or
  heads, and difficulties integrating with PagedAttention and continuous
  batching.

:::note
Token eviction is different from
[KV cache offloading](/inference-optimization/kv-cache-offloading/). Eviction
deletes KV cache entries, so the total cache gets smaller but the dropped
tokens can't be recovered. Offloading moves entries to CPU memory or disk and
loads them back when needed, so nothing is lost, but you pay the transfer cost
and the total cache size stays the same. Some offloading systems also select
which tokens to bring back to the GPU during decoding, which carries a similar
accuracy risk if they miss important tokens.
:::

Few production frameworks support token eviction. If you want to experiment,
[kvpress](https://github.com/NVIDIA/kvpress) implements many of these methods.

### Token merging

**Shrinks:** `S`

Token merging folds the KV cache entries of certain tokens into similar
tokens that stay in the cache, for example by taking a weighted average of
their keys and values. The cache gets smaller, but some information from the
merged tokens is preserved.

- [D2O](https://arxiv.org/abs/2406.13035) (Dynamic Discriminative Operations)
  sets a different cache budget for each layer and merges evicted tokens into
  the most similar tokens it keeps.
- [KVMerger](https://arxiv.org/abs/2407.08454) groups tokens whose keys are
  very similar and merges each group into a single entry.

Like token eviction, token merging is mostly research today and has the same
accuracy and kernel compatibility concerns.

## Best practices for KV cache compression

In practice, if you self-host an existing model, you have two main levers.
First, choose a model whose architecture already keeps the KV cache small, such
as one that uses GQA, MLA, or hybrid sliding window attention. Second, enable KV
cache quantization, for which FP8 is a good starting point. Token eviction and
merging are still mostly research.

Before applying KV cache compression in production, consider the following:

- **Evaluating on your own workload.** Long context length and context intensity
  are different things. A method that works on a long chat can fail on
  multi-document QA, legal review, or codebase reasoning, where many details in
  the prompt matter.
- **Comparing against a full-precision baseline.** Track answer quality
  alongside TTFT, ITL, throughput, and maximum concurrency.
- **Checking kernel support.** A compressed format without a fused kernel can
  save memory and still slow down decoding.
- **Combining with caution.** It's possible to use compression together with
  [PagedAttention](/inference-optimization/pagedattention/),
  [prefix caching](/inference-optimization/prefix-caching/), and
  [offloading](/inference-optimization/kv-cache-offloading/). A smaller cache
  may also make offloading and
  [prefill-decode disaggregation](/inference-optimization/prefill-decode-disaggregation/)
  cheaper, because there's less data to move. However, make sure every
  component in the pipeline supports the same KV cache format.

<LinkList>

## Additional resources

- [DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model](https://arxiv.org/abs/2405.04434)
- [KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache](https://arxiv.org/abs/2402.02750)
- [Efficient Streaming Language Models with Attention Sinks](https://arxiv.org/abs/2309.17453)
- [KV Cache Compression, But What Must We Give in Return? A Comprehensive Benchmark of Long Context Capable Approaches](https://arxiv.org/abs/2407.01527)
</LinkList>
