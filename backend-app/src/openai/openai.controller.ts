import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { OpenAiService } from './openai.service';
import { PromptDto } from './dto/prompt.dto';

@ApiTags('prompt')
@Controller('prompt')
export class OpenAiController {
  constructor(private readonly openAiService: OpenAiService) {}

  @Post()
  @ApiOperation({ summary: 'Send a prompt to OpenAI and get the response text' })
  @ApiBody({
    type: PromptDto,
    examples: {
      default: {
        summary: 'Simple question',
        value: { message: 'What is the capital of the Philippines?' },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'OpenAI response',
    schema: {
      example: {
        response: 'The capital of the Philippines is Manila.',
      },
    },
  })
  async create(@Body() dto: PromptDto) {
    const response = await this.openAiService.sendPrompt(dto.message);
    return { response };
  }
}
