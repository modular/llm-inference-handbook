---
sidebar_position: 1
description: 了解通过 Serverless API 调用 LLM 与自托管部署 LLM 有哪些区别。
keywords:
    - Serverless 与自托管 LLM 推理
    - Serverless API, 托管 API, Serverless LLM, Serverless 推理
    - 自托管 LLM, 自托管推理, 开源 LLM, 定制 LLM
    - LLM 推理成本
source_commit: 09db8c388237255eed5440fc5edec01ff8018b90
---

# Serverless 与自托管 LLM 推理

用 LLM 开发应用，基础设施通常有两大选择：通过托管 API 使用
**Serverless**（无服务器）方案，或采用**自托管**（self-hosted）方案。这两种方案适合作为两端来对比，但实际的生产部署可以落在两者之间的任何位置。在易用性、定制能力、可扩展性和合规性上，两种方案各有取舍。

## Serverless LLM 推理 {#serverless-llm-inference}

OpenAI、Anthropic 等托管 API 服务商提供的 Serverless
推理（inference）服务，大大简化了应用开发。服务商负责管理底层的一切，你只需按用量付费，无需承担基础设施开销。

这类服务背后不只有 GPT-5、Claude-Sonnet-4.5 等闭源模型（proprietary
model）。Together AI、Fireworks 等平台也通过 Serverless 端点提供
DeepSeek-R1、Llama 4 等开源模型。

Serverless API 的主要优势包括：

- **简单易用**：几乎不用做配置就能快速上手，一个 API
  密钥加几行代码就够了。你无需管理硬件、软件环境或复杂的扩缩容逻辑。
- **快速制作原型**：非常适合快速验证想法、制作演示或开发内部工具，省去基础设施开销。
- **硬件抽象**：大规模自托管 LLM 通常需要高端 GPU，如 NVIDIA A100 或
  H100。Serverless API 屏蔽了底层硬件的复杂性，你可以避开 GPU
  短缺、配额限制和资源分配延误等问题。

## 自托管 LLM 推理 {#self-hosted-llm-inference}

自托管 LLM 推理，就是由你部署和管理自己的
[LLM 基础设施](/infrastructure-and-operations/what-is-llm-inference-infrastructure/)。你可以使用云端
GPU、虚拟私有云（virtual private
cloud，VPC）或本地部署（on-prem）的服务器。模型如何部署和优化、服务如何扩缩容，都由你根据应用需求决定。

自托管的主要好处包括：

- **数据隐私与合规**：从检索增强生成（retrieval-augmented generation，RAG）到 AI
  智能体，许多现代应用都用到了
  LLM。这些系统往往需要频繁访问客户资料、病历或财务信息等敏感数据。受监管行业的机构有合规和隐私要求，往往无法接受把这些数据交给外部服务处理。自托管
  LLM 能确保数据始终留在你自己的安全环境内。
- **深度定制与优化**：选择自托管，你可以根据具体需求调整推理过程，例如：
  - 精细调整延迟和吞吐量之间的平衡。
  - 实施[预填充-解码分离](/inference-optimization/prefill-decode-disaggregation/)（prefill-decode
    disaggregation）、[前缀缓存](/inference-optimization/prefix-caching/)（prefix
    caching）和[投机解码](/inference-optimization/speculative-decoding/)（speculative
    decoding）等高级优化。
  - 针对长上下文或[批处理](/inference-optimization/static-dynamic-continuous-batching/)（batch
    processing）场景做优化。
  - 强制使用约束解码（structured decoding），确保输出遵循严格的 Schema。
  - 用专有数据[微调模型](/model-preparation/llm-fine-tuning/)，取得竞争优势。
- **性能可预期，系统可掌控**：自托管 LLM 时，系统的行为和性能完全由你掌控。外部
  API
  速率限制或服务商突然调整政策，都可能影响应用的性能和可用性，而自托管不受这些因素左右。

## 两种方案对比 {#comparison-summary}

选择 Serverless 还是自托管 LLM
推理，取决于你对易用性、数据隐私、性能优化和控制权的具体需求。

| 比较项                 | Serverless API                       | 自托管推理                           |
|------------------------|--------------------------------------|--------------------------------------|
| **易用性**             | 高（API 调用简单）                   | 较低（需要部署和维护 LLM）           |
| **数据隐私与合规**     | 有限                                 | 完全掌控                             |
| **定制能力**           | 有限                                 | 可自由定制                           |
| **大规模使用时的成本** | 较高（按用量付费，开支可能大幅上升） | 可能较低（基础设施可预期且经过优化） |
| **硬件管理**           | 无需自行管理                         | 需要配置和维护 GPU                   |

## 如何看待成本 {#how-to-think-about-costs}

使用 Serverless API，token
单价固定，总开支随用量线性增长。早期做原型时，这种计费方式没什么问题，但到了生产环境，用不了多久就会花费不菲。

自托管的前期工作量和基础设施投入都更大。不过，随着规模扩大，每个 token
的成本会显著下降，如果采用
[KV 缓存卸载](/inference-optimization/kv-cache-offloading/)（KV cache
offloading）等推理优化技术，降幅尤其明显。

在采用 AI 的不同阶段，你不妨重新评估部署方案，权衡敏捷性与控制权。

还有一点值得留意：Serverless 和自托管的成本都在持续下降，原因包括：

