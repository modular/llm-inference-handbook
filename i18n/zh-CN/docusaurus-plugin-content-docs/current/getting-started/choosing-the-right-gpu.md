---
sidebar_position: 3
description: 为 LLM 推理选择合适的 NVIDIA 或 AMD GPU，例如 L4、A100、H100、B200、MI250X、MI300X 和 MI350X。
keywords:
    - NVIDIA GPU, AMD GPU
    - GPU 推理
source_commit: 18050fb8c86f378a08a2bafb685f0397ccb54fde
---

import GPUTable from '@site/src/components/GPUTable';

# 选择合适的 GPU

AI 团队自托管 LLM 时，选对 GPU
是前期最重要的决策之一。这个选择直接影响吞吐量、延迟、显存上限和总体成本。选型时很容易依赖
GPU 基准测试或 GPU 对比表，但这些数字很少能全面反映特定应用场景下的 LLM
工作负载。

## GPU、显卡与加速器的区别 {#gpus-vs-graphics-cards-vs-accelerators}

先分清几个术语。它们经常混用，但实际含义并不相同。

### GPU（图形处理器） {#gpu-graphics-processing-unit}

GPU 指处理器芯片本身。它最初是为图形渲染设计的，能同时执行数千项运算。在现代 AI
工作负载中，GPU 就像“大脑”，负责繁重的计算。

### 显卡 {#graphics-card}

显卡是装有 GPU
的整套硬件，包括芯片、显存（VRAM）、散热系统、电源接口和输出端口。也可能会见到“显示卡”“图形适配器”等叫法。GPU
只是显卡的一部分，却是核心部件。

### 加速器 {#accelerator}

加速器的范围更广，泛指用来加速特定计算的专用硬件。GPU
是加速器的一种，此外还有其他类型，例如：

- AI/ML 加速器，如 Google 的 TPU 和 Intel
  的神经网络处理单元（neural processing unit，NPU）
- 加密加速器
- 物理处理单元（PPU）
- 针对特定任务配置的现场可编程门阵列（FPGA）

关键区别在于：现代显卡都装有 GPU，GPU 都属于加速器，但并非所有加速器都是
GPU，也并非都面向图形处理。如今，许多 GPU 主要用于 ML/AI
训练和推理等非图形任务，而非图像渲染。

向云服务商租用算力时，费用通常只列在 **GPU**
一项下。但阅读服务商的宣传资料或博客时，就要弄清楚其中描述的究竟是什么。

## 为什么 GPU 选型对推理很重要 {#why-gpu-choice-matters-for-inference}

现代 AI 应用越来越依赖 LLM 等生成式 AI（GenAI）模型。与传统 ML
模型不同，这些模型的参数量可达数千亿，例如 DeepSeek-V3.1 有 6710
亿个参数。运行这种规模的模型，需要 NVIDIA H200 或 AMD MI300X 等性能极强的
GPU。有了这样的 GPU，再借助最新的优化技术，就能充分发挥它们的推理潜力。

不过，并非所有工作负载都需要这么强的算力。Llama-3.1-8B 等较小的开源 LLM 在
NVIDIA L4 或 AMD MI250 等中端 GPU
上运行就很高效。轻量模型甚至能在入门级显卡或普通云实例上运行。

要获得最佳性价比，关键是选适合工作负载的
GPU。选错了可能造成瓶颈，限制吞吐量，增加延迟，也推高成本。

## GPU 的主要类型 {#understanding-gpu-types}

不同 GPU 的设计用途各不相同。看 GPU
基准测试时，经常会看到数据中心卡、消费级显卡，甚至移动芯片放在一起比较。为推理工作负载选
GPU 之前，要先了解这些主要类型。

### 消费级 GPU {#consumer-gpus}

这类 GPU 起初面向游戏，但仍广泛用于运行较小的开源 LLM
和做实验。显存通常较小，但性价比高。典型型号如 NVIDIA RTX 4090 或 AMD Radeon RX
7900 XTX。

