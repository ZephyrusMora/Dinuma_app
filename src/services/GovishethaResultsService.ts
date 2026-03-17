import { supabase } from './SupabaseDatabaseService';

export interface GovishethaDrawResult {
  draw_number: string;
  draw_date: string;
  winning_numbers: number[];
  winning_letter: string;
}

export async function fetchGovishethaResult(
  drawNumber: string
): Promise<GovishethaDrawResult | null> {
  const { data, error } = await supabase
    .from('govisetha_results')
    .select('draw_number, draw_date, winning_numbers, winning_letter')
    .eq('draw_number', drawNumber)
    .single();

  if (error || !data) {
    console.error('[GovishethaResultsService] Error fetching result:', error?.message);
    return null;
  }

  return data as GovishethaDrawResult;
}