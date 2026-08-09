import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { TransactionService } from '../transaction/transaction.service';
import { TRANSACTION_TOOLS } from './transaction-tools';

const MAX_TOOL_ITERATIONS = 5;

@Injectable()
export class OpenAiService {
  private readonly client: OpenAI;
  private readonly logger = new Logger(OpenAiService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly transactionService: TransactionService,
  ) {
    this.client = new OpenAI({
      apiKey: this.config.getOrThrow<string>('OPENAI_API_KEY'),
    });
  }

  async sendPrompt(message: string): Promise<string> {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'user', content: message },
    ];

    for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
      const response = await this.client.chat.completions.create({
        model: 'gpt-4o',
        messages,
        tools: TRANSACTION_TOOLS,
      });

      const responseMessage = response.choices[0]?.message;
      if (!responseMessage) {
        return '';
      }

      messages.push(responseMessage);

      const toolCalls = responseMessage.tool_calls;
      if (!toolCalls || toolCalls.length === 0) {
        return responseMessage.content ?? '';
      }

      for (const toolCall of toolCalls) {
        if (toolCall.type !== 'function') continue;
        const result = await this.executeTool(toolCall.function.name, toolCall.function.arguments);
        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        });
      }
    }

    return "Sorry, I wasn't able to complete that request.";
  }

  private async executeTool(name: string, rawArgs: string): Promise<unknown> {
    try {
      const args = JSON.parse(rawArgs || '{}');
      switch (name) {
        case 'refund_transaction':
          return await this.transactionService.refundByOccNo(args.occNo, {
            description: args.description,
            refundReason: args.refundReason,
          });
        case 'get_transaction_document':
          return await this.transactionService.getDocumentUrlByOccNo(args.occNo);
        case 'get_transaction_info':
          return await this.transactionService.getTransactionByOccNo(args.occNo);
        default:
          return { error: `Unknown tool: ${name}` };
      }
    } catch (error) {
      this.logger.warn(`Tool ${name} failed: ${error instanceof Error ? error.message : error}`);
      return { error: error instanceof Error ? error.message : 'Tool execution failed' };
    }
  }
}
