import { Ticket } from '../models/Ticket';
import { SupabaseDatabaseService } from '../services/SupabaseDatabaseService';

export class LotteryManager {
    private static instance: LotteryManager | null = null;
    private dbService: SupabaseDatabaseService;

    private constructor() {
        this.dbService = SupabaseDatabaseService.getInstance();
    }

    public static getInstance(): LotteryManager {
        if (!LotteryManager.instance) {
            LotteryManager.instance = new LotteryManager();
        }
        return LotteryManager.instance;
    }

    public async handleNewScan(ticket: Ticket): Promise<void> {
        try {
            await this.dbService.saveTicket(ticket);
            console.log('Ticket saved successfully to Supabase');
        } catch (error) {
            console.error('Failed to handle new scan:', error);
            throw error;
        }
    }

    public async getUserTickets(userId: string): Promise<Ticket[]> {
        return await this.dbService.getUserTickets(userId);
    }

    public async deleteTicket(ticketId: string): Promise<void> {
        return await this.dbService.deleteTicket(ticketId);
    }

    public async getDrawData(lotteryType: string, drawNumber: number): Promise<any | null> {
        return await this.dbService.getJayaDrawData(lotteryType, drawNumber);
    }
}
