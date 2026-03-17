// import { MatchingRule } from '../types/MatchingRule';

// export abstract class LotteryBase {
//     protected id: string;
//     protected name: string;
//     protected drawNumber: string;
//     protected drawDate: Date;
//     protected isResultOut: boolean;

//     constructor(
//         id: string,
//         name: string,
//         drawNumber: string,
//         drawDate: Date,
//         isResultOut: boolean = false
//     ) {
//         this.id = id;
//         this.name = name;
//         this.drawNumber = drawNumber;
//         this.drawDate = drawDate;
//         this.isResultOut = isResultOut;
//     }

//     public getId(): string {
//         return this.id;
//     }

//     public getDrawNumber(): string {
//         return this.drawNumber;
//     }

//     public setIsResultOut(value: boolean): void {
//         this.isResultOut = value;
//     }

//     public abstract getMatchingRule(): MatchingRule;
//     public abstract getTotalNumbers(): number;
//     public abstract hasSpecialComponent(): boolean;
// }


import { MatchingRule } from '../types/MatchingRule';
 
export abstract class LotteryBase {
    protected id: string;
    protected name: string;
    protected drawNumber: string;
    protected drawDate: Date;
    protected isResultOut: boolean;
 
    constructor(
        id: string,
        name: string,
        drawNumber: string,
        drawDate: Date,
        isResultOut: boolean = false
    ) {
        this.id = id;
        this.name = name;
        this.drawNumber = drawNumber;
        this.drawDate = drawDate;
        this.isResultOut = isResultOut;
    }
 
    public getId(): string {
        return this.id;
    }
 
    public getName(): string {
        return this.name;
    }
 
    public getDrawNumber(): string {
        return this.drawNumber;
    }
 
    public getDrawDate(): Date {
        return this.drawDate;
    }
 
    public getIsResultOut(): boolean {
        return this.isResultOut;
    }
 
    public setIsResultOut(value: boolean): void {
        this.isResultOut = value;
    }
 
    public abstract getMatchingRule(): MatchingRule;
    public abstract getTotalNumbers(): number;
    public abstract hasSpecialComponent(): boolean;
}
