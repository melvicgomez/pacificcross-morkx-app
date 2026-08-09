import type OpenAI from 'openai';

export const TRANSACTION_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'refund_transaction',
      description:
        "Refund a transaction's payment using its OCC number (occurrence/policy number). Always issues a full refund of the original payment.",
      parameters: {
        type: 'object',
        properties: {
          occNo: {
            type: 'string',
            description: 'The OCC number of the transaction to refund, e.g. OCC-2026-0001',
          },
          description: {
            type: 'string',
            description: 'Short description of why the refund is being made',
          },
          refundReason: {
            type: 'string',
            description: 'Reason for the refund',
          },
        },
        required: ['occNo', 'description', 'refundReason'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_transaction_document',
      description:
        'Get a downloadable link to the receipt/document PDF for a transaction using its OCC number.',
      parameters: {
        type: 'object',
        properties: {
          occNo: {
            type: 'string',
            description: 'The OCC number of the transaction, e.g. OCC-2026-0001',
          },
        },
        required: ['occNo'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_transaction_info',
      description:
        'Get details about a transaction (trip dates, destinations, coverage period, order reference) using its OCC number.',
      parameters: {
        type: 'object',
        properties: {
          occNo: {
            type: 'string',
            description: 'The OCC number of the transaction, e.g. OCC-2026-0001',
          },
        },
        required: ['occNo'],
      },
    },
  },
];