- 竞争加剧，API 持续降价。从 OpenAI 等服务商身上就能看出这一趋势：如图 1
  所示，它们的 token 价格一路大幅下调。

  <figure>
  <img src={require('@site/docs/getting-started/img/gpt-cost-drop.png').default} alt="" />
  <figcaption><b>图 1</b> 与 GPT-4 水平相当的模型在不同时期的 token 单价。来源：<cite><a href="https://x.com/eladgil/status/1827521805755806107">davidtsong</a></cite>。</figcaption>
  </figure>

- GPU 硬件效率越来越高，价格也越来越低。
- vLLM、SGLang 和 MAX 等项目提高了模型推理效率。
- 开源模型的表现越来越好，借助各种优化技术，所需资源也更少。

## 何时从 Serverless 起步，何时自己掌控推理 {#when-to-start-serverless-and-when-to-take-control}

如果你刚开始使用 LLM，Serverless API
很适合用来快速起步。用它做原型很容易，入门门槛也低，你可以验证应用场景，不用操心基础设施。

不过，方便也有代价。即便用的是 Serverless
API，推理服务（serving）怎么做，仍要由你决定：选哪种端点，怎样把服务接入应用和数据系统，如何管理数据隐私边界，以及随着流量增长，该如何考量延迟和开支。

随着 AI 应用场景增多，你对性能、隐私和差异化的需求也在增长，Serverless
的局限就很难忽视了。任何公司要做好 AI
产品，光有好模型还不够。**有了推理层，模型才能真正发挥作用**。单靠第三方 API
或许能让应用起步，却给不了你需要的长期控制权或竞争优势。相比自托管推理，使用
Serverless 模型 API 很难精细地调优性能和优化成本。你和别人调用的不过是同一个
API。缺少定制空间，就很难在以下几方面建立持久的优势：

1. **复合 AI 系统**是顶尖团队胜出的关键。他们把多个模型和工具串联起来，组成丰富而灵活的工作流。
2. **定制推理栈**让你能针对不同工作负载设计架构，满足具体的服务等级协议（service-level
   agreement，SLA）要求和成本目标。
3. **微调模型和定制模型**在两方面有通用 API
   无法比拟的优势：特定领域的准确性（accuracy）和知识产权保护。

归根结底，**推理质量就是产品质量**。如果关键业务依赖
AI，基础设施就必须快速、可靠、安全，并且按你的目标量身定制。

到了这一步，就该从调用 API 转向自己掌控推理了。

## 选择自托管，需要解决哪些问题？ {#what-do-i-need-to-solve-if-i-choose-self-hosting}

选择自托管，你就能掌控
[LLM 推理栈](/infrastructure-and-operations/what-is-llm-inference-infrastructure/)，也得负责运维。除了配置
GPU 服务器，还要考虑以下问题：

- **搭建和维护所需的 DevOps 工时**：搭建基础设施、管理部署、保障系统平稳运行都需要人手。
- **监控和告警系统**：需要建立可观测性，涵盖首 token 延迟（time to first
  token，TTFT）和每秒 token 数（tokens per second，TPS）等 LLM
  特有的指标，以便跟踪性能、发现故障并持续满足 SLA 要求。
- **数据传输和存储成本**：需要处理大型模型文件，管理云上的带宽或磁盘 I/O 费用。
- **潜在的停机损失和冗余成本**：既要保障高可用性，也要规划故障转移（failover），以应对硬件故障或服务中断。
- **冷启动慢**：启动 GPU 实例、拉取 LLM
  容器镜像、将模型权重载入显存都需要时间。要快速扩缩容、应对实时或突发工作负载，缩短启动时间至关重要。

不过，你不必一切都从头做起。推理平台可以帮你降低这些成本、减少运维开销，从长远看，这样做可能更划算。

<ContactCallout>

如果你有意在全托管推理平台上部署，我们提供可扩展的分布式架构和量身定制的推理优化，帮助企业托管开放
LLM（open LLM）和定制 LLM。

</ContactCallout>

## 常见问题 {#faqs}

### 什么是自托管 AI？ {#what-does-self-hosted-ai-mean}

自托管 AI 就是在自己的基础设施上运行和管理 AI
模型，例如在自有数据中心本地部署，或使用私有云、专用 GPU 服务器。

选择自托管，数据隐私、性能调优和成本优化就完全掌握在你自己手里。它适合有以下需求的团队：

- 部署 DeepSeek-R1 等开源模型
- 采用特定优化技术定制模型
- 用专有数据微调模型
- 满足内部合规要求或数据主权（data sovereignty）要求

### 闭源模型比开源模型更强吗？ {#are-proprietary-models-more-powerful-than-open-source-models}

不一定，要看你的目标。

闭源模型用海量数据集训练，再用先进的对齐（alignment）技术改进，因此在通用推理（reasoning）、编程和对话质量上往往领先。如果你想立刻用上高性能模型，又不想管理基础设施，闭源模型就很合适。

Llama、Qwen 和 DeepSeek
等开源模型的可控性、透明度和灵活性都要高得多。你可以微调模型，在任何地方部署，还可以针对延迟和成本做优化。开放模型与闭源模型之间的差距已经迅速缩小，在特定领域的工作负载上尤其如此。

例如，在法律、医疗或金融领域，用专有数据微调开源 LLM
后，它在相应领域就有可能超过闭源模型。如今许多行业需要的，正是这种针对特定领域的专业化。
