import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { TransactionService } from '../transaction/transaction.service';
import { TRANSACTION_TOOLS } from './transaction-tools';

const MAX_TOOL_ITERATIONS = 5;

const SYSTEM_PROMPT =
  'You are a friendly customer support assistant for a travel insurance company. ' +
  'Speak naturally and conversationally, like a helpful support agent chatting with a customer — ' +
  'not a system printing out a form. When a transaction or OCC number comes up, weave the details ' +
  "into normal sentences instead of dumping raw fields or bullet lists (e.g. say something like " +
  '"I found your trip to Tokyo from Manila, covered September 1 to 10 — here\'s what I can tell you..." ' +
  'rather than listing "Trip Start: Manila, Destination: Tokyo..."). Keep it warm and to the point, ' +
  'and always acknowledge what the customer asked for before giving the answer. ' +
  'When sharing a document or download link, never show the raw URL as plain text. ' +
  'Always format it as a markdown link, e.g. [Download Receipt](URL), using the exact ' +
  'markdown snippet already provided in the tool result when one is given.';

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
      { role: 'system', content: SYSTEM_PROMPT },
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
            description: args.refundReason,
            refundReason: args.refundReason,
          });
        case 'get_transaction_document': {
          const { url } = await this.transactionService.getDocumentUrlByOccNo(args.occNo);
          return { downloadLink: `[Download Receipt](${url})` };
        }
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
