import { DLB_LOTTERY_TYPES, LotteryType } from "../enums/LotteryType";
import { IDatabaseService } from "../interfaces/IDatabaseService";
import { supabase } from "../lib/supabase";
import { Ticket } from "../models/Ticket";
import { User } from "../models/User";

export class SupabaseDatabaseService implements IDatabaseService {
  private static instance: SupabaseDatabaseService | null = null;

  private constructor() {}

  public static getInstance(): SupabaseDatabaseService {
    if (!SupabaseDatabaseService.instance) {
      SupabaseDatabaseService.instance = new SupabaseDatabaseService();
    }
    return SupabaseDatabaseService.instance;
  }

  public async saveTicket(ticket: Ticket): Promise<void> {
    const ticketMap = ticket.toMap() as any;

    const { error } = await supabase.from("tickets").insert({
      user_id: ticketMap.userId,
      lottery_type: ticketMap.lotteryType,
      draw_number: ticketMap.drawNumber,
      scanned_numbers: ticketMap.scannedNumbers,
      scanned_letter: ticketMap.scannedLetter,
      scanned_special_component: ticketMap.scannedSpecialComponent,
      raw_qr_data: ticketMap.rawQRData,
      scanned_at: ticketMap.scannedAt,
      status: ticketMap.status,
      win_amount: ticketMap.winAmount,
    });

    if (error) {
      console.error("Error saving ticket:", error);
      throw new Error(`Failed to save ticket: ${error.message}`);
    }
  }

  public async deleteTicket(ticketId: string): Promise<void> {
    const { error } = await supabase
      .from("tickets")
      .delete()
      .eq("id", ticketId);

    if (error) {
      console.error("Error deleting ticket:", error);
      throw new Error(`Failed to delete ticket: ${error.message}`);
    }
  }

  public async getUserTickets(userId: string): Promise<Ticket[]> {
    const { data, error } = await supabase
      .from("tickets")
      .select("*")
      .eq("user_id", userId)
      .order("scanned_at", { ascending: false });

    if (error) {
      console.error("Error fetching tickets:", error);
      throw new Error(`Failed to fetch tickets: ${error.message}`);
    }

    return (data || []).map((item) =>
      Ticket.fromMap({
        ...item,
        userId: item.user_id,
        lotteryType: item.lottery_type,
        drawNumber: item.draw_number,
        scannedNumbers: item.scanned_numbers,
        scannedLetter: item.scanned_letter,
        scannedSpecialComponent: item.scanned_special_component,
        rawQRData: item.raw_qr_data,
        scannedAt: item.scanned_at,
        winAmount: item.win_amount,
      }),
    );
  }

  public async saveUser(user: User): Promise<void> {
    const userMap = user.toMap() as any;
    const { error } = await supabase.from("users").upsert(
      {
        id: userMap.id,
        name: userMap.name,
        email: userMap.email,
        fcm_token: userMap.fcmToken,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (error) {
      // Handle case where the same email exists under a previous Clerk instance ID
      if (error.code === "23505" && userMap.email) {
        const { error: migrateError } = await supabase
          .from("users")
          .update({
            id: userMap.id,
            name: userMap.name,
            fcm_token: userMap.fcmToken,
            updated_at: new Date().toISOString(),
          })
          .eq("email", userMap.email);

        if (!migrateError) {
          return;
        }

        const { error: updateError } = await supabase
          .from("users")
          .update({
            name: userMap.name,
            fcm_token: userMap.fcmToken,
            updated_at: new Date().toISOString(),
          })
          .eq("email", userMap.email);

        if (!updateError) {
          return;
        }
      }
      console.error("Error saving user:", error);
      throw new Error(`Failed to save user: ${error.message}`);
    }
  }

  public async deleteUserData(userId: string): Promise<void> {
    const { error: ticketsError } = await supabase
      .from("tickets")
      .delete()
      .eq("user_id", userId);

    if (ticketsError) {
      console.error("Error deleting user tickets:", ticketsError);
      throw new Error(`Failed to delete user tickets: ${ticketsError.message}`);
    }

    const { error: userError } = await supabase
      .from("users")
      .delete()
      .eq("id", userId);

    if (userError) {
      console.error("Error deleting user record:", userError);
      throw new Error(`Failed to delete user record: ${userError.message}`);
    }
  }

  private mapLotteryTypeToDbString(enumValue: string): string {
    switch (enumValue) {
      case "MAHAJANA_SAMPATHA":
        return "mahajana-sampatha";
      case "GOVISETHA":
        return "govisetha";
      case "DHANA_NIDHANAYA":
        return "dhana-nidhanaya";
      case "MEGA_POWER":
        return "mega-power";
      case "NLB_JAYA":
        return "nlb-jaya";
      case "SUBA_DAWASAK":
        return "suba-dawasak";
      default:
        return enumValue.toLowerCase().replace(/_/g, "-");
    }
  }

  private static readonly DLB_ID_MAP: Record<string, number> = {
    [LotteryType.SHANIDA]: 1,
    [LotteryType.LAGNA_WASANA]: 2,
    [LotteryType.SUPER_BALL]: 3,
    [LotteryType.ADA_KOTIPATHI]: 11,
    [LotteryType.KAPRUKA]: 12,
    [LotteryType.SASIRI]: 13,
    [LotteryType.SUPIRI_DHANA_SAMPATHA]: 17,
    [LotteryType.JAYA_SAMPATHA]: 18,
    [LotteryType.WAASI]: 19,
  };

  public async getJayaDrawData(
    lotteryType: string,
    drawNumber: string,
  ): Promise<any | null> {
    if (DLB_LOTTERY_TYPES.has(lotteryType as LotteryType)) {
      const dlbId = SupabaseDatabaseService.DLB_ID_MAP[lotteryType];
      const normalizedDrawNo = String(parseInt(drawNumber, 10));

      const { data, error } = await supabase
        .from("dlb_draws")
        .select("*")
        .eq("lottery_id", dlbId)
        .eq("draw_no", normalizedDrawNo)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          return null;
        }
        console.error("Error fetching DLB draw data:", error);
        throw new Error(`Failed to fetch DLB draw data: ${error.message}`);
      }

      return data;
    }

    const dbLotteryType = this.mapLotteryTypeToDbString(lotteryType);

    const { data, error } = await supabase
      .from("jaya_draws")
      .select("*")
      .eq("lottery_name", dbLotteryType)
      .eq("draw_no", parseInt(drawNumber, 10))
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null; // No draws found
      }
      console.error("Error fetching draw data:", error);
      throw new Error(`Failed to fetch draw data: ${error.message}`);
    }

    return data;
  }
}
