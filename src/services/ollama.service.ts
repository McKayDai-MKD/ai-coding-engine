/**
 * OllamaService - 本地模型服务
 *
 * 提供 Ollama API 集成、模型管理、生成请求功能
 */

/**
 * 模型信息
 */
interface OllamaModel {
  name: string;
  size?: number;
  modified_at?: string;
}

/**
 * 生成请求
 */
interface GenerateRequest {
  model: string;
  prompt: string;
  stream?: boolean;
  options?: Record<string, any>;
}

/**
 * 聊天请求
 */
interface ChatRequest {
  model: string;
  messages: Array<{ role: string; content: string }>;
  stream?: boolean;
}

/**
 * 嵌入请求
 */
interface EmbeddingRequest {
  model: string;
  prompt: string;
}

/**
 * OllamaService Ollama 服务
 */
class OllamaService {
  private baseUrl: string;
  private models: OllamaModel[] = [];

  constructor(options?: { baseUrl?: string }) {
    this.baseUrl = options?.baseUrl || 'http://localhost:11434';
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  async listModels(): Promise<OllamaModel[]> {
    // 在实际实现中会调用 GET /api/tags
    return this.models;
  }

  _setModels(models: OllamaModel[]): void {
    this.models = models;
  }

  hasModel(name: string): boolean {
    return this.models.some(m => m.name === name);
  }

  buildGenerateRequest(options: {
    model: string;
    prompt: string;
    stream?: boolean;
    options?: Record<string, any>;
  }): GenerateRequest {
    return {
      model: options.model,
      prompt: options.prompt,
      stream: options.stream ?? false,
      options: options.options,
    };
  }

  buildChatRequest(options: {
    model: string;
    messages: Array<{ role: string; content: string }>;
    stream?: boolean;
  }): ChatRequest {
    return {
      model: options.model,
      messages: options.messages,
      stream: options.stream ?? false,
    };
  }

  buildEmbeddingRequest(options: {
    model: string;
    prompt: string;
  }): EmbeddingRequest {
    return {
      model: options.model,
      prompt: options.prompt,
    };
  }

  async pullModel(name: string): Promise<{ name: string; status: string }> {
    // 在实际实现中会调用 POST /api/pull
    // 并添加到模型列表
    if (!this.hasModel(name)) {
      this.models.push({ name });
    }

    return {
      name,
      status: 'success',
    };
  }

  async generate(request: GenerateRequest): Promise<{ response: string }> {
    // 在实际实现中会调用 POST /api/generate
    return {
      response: 'Generated response',
    };
  }

  async chat(request: ChatRequest): Promise<{ message: { role: string; content: string } }> {
    // 在实际实现中会调用 POST /api/chat
    return {
      message: {
        role: 'assistant',
        content: 'Chat response',
      },
    };
  }

  async embeddings(request: EmbeddingRequest): Promise<{ embedding: number[] }> {
    // 在实际实现中会调用 POST /api/embeddings
    return {
      embedding: [0.1, 0.2, 0.3],
    };
  }
}

/**
 * 创建 OllamaService 实例
 */
export function createOllamaService(options?: { baseUrl?: string }): OllamaService {
  return new OllamaService(options);
}