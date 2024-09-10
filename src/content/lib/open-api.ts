import { ApiProperty } from '@nestjs/swagger';

export class GetAllContentResponse {
  @ApiProperty({
    type: 'array',
    description: 'List of content items',
    items: { type: 'object' },
    example: [
      { id: 1, name: 'John Doe' },
      { id: 2, name: 'Michael Doe' },
    ],
  })
  data: Array<Record<string, unknown>>;

  @ApiProperty({
    type: 'object',
    example: { page: 1, limit: 10, total: 100, has_more: true, prev: null, next: '/content?page=2' },
  })
  pagination: {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
    prev: string | null;
    next: string | null;
  };
}
