import { Ticket } from '../models/Ticket';
import { User } from '../models/User';

export interface IDatabaseService {
    saveTicket(ticket: Ticket): Promise<void>;
    getUserTickets(userId: string): Promise<Ticket[]>;
    saveUser(user: User): Promise<void>;
    deleteTicket(ticketId: string): Promise<void>;
    deleteUserData(userId: string): Promise<void>;
}
