---
sidebar_position: 4
description: 了解如何计算 LLM 推理服务所需的显存。
keywords:
    - 显存计算, LLM 推理硬件计算器
    - VRAM 计算
    - LLM 显存需求
source_commit: 935e4d59fcbe99efb58e224ec28c43ed3450bfd0
---

import LinkList from '@site/src/components/LinkList';
import GPUMemoryCalculator from '@site/src/components/Calculator/GPUMemory';

# 计算 LLM 推理服务所需的显存

如果打算自托管 LLM，最先要估算的事情之一就是模型需要多少显存（VRAM）。

LLM
推理期间，只要模型还在处理请求，权重就必须常驻显存。这部分显存占用是固定的，主要取决于模型大小和权重精度。

- **模型大小**（参数量）：模型越大，所需显存越多。参数量达到数百亿或数千亿的模型，通常需要
  NVIDIA H100 或 H200 这类高端 GPU。
- **精度位数**：所用精度（如
  FP16、FP8、INT8）会影响显存占用。较低精度的格式能显著降低显存占用，但可能影响准确性。在
  Hugging Face 上，往往可以从模型的 `config.json`
  文件里查到权重的数据类型。其中的 `torch_dtype`
  属性表示模型权重所用的精度。详细内容请阅读
  [LLM 量化](/model-preparation/llm-quantization/)。

推理服务所需的显存不只用来放权重。例如，70 亿个参数的模型采用 FP16
精度时，光是权重就大约需要 14 GB 显存，所以可能装得进 16 GB 的
GPU。不过，这并不意味着这块 GPU
的显存余量足以支撑生产环境中的推理。单个短请求或许能跑通，但提示词更长、批次更大或并发用户更多，都可能很快耗尽剩余显存。

运行时，显存开销最大的通常是
[KV 缓存](/inference-optimization/kv-cache-offloading/)。它存储注意力的键和值，这样模型在解码时就能复用之前的
token，不必重新计算。缓存会随序列长度和活跃请求数的增加而增大。推理服务引擎还需要显存来存放临时激活值和工作空间缓冲区。框架分配的显存也要算在内，有时还要为
CUDA graph
留出显存。如果权重之外只留出一点点显存，就只能处理短上下文和小批次，并发也上不去。

粗略估算推理服务所需显存的公式如下：

```bash
Memory (GB) = P * (Q / 8) * (1 + Overhead)
```

- **P**：参数量（以十亿为单位）
- **Q**：精度位数（如 16、32），除以 8 是把位数换算成字节数
- **Overhead**（%）：权重之外，推理服务还需要的显存，例如 KV
  缓存、激活值缓冲区、工作空间显存，以及框架和运行时预留的显存

按百分比计入开销是快速估算显存需求的简便办法，并不是精确的容量模型。KV
缓存占用多少显存，取决于序列长度、批量大小、并发数、层数和隐藏维度（hidden
size）。因此，长上下文工作负载所需的显存余量可能比按 10%～30%
简单估算的结果多得多。

用下面的计算器估算模型需要多少显存：

<GPUMemoryCalculator />

:::note
并非所有 GPU 都原生支持所有精度格式。A100 等 Ampere 架构的 GPU 支持
INT8，但硬件层面不支持 FP8。原生支持 FP8 需要 Hopper、Ada
或更新的架构。如果推理栈依赖 FP8 kernel，请确认 GPU 支持这些
kernel。有些 4 位模型采用 INT4 量化，而原生支持 FP4 则依赖更新的架构和软件栈。
:::

<LinkList>

## 延伸阅读 {#additional-resources}

- [GPU 架构基础](/kernel-optimization/gpu-architecture-fundamentals/)
</LinkList>
