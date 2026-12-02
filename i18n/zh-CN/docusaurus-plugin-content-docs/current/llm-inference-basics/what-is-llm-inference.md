---
sidebar_position: 1
description: LLM 推理是指利用训练好的语言模型，根据提示词生成响应或预测结果的过程。
keywords:
    - LLM, 大语言模型
    - 什么是 LLM 推理
    - LLM 推理, AI 推理, 推理层
source_commit: 4b20ab2ffbf35ce03f3fc0f9d010099e2c6d968f
---

import RequestLifecycle from '@site/src/components/RequestLifecycle';

# 什么是 LLM 推理？

LLM 推理（inference）是指用训练好的 LLM（如 GPT-5、GLM-5 和 DeepSeek-V3.2
等），根据用户输入生成有意义的输出。用户输入通常是自然语言[提示词](/model-interaction/prompt-engineering/)。推理过程中，模型利用自身的海量参数处理提示词，生成文本、代码片段、摘要或译文等内容。

本质上，推理就是 LLM 真正“投入工作”的时刻。常见场景包括：

- **客服聊天机器人**：针对客户的提问，实时生成个性化、贴合上下文的答复。
- **写作助手**：补全句子、纠正语法或总结长文档。
- **开发者工具**：将自然语言描述转换为可执行的代码。
- **AI 智能体**：自主完成复杂的多步推理（reasoning）和决策。

用下面的可视化组件看看请求在 LLM 推理过程中如何流转。详细内容请阅读
[LLM 推理的工作原理](/llm-inference-basics/how-does-llm-inference-work/)。

<RequestLifecycle />

## 什么是推理服务器？ {#what-is-an-inference-server}

**推理服务器**（inference server）是负责管理 LLM
推理运行的组件。它加载模型，连接所需的硬件（如
GPU），并处理应用发来的请求。收到提示词后，服务器会分配资源、执行模型并返回输出。

LLM 推理服务器做的远不只是接收请求、返回结果，还提供大规模运行 LLM
所必需的功能，例如：

- **批处理**（batching）：合并多个请求，提高 GPU 效率
- **流式输出**（streaming）：边生成边发送 token，降低延迟
- **扩缩容**：根据需求增减副本
- **监控**：暴露用于性能分析和调试的指标

在 LLM 领域，**推理服务器**和**推理框架**（inference
framework）这两个说法常常混用，但侧重点略有不同：

- **推理服务器**通常强调的是运行时组件，负责接收请求、运行模型并返回结果。
- **推理框架**往往突出的是范围更广的工具集或库，提供
  API、优化和集成，以便高效地提供模型服务。

主流的[推理框架](/getting-started/choosing-the-right-inference-framework/)包括
vLLM、SGLang、MAX 和 TensorRT LLM。它们的设计目标是尽可能提高 GPU 效率，并简化
LLM 的大规模部署。

## 服务和推理有什么区别？ {#whats-the-difference-between-serving-and-inference}

推理是计算本身，服务（serving）是在生产环境中把这种计算提供给用户和应用的过程。

日常交流中，这两个词常常混用，因为现代框架两件事都做。vLLM、SGLang、MAX 和
TensorRT LLM 这类工具不仅能高效运行推理，还负责管理请求、对外提供
API。所以，“推理框架”和“服务框架（serving framework）”往往指的是同一批系统。

但严格来说，两者并不相同。一旦你开始设计基础设施，这个区别就很重要了。

- 推理是前向传播（forward pass）：输入 token，输出下一个 token
  的概率分布，在预填充（prefill）和解码循环中反复执行，这是计算层面的操作。你可以在
  Jupyter Notebook 或 Python
  脚本里运行推理，根本用不着服务器。这依然是推理，只是你没有对外提供任何服务。
- 服务则是把这种能力变成可靠的生产服务所需的一切：API
  接口（HTTP/gRPC）、请求排队和调度、对并发请求做批处理、在副本之间做负载均衡、自动扩缩容、模型加载和版本管理、健康检查、可观测性，以及资源分配等。

所以，有人混用这两个词时，通常只是说得不严谨：他们的推理引擎（inference
engine）恰好也充当了服务器，这种情况很常见。

## 什么是推理优化？ {#what-is-inference-optimization}

**推理优化**是让 LLM
推理更快、成本更低、资源利用更高效的一系列技术。目标是在不损害模型质量的前提下降低延迟、提高吞吐量并减少硬件成本。

常见的策略包括：

- [连续批处理](/inference-optimization/static-dynamic-continuous-batching/)（continuous
  batching）：动态组合请求，提高 GPU 利用率
- [KV 缓存管理](/inference-optimization/kv-cache-offloading/)（KV cache
  management）：复用或卸载注意力缓存，高效处理长提示词
- [投机解码](/inference-optimization/speculative-decoding/)（speculative
  decoding）：用更小的草稿模型（draft model）加速 token 生成
- [量化](/model-preparation/llm-quantization/)（quantization）：以更低精度（如
  INT8、FP8）运行模型，节省显存和算力
- [前缀缓存](/inference-optimization/prefix-caching/)（prefix
  caching）：缓存提示词中的公共片段，减少重复计算
- [多 GPU 分布式部署与并行](/inference-optimization/data-tensor-pipeline-expert-hybrid-parallelism/)：把
  LLM 拆分到多块 GPU 上，以支持更大的上下文窗口

在实际应用中，推理优化能让原本响应迟缓、成本高昂的应用变得更快、更经济。

更多内容请阅读[推理优化](/inference-optimization/)一章。

## 为什么需要了解 LLM 推理？ {#why-should-i-care-about-llm-inference}

你可能会想：“我只是在调用 OpenAI 的 API，真的需要了解推理吗？”

OpenAI、Anthropic 等提供的 Serverless（无服务器）API
让推理看起来很简单。你发送提示词，拿到响应，按 token
付费，底层基础设施、模型优化和扩缩容都由服务商处理。

但随着应用的发展，**推理会越来越重要**。

当业务发展到一定阶段，你迟早会在成本、延迟、定制化或合规性
等方面遇到 Serverless API 无法完全解决的问题。到那时，团队就
会开始考虑混合方案或自托管（self-hosted）方案。

尽早理解 LLM
推理（比如[批处理](/inference-optimization/static-dynamic-continuous-batching/)、[缓存](/inference-optimization/prefix-caching/)、[量化](/model-preparation/llm-quantization/)和[路由](/inference-optimization/inference-routing/)），会给你带来明显的优势，有助于你评估不同模型服务商和[推理框架](/getting-started/choosing-the-right-inference-framework/)的功能，这样你就能选得更明智、少踩坑，构建出扩展性更强的系统。

- **如果你是开发者或工程师**：在现代 AI 应用开发中，推理正变得和数据库、API
  一样基础。了解它的工作原理，能帮你设计出更快、更便宜、更可靠的系统。推理实现得不好，可能导致响应慢、算力成本高、用户体验差。
- **如果你是技术负责人**：推理效率直接影响成本。一套优化不佳的方案，耗费的 GPU
  小时数可能是优化得当时的 10
  倍，性能却更差。理解推理能帮你评估供应商、决定自研还是外购，并为团队设定切合实际的性能目标。
- **如果你只是对 AI 感兴趣**：推理正是见证奇迹的环节。了解它的工作原理，能帮你分清
  AI 的炒作与现实，让你成为更明智的消费者，在 AI 相关讨论中也能言之有物。

更多信息请阅读
[Serverless 与自托管 LLM 推理](/getting-started/serverless-vs-self-hosted-llm-inference/)。