### 工作站 GPU {#workstation-gpus}

工作站显卡介于消费级硬件和数据中心硬件之间，适合对单机算力要求较高的专业用户。这类需求常见于
3D 设计、可视化或模型原型开发。NVIDIA RTX A6000 和 AMD Radeon Pro W6800
都属于这一类。

### 数据中心 GPU {#data-center-gpus}

企业依靠数据中心 GPU 运行大规模 AI 推理和高性能计算（HPC）工作负载。这类 GPU
显存容量大（40 GB～192 GB）、显存带宽高，还提供多实例 GPU（MIG）或 NVLink
等功能，用于跨集群扩展。NVIDIA A100、H100 和 B200，以及 AMD MI300X 和
MI350X，都属于这一类。

团队如果租用云上算力，或[本地部署 LLM](/getting-started/on-prem-llms/)，数据中心
GPU 通常最实用。

## GPU 选型的关键因素 {#key-considerations-for-choosing-gpus}

选 GPU
时，光看基准测试的数字还不够。哪款最合适，要结合硬件规格、工作负载规模和生态支持来判断。

### 显存（VRAM） {#gpu-memory-vram}

显存决定模型大小和上下文长度的上限，因为 GPU
推理时用到的所有数据都必须放在显存里：模型权重、激活值（activation）和 KV
缓存。权重决定了显存占用的基线，所以模型必须先放得下，才谈得上提供推理服务。例如，DeepSeek
V3 和 R1 有 6710 亿个参数，需要 8 块 NVIDIA H200 GPU（每块 141
GB）才能运行。相比之下，Phi-3 等较小的模型经过量化后，16 GB～24 GB
显存就放得下。剩余的显存再由 KV 缓存占用，这限制了能支持的上下文长度。

在生产环境中，主要难点往往是 KV
缓存。它的大小随序列长度线性增长，因此长上下文工作负载可能很快耗尽显存。要避免瓶颈，需要采用[分布式推理](/infrastructure-and-operations/distributed-inference/)技术，例如[预填充-解码分离](/inference-optimization/prefill-decode-disaggregation/)和
[KV 缓存卸载](/inference-optimization/kv-cache-offloading/)。

更多信息请阅读
[GPU 内存层次结构](/kernel-optimization/gpu-architecture-fundamentals/gpu-memory/)。

### 显存带宽 {#memory-bandwidth}

