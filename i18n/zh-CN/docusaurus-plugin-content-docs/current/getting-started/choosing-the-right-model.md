---
sidebar_position: 2
description: 为你的应用场景选择合适的模型。
keywords:
    - 如何选择 LLM
    - 为生产环境选择 LLM
    - 基座模型与指令微调模型
    - 稠密模型与 MoE 模型
    - 指令微调模型
    - 开源 LLM
source_commit: d8ae3968d6c4974cb9c9a3e4e838b01512cd7bed
---

import ModelExplorer from '@site/src/components/ModelExplorer';

# 选择合适的模型

开发 AI 应用时，选定合适的 LLM 是最早要做的决定之一。

不同模型的设计用途各不相同。有些模型训练时以生成文本为目标，有些针对遵循指令做了优化，还有些侧重效率或多模态（multimodal）任务。

<ModelExplorer />

## 什么是基座模型？ {#what-are-base-models}

基座模型（base model）也称基础模型（foundation model），是大多数 LLM
的起点。这类模型通常用海量文本语料做无监督学习，不需要标注数据。

这一初始阶段叫预训练。模型在这个阶段学习通用的语言规律，包括语法、句法、语义和上下文等。经过预训练，模型能预测下一个词（或
token），也能做简单的少样本学习（只看几个示例就能处理任务）。不过，模型还不懂如何遵循指令，默认也没有针对特定任务做过优化。

要让模型派上用场，通常要借助指令微调（instruction
fine-tuning）等技术，在精心整理的数据集上微调。以基座模型为起点，可以得到以下模型：

- 指令微调模型
- 对话模型（chat model）
- 经过微调的领域模型
- 经 RLHF 对齐的模型

基座模型示例：Qwen3.5-0.8B-Base、DeepSeek-V3-Base、GPT 式预训练模型

## 指令微调模型与对话模型 {#instruction-tuned-vs-chat-models}

指令微调模型建立在基座模型之上。完成初始预训练后，模型进入第二阶段，用指令及其对应回答组成的数据集继续训练。

模型在这一过程中学会更可靠地遵循用户的[提示词](/model-interaction/prompt-engineering/)，从而更好地与人类预期对齐。这类模型理解任务意图，对下面这类指令的回答也更连贯：

- “总结这篇文章。”
- “解释 LLM 推理的原理。”
- “列出远程办公的利弊。”

这样一来，模型更适合用在聊天机器人、虚拟助手和直接与用户交互的 AI
工具等实际应用中。

如果 LLM
的名字里有“Instruct”，一般表示模型经过了指令微调。不过，“Instruct”模型不一定是功能完整的聊天机器人。这类模型的优化目标是完成给定任务或遵循指令，而非维持多轮对话。

