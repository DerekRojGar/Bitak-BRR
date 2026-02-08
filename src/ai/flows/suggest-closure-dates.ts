'use server';

/**
 * @fileOverview AI agent to suggest optimal closure dates for tracking points based on details and historical data.
 *
 * - suggestClosureDate - A function that suggests a closure date for a new tracking point.
 * - SuggestClosureDateInput - The input type for the suggestClosureDate function.
 * - SuggestClosureDateOutput - The return type for the suggestClosureDate function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestClosureDateInputSchema = z.object({
  pointDetails: z
    .string()
    .describe('Detailed description of the tracking point, including context and requirements.'),
  historicalData: z
    .string()
    .optional()
    .describe('Historical data on similar tracking points, including creation and closure dates. Optional.'),
});
export type SuggestClosureDateInput = z.infer<typeof SuggestClosureDateInputSchema>;

const SuggestClosureDateOutputSchema = z.object({
  suggestedClosureDate: z
    .string()
    .describe('The suggested closure date for the tracking point, in ISO format (YYYY-MM-DD).'),
  reasoning: z
    .string()
    .describe('The reasoning behind the suggested closure date, including factors considered.'),
});
export type SuggestClosureDateOutput = z.infer<typeof SuggestClosureDateOutputSchema>;

export async function suggestClosureDate(
  input: SuggestClosureDateInput
): Promise<SuggestClosureDateOutput> {
  return suggestClosureDateFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestClosureDatePrompt',
  input: {schema: SuggestClosureDateInputSchema},
  output: {schema: SuggestClosureDateOutputSchema},
  prompt: `You are an AI assistant that suggests optimal closure dates for tracking points.

  Based on the details of the tracking point and any available historical data, determine the most appropriate closure date.
  Provide the suggested closure date in ISO format (YYYY-MM-DD) along with a clear explanation of your reasoning.

  Tracking Point Details: {{{pointDetails}}}
  Historical Data (if available): {{{historicalData}}}
  \n  Please provide the suggested closure date and the reasoning behind it.
  Remember to output the date in YYYY-MM-DD format.
  `,
});

const suggestClosureDateFlow = ai.defineFlow(
  {
    name: 'suggestClosureDateFlow',
    inputSchema: SuggestClosureDateInputSchema,
    outputSchema: SuggestClosureDateOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