显存带宽指 GPU 在
[HBM](/kernel-optimization/gpu-architecture-fundamentals/gpu-memory/#hbm-high-bandwidth-memory)
和计算核心之间传输数据能达到的速率，单位是 GB/s 或 TB/s。对 LLM
推理来说，这是最重要的规格之一，因为**解码阶段内存受限**。每生成一个新
token，GPU 都必须从 HBM 再读一遍大部分或全部模型权重，还要读取不断增长的 KV
缓存，而每读取一个字节，所做的计算相对较少。

因此，单序列解码速度的理论上限大致如下：

```bash
maximum decode tokens/sec ≈ memory bandwidth / bytes read per token
```

例如，700 亿参数的模型以 FP16 存储时，权重约占 140 GB。H100 SXM 的 HBM 带宽约为
3.35 TB/s，按这个带宽计算，不计 KV 缓存等其他开销时，理论上限为每条序列约 24
token/s。

正因如此，预填充阶段（并行处理提示词）的表现与解码阶段差别很大。这也解释了为什么[批处理](/inference-optimization/static-dynamic-continuous-batching/)提高吞吐量的效果这么好：同一次读取的权重可以供多条序列复用，GPU
因此可以用更多的计算换来更小的显存带宽压力。

### 计算吞吐量 {#compute-throughput}

计算吞吐量（compute throughput）指 GPU
每秒能执行多少次数学运算，用每秒浮点运算次数（floating-point operations per
second，FLOPS）衡量。**预填充阶段计算受限**，限制它的正是计算吞吐量；编码长提示词、处理大批次，以及任何算术强度（arithmetic
intensity）高的工作负载都属于这种情况。现代数据中心 GPU
靠专用矩阵运算单元（NVIDIA Tensor Core、AMD Matrix
Core）达到这样的算力。精度每降一级，速率大约翻一番（如 FP16 → FP8 → FP4）。

看规格表时，要注意以下几点：

- **留意星号**：厂商经常给出稀疏条件下或最低支持精度下的峰值
  FLOPS。比较显卡时，精度要相同，稠密或稀疏的假设也要一致。
- **FLOPS 不是面向用户的指标**：最终要看的是[每秒 token 数和延迟](/llm-inference-basics/llm-inference-metrics/)（TTFT
  和 ITL）。即使 GPU 的 FLOPS
  很高，解码时也可能卡在[显存带宽](#memory-bandwidth)上，所以 FLOPS
  和显存带宽要结合起来看。
- **精度支持是硬门槛**：原生 FP8 需要 NVIDIA H 系列或更新的
  GPU。旧卡会退回到更高精度，失去吞吐量优势。

要进一步提高实际吞吐量，就用[投机解码](/inference-optimization/speculative-decoding/)、[预填充-解码分离](/inference-optimization/prefill-decode-disaggregation/)和[连续批处理](/inference-optimization/static-dynamic-continuous-batching/)等技术。

### GPU 互连 {#gpu-interconnect}

工作负载跨多块 GPU 运行时，无论是在单个节点内还是跨多个节点，交换数据（如 KV
缓存）的速度都取决于 GPU
互连。大模型如果采用[张量并行、流水线并行（pipeline parallelism）](/inference-optimization/data-tensor-pipeline-expert-hybrid-parallelism/)或其他[分布式推理技术](/infrastructure-and-operations/distributed-inference/)，互连尤其重要。如果互连太慢，增加
GPU 也许能扩大显存容量，却未必能带来预期的吞吐量提升或延迟降低。

- **节点内互连**：指同一台服务器内各 GPU 之间的通信。多 GPU
  推理需要紧密协作时，NVIDIA NVLink/NVSwitch 或 AMD Infinity Fabric
  等高带宽互连结构，往往比只用 PCIe 的方案快得多。例如在 H100 上，NVLink 提供
  900 GB/s 的 GPU 间双向带宽，约为单条 PCIe 5.0 链路双向带宽（128 GB/s）的
  [7 倍](https://www.nvidia.com/en-us/data-center/h100/)。
- **节点间互连**：指不同 GPU 服务器之间的网络连接。单个节点通常有 4～8 块
  GPU，不过也有规模更大或用途更专门的系统。如果受功耗、散热或外形规格等限制，单个节点承载不了模型或工作负载，就必须通过网络通信。实用的方案是
  InfiniBand（配合 GPUDirect RDMA）或经过深度调优的 RoCEv2 以太网。

一条经验法则是：尽可能把通信最密集的并行方式放在单个节点内。如果需要跨节点扩展，除了
GPU 型号，还要评估整个集群拓扑。

### 成本与供货情况 {#cost-and-availability}

消费级和工作站 GPU 容易买到，价格也低一些，但显存往往有限。数据中心 GPU
具备企业部署 AI 所需的规模和可靠性，不过**价格高昂**。NVIDIA H100 和 H200
等高性能 GPU 尤其如此。

对企业 AI 团队来说，更大的难题是 **GPU CAP 定理**：GPU
基础设施无法同时兼顾**控制权**（Control）、按需**获取 GPU**（Availability）和**价格**（Price）。

|                  | 超大规模云服务商 | NeoCloud（专营 AI 算力的云服务商，Serverless） | NeoCloud（长期合约） | 本地部署 |
|------------------|------------------|------------------------------------------------|----------------------|----------|
| **控制权**       | 高               | 低                                             | 中                   | 高       |
| 按需**获取 GPU** | 中               | 高                                             | 低                   | 低       |
| **价格**         | 高               | 中                                             | 低                   | 中       |

### 生态与框架支持 {#ecosystem-and-framework-support}

GPU 能发挥多大作用，取决于配套软件。NVIDIA 的优势在于 CUDA Toolkit 和 TensorRT
LLM 生态成熟。AMD 的 ROCm 软件栈在稳步改进，PyTorch、vLLM、SGLang 和 MAX
对它的支持越来越完善。

## 为开源 LLM 选配 GPU {#matching-gpus-to-open-source-llms}

不同模型表现最好的 GPU 型号各不相同。下表列出常见的 NVIDIA 和 AMD
GPU，以及适合在这些 GPU 上运行的开源
LLM。有些模型需要**多卡或多节点才能满足显存需求**，或者可能需要采用[量化](/model-preparation/llm-quantization/)等优化技术。

<GPUTable />

:::note
此表仅供参考。生产部署时，务必在目标硬件上对自己的模型做基准测试。
:::

需要留意以下几点：

- **FP8 支持**：如果选用 NVIDIA GPU，依赖原生 FP8 权重的 LLM 只能在 NVIDIA H
  系列或更新的 GPU 上运行，因为 A 系列显卡没有 FP8 硬件支持。
- **单卡与多卡**：有些模型用单卡就能运行，但用多块 GPU
  通常性能更好，例如在高并发场景下。
- **硬件灵活性**：大多数模型能在不同硬件上运行。例如，gpt-oss-20b 和
  gpt-oss-120b 可以在 NVIDIA A100、H100、H200 或 B200 GPU 上运行，也可以在 AMD
  MI300X、MI325X 或 MI355X GPU
  上运行。通常限制模型运行的是显存和集群规模，而非架构。请阅读
  [LLM 推理服务所需显存的计算方法](/getting-started/calculating-gpu-memory-for-llms/)。

<ContactCallout>

如果你正在为自托管 LLM 评估 GPU 方案，我们支持用同一套代码在 NVIDIA、AMD、Apple
Silicon、CPU
等硬件上运行开放模型和定制模型。你可以根据需要在本地运行模型、部署在自己的云上（BYOC），或使用共享端点和专用端点。

</ContactCallout>

## 常见问题 {#faqs}

### 权重什么时候加载到显存，怎么加载？ {#when-and-how-are-weights-loaded-into-gpu-memory}

服务启动时加载权重，具体流程如下：

1. 从磁盘（SSD 或网络存储）读取模型文件
   - 模型检查点（如 `.safetensors`、`.bin`）
   - 通过 CPU 读取
   - 读取速度比显存慢得多
   - 带宽：SSD 约 1 GB/s～10 GB/s
2. 在主机内存中暂存
   - 权重暂存在系统内存中
   - 往往会做反序列化或内存映射
   - 主机内存带宽：典型配置下约 50 GB/s～200 GB/s
3. 传输到
   [GPU HBM](/kernel-optimization/gpu-architecture-fundamentals/gpu-memory/#hbm-high-bandwidth-memory)
4. 权重一直缓存在 HBM 中，直到推理服务进程退出

复制完成后，权重就存放在 HBM 中，供每次前向传播反复读取。解码时，并不会从磁盘或
CPU 重新加载权重，而是直接复用 HBM 中的权重。

如果采用[张量并行](/inference-optimization/data-tensor-pipeline-expert-hybrid-parallelism/)，每块
GPU 存放每一层权重矩阵的一部分。

### AI 工作负载用什么 GPU 对比工具最好？ {#what-is-the-best-gpu-comparison-tool-for-ai-workloads}

多数通用 GPU 对比工具侧重游戏或图形性能，反映不了实际的 AI 推理工作负载。在 LLM
场景下，需要能测量[吞吐量以及 TTFT、ITL 等延迟指标](/llm-inference-basics/llm-inference-metrics/)的工具。

可以先查看 vLLM、SGLang、MAX 和 TensorRT LLM
等框架的基准测试结果。这些框架提供现成的脚本，用来比较不同 GPU 上的推理性能。

不过，这些框架通常需要手动配置和调优，可能很费时间。

### 在哪里可以买到或租到 GPU 服务器？ {#where-can-i-buy-or-rent-gpu-servers}

可以购买 GPU 服务器用于本地部署，也可以租用云
GPU，具体看规模、对控制权的要求和预算。

AWS、Google Cloud 和 Azure 等云服务商支持按需租用 H100、H200 或 MI300X GPU。

CoreWeave、Nebius 等 NeoCloud
租用成本更低，计费灵活。不过，在受监管环境或企业环境中，它们提供的控制权通常更少，合规保障也更少。

如果希望完全拥有硬件，可以直接向 Dell、GIGABYTE 或 HPE 等整机（original
equipment，OE）合作厂商购买 GPU 服务器。这些厂商直接与 NVIDIA 和 AMD
合作。这种做法控制权最大，但前期成本更高，采购周期也更长。

### 怎么查看自己的 GPU 型号？ {#how-can-i-check-what-gpu-i-have}

在大多数系统上，都可以用命令行工具快速查看 GPU 型号：

- **Linux**：`nvidia-smi`（NVIDIA）或 `amd-smi`（AMD）。
- **macOS**：`system_profiler SPDisplaysDataType`。
- **Windows**：打开**设备管理器** → **显示适配器**。

### 选 GPU 时，CUDA 和驱动版本有多重要？ {#how-important-are-cuda-and-driver-versions-when-choosing-a-gpu}

非常重要。GPU 性能不只取决于硬件。NVIDIA 驱动、CUDA 版本和框架构建版本（如
PyTorch、vLLM、SGLang、MAX 或 TensorRT
LLM）都得匹配。版本不匹配，就会报错、性能下降，或缺少
FP8、[FlashAttention](/kernel-optimization/flashattention/)
等功能。想从底层了解这些不匹配为什么会造成影响，请阅读
[GPU 架构基础](/kernel-optimization/gpu-architecture-fundamentals/)。

NVIDIA GPU 的软件栈中：

- **驱动**包含
  [CUDA Driver API](https://docs.nvidia.com/cuda/cuda-driver-api/index.html)，直接与
  GPU 通信
- **CUDA toolkit** 提供开发工具、编译器和库
- **cuDNN、cuBLAS 和 NCCL** 为 PyTorch 和大多数推理引擎提供运算支持
- **框架构建版本**是针对特定 CUDA toolkit 版本编译的

软件栈中任何一环版本过旧，都可能遇到这类问题：

- “CUDA driver version is insufficient”
- kernel 执行失败
- 吞吐量低
- 缺少 FP8、FlashAttention 或设备级优化

一条简单的经验法则：

- **驱动支持的 CUDA 版本**必须 ≥ 构建框架时所用的 **CUDA toolkit 版本**。
- 较新的驱动通常向后兼容较旧的 CUDA toolkit。
- 较旧的驱动无法运行较新的 CUDA 运行时。

可以用下面的命令确认驱动和 GPU 信息：

```bash
nvidia-smi

# Example output:
+---------------------------------------------------------------------------------------+
| NVIDIA-SMI 535.129.03             Driver Version: 535.129.03   CUDA Version: 12.2     |
|-----------------------------------------+----------------------+----------------------+
```

这表示驱动最高支持 CUDA 12.2 运行时。框架可以用 CUDA 12.2、12.1、11.8
等版本构建，但不能用 12.3 或更新的版本。

如需升级，请下载官方的
[CUDA toolkit](https://developer.nvidia.com/cuda-downloads)
和[驱动](https://www.nvidia.com/en-us/drivers/)安装包。
