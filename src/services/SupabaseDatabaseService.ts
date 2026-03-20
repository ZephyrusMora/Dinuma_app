import { IDatabaseService } from '../interfaces/IDatabaseService';
import { supabase } from '../lib/supabase';
import { Ticket } from '../models/Ticket';
import { User } from '../models/User';

export class SupabaseDatabaseService implements IDatabaseService {
    private static instance: SupabaseDatabaseService | null = null;

    private constructor() { }

    public static getInstance(): SupabaseDatabaseService {
        if (!SupabaseDatabaseService.instance) {
            SupabaseDatabaseService.instance = new SupabaseDatabaseService();
        }
        return SupabaseDatabaseService.instance;
    }

    public async saveTicket(ticket: Ticket): Promise<void> {
        const ticketMap = ticket.toMap() as any;

        const { error } = await supabase
            .from('tickets')
            .insert({
                user_id: ticketMap.userId,
                lottery_type: ticketMap.lotteryType,
                draw_number: ticketMap.drawNumber,
                scanned_numbers: ticketMap.scannedNumbers,
                scanned_letter: ticketMap.scannedLetter,
                scanned_special_component: ticketMap.scannedSpecialComponent,
                raw_qr_data: ticketMap.rawQRData,
                scanned_at: ticketMap.scannedAt,
                status: ticketMap.status,
                win_amount: ticketMap.winAmount
            });

        if (error) {
            console.error('Error saving ticket:', error);
        }
    }

    public async deleteTicket(ticketId: string): Promise<void> {
        const { error } = await supabase
            .from('tickets')
            .delete()
            .eq('id', ticketId);

        if (error) {
            console.error('Error deleting ticket:', error);
            throw new Error(`Failed to delete ticket: ${error.message}`);
        }
    }

    public async getUserTickets(userId: string): Promise<Ticket[]> {
        const { data, error } = await supabase
            .from('tickets')
            .select('*')
            .eq('user_id', userId)
            .order('scanned_at', { ascending: false });

        if (error) {
            console.error('Error fetching tickets:', error);
            throw new Error(`Failed to fetch tickets: ${error.message}`);
        }

        return (data || []).map(item => Ticket.fromMap({
            ...item,
            userId: item.user_id,
            lotteryType: item.lottery_type,
            drawNumber: item.draw_number,
            scannedNumbers: item.scanned_numbers,
            scannedLetter: item.scanned_letter,
            scannedSpecialComponent: item.scanned_special_component,
            rawQRData: item.raw_qr_data,
            scannedAt: item.scanned_at,
            winAmount: item.win_amount
        }));
    }

    public async saveUser(user: User): Promise<void> {
        const userMap = user.toMap() as any;
        const { error } = await supabase
            .from('users')
            .upsert({
                id: userMap.id,
                name: userMap.name,
                email: userMap.email,
                fcm_token: userMap.fcmToken,
                updated_at: new Date().toISOString()
            });

        if (error) {
            console.error('Error saving user:', error);
            throw new Error(`Failed to save user: ${error.message}`);
        }
    }

    private mapLotteryTypeToDbString(enumValue: string): string {
        switch (enumValue) {
            case 'MAHAJANA_SAMPATHA': return 'mahajana-sampatha';
            case 'GOVISETHA': return 'govisetha';
            case 'DHANA_NIDHANAYA': return 'dhana-nidhanaya';
            case 'MEGA_POWER': return 'mega-power';
            case 'SUBA_DAWASAK': return 'suba-dawasak';
            default: return enumValue.toLowerCase().replace(/_/g, '-');
        }
    }

    public async getJayaDrawData(lotteryType: string, drawNumber: number): Promise<any | null> {
        const dbLotteryType = this.mapLotteryTypeToDbString(lotteryType);

        const { data, error } = await supabase
            .from('jaya_draws')
            .select('*')
            .eq('lottery_name', dbLotteryType)
            .eq('draw_no', drawNumber)
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                return null; // No draws found
            }
            console.error('Error fetching draw data:', error);
            throw new Error(`Failed to fetch draw data: ${error.message}`);
        }

        return data;
    }
}