相比之下，对话模型通常还会进一步微调（往往用到对话数据和
RLHF/DPO），以便在交互式聊天机器人场景中表现良好。这类模型应当能处理跨轮次的上下文，并与多位参与者交互。更多内容请阅读[指令微调与对话微调](https://builder.aws.com/content/2ZVa61RxToXUFzcuY8Hbut6L150/what-is-an-instruct-model-instruction-and-chat-fine-tuning)。

指令微调模型示例：Meta-Llama-3-8B-Instruct、Qwen3-4B-Instruct-2507、Kimi-K2-Instruct-0905

## 稠密模型与混合专家模型（MoE） {#dense-models-vs-mixture-of-experts-moe-models}

大多数传统 LLM 都是稠密模型（dense model）。这意味着在推理时，处理每个 token
都要用到网络中的全部参数。

[DeepSeek-V4 Pro](https://www.modular.com/models/deepseek-v4-pro)
等混合专家模型（Mixture of Experts，MoE）的做法和传统稠密模型不同。MoE
模型不会对每个输入都使用全部参数，而是包含多个专门的子网络，称为**专家**，各自专注于不同类型的数据或任务。

推理时，模型根据输入的特点只激活部分专家。借助这种选择机制，模型可以更有选择地把计算路由到不同的专家，具体调用哪些专家取决于内容或上下文。因此，MoE
模型把工作负载分摊到大规模网络中，提高了可扩展性和效率，同时让单次推理的计算成本保持在可控范围内。

| 模型类型 | 工作原理         | 优点                 | 缺点           |
|----------|------------------|----------------------|----------------|
| 稠密     | 使用全部参数     | 架构简单             | 规模大时成本高 |
| MoE      | 有选择地激活专家 | 扩大模型规模时效率高 | 路由更复杂     |

## 将 LLM 与其他模型搭配使用 {#combining-llms-with-other-models}

现代 AI 应用很少只用单个 LLM。许多先进的系统靠的是把 LLM
与其他类型的模型组合起来，每种模型专门处理一种模态或任务。这样，系统就能突破纯文本生成的局限，变得更强大，支持多模态，也具备任务感知能力。

常见的例子包括：

- **小型语言模型**（Small Language
  Model，SLM）：用于对延迟和资源占用有要求的轻量任务。可以充当备用模型，也可以用作端侧助手（on-device
  assistant），无需依赖完整的 LLM 就能处理基本交互。
- **嵌入模型**（embedding
  model）：把文本、图像等输入转成向量表示，适用于语义搜索（semantic
  search）、RAG 流水线、推荐系统和聚类。
- **图像生成模型**：Stable Diffusion 等模型根据文本提示词生成图像。搭配 LLM
  后，可以支持更高级的文生图工作流，例如创意助手、内容生成工具或多模态智能体。
- **视觉语言模型**（vision language model，VLM）：NVLM 1.0 和 Qwen2.5-VL
  等模型兼具视觉和文本理解能力，支持图像描述生成、视觉问答、根据截图和示意图做推理（reasoning）等任务。
- **语音合成模型**（TTS）：可以把文本转成听起来自然的语音。与 LLM
  集成后，可以用于语音智能体、无障碍界面或沉浸式体验。

更多内容请阅读[多模型推理流水线](/infrastructure-and-operations/multi-model-inference-pipelines/)。

## 从哪里获取模型 {#where-to-get-models}

确定需要哪类模型后，接下来的问题很简单：到底去哪里找这些模型？

如今，大多数团队不会从头训练模型，而是从开放模型托管平台拉取模型，经过调整后部署。

### Hugging Face {#hugging-face}

[Hugging Face](https://huggingface.co/models)
是大多数团队默认的起点。它托管了数十万个开放模型，覆盖文本、视觉、音频和多模态任务。可以在这里找到基座模型、指令微调模型、对话版本、嵌入模型和扩散模型（diffusion
model）。Hugging Face
还提供许多[微调](/model-preparation/llm-fine-tuning/)版和[量化](/model-preparation/llm-quantization/)版模型。不用自己微调，就能轻松试用指令微调模型或显存占用较低的模型。

大家选用它的原因：

- 生态规模大，社区使用广泛
- 模型卡（model card）清楚列出许可证、基准测试结果和预期用途
- 大多数推理框架都原生支持，例如
  vLLM、SGLang、MAX、TensorRT LLM
- 权重、配置文件和分词器容易获取

要注意，**Hugging Face 上各模型的获取门槛并不相同**。有些模型完全开放，无需身份验证就能下载。另一些则是受限模型（gated
model）：你必须接受特定许可条款，并使用
[Hugging Face 访问令牌](https://huggingface.co/docs/hub/en/security-tokens)获取权重。

这通常出现在以下几种情况：

- 模型采用有限制的许可证或自定义许可证
- 作者想知道谁在使用模型
- 模型发布时面向研究用途或受控的商业用途

实际操作中，这意味着你可能需要：

- 注册 Hugging Face 账号
- 生成访问令牌
- 将这个访问令牌传给[推理框架](/getting-started/choosing-the-right-inference-framework/)或部署环境，例如通过
  `HF_TOKEN` 这样的环境变量传递

访问受限的模型往往使用条款更严格，运维方面打磨得没那么到位，或长期可用性方面的保障更少。

一条简单的经验法则：如果模型需要访问令牌和人工审批，基于它开发之前，先仔细确认它是否满足生产环境和法律方面的约束。

还要留意以下几点：

- 许可证有差异（Apache-2.0、MIT、自定义许可证）
- 光看参数量看不出显存要求
- 有些模型是研究级的，还达不到生产使用的要求

测试前一定要读模型卡。模型到底擅长什么、不擅长什么，模型卡里有说明。

### ModelScope {#modelscope}

[ModelScope](https://www.modelscope.cn/models) 由 Alibaba
运营，是主要的开放模型托管平台之一。它在以下几类模型上覆盖很全面：

- 中文和多语言 LLM
- 视觉语言模型
- 语音模型和多模态模型
- 针对本土和区域性应用场景优化的模型

如果产品面向中文用户，或部署地区访问 Hugging Face 可能较慢或受限，团队往往会先去
ModelScope 找模型。这里发布的许多模型最终也会出现在 Hugging Face
上，但有些模型在一段时间内会优先在 ModelScope 发布，或只在 ModelScope 上提供。

### OpenRouter {#openrouter}

与其说 [OpenRouter](https://openrouter.ai/)
是传统的“模型托管平台”，不如说它是模型访问层。

使用 OpenRouter，无需下载权重或自己运行模型，就可以：

- 通过同一个 API 访问许多开放模型和闭源模型
- 比较不同模型的行为、延迟和成本
- 在不同模型之间动态路由流量

这适合早期原型开发、A/B
测试，或在决定自托管之前评估模型。不过，如果需要在大规模使用时严格控制性能、数据或成本，OpenRouter
并不能取代自己掌控的推理栈。

## 模型权重格式 {#model-weight-formats}

下载开源
LLM，通常下载的是模型权重。模型权重是模型学到的参数，存储着训练中获得的知识。权重通常以文件形式分发，可供推理框架加载。

LLM 生态中常用的权重格式有几种。

### PyTorch 检查点 {#pytorch-checkpoints}

许多模型最初以 PyTorch 检查点（checkpoint）文件的形式发布，扩展名往往是：

```bash
pytorch_model.bin
model.pt
```

这些文件以序列化格式存储模型参数，PyTorch
可以直接加载。不过，传统的检查点格式有几个缺点：

- 加载可能较慢
- 可能需要反序列化
- 有些格式允许执行任意代码，存在安全隐患

由于这些局限，现在发布的许多模型采用了更安全的替代格式。

### Safetensors {#safetensors}

Safetensors 是目前最常用的 LLM 权重分发格式之一。这一格式由 Hugging Face
推出，用来替代 PyTorch 检查点，既安全又快速。

主要特点：

- 避免执行任意代码，保障加载安全
- 内存映射速度快，可以高效加载权重
- 得到 vLLM、TensorRT LLM、SGLang 和 MAX 等推理框架的广泛支持

示例文件：

```bash
model-00001-of-00004.safetensors
model-00002-of-00004.safetensors
model-00003-of-00004.safetensors
model-00004-of-00004.safetensors
```

大模型常会切分成多个文件，方便下载和管理。

模型切分成多个 safetensors 文件来分发时，常会看到名为
`model.safetensors.index.json`
的文件。这个文件相当于映射索引，告诉加载器每个参数张量存放在哪里。对大多数用户而言，这个过程由推理框架自动处理。不过，遇到以下情况时，了解索引文件能帮上忙：

- 排查模型加载问题
- 修改模型权重
- 使用自定义检查点

### GGUF {#gguf}

GGUF 是为高效本地推理设计的模型格式，尤其适合搭配 llama.cpp 等工具使用。GGUF
模型通常：

- 经过量化，以减少内存占用
- 针对 CPU 环境或 GPU 资源有限的环境做了优化
- 在本地运行模型时很受欢迎

示例文件：

```bash
model.Q4_K_M.gguf
```

量化类型（如 Q4、Q5 或 Q8）表示模型权重的压缩程度。

## 常见问题 {#faqs}

### 基座模型和指令微调模型有什么区别？ {#what-is-the-difference-between-base-and-instruct-models}

基座模型用原始文本做预训练，学习语言规律。指令微调模型则经过微调，学会遵循提示词、完成任务。

### 如何读懂 LLM 的命名规则 {#how-to-understand-llm-naming-conventions}

有些 LLM
的名字又长又难懂，但通常包含有用的信息，说明模型的架构、规模和能力。学会解读之后，比较模型、选出合适的模型就容易多了。

<figure>
  <Diagram name="llm-naming" alt="" />
  <figcaption><b>图 1</b> LLM 名称的构成。</figcaption>
</figure>

- 数字通常表示模型的参数量。字母 B 代表十亿个参数。
- “Instruct”表示模型经过了指令微调。“Chat”模型针对多轮对话做了优化。
- 有些模型有[“量化”版本](/model-preparation/llm-quantization/)，即模型权重经过压缩，以减少显存占用。
- 有些模型的名字带有年份、月份或日期，标明发布或更新时间，方便用户快速判断模型是哪一代。
- MoE 模型的名字里有时会有两个数字，例如
  Qwen3.5-35B-A3B，用来说明专家机制如何运作。这两个数字通常表示：
  - 专家总数
  - 推理时激活的专家数
